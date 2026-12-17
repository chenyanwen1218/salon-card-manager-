import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'salon-db.json');

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, expectedHash) {
  if (!salt || !expectedHash) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createDefaultAuth(password = '123456', isDefaultPassword = true) {
  const { salt, hash } = hashPassword(password);
  return {
    username: '管理员',
    salt,
    passwordHash: hash,
    isDefaultPassword,
    updatedAt: new Date().toISOString(),
  };
}

export function ensureAuthConfig(db) {
  if (!db.auth || !db.auth.passwordHash || !db.auth.salt) {
    db.auth = createDefaultAuth('123456', true);
  }
  return db.auth;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function toLocalDateStr(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function toLocalDateTime(d = new Date()) {
  return `${toLocalDateStr(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function addDays(dateStr, days) {
  if (!dateStr || !days) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + Number(days));
  return toLocalDateStr(d);
}

function daysAgoDate(daysAgo, hour = 11, minute = 20) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function createDefaultCatalog() {
  return {
    store: {
      name: '慕尚造型沙龙',
      phone: '021-62889520',
      address: '静安区南京西路 1266 号 2F-208',
      receiptFooter: '请妥善保留小票 · 储值余额与次卡次数如有疑问请当场核对 · 感谢您的光临',
      operator: '前台收银',
      barbers: ['Tony总监', 'Kevin老师', '阿杰', '小雅', 'Leo店长'],
    },
    cardTemplates: [
      {
        id: 'tpl-sv-300',
        type: 'stored_value',
        name: '储值体验卡 · 充300送30',
        tag: '入门推荐',
        price: 300,
        bonus: 30,
        discount: 0.95,
        durationDays: 730,
        visitCount: null,
        visitUnitLabel: '',
        description: '实充 ¥300，赠送 ¥30（到账 ¥330），剪发烫染享 9.5 折',
      },
      {
        id: 'tpl-sv-500',
        type: 'stored_value',
        name: '储值尊享卡 · 充500送80',
        tag: '人气之选',
        price: 500,
        bonus: 80,
        discount: 0.9,
        durationDays: 730,
        visitCount: null,
        visitUnitLabel: '',
        description: '实充 ¥500，赠送 ¥80（到账 ¥580），全场项目享 9 折',
      },
      {
        id: 'tpl-sv-1000',
        type: 'stored_value',
        name: '储值VIP卡 · 充1000送200',
        tag: '超值热卖',
        price: 1000,
        bonus: 200,
        discount: 0.88,
        durationDays: 1095,
        visitCount: null,
        visitUnitLabel: '',
        description: '实充 ¥1000，赠送 ¥200（到账 ¥1200），全场项目享 8.8 折',
      },
      {
        id: 'tpl-sv-2000',
        type: 'stored_value',
        name: '储值黑金卡 · 充2000送500',
        tag: '尊享礼遇',
        price: 2000,
        bonus: 500,
        discount: 0.85,
        durationDays: 1095,
        visitCount: null,
        visitUnitLabel: '',
        description: '实充 ¥2000，赠送 ¥500（到账 ¥2500），全场项目享 8.5 折',
      },
      {
        id: 'tpl-vc-cut10',
        type: 'visit_card',
        name: '精剪洗吹 10次卡',
        tag: '高频刚需',
        price: 380,
        bonus: 0,
        discount: 1.0,
        durationDays: 365,
        visitCount: 10,
        visitUnitLabel: '精剪洗吹',
        description: '10次精剪洗吹卡，折合 ¥38/次（原价 ¥58），有效期 365 天',
      },
      {
        id: 'tpl-vc-cut5',
        type: 'visit_card',
        name: '洗吹造型 10次卡',
        tag: '轻享实惠',
        price: 260,
        bonus: 0,
        discount: 1.0,
        durationDays: 365,
        visitCount: 10,
        visitUnitLabel: '洗吹造型',
        description: '10次洗发造型吹卡，折合 ¥26/次（原价 ¥38），有效期 365 天',
      },
      {
        id: 'tpl-vc-perm5',
        type: 'visit_card',
        name: '水疗护理 5次卡',
        tag: '护发专享',
        price: 580,
        bonus: 0,
        discount: 1.0,
        durationDays: 365,
        visitCount: 5,
        visitUnitLabel: '头发护理',
        description: '5次深层修复水疗护理，折合 ¥116/次（原价 ¥168），有效期 365 天',
      },
      {
        id: 'tpl-dc-gold',
        type: 'discount_card',
        name: '尊享金卡 · 8.8折',
        tag: '折扣会员',
        price: 99,
        bonus: 0,
        discount: 0.88,
        durationDays: 730,
        visitCount: null,
        visitUnitLabel: '',
        description: '开卡即享全场剪发烫染 8.8 折优惠，卡内 ¥99 可抵扣消费',
      },
      {
        id: 'tpl-dc-diamond',
        type: 'discount_card',
        name: '黑金折扣卡 · 8折',
        tag: '高阶折扣',
        price: 0,
        bonus: 0,
        discount: 0.8,
        durationDays: 730,
        visitCount: null,
        visitUnitLabel: '',
        description: '免充值纯折扣卡，凭卡到店现付即享全场 8 折优惠',
      },
    ],
    services: [
      { id: 'srv-1', name: '精剪洗吹', category: '剪发', price: 58, durationMin: 30, enabled: true },
      { id: 'srv-2', name: '总监精剪', category: '剪发', price: 128, durationMin: 45, enabled: true },
      { id: 'srv-3', name: '洗吹造型', category: '洗护', price: 38, durationMin: 25, enabled: true },
      { id: 'srv-4', name: '男士精修', category: '剪发', price: 68, durationMin: 35, enabled: true },
      { id: 'srv-5', name: '时尚染发', category: '烫染', price: 328, durationMin: 120, enabled: true },
      { id: 'srv-6', name: '数码烫发', category: '烫染', price: 398, durationMin: 150, enabled: true },
      { id: 'srv-7', name: '头发护理', category: '洗护', price: 168, durationMin: 45, enabled: true },
      { id: 'srv-8', name: '头皮SPA', category: '洗护', price: 128, durationMin: 40, enabled: true },
    ],
  };
}

export function createEmptyDatabase(existingStore = null, existingAuth = null) {
  const defaults = createDefaultCatalog();
  if (existingStore) {
    defaults.store = { ...defaults.store, ...existingStore };
  }
  return {
    schemaVersion: 1,
    updatedAt: toLocalDateTime(),
    auth: existingAuth ? { ...existingAuth } : createDefaultAuth('123456', true),
    ...defaults,
    members: [],
    transactions: [],
    counters: {
      memberSeq: 1000,
      cardSeq: 880000,
      txSeq: 0,
    },
  };
}

export function createSeedDatabase() {
  const base = createEmptyDatabase();
  const todayStr = toLocalDateStr();

  let txSeq = 0;
  function makeTx({
    date,
    timeStr,
    member,
    card,
    type,
    paymentMethod,
    amount,
    bonusAmount = 0,
    cardDeductAmount = 0,
    visitsDelta = 0,
    balanceAfter = null,
    visitsAfter = null,
    discountApplied = 1,
    originalAmount = null,
    items = [],
    barber = 'Tony总监',
    operator = '前台小美',
    remark = '',
  }) {
    txSeq += 1;
    const compactDate = date.replaceAll('-', '');
    return {
      id: `TX${compactDate}${String(txSeq).padStart(4, '0')}`,
      txNo: `MS${compactDate}${String(txSeq).padStart(4, '0')}`,
      createdAt: `${date} ${timeStr}:00`,
      dateStr: date,
      memberId: member ? member.id : null,
      memberName: member ? member.name : '散客',
      memberPhone: member ? member.phone : '',
      cardId: card ? card.id : null,
      cardNo: card ? card.cardNo : '',
      cardType: card ? card.type : 'walk_in',
      type,
      paymentMethod,
      amount,
      bonusAmount,
      cardDeductAmount,
      visitsDelta,
      balanceAfter,
      visitsAfter,
      discountApplied,
      originalAmount,
      items,
      barber,
      operator,
      remark,
    };
  }

  const members = [
    {
      id: 'M1001',
      name: '陈嘉豪',
      phone: '13812346688',
      gender: '男',
      birthday: `${new Date().getFullYear()}-${pad2(new Date().getMonth() + 1)}-18`,
      preferredBarber: 'Tony总监',
      hairNotes: '两侧渐变铲青，顶部保留 6cm，偏爱清爽短发',
      notes: '每月固定来修一次，提前微信找 Tony 预约',
      createdAt: toLocalDateTime(daysAgoDate(45, 14, 10)),
      cards: [
        {
          id: 'C880001',
          cardNo: 'MS880001',
          type: 'stored_value',
          templateName: '储值VIP卡 · 充1000送200',
          balance: 1087,
          totalRecharged: 1000,
          totalBonus: 200,
          discount: 0.88,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 680),
          issuedAt: toLocalDateTime(daysAgoDate(45, 14, 10)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1002',
      name: '林诗雅',
      phone: '13951882919',
      gender: '女',
      birthday: '1995-08-24',
      preferredBarber: '小雅',
      hairNotes: '细软发质，染冷茶棕色系，注重发尾护理',
      notes: '对头皮护理比较满意',
      createdAt: toLocalDateTime(daysAgoDate(62, 16, 30)),
      cards: [
        {
          id: 'C880002',
          cardNo: 'MS880002',
          type: 'stored_value',
          templateName: '储值尊享卡 · 充500送80',
          balance: 72, // 余额低于 ¥100 触发余额预警
          totalRecharged: 500,
          totalBonus: 80,
          discount: 0.9,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 620),
          issuedAt: toLocalDateTime(daysAgoDate(62, 16, 30)),
          closedAt: null,
          closedReason: '',
        },
        {
          id: 'C880003',
          cardNo: 'MS880003',
          type: 'visit_card',
          templateName: '水疗护理 5次卡',
          balance: 0,
          totalRecharged: 0,
          totalBonus: 0,
          discount: 1.0,
          totalVisits: 5,
          remainingVisits: 2,
          visitUnitLabel: '头发护理',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 260),
          issuedAt: toLocalDateTime(daysAgoDate(30, 15, 12)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1003',
      name: '王志强',
      phone: '18621775508',
      gender: '男',
      birthday: '1991-03-09',
      preferredBarber: '阿杰',
      hairNotes: '标准商务短发，后颈推高',
      notes: '公司就在楼上，经常午休过来剪发',
      createdAt: toLocalDateTime(daysAgoDate(25, 12, 40)),
      cards: [
        {
          id: 'C880004',
          cardNo: 'MS880004',
          type: 'visit_card',
          templateName: '精剪洗吹 10次卡',
          balance: 0,
          totalRecharged: 0,
          totalBonus: 0,
          discount: 1.0,
          totalVisits: 10,
          remainingVisits: 1, // 余次 ≤ 2 触发提醒
          visitUnitLabel: '精剪洗吹',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 12), // 即将到期提醒
          issuedAt: toLocalDateTime(daysAgoDate(25, 12, 40)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1004',
      name: '周婉婷',
      phone: '15088296611',
      gender: '女',
      birthday: `${new Date().getFullYear()}-${pad2(new Date().getMonth() + 1)}-26`,
      preferredBarber: 'Kevin老师',
      hairNotes: '锁骨发，平时喜欢自然大卷',
      notes: '喜欢安静一点的洗发位置',
      createdAt: toLocalDateTime(daysAgoDate(18, 17, 5)),
      cards: [
        {
          id: 'C880005',
          cardNo: 'MS880005',
          type: 'discount_card',
          templateName: '尊享金卡 · 8.8折',
          balance: 99,
          totalRecharged: 99,
          totalBonus: 0,
          discount: 0.88,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 700),
          issuedAt: toLocalDateTime(daysAgoDate(18, 17, 5)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1005',
      name: '刘明远',
      phone: '13371908822',
      gender: '男',
      birthday: '1986-11-15',
      preferredBarber: 'Leo店长',
      hairNotes: '经典油头造型，发油轻抹',
      notes: '办了黑金储值卡，偶尔带朋友一起来',
      createdAt: toLocalDateTime(daysAgoDate(12, 19, 20)),
      cards: [
        {
          id: 'C880006',
          cardNo: 'MS880006',
          type: 'stored_value',
          templateName: '储值黑金卡 · 充2000送500',
          balance: 2193,
          totalRecharged: 2000,
          totalBonus: 500,
          discount: 0.85,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 1060),
          issuedAt: toLocalDateTime(daysAgoDate(12, 19, 20)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1006',
      name: '赵子轩',
      phone: '17721063399',
      gender: '男',
      birthday: '1998-06-02',
      preferredBarber: '阿杰',
      hairNotes: '纹理烫，刘海微碎',
      notes: '卡片前两天弄丢了，已临时挂失',
      createdAt: toLocalDateTime(daysAgoDate(8, 15, 45)),
      cards: [
        {
          id: 'C880007',
          cardNo: 'MS880007',
          type: 'stored_value',
          templateName: '储值体验卡 · 充300送30',
          balance: 228,
          totalRecharged: 300,
          totalBonus: 30,
          discount: 0.95,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'lost',
          pin: '',
          expiresAt: addDays(todayStr, 520),
          issuedAt: toLocalDateTime(daysAgoDate(8, 15, 45)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1007',
      name: '孙晓梅',
      phone: '15800774412',
      gender: '女',
      birthday: '1993-04-19',
      preferredBarber: '小雅',
      hairNotes: '中长发柔顺护理，不剪太短',
      notes: '常做洗吹造型',
      createdAt: toLocalDateTime(daysAgoDate(5, 11, 15)),
      cards: [
        {
          id: 'C880008',
          cardNo: 'MS880008',
          type: 'visit_card',
          templateName: '洗吹造型 10次卡',
          balance: 0,
          totalRecharged: 0,
          totalBonus: 0,
          discount: 1.0,
          totalVisits: 10,
          remainingVisits: 6,
          visitUnitLabel: '洗吹造型',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 350),
          issuedAt: toLocalDateTime(daysAgoDate(5, 11, 15)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
  ];

  const transactions = [
    // 6 days ago
    makeTx({
      date: toLocalDateStr(daysAgoDate(6)),
      timeStr: '10:40',
      member: members[0],
      card: members[0].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 51.04,
      balanceAfter: 1148,
      discountApplied: 0.88,
      originalAmount: 58,
      items: [{ name: '精剪洗吹', price: 58, qty: 1 }],
      barber: 'Tony总监',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(6)),
      timeStr: '14:15',
      member: null,
      card: null,
      type: 'walk_in',
      paymentMethod: '微信支付',
      amount: 68,
      items: [{ name: '男士精修', price: 68, qty: 1 }],
      barber: '阿杰',
    }),
    // 5 days ago
    makeTx({
      date: toLocalDateStr(daysAgoDate(5)),
      timeStr: '11:15',
      member: members[6],
      card: members[6].cards[0],
      type: 'issue',
      paymentMethod: '支付宝',
      amount: 260,
      visitsDelta: 10,
      visitsAfter: 10,
      items: [{ name: '洗吹造型 10次卡', price: 260, qty: 1 }],
      barber: '小雅',
      remark: '新客办次卡',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(5)),
      timeStr: '16:50',
      member: members[1],
      card: members[1].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 295.2,
      balanceAfter: 147,
      discountApplied: 0.9,
      originalAmount: 328,
      items: [{ name: '时尚染发', price: 328, qty: 1 }],
      barber: '小雅',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(5)),
      timeStr: '18:30',
      member: null,
      card: null,
      type: 'walk_in',
      paymentMethod: '微信支付',
      amount: 58,
      items: [{ name: '精剪洗吹', price: 58, qty: 1 }],
      barber: 'Kevin老师',
    }),
    // 4 days ago
    makeTx({
      date: toLocalDateStr(daysAgoDate(4)),
      timeStr: '13:20',
      member: members[5],
      card: members[5].cards[0],
      type: 'issue',
      paymentMethod: '微信支付',
      amount: 300,
      bonusAmount: 30,
      balanceAfter: 330,
      discountApplied: 0.95,
      items: [{ name: '储值体验卡 · 充300送30', price: 300, qty: 1 }],
      barber: '阿杰',
      remark: '新客开卡',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(4)),
      timeStr: '15:05',
      member: members[6],
      card: members[6].cards[0],
      type: 'consume',
      paymentMethod: '卡扣次',
      amount: 0,
      visitsDelta: -1,
      visitsAfter: 9,
      items: [{ name: '洗吹造型', price: 38, qty: 1 }],
      barber: '小雅',
    }),
    // 3 days ago
    makeTx({
      date: toLocalDateStr(daysAgoDate(3)),
      timeStr: '12:10',
      member: members[2],
      card: members[2].cards[0],
      type: 'consume',
      paymentMethod: '卡扣次',
      amount: 0,
      visitsDelta: -1,
      visitsAfter: 2,
      items: [{ name: '精剪洗吹', price: 58, qty: 1 }],
      barber: '阿杰',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(3)),
      timeStr: '17:40',
      member: members[0],
      card: members[0].cards[0],
      type: 'recharge',
      paymentMethod: '银行卡',
      amount: 1000,
      bonusAmount: 200,
      balanceAfter: 1687,
      discountApplied: 0.88,
      items: [{ name: '储值卡充值（实充1000送200）', price: 1000, qty: 1 }],
      barber: 'Tony总监',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(3)),
      timeStr: '19:00',
      member: null,
      card: null,
      type: 'walk_in',
      paymentMethod: '支付宝',
      amount: 128,
      items: [{ name: '总监精剪', price: 128, qty: 1 }],
      barber: 'Tony总监',
    }),
    // 2 days ago
    makeTx({
      date: toLocalDateStr(daysAgoDate(2)),
      timeStr: '11:30',
      member: members[4],
      card: members[4].cards[0],
      type: 'recharge',
      paymentMethod: '微信支付',
      amount: 1000,
      bonusAmount: 200,
      balanceAfter: 2400,
      discountApplied: 0.85,
      items: [{ name: '储值卡充值（实充1000送200）', price: 1000, qty: 1 }],
      barber: 'Leo店长',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(2)),
      timeStr: '15:25',
      member: members[6],
      card: members[6].cards[0],
      type: 'consume',
      paymentMethod: '卡扣次',
      amount: 0,
      visitsDelta: -1,
      visitsAfter: 8,
      items: [{ name: '洗吹造型', price: 38, qty: 1 }],
      barber: '小雅',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(2)),
      timeStr: '18:15',
      member: members[3],
      card: members[3].cards[0],
      type: 'consume',
      paymentMethod: '微信支付',
      amount: 114.4,
      balanceAfter: 99,
      discountApplied: 0.88,
      originalAmount: 130,
      items: [{ name: '洗吹造型', price: 38, qty: 1 }, { name: '精剪洗吹', price: 58, qty: 1 }, { name: '造型加项', price: 34, qty: 1 }],
      barber: 'Kevin老师',
      remark: '8.8折会员现付',
    }),
    // Yesterday
    makeTx({
      date: toLocalDateStr(daysAgoDate(1)),
      timeStr: '10:50',
      member: members[2],
      card: members[2].cards[0],
      type: 'consume',
      paymentMethod: '卡扣次',
      amount: 0,
      visitsDelta: -1,
      visitsAfter: 1,
      items: [{ name: '精剪洗吹', price: 58, qty: 1 }],
      barber: '阿杰',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(1)),
      timeStr: '14:40',
      member: members[6],
      card: members[6].cards[0],
      type: 'consume',
      paymentMethod: '卡扣次',
      amount: 0,
      visitsDelta: -1,
      visitsAfter: 7,
      items: [{ name: '洗吹造型', price: 38, qty: 1 }],
      barber: '小雅',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(1)),
      timeStr: '16:20',
      member: members[4],
      card: members[4].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 207,
      balanceAfter: 2193,
      discountApplied: 0.85,
      originalAmount: 244,
      items: [{ name: '总监精剪', price: 128, qty: 1 }, { name: '洗吹造型', price: 38, qty: 1 }, { name: '造型护理差价', price: 78, qty: 1 }],
      barber: 'Leo店长',
    }),
    makeTx({
      date: toLocalDateStr(daysAgoDate(1)),
      timeStr: '19:10',
      member: members[0],
      card: members[0].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 600,
      balanceAfter: 1087,
      discountApplied: 0.88,
      originalAmount: 682,
      items: [{ name: '数码烫发', price: 398, qty: 1 }, { name: '时尚染发', price: 284, qty: 1 }],
      barber: 'Tony总监',
    }),
    // Today (2026-12-17)
    makeTx({
      date: todayStr,
      timeStr: '10:15',
      member: members[1],
      card: members[1].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 75,
      balanceAfter: 72,
      discountApplied: 0.9,
      originalAmount: 83,
      items: [{ name: '精剪洗吹', price: 58, qty: 1 }, { name: '刘海修剪', price: 25, qty: 1 }],
      barber: '小雅',
    }),
    makeTx({
      date: todayStr,
      timeStr: '11:05',
      member: members[6],
      card: members[6].cards[0],
      type: 'consume',
      paymentMethod: '卡扣次',
      amount: 0,
      visitsDelta: -1,
      visitsAfter: 6,
      items: [{ name: '洗吹造型', price: 38, qty: 1 }],
      barber: '小雅',
    }),
    makeTx({
      date: todayStr,
      timeStr: '13:35',
      member: null,
      card: null,
      type: 'walk_in',
      paymentMethod: '微信支付',
      amount: 396,
      items: [{ name: '数码烫发', price: 398, qty: 1 }],
      barber: 'Kevin老师',
      remark: '散客烫发抹零2元',
    }),
    makeTx({
      date: todayStr,
      timeStr: '15:10',
      member: null,
      card: null,
      type: 'walk_in',
      paymentMethod: '现金',
      amount: 128,
      items: [{ name: '总监精剪', price: 128, qty: 1 }],
      barber: 'Tony总监',
    }),
    makeTx({
      date: todayStr,
      timeStr: '16:05',
      member: members[3],
      card: members[3].cards[0],
      type: 'recharge',
      paymentMethod: '支付宝',
      amount: 500,
      bonusAmount: 80,
      balanceAfter: 679,
      discountApplied: 0.88,
      items: [{ name: '储值充值（实充500送80）', price: 500, qty: 1 }],
      barber: 'Kevin老师',
      remark: '金卡客户升级储值',
    }),
  ];

  // Keep member M1004's card balance synced with today's recharge (99 + 500 + 80 = 679)
  // Actually let's keep it realistic: M1004 just recharged 500+80 -> 679!
  members[3].cards[0].balance = 679;
  members[3].cards[0].totalRecharged = 599;

  base.members = members;
  base.transactions = transactions.reverse(); // newest first
  base.counters = {
    memberSeq: 1007,
    cardSeq: 880008,
    txSeq,
  };
  return base;
}

export function loadDatabase() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedDatabase();
    saveDatabase(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.transactions)) {
      throw new Error('Database schema invalid');
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    saveDatabase(seed);
    return seed;
  }
}

export function saveDatabase(db) {
  ensureAuthConfig(db);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  db.updatedAt = toLocalDateTime();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}
