import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  loadDatabase,
  saveDatabase,
  createEmptyDatabase,
  createSeedDatabase,
  toLocalDateStr,
  toLocalDateTime,
  addDays,
  verifyPassword,
  hashPassword,
  ensureAuthConfig,
} from './db.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

let db = loadDatabase();
ensureAuthConfig(db);

// In-memory active sessions: token -> { username, createdAt, lastActive }
const sessions = new Map();

function getLanUrls() {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const entries of Object.values(nets)) {
    if (!Array.isArray(entries)) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.')) {
        urls.push(`http://${info.address}:${PORT}`);
      }
    }
  }
  return Array.from(new Set(urls));
}

function getBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function getValidSession(req) {
  const token = getBearerToken(req);
  if (!token) return null;
  const sess = sessions.get(token);
  if (!sess) return null;
  if (Date.now() - sess.lastActive > SESSION_TTL_MS) {
    sessions.delete(token);
    return null;
  }
  sess.lastActive = Date.now();
  return { token, session: sess };
}

function createSession(username) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  sessions.set(token, { username, createdAt: now, lastActive: now });
  return token;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    const LIMIT = 10 * 1024 * 1024;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > LIMIT) {
        reject(new Error('请求数据过大'));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON 格式无效'));
      }
    });
    req.on('error', reject);
  });
}

function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function nextMemberId() {
  db.counters.memberSeq = (db.counters.memberSeq || 1000) + 1;
  return `M${db.counters.memberSeq}`;
}

function nextCardNo() {
  db.counters.cardSeq = (db.counters.cardSeq || 880000) + 1;
  return `MS${db.counters.cardSeq}`;
}

function nextTxSeq() {
  db.counters.txSeq = (db.counters.txSeq || 0) + 1;
  const date = toLocalDateStr();
  return {
    id: `TX${date.replaceAll('-', '')}${String(db.counters.txSeq).padStart(4, '0')}`,
    txNo: `MS${date.replaceAll('-', '')}${String(db.counters.txSeq).padStart(4, '0')}`,
    dateStr: date,
    createdAt: toLocalDateTime(),
  };
}

function findCardByNo(cardNo) {
  if (!cardNo) return null;
  const norm = String(cardNo).trim().toLowerCase();
  for (const m of db.members) {
    for (const c of m.cards || []) {
      if (c.cardNo.toLowerCase() === norm) {
        return { member: m, card: c };
      }
    }
  }
  return null;
}

function computeTxCashDelta(tx) {
  // Actual cash / digital payment received today (excluding pure stored-value deductions)
  if (tx.paymentMethod === '卡扣余额' || tx.paymentMethod === '卡扣次') {
    return tx.type === 'consume' ? 0 : roundMoney(tx.amount);
  }
  if (tx.type === 'refund') {
    return -Math.abs(roundMoney(tx.amount));
  }
  if (tx.type === 'issue' || tx.type === 'recharge' || tx.type === 'visit_topup' || tx.type === 'walk_in') {
    return roundMoney(tx.amount);
  }
  if (tx.type === 'consume') {
    return roundMoney(tx.amount);
  }
  return 0;
}

function buildDashboardData() {
  const today = toLocalDateStr();
  const todayTxs = db.transactions.filter((t) => t.dateStr === today);

  let todayRevenue = 0;
  let todayCardSpend = 0;
  let todayConsumeCount = 0;
  let todayNewCards = 0;
  let todayRechargeCount = 0;
  let todayRefundAmount = 0;

  const paymentTotals = {
    '微信支付': 0,
    '支付宝': 0,
    '现金': 0,
    '银行卡': 0,
  };

  for (const tx of todayTxs) {
    const cashDelta = computeTxCashDelta(tx);
    todayRevenue = roundMoney(todayRevenue + cashDelta);
    if (tx.cardDeductAmount) {
      todayCardSpend = roundMoney(todayCardSpend + roundMoney(tx.cardDeductAmount));
    }
    if (tx.type === 'consume' || tx.type === 'walk_in') {
      todayConsumeCount += 1;
    }
    if (tx.type === 'issue') {
      todayNewCards += 1;
    }
    if (tx.type === 'recharge' || tx.type === 'visit_topup') {
      todayRechargeCount += 1;
    }
    if (tx.type === 'refund') {
      todayRefundAmount = roundMoney(todayRefundAmount + Math.abs(roundMoney(tx.amount)));
    }
    if (Object.prototype.hasOwnProperty.call(paymentTotals, tx.paymentMethod) && cashDelta > 0) {
      paymentTotals[tx.paymentMethod] = roundMoney(paymentTotals[tx.paymentMethod] + cashDelta);
    }
  }

  // Last 7 days trend
  const last7Days = [];
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = toLocalDateStr(d);
    const label = `${d.getMonth() + 1}/${d.getDate()} ${weekdays[d.getDay()]}`;
    const dayTxs = db.transactions.filter((t) => t.dateStr === dateStr);
    let revenue = 0;
    let cardSpend = 0;
    let consumeCount = 0;
    let rechargeCount = 0;
    for (const tx of dayTxs) {
      revenue = roundMoney(revenue + computeTxCashDelta(tx));
      cardSpend = roundMoney(cardSpend + roundMoney(tx.cardDeductAmount || 0));
      if (tx.type === 'consume' || tx.type === 'walk_in') consumeCount += 1;
      if (tx.type === 'issue' || tx.type === 'recharge' || tx.type === 'visit_topup') rechargeCount += 1;
    }
    last7Days.push({
      date: dateStr,
      label,
      shortLabel: `${d.getMonth() + 1}/${d.getDate()}`,
      revenue,
      cardSpend,
      consumeCount,
      rechargeCount,
    });
  }

  // Totals & actionable alerts
  let activeCardsCount = 0;
  let totalStoredBalance = 0;
  let totalRemainingVisits = 0;
  const alerts = [];
  const now = new Date();
  const currentMonthDay = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const in30Days = addDays(today, 30);

  for (const m of db.members) {
    // Birthday alert (within current month)
    if (m.birthday && m.birthday.length >= 10) {
      const md = m.birthday.slice(5, 10);
      if (md.slice(0, 2) === currentMonthDay.slice(0, 2)) {
        const dayDiff = Number(md.slice(3, 5)) - Number(currentMonthDay.slice(3, 5));
        if (dayDiff >= 0 && dayDiff <= 15) {
          alerts.push({
            id: `bday-${m.id}`,
            level: 'info',
            kind: 'birthday',
            title: `${m.name} 生日${dayDiff === 0 ? '就是今天' : dayDiff <= 7 ? '在本周内' : '在本月'}`,
            detail: `手机 ${m.phone} · 可发送生日祝福与到店礼遇`,
            memberId: m.id,
          });
        }
      }
    }

    for (const c of m.cards || []) {
      if (c.status === 'active') {
        activeCardsCount += 1;
        if (c.type === 'stored_value') {
          totalStoredBalance = roundMoney(totalStoredBalance + (c.balance || 0));
          if (c.balance > 0 && c.balance < 100) {
            alerts.push({
              id: `lowbal-${c.id}`,
              level: 'warning',
              kind: 'low_balance',
              title: `${m.name} 储值卡余额不足`,
              detail: `${c.cardNo} 仅剩 ¥${c.balance.toFixed(2)}，建议提醒续充`,
              memberId: m.id,
            });
          }
        }
        if (c.type === 'visit_card') {
          totalRemainingVisits += c.remainingVisits || 0;
          const visitWarnLimit = (c.totalVisits || 10) <= 5 ? 1 : 2;
          if (c.remainingVisits !== null && c.remainingVisits <= visitWarnLimit) {
            alerts.push({
              id: `lowvis-${c.id}`,
              level: 'warning',
              kind: 'low_visits',
              title: `${m.name} ${c.templateName} 即将用完`,
              detail: `剩余 ${c.remainingVisits} 次，建议到店时续次`,
              memberId: m.id,
            });
          }
        }
        if (c.expiresAt && c.expiresAt >= today && c.expiresAt <= in30Days) {
          alerts.push({
            id: `exp-${c.id}`,
            level: 'warning',
            kind: 'expiring',
            title: `${m.name} 卡片即将到期`,
            detail: `${c.cardNo} 到期日 ${c.expiresAt}`,
            memberId: m.id,
          });
        }
      } else if (c.status === 'lost') {
        alerts.push({
          id: `lost-${c.id}`,
          level: 'danger',
          kind: 'lost',
          title: `${m.name} 的会员卡处于挂失状态`,
          detail: `${c.cardNo} 已暂停消费，如需继续使用请解挂或补卡`,
          memberId: m.id,
        });
      }
    }
  }

  return {
    today,
    summary: {
      todayRevenue,
      todayCardSpend,
      todayConsumeCount,
      todayNewCards,
      todayRechargeCount,
      todayRefundAmount,
      totalMembers: db.members.length,
      activeCardsCount,
      totalStoredBalance,
      totalRemainingVisits,
    },
    paymentBreakdown: Object.entries(paymentTotals).map(([method, amount]) => ({
      method,
      amount,
    })),
    last7Days,
    alerts: alerts.slice(0, 8),
    recentTransactions: db.transactions.slice(0, 8),
  };
}

function buildTransactionsResponse(urlObj) {
  const startDate = urlObj.searchParams.get('startDate') || '';
  const endDate = urlObj.searchParams.get('endDate') || '';
  const type = urlObj.searchParams.get('type') || '';
  const paymentMethod = urlObj.searchParams.get('paymentMethod') || '';
  const keyword = (urlObj.searchParams.get('keyword') || '').trim().toLowerCase();

  const filtered = db.transactions.filter((tx) => {
    if (startDate && tx.dateStr < startDate) return false;
    if (endDate && tx.dateStr > endDate) return false;
    if (type && tx.type !== type) return false;
    if (paymentMethod && tx.paymentMethod !== paymentMethod) return false;
    if (keyword) {
      const hay = [
        tx.txNo,
        tx.memberName,
        tx.memberPhone,
        tx.cardNo,
        tx.barber,
        tx.remark,
        ...(tx.items || []).map((i) => i.name),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  });

  let totalCashIncome = 0;
  let totalCardSpend = 0;
  let totalRefund = 0;
  let consumeCount = 0;
  let rechargeCount = 0;
  let newCardCount = 0;
  const byPayment = {
    '微信支付': 0,
    '支付宝': 0,
    '现金': 0,
    '银行卡': 0,
  };

  for (const tx of filtered) {
    const delta = computeTxCashDelta(tx);
    totalCashIncome = roundMoney(totalCashIncome + delta);
    if (tx.cardDeductAmount) {
      totalCardSpend = roundMoney(totalCardSpend + roundMoney(tx.cardDeductAmount));
    }
    if (tx.type === 'refund') {
      totalRefund = roundMoney(totalRefund + Math.abs(roundMoney(tx.amount)));
    }
    if (tx.type === 'consume' || tx.type === 'walk_in') consumeCount += 1;
    if (tx.type === 'recharge' || tx.type === 'visit_topup') rechargeCount += 1;
    if (tx.type === 'issue') newCardCount += 1;
    if (Object.prototype.hasOwnProperty.call(byPayment, tx.paymentMethod) && delta > 0) {
      byPayment[tx.paymentMethod] = roundMoney(byPayment[tx.paymentMethod] + delta);
    }
  }

  return {
    transactions: filtered,
    summary: {
      count: filtered.length,
      totalCashIncome,
      totalCardSpend,
      totalRefund,
      consumeCount,
      rechargeCount,
      newCardCount,
      byPayment,
    },
  };
}

async function handleApi(req, res, urlObj) {
  const { pathname } = urlObj;
  const method = req.method;

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return;
  }

  // Public auth endpoints
  if (method === 'GET' && pathname === '/api/auth/status') {
    return sendJson(res, 200, {
      storeName: db.store?.name || '慕尚造型沙龙',
      isDefaultPassword: Boolean(db.auth?.isDefaultPassword),
      lanUrls: getLanUrls(),
      localUrl: `http://127.0.0.1:${PORT}`,
    });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readBody(req);
    const password = String(body.password || '');
    if (!password) {
      return sendJson(res, 400, { error: '请输入管理员登录密码' });
    }
    if (!verifyPassword(password, db.auth.salt, db.auth.passwordHash)) {
      return sendJson(res, 401, { error: '管理员密码错误，请重新输入' });
    }
    const token = createSession(db.auth.username || '管理员');
    return sendJson(res, 200, {
      token,
      username: db.auth.username || '管理员',
      isDefaultPassword: Boolean(db.auth.isDefaultPassword),
      lanUrls: getLanUrls(),
      localUrl: `http://127.0.0.1:${PORT}`,
    });
  }

  // Auth gate for all remaining API routes
  const activeAuth = getValidSession(req);
  if (!activeAuth) {
    return sendJson(res, 401, { error: '登录已过期或未登录，请输入管理员密码进入', code: 'UNAUTHORIZED' });
  }

  if (method === 'GET' && pathname === '/api/auth/session') {
    return sendJson(res, 200, {
      authenticated: true,
      username: db.auth.username || '管理员',
      isDefaultPassword: Boolean(db.auth.isDefaultPassword),
      lanUrls: getLanUrls(),
      localUrl: `http://127.0.0.1:${PORT}`,
    });
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    sessions.delete(activeAuth.token);
    return sendJson(res, 200, { message: '已安全退出登录' });
  }

  if (method === 'POST' && pathname === '/api/auth/change-password') {
    const body = await readBody(req);
    const oldPassword = String(body.oldPassword || '');
    const newPassword = String(body.newPassword || '');
    const confirmPassword = String(body.confirmPassword || '');
    if (!oldPassword || !verifyPassword(oldPassword, db.auth.salt, db.auth.passwordHash)) {
      return sendJson(res, 400, { error: '当前原密码不正确' });
    }
    if (newPassword.length < 4 || newPassword.length > 32) {
      return sendJson(res, 400, { error: '新密码长度须在 4–32 位之间' });
    }
    if (newPassword !== confirmPassword) {
      return sendJson(res, 400, { error: '两次输入的新密码不一致' });
    }
    if (oldPassword === newPassword) {
      return sendJson(res, 400, { error: '新密码不能与原密码相同' });
    }

    const { salt, hash } = hashPassword(newPassword);
    db.auth = {
      ...db.auth,
      salt,
      passwordHash: hash,
      isDefaultPassword: false,
      updatedAt: new Date().toISOString(),
    };
    saveDatabase(db);

    // Invalidate other sessions, keep current session active
    for (const tok of sessions.keys()) {
      if (tok !== activeAuth.token) sessions.delete(tok);
    }

    return sendJson(res, 200, { message: '管理员密码修改成功', isDefaultPassword: false });
  }

  // 1. Full state
  if (method === 'GET' && pathname === '/api/state') {
    const { auth: _omitAuth, ...safeState } = db;
    return sendJson(res, 200, {
      ...safeState,
      isDefaultPassword: Boolean(db.auth?.isDefaultPassword),
      lanUrls: getLanUrls(),
      localUrl: `http://127.0.0.1:${PORT}`,
    });
  }

  // 2. Dashboard analytics
  if (method === 'GET' && pathname === '/api/dashboard') {
    return sendJson(res, 200, buildDashboardData());
  }

  // 3. Transactions + summary
  if (method === 'GET' && pathname === '/api/transactions') {
    return sendJson(res, 200, buildTransactionsResponse(urlObj));
  }

  // 4. Create new member + issue first card
  if (method === 'POST' && pathname === '/api/members') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').replace(/\s+/g, '');
    if (!name) return sendJson(res, 400, { error: '请填写顾客姓名' });
    if (!phone || phone.length < 7) return sendJson(res, 400, { error: '请填写有效的手机号码' });

    const cardInput = body.card || {};
    const cardType = cardInput.type;
    if (!['stored_value', 'visit_card', 'discount_card'].includes(cardType)) {
      return sendJson(res, 400, { error: '请选择有效的卡种类型' });
    }

    let cardNo = String(cardInput.cardNo || '').trim();
    if (!cardNo) {
      cardNo = nextCardNo();
    } else {
      if (findCardByNo(cardNo)) {
        return sendJson(res, 400, { error: `卡号 ${cardNo} 已被使用，请更换其他卡号` });
      }
    }

    const memberId = nextMemberId();
    const cardId = `C${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
    const today = toLocalDateStr();
    const durationDays = Number(cardInput.durationDays || 730);
    const expiresAt = cardInput.expiresAt || (durationDays > 0 ? addDays(today, durationDays) : '');

    const paid = roundMoney(cardInput.paid || 0);
    const bonus = cardType === 'stored_value' ? roundMoney(cardInput.bonus || 0) : 0;
    const discount = Math.min(1, Math.max(0.1, Number(cardInput.discount || 1)));

    const newCard = {
      id: cardId,
      cardNo,
      type: cardType,
      templateName: String(cardInput.templateName || (cardType === 'stored_value' ? '储值会员卡' : cardType === 'visit_card' ? '项目次卡' : '折扣会员卡')).trim(),
      balance: cardType === 'stored_value' ? roundMoney(paid + bonus) : cardType === 'discount_card' ? paid : 0,
      totalRecharged: cardType === 'visit_card' ? 0 : paid,
      totalBonus: bonus,
      discount,
      totalVisits: cardType === 'visit_card' ? Math.max(1, Number(cardInput.visitCount || 1)) : null,
      remainingVisits: cardType === 'visit_card' ? Math.max(1, Number(cardInput.visitCount || 1)) : null,
      visitUnitLabel: cardType === 'visit_card' ? String(cardInput.visitUnitLabel || '精剪洗吹').trim() : '',
      status: 'active',
      pin: String(cardInput.pin || '').trim(),
      expiresAt,
      issuedAt: toLocalDateTime(),
      closedAt: null,
      closedReason: '',
    };

    const newMember = {
      id: memberId,
      name,
      phone,
      gender: body.gender || '男',
      birthday: body.birthday || '',
      preferredBarber: body.preferredBarber || '',
      hairNotes: String(body.hairNotes || '').trim(),
      notes: String(body.notes || '').trim(),
      createdAt: toLocalDateTime(),
      cards: [newCard],
    };

    const txMeta = nextTxSeq();
    const tx = {
      ...txMeta,
      memberId: newMember.id,
      memberName: newMember.name,
      memberPhone: newMember.phone,
      cardId: newCard.id,
      cardNo: newCard.cardNo,
      cardType: newCard.type,
      type: 'issue',
      paymentMethod: body.paymentMethod || '微信支付',
      amount: paid,
      bonusAmount: bonus,
      cardDeductAmount: 0,
      visitsDelta: newCard.type === 'visit_card' ? newCard.totalVisits : 0,
      balanceAfter: newCard.type !== 'visit_card' ? newCard.balance : null,
      visitsAfter: newCard.type === 'visit_card' ? newCard.remainingVisits : null,
      discountApplied: newCard.discount,
      originalAmount: paid,
      items: [
        {
          name: `${newCard.templateName}（开卡）`,
          price: paid,
          qty: 1,
        },
      ],
      barber: body.barber || '',
      operator: body.operator || db.store.operator || '前台收银',
      remark: String(body.remark || '').trim(),
    };

    db.members.unshift(newMember);
    db.transactions.unshift(tx);
    saveDatabase(db);
    return sendJson(res, 201, { member: newMember, card: newCard, transaction: tx });
  }

  // 5. Update member info
  const memberMatch = pathname.match(/^\/api\/members\/([^/]+)$/);
  if (method === 'PATCH' && memberMatch) {
    const memberId = memberMatch[1];
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return sendJson(res, 404, { error: '未找到该会员' });

    const body = await readBody(req);
    if (body.name !== undefined) member.name = String(body.name).trim() || member.name;
    if (body.phone !== undefined) member.phone = String(body.phone).replace(/\s+/g, '') || member.phone;
    if (body.gender !== undefined) member.gender = body.gender;
    if (body.birthday !== undefined) member.birthday = body.birthday;
    if (body.preferredBarber !== undefined) member.preferredBarber = body.preferredBarber;
    if (body.hairNotes !== undefined) member.hairNotes = String(body.hairNotes).trim();
    if (body.notes !== undefined) member.notes = String(body.notes).trim();

    saveDatabase(db);
    return sendJson(res, 200, { member });
  }

  // 6. Issue extra card to existing member
  const extraCardMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards$/);
  if (method === 'POST' && extraCardMatch) {
    const memberId = extraCardMatch[1];
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return sendJson(res, 404, { error: '未找到该会员' });

    const body = await readBody(req);
    const cardType = body.type;
    if (!['stored_value', 'visit_card', 'discount_card'].includes(cardType)) {
      return sendJson(res, 400, { error: '请选择有效的卡种类型' });
    }

    let cardNo = String(body.cardNo || '').trim();
    if (!cardNo) {
      cardNo = nextCardNo();
    } else if (findCardByNo(cardNo)) {
      return sendJson(res, 400, { error: `卡号 ${cardNo} 已存在` });
    }

    const today = toLocalDateStr();
    const durationDays = Number(body.durationDays || 730);
    const expiresAt = body.expiresAt || (durationDays > 0 ? addDays(today, durationDays) : '');
    const paid = roundMoney(body.paid || 0);
    const bonus = cardType === 'stored_value' ? roundMoney(body.bonus || 0) : 0;
    const discount = Math.min(1, Math.max(0.1, Number(body.discount || 1)));

    const newCard = {
      id: `C${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`,
      cardNo,
      type: cardType,
      templateName: String(body.templateName || (cardType === 'stored_value' ? '储值会员卡' : cardType === 'visit_card' ? '项目次卡' : '折扣会员卡')).trim(),
      balance: cardType === 'stored_value' ? roundMoney(paid + bonus) : cardType === 'discount_card' ? paid : 0,
      totalRecharged: cardType === 'visit_card' ? 0 : paid,
      totalBonus: bonus,
      discount,
      totalVisits: cardType === 'visit_card' ? Math.max(1, Number(body.visitCount || 1)) : null,
      remainingVisits: cardType === 'visit_card' ? Math.max(1, Number(body.visitCount || 1)) : null,
      visitUnitLabel: cardType === 'visit_card' ? String(body.visitUnitLabel || '精剪洗吹').trim() : '',
      status: 'active',
      pin: String(body.pin || '').trim(),
      expiresAt,
      issuedAt: toLocalDateTime(),
      closedAt: null,
      closedReason: '',
    };

    member.cards.unshift(newCard);

    const txMeta = nextTxSeq();
    const tx = {
      ...txMeta,
      memberId: member.id,
      memberName: member.name,
      memberPhone: member.phone,
      cardId: newCard.id,
      cardNo: newCard.cardNo,
      cardType: newCard.type,
      type: 'issue',
      paymentMethod: body.paymentMethod || '微信支付',
      amount: paid,
      bonusAmount: bonus,
      cardDeductAmount: 0,
      visitsDelta: newCard.type === 'visit_card' ? newCard.totalVisits : 0,
      balanceAfter: newCard.type !== 'visit_card' ? newCard.balance : null,
      visitsAfter: newCard.type === 'visit_card' ? newCard.remainingVisits : null,
      discountApplied: newCard.discount,
      originalAmount: paid,
      items: [{ name: `${newCard.templateName}（增开卡）`, price: paid, qty: 1 }],
      barber: body.barber || member.preferredBarber || '',
      operator: body.operator || db.store.operator || '前台收银',
      remark: String(body.remark || '').trim(),
    };

    db.transactions.unshift(tx);
    saveDatabase(db);
    return sendJson(res, 201, { member, card: newCard, transaction: tx });
  }

  // 7. Recharge stored_value or top-up visit_card
  const rechargeMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards\/([^/]+)\/recharge$/);
  if (method === 'POST' && rechargeMatch) {
    const [, memberId, cardId] = rechargeMatch;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return sendJson(res, 404, { error: '未找到该会员' });
    const card = (member.cards || []).find((c) => c.id === cardId);
    if (!card) return sendJson(res, 404, { error: '未找到该会员卡' });
    if (card.status !== 'active') {
      return sendJson(res, 400, { error: `当前卡片状态不可充值（${card.status === 'lost' ? '已挂失' : '已退卡'}）` });
    }

    const body = await readBody(req);
    const isVisit = card.type === 'visit_card';

    if (isVisit) {
      const addVisits = Math.floor(Number(body.addVisits || 0));
      const paid = roundMoney(body.amount || 0);
      if (addVisits <= 0) return sendJson(res, 400, { error: '续次次数必须大于 0' });
      card.totalVisits = (card.totalVisits || 0) + addVisits;
      card.remainingVisits = (card.remainingVisits || 0) + addVisits;
      if (body.expiresAt) card.expiresAt = body.expiresAt;

      const txMeta = nextTxSeq();
      const tx = {
        ...txMeta,
        memberId: member.id,
        memberName: member.name,
        memberPhone: member.phone,
        cardId: card.id,
        cardNo: card.cardNo,
        cardType: card.type,
        type: 'visit_topup',
        paymentMethod: body.paymentMethod || '微信支付',
        amount: paid,
        bonusAmount: 0,
        cardDeductAmount: 0,
        visitsDelta: addVisits,
        balanceAfter: null,
        visitsAfter: card.remainingVisits,
        discountApplied: card.discount || 1,
        originalAmount: paid,
        items: [{ name: `${card.templateName}（续 ${addVisits} 次）`, price: paid, qty: 1 }],
        barber: body.barber || member.preferredBarber || '',
        operator: body.operator || db.store.operator || '前台收银',
        remark: String(body.remark || '').trim(),
      };
      db.transactions.unshift(tx);
      saveDatabase(db);
      return sendJson(res, 200, { member, card, transaction: tx });
    }

    // Stored value or discount card recharge
    const amount = roundMoney(body.amount || 0);
    const bonus = roundMoney(body.bonus || 0);
    if (amount <= 0 && bonus <= 0) {
      return sendJson(res, 400, { error: '充值金额或赠送金额必须大于 0' });
    }
    card.balance = roundMoney((card.balance || 0) + amount + bonus);
    card.totalRecharged = roundMoney((card.totalRecharged || 0) + amount);
    card.totalBonus = roundMoney((card.totalBonus || 0) + bonus);
    if (body.discount !== undefined) {
      card.discount = Math.min(1, Math.max(0.1, Number(body.discount)));
    }
    if (body.expiresAt) {
      card.expiresAt = body.expiresAt;
    }

    const txMeta = nextTxSeq();
    const itemLabel = bonus > 0 ? `卡内充值（实充${amount}送${bonus}）` : `卡内充值（¥${amount}）`;
    const tx = {
      ...txMeta,
      memberId: member.id,
      memberName: member.name,
      memberPhone: member.phone,
      cardId: card.id,
      cardNo: card.cardNo,
      cardType: card.type,
      type: 'recharge',
      paymentMethod: body.paymentMethod || '微信支付',
      amount,
      bonusAmount: bonus,
      cardDeductAmount: 0,
      visitsDelta: 0,
      balanceAfter: card.balance,
      visitsAfter: null,
      discountApplied: card.discount || 1,
      originalAmount: amount,
      items: [{ name: itemLabel, price: amount, qty: 1 }],
      barber: body.barber || member.preferredBarber || '',
      operator: body.operator || db.store.operator || '前台收银',
      remark: String(body.remark || '').trim(),
    };
    db.transactions.unshift(tx);
    saveDatabase(db);
    return sendJson(res, 200, { member, card, transaction: tx });
  }

  // 8. Card status / replace / pin / expiry
  const cardOpMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards\/([^/]+)$/);
  if (method === 'PATCH' && cardOpMatch) {
    const [, memberId, cardId] = cardOpMatch;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return sendJson(res, 404, { error: '未找到该会员' });
    const card = (member.cards || []).find((c) => c.id === cardId);
    if (!card) return sendJson(res, 404, { error: '未找到该会员卡' });

    const body = await readBody(req);
    if (body.action === 'toggle_lost') {
      if (card.status === 'closed') {
        return sendJson(res, 400, { error: '已退卡的卡片无法操作挂失/解挂' });
      }
      card.status = card.status === 'lost' ? 'active' : 'lost';
    } else if (body.action === 'replace_card') {
      if (card.status === 'closed') return sendJson(res, 400, { error: '已退卡卡片不可补卡' });
      const newNo = String(body.newCardNo || '').trim();
      if (!newNo) return sendJson(res, 400, { error: '请输入新卡号' });
      const existing = findCardByNo(newNo);
      if (existing && existing.card.id !== card.id) {
        return sendJson(res, 400, { error: `卡号 ${newNo} 已被占用` });
      }
      card.cardNo = newNo;
      card.status = 'active';
    } else if (body.action === 'update_pin') {
      const pin = String(body.pin || '').trim();
      if (pin && !/^\d{4,6}$/.test(pin)) {
        return sendJson(res, 400, { error: '消费密码须为 4-6 位数字' });
      }
      card.pin = pin;
    } else if (body.action === 'update_expiry') {
      card.expiresAt = String(body.expiresAt || '').trim();
    } else if (body.action === 'update_discount') {
      card.discount = Math.min(1, Math.max(0.1, Number(body.discount)));
    } else {
      return sendJson(res, 400, { error: '未知的卡片操作类型' });
    }

    saveDatabase(db);
    return sendJson(res, 200, { member, card });
  }

  // 9. Refund / close card
  const refundMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards\/([^/]+)\/refund$/);
  if (method === 'POST' && refundMatch) {
    const [, memberId, cardId] = refundMatch;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) return sendJson(res, 404, { error: '未找到该会员' });
    const card = (member.cards || []).find((c) => c.id === cardId);
    if (!card) return sendJson(res, 404, { error: '未找到该会员卡' });
    if (card.status === 'closed') return sendJson(res, 400, { error: '该卡片已经退卡' });

    const body = await readBody(req);
    const defaultRefund = card.type === 'visit_card' ? 0 : roundMoney(card.balance || 0);
    const refundAmount = roundMoney(body.amount !== undefined ? body.amount : defaultRefund);
    if (refundAmount < 0) return sendJson(res, 400, { error: '退款金额不能为负数' });

    const prevBalance = card.balance;
    const prevVisits = card.remainingVisits;

    card.balance = 0;
    card.remainingVisits = card.type === 'visit_card' ? 0 : card.remainingVisits;
    card.status = 'closed';
    card.closedAt = toLocalDateTime();
    card.closedReason = String(body.reason || '顾客申请退卡').trim();

    const txMeta = nextTxSeq();
    const tx = {
      ...txMeta,
      memberId: member.id,
      memberName: member.name,
      memberPhone: member.phone,
      cardId: card.id,
      cardNo: card.cardNo,
      cardType: card.type,
      type: 'refund',
      paymentMethod: body.paymentMethod || '原路退回',
      amount: -refundAmount,
      bonusAmount: 0,
      cardDeductAmount: 0,
      visitsDelta: card.type === 'visit_card' ? -(prevVisits || 0) : 0,
      balanceAfter: 0,
      visitsAfter: card.type === 'visit_card' ? 0 : null,
      discountApplied: card.discount || 1,
      originalAmount: -refundAmount,
      items: [
        {
          name: `退卡结算（原余额¥${prevBalance}${prevVisits !== null ? ` / 余${prevVisits}次` : ''}）`,
          price: -refundAmount,
          qty: 1,
        },
      ],
      barber: body.barber || '',
      operator: body.operator || db.store.operator || '前台收银',
      remark: card.closedReason,
    };

    db.transactions.unshift(tx);
    saveDatabase(db);
    return sendJson(res, 200, { member, card, transaction: tx });
  }

  // 10. Checkout / Consume
  if (method === 'POST' && pathname === '/api/consume') {
    const body = await readBody(req);
    const items = Array.isArray(body.items) ? body.items.filter((i) => i && Number(i.price) >= 0 && Number(i.qty) > 0) : [];
    const mode = body.mode; // 'stored_value' | 'visit_card' | 'discount_card' | 'walk_in'

    if (mode === 'walk_in') {
      const computedTotal = roundMoney(items.reduce((s, i) => s + roundMoney(i.price) * Number(i.qty), 0));
      const payable = body.payableAmount !== undefined ? roundMoney(body.payableAmount) : computedTotal;
      if (payable < 0) return sendJson(res, 400, { error: '实收金额不能小于 0' });

      const txMeta = nextTxSeq();
      const tx = {
        ...txMeta,
        memberId: null,
        memberName: '散客',
        memberPhone: '',
        cardId: null,
        cardNo: '',
        cardType: 'walk_in',
        type: 'walk_in',
        paymentMethod: body.paymentMethod || '微信支付',
        amount: payable,
        bonusAmount: 0,
        cardDeductAmount: 0,
        visitsDelta: 0,
        balanceAfter: null,
        visitsAfter: null,
        discountApplied: computedTotal > 0 ? roundMoney(payable / computedTotal) : 1,
        originalAmount: computedTotal,
        items: items.length ? items : [{ name: body.customItemName || '到店美发消费', price: payable, qty: 1 }],
        barber: body.barber || '',
        operator: body.operator || db.store.operator || '前台收银',
        remark: String(body.remark || '').trim(),
      };
      db.transactions.unshift(tx);
      saveDatabase(db);
      return sendJson(res, 201, { transaction: tx });
    }

    // Member card checkout
    const member = db.members.find((m) => m.id === body.memberId);
    if (!member) return sendJson(res, 404, { error: '未找到对应会员' });
    const card = (member.cards || []).find((c) => c.id === body.cardId);
    if (!card) return sendJson(res, 404, { error: '未找到对应会员卡' });
    if (card.status !== 'active') {
      return sendJson(res, 400, {
        error: card.status === 'lost' ? '该会员卡已挂失，请先解挂或补卡后再消费' : '该会员卡已退卡失效，无法消费',
      });
    }
    if (card.pin) {
      const inputPin = String(body.pin || '').trim();
      if (inputPin !== card.pin) {
        return sendJson(res, 400, { error: '消费密码不正确，请向顾客核实' });
      }
    }

    const originalTotal = roundMoney(items.reduce((s, i) => s + roundMoney(i.price) * Number(i.qty), 0));

    if (mode === 'visit_card') {
      const visitsToDeduct = Math.max(1, Math.floor(Number(body.visitsToDeduct || 1)));
      if ((card.remainingVisits || 0) < visitsToDeduct) {
        return sendJson(res, 400, {
          error: `次卡剩余次数不足（当前仅剩 ${card.remainingVisits || 0} 次）`,
        });
      }
      const cashExtra = roundMoney(body.cashExtra || 0);
      if (cashExtra < 0) return sendJson(res, 400, { error: '现付补差金额无效' });

      card.remainingVisits = Math.max(0, (card.remainingVisits || 0) - visitsToDeduct);
      const txMeta = nextTxSeq();
      const payLabel = cashExtra > 0
        ? `卡扣${visitsToDeduct}次 + ${body.paymentMethod || '微信支付'}`
        : '卡扣次';
      const tx = {
        ...txMeta,
        memberId: member.id,
        memberName: member.name,
        memberPhone: member.phone,
        cardId: card.id,
        cardNo: card.cardNo,
        cardType: card.type,
        type: 'consume',
        paymentMethod: payLabel,
        amount: cashExtra,
        bonusAmount: 0,
        cardDeductAmount: 0,
        visitsDelta: -visitsToDeduct,
        balanceAfter: null,
        visitsAfter: card.remainingVisits,
        discountApplied: 1,
        originalAmount: originalTotal,
        items: items.length ? items : [{ name: card.visitUnitLabel || card.templateName, price: 0, qty: visitsToDeduct }],
        barber: body.barber || member.preferredBarber || '',
        operator: body.operator || db.store.operator || '前台收银',
        remark: String(body.remark || '').trim(),
      };
      db.transactions.unshift(tx);
      saveDatabase(db);
      return sendJson(res, 201, { member, card, transaction: tx });
    }

    if (mode === 'stored_value' || mode === 'discount_card') {
      const useCardBalance = mode === 'stored_value' || body.paySource === 'balance';
      const effectiveDiscount = Math.min(1, Math.max(0.1, Number(body.discount !== undefined ? body.discount : card.discount || 1)));
      const calculatedTotal = roundMoney(body.payableAmount !== undefined ? body.payableAmount : roundMoney(originalTotal * effectiveDiscount));
      if (calculatedTotal < 0) return sendJson(res, 400, { error: '消费金额无效' });

      let cardDeductAmount = 0;
      let cashAmount = 0;
      let paymentLabel = '';

      if (useCardBalance) {
        if ((card.balance || 0) < calculatedTotal) {
          return sendJson(res, 400, {
            error: `卡内余额不足（当前余额 ¥${Number(card.balance || 0).toFixed(2)}，需扣 ¥${calculatedTotal.toFixed(2)}），请先充值或改用现付`,
          });
        }
        card.balance = roundMoney(card.balance - calculatedTotal);
        cardDeductAmount = calculatedTotal;
        cashAmount = 0;
        paymentLabel = '卡扣余额';
      } else {
        cardDeductAmount = 0;
        cashAmount = calculatedTotal;
        paymentLabel = body.paymentMethod || '微信支付';
      }

      const txMeta = nextTxSeq();
      const tx = {
        ...txMeta,
        memberId: member.id,
        memberName: member.name,
        memberPhone: member.phone,
        cardId: card.id,
        cardNo: card.cardNo,
        cardType: card.type,
        type: 'consume',
        paymentMethod: paymentLabel,
        amount: cashAmount,
        bonusAmount: 0,
        cardDeductAmount,
        visitsDelta: 0,
        balanceAfter: card.type !== 'visit_card' ? card.balance : null,
        visitsAfter: null,
        discountApplied: effectiveDiscount,
        originalAmount: originalTotal,
        items: items.length ? items : [{ name: body.customItemName || '到店美发消费', price: originalTotal, qty: 1 }],
        barber: body.barber || member.preferredBarber || '',
        operator: body.operator || db.store.operator || '前台收银',
        remark: String(body.remark || '').trim(),
      };
      db.transactions.unshift(tx);
      saveDatabase(db);
      return sendJson(res, 201, { member, card, transaction: tx });
    }

    return sendJson(res, 400, { error: '未知的消费模式' });
  }

  // 11. Store settings
  if (method === 'PUT' && pathname === '/api/settings/store') {
    const body = await readBody(req);
    db.store = {
      ...db.store,
      name: String(body.name || db.store.name).trim(),
      phone: String(body.phone || '').trim(),
      address: String(body.address || '').trim(),
      receiptFooter: String(body.receiptFooter || '').trim(),
      operator: String(body.operator || '前台收银').trim(),
      barbers: Array.isArray(body.barbers) ? body.barbers.filter(Boolean) : db.store.barbers,
    };
    saveDatabase(db);
    return sendJson(res, 200, { store: db.store });
  }

  // 12. Card templates CRUD
  if (method === 'POST' && pathname === '/api/settings/card-templates') {
    const body = await readBody(req);
    const tpl = {
      id: `tpl-${Date.now().toString(36)}`,
      type: ['stored_value', 'visit_card', 'discount_card'].includes(body.type) ? body.type : 'stored_value',
      name: String(body.name || '').trim() || '自定义会员卡',
      tag: String(body.tag || '自定义').trim(),
      price: roundMoney(body.price || 0),
      bonus: body.type === 'stored_value' ? roundMoney(body.bonus || 0) : 0,
      discount: Math.min(1, Math.max(0.1, Number(body.discount || 1))),
      durationDays: Number(body.durationDays || 730),
      visitCount: body.type === 'visit_card' ? Math.max(1, Number(body.visitCount || 10)) : null,
      visitUnitLabel: body.type === 'visit_card' ? String(body.visitUnitLabel || '精剪洗吹').trim() : '',
      description: String(body.description || '').trim(),
    };
    db.cardTemplates.push(tpl);
    saveDatabase(db);
    return sendJson(res, 201, { template: tpl, cardTemplates: db.cardTemplates });
  }

  const tplMatch = pathname.match(/^\/api\/settings\/card-templates\/([^/]+)$/);
  if (method === 'PUT' && tplMatch) {
    const id = tplMatch[1];
    const idx = db.cardTemplates.findIndex((t) => t.id === id);
    if (idx === -1) return sendJson(res, 404, { error: '未找到该卡模板' });
    const body = await readBody(req);
    db.cardTemplates[idx] = {
      ...db.cardTemplates[idx],
      ...body,
      price: roundMoney(body.price ?? db.cardTemplates[idx].price),
      bonus: body.type === 'stored_value' || db.cardTemplates[idx].type === 'stored_value'
        ? roundMoney(body.bonus ?? db.cardTemplates[idx].bonus)
        : 0,
      discount: Math.min(1, Math.max(0.1, Number(body.discount ?? db.cardTemplates[idx].discount))),
    };
    saveDatabase(db);
    return sendJson(res, 200, { template: db.cardTemplates[idx], cardTemplates: db.cardTemplates });
  }
  if (method === 'DELETE' && tplMatch) {
    const id = tplMatch[1];
    db.cardTemplates = db.cardTemplates.filter((t) => t.id !== id);
    saveDatabase(db);
    return sendJson(res, 200, { cardTemplates: db.cardTemplates });
  }

  // 13. Services CRUD
  if (method === 'POST' && pathname === '/api/settings/services') {
    const body = await readBody(req);
    const srv = {
      id: `srv-${Date.now().toString(36)}`,
      name: String(body.name || '').trim() || '新项目',
      category: String(body.category || '剪发').trim(),
      price: roundMoney(body.price || 0),
      durationMin: Math.max(5, Number(body.durationMin || 30)),
      enabled: body.enabled !== false,
    };
    db.services.push(srv);
    saveDatabase(db);
    return sendJson(res, 201, { service: srv, services: db.services });
  }

  const srvMatch = pathname.match(/^\/api\/settings\/services\/([^/]+)$/);
  if (method === 'PUT' && srvMatch) {
    const id = srvMatch[1];
    const idx = db.services.findIndex((s) => s.id === id);
    if (idx === -1) return sendJson(res, 404, { error: '未找到该项目' });
    const body = await readBody(req);
    db.services[idx] = {
      ...db.services[idx],
      ...body,
      price: roundMoney(body.price ?? db.services[idx].price),
    };
    saveDatabase(db);
    return sendJson(res, 200, { service: db.services[idx], services: db.services });
  }
  if (method === 'DELETE' && srvMatch) {
    const id = srvMatch[1];
    db.services = db.services.filter((s) => s.id !== id);
    saveDatabase(db);
    return sendJson(res, 200, { services: db.services });
  }

  // 14. Backup download (exclude password credentials from portable backup)
  if (method === 'GET' && pathname === '/api/backup') {
    const date = toLocalDateStr();
    const { auth: _omitAuth, ...exportable } = db;
    const payload = JSON.stringify(exportable, null, 2);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="salon-backup-${date}.json"`,
    });
    res.end(payload);
    return;
  }

  // 15. Restore backup (preserve current admin password)
  if (method === 'POST' && pathname === '/api/restore') {
    const body = await readBody(req);
    if (!body || !Array.isArray(body.members) || !Array.isArray(body.transactions)) {
      return sendJson(res, 400, { error: '备份文件格式不正确，缺少 members 或 transactions 数据' });
    }
    const currentAuth = db.auth;
    db = {
      ...createEmptyDatabase(),
      ...body,
      auth: currentAuth,
      updatedAt: toLocalDateTime(),
    };
    saveDatabase(db);
    return sendJson(res, 200, { message: '数据恢复成功' });
  }

  // 16. Reset demo or clear customer/tx data (preserve admin password)
  if (method === 'POST' && pathname === '/api/reset-data') {
    const body = await readBody(req);
    const currentAuth = db.auth;
    if (body.mode === 'demo') {
      const keepStore = body.keepStore ? db.store : null;
      db = createSeedDatabase();
      if (keepStore) db.store = keepStore;
      db.auth = currentAuth;
    } else if (body.mode === 'empty') {
      db = createEmptyDatabase(db.store, currentAuth);
    } else {
      return sendJson(res, 400, { error: 'mode 必须为 demo 或 empty' });
    }
    saveDatabase(db);
    const { auth: _omitAuth, ...safeState } = db;
    return sendJson(res, 200, {
      message: body.mode === 'demo' ? '已恢复演示数据' : '已清空顾客与流水数据',
      db: safeState,
    });
  }

  return sendJson(res, 404, { error: '接口不存在' });
}

function serveStatic(req, res, urlObj) {
  let reqPath = decodeURIComponent(urlObj.pathname);
  if (reqPath === '/') reqPath = '/index.html';
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('前端资源尚未构建，请先运行 npm run build 或使用 npm run dev');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (urlObj.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, urlObj);
    } catch (err) {
      sendJson(res, 500, { error: err?.message || '服务器内部错误' });
    }
    return;
  }
  serveStatic(req, res, urlObj);
});

server.listen(PORT, HOST, () => {
  const lanUrls = getLanUrls();
  console.log(`\n  ✂️  理发店顾客办卡管理系统后端已启动`);
  console.log(`  ➤  本机访问: http://127.0.0.1:${PORT}`);
  if (lanUrls.length > 0) {
    lanUrls.forEach((u) => console.log(`  ➤  手机局域网访问（同一 Wi-Fi）: ${u}`));
  }
  console.log(`  ➤  数据文件: data/salon-db.json\n`);
});
