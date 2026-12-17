const DEMO_DB_KEY = 'aomu_salon_demo_db_v1';
const DEMO_PWD_KEY = 'aomu_salon_demo_pwd_v1';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function toLocalDateStr(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function toLocalDateTime(d = new Date()) {
  return `${toLocalDateStr(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function daysAgoDate(daysAgo, hour = 11, minute = 20) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function addDays(dateStr, days) {
  if (!dateStr || !days) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + Number(days));
  return toLocalDateStr(d);
}

function createSeedData() {
  const todayStr = toLocalDateStr();
  const members = [
    {
      id: 'M1001',
      name: '陈嘉豪',
      phone: '13812346688',
      gender: '男',
      birthday: '1990-12-20',
      preferredBarber: 'Tony总监',
      hairNotes: '两侧铲短，顶部保留 5cm，自然纹理',
      notes: '常做烫染护理，习惯提前微信预约',
      createdAt: toLocalDateTime(daysAgoDate(45, 14, 20)),
      cards: [
        {
          id: 'C880001',
          cardNo: 'MS880001',
          type: 'stored_value',
          templateName: '储值尊享卡 · 充1000送200',
          balance: 1087,
          totalRecharged: 1000,
          totalBonus: 200,
          discount: 0.88,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 620),
          issuedAt: toLocalDateTime(daysAgoDate(45, 14, 20)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1002',
      name: '林诗雅',
      phone: '13951782299',
      gender: '女',
      birthday: '1995-05-18',
      preferredBarber: '小雅',
      hairNotes: '法式慵懒卷，偏冷茶棕色',
      notes: '头皮偏敏感，推荐温和无氨染膏',
      createdAt: toLocalDateTime(daysAgoDate(62, 16, 30)),
      cards: [
        {
          id: 'C880002',
          cardNo: 'MS880002',
          type: 'stored_value',
          templateName: '储值体验卡 · 充300送30',
          balance: 72,
          totalRecharged: 300,
          totalBonus: 30,
          discount: 0.9,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 500),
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
          remainingVisits: 1,
          visitUnitLabel: '精剪洗吹',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 12),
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
      name: '刘浩然',
      phone: '13766881235',
      gender: '男',
      birthday: '1988-09-14',
      preferredBarber: 'Leo店长',
      hairNotes: '侧背油头，发质偏硬',
      notes: 'VIP老客，结账需报消费密码',
      createdAt: toLocalDateTime(daysAgoDate(110, 10, 15)),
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
          pin: '8888',
          expiresAt: addDays(todayStr, 880),
          issuedAt: toLocalDateTime(daysAgoDate(110, 10, 15)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1006',
      name: '赵美玲',
      phone: '13381907742',
      gender: '女',
      birthday: '1993-11-02',
      preferredBarber: '阿杰',
      hairNotes: '齐肩中长发，修剪发尾即可',
      notes: '新办卡顾客，偶尔挂失卡已解挂',
      createdAt: toLocalDateTime(daysAgoDate(12, 15, 10)),
      cards: [
        {
          id: 'C880007',
          cardNo: 'MS880007',
          type: 'stored_value',
          templateName: '储值体验卡 · 充300送30',
          balance: 330,
          totalRecharged: 300,
          totalBonus: 30,
          discount: 0.95,
          totalVisits: null,
          remainingVisits: null,
          visitUnitLabel: '',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 710),
          issuedAt: toLocalDateTime(daysAgoDate(12, 15, 10)),
          closedAt: null,
          closedReason: '',
        },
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
          remainingVisits: 10,
          visitUnitLabel: '洗吹造型',
          status: 'lost',
          pin: '',
          expiresAt: addDays(todayStr, 290),
          issuedAt: toLocalDateTime(daysAgoDate(5, 11, 15)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
    {
      id: 'M1007',
      name: '孙明辉',
      phone: '15800453319',
      gender: '男',
      birthday: '1996-07-22',
      preferredBarber: '小雅',
      hairNotes: '韩系碎盖，只洗吹造型',
      notes: '次卡使用频率高',
      createdAt: toLocalDateTime(daysAgoDate(16, 11, 0)),
      cards: [
        {
          id: 'C880009',
          cardNo: 'MS880009',
          type: 'visit_card',
          templateName: '洗吹造型 10次卡',
          balance: 0,
          totalRecharged: 0,
          totalBonus: 0,
          discount: 1.0,
          totalVisits: 10,
          remainingVisits: 7,
          visitUnitLabel: '洗吹造型',
          status: 'active',
          pin: '',
          expiresAt: addDays(todayStr, 345),
          issuedAt: toLocalDateTime(daysAgoDate(16, 11, 0)),
          closedAt: null,
          closedReason: '',
        },
      ],
    },
  ];

  const mkTx = (seq, dayOffset, timeStr, data) => {
    const d = daysAgoDate(dayOffset, 0, 0);
    const dateStr = toLocalDateStr(d);
    const txNo = `MS${dateStr.replaceAll('-', '')}${String(seq).padStart(4, '0')}`;
    return {
      id: `TX${dateStr.replaceAll('-', '')}${String(seq).padStart(4, '0')}`,
      txNo,
      dateStr,
      createdAt: `${dateStr} ${timeStr}:00`,
      memberId: data.member?.id || null,
      memberName: data.member?.name || '散客',
      memberPhone: data.member?.phone || '',
      cardId: data.card?.id || null,
      cardNo: data.card?.cardNo || '',
      cardType: data.card?.type || 'walk_in',
      type: data.type,
      paymentMethod: data.paymentMethod,
      amount: roundMoney(data.amount || 0),
      bonusAmount: roundMoney(data.bonusAmount || 0),
      cardDeductAmount: roundMoney(data.cardDeductAmount || 0),
      visitsDelta: data.visitsDelta || 0,
      balanceAfter: data.balanceAfter ?? null,
      visitsAfter: data.visitsAfter ?? null,
      discountApplied: data.discountApplied ?? 1,
      originalAmount: roundMoney(data.originalAmount ?? data.amount ?? data.cardDeductAmount ?? 0),
      items: data.items || [],
      barber: data.barber || '',
      operator: '前台收银',
      remark: data.remark || '',
    };
  };

  const transactions = [
    mkTx(1, 0, '16:05', {
      member: members[3],
      card: members[3].cards[0],
      type: 'recharge',
      paymentMethod: '支付宝',
      amount: 500,
      bonusAmount: 80,
      balanceAfter: 99,
      discountApplied: 0.88,
      items: [{ name: '金卡储值充值（实充500送80）', price: 500, qty: 1 }],
      barber: 'Kevin老师',
    }),
    mkTx(2, 0, '15:10', {
      member: null,
      card: null,
      type: 'walk_in',
      paymentMethod: '现金',
      amount: 128,
      items: [{ name: '总监精剪', price: 128, qty: 1 }],
      barber: 'Tony总监',
    }),
    mkTx(3, 0, '12:30', {
      member: members[0],
      card: members[0].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 75,
      balanceAfter: 1087,
      discountApplied: 0.88,
      originalAmount: 85,
      items: [{ name: '精剪洗吹', price: 58, qty: 1 }, { name: '造型加项', price: 27, qty: 1 }],
      barber: 'Tony总监',
    }),
    mkTx(4, 0, '10:15', {
      member: members[1],
      card: members[1].cards[0],
      type: 'consume',
      paymentMethod: '微信支付',
      amount: 396,
      cardDeductAmount: 0,
      balanceAfter: 72,
      discountApplied: 0.9,
      originalAmount: 440,
      items: [{ name: '数码烫发', price: 398, qty: 1 }, { name: '洗吹造型', price: 42, qty: 1 }],
      barber: '小雅',
      remark: '余额不足部分微信补付',
    }),
    mkTx(1, 1, '19:10', {
      member: members[0],
      card: members[0].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 600,
      balanceAfter: 1162,
      discountApplied: 0.88,
      originalAmount: 682,
      items: [{ name: '数码烫发', price: 398, qty: 1 }, { name: '时尚染发', price: 284, qty: 1 }],
      barber: 'Tony总监',
    }),
    mkTx(2, 1, '16:20', {
      member: members[4],
      card: members[4].cards[0],
      type: 'consume',
      paymentMethod: '卡扣余额',
      amount: 0,
      cardDeductAmount: 207,
      balanceAfter: 2193,
      discountApplied: 0.85,
      originalAmount: 244,
      items: [{ name: '总监精剪', price: 128, qty: 1 }, { name: '洗吹造型', price: 38, qty: 1 }],
      barber: 'Leo店长',
    }),
    mkTx(1, 2, '18:15', {
      member: members[3],
      card: members[3].cards[0],
      type: 'consume',
      paymentMethod: '微信支付',
      amount: 114.4,
      balanceAfter: 99,
      discountApplied: 0.88,
      originalAmount: 130,
      items: [{ name: '洗吹造型', price: 38, qty: 1 }, { name: '精剪洗吹', price: 58, qty: 1 }],
      barber: 'Kevin老师',
    }),
    mkTx(1, 3, '17:40', {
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
    mkTx(2, 3, '12:10', {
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
    mkTx(1, 4, '13:20', {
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
    }),
    mkTx(1, 5, '11:15', {
      member: members[6],
      card: members[6].cards[0],
      type: 'issue',
      paymentMethod: '支付宝',
      amount: 260,
      visitsDelta: 10,
      visitsAfter: 10,
      items: [{ name: '洗吹造型 10次卡', price: 260, qty: 1 }],
      barber: '小雅',
    }),
    mkTx(1, 6, '14:15', {
      member: null,
      card: null,
      type: 'walk_in',
      paymentMethod: '微信支付',
      amount: 68,
      items: [{ name: '男士精修', price: 68, qty: 1 }],
      barber: '阿杰',
    }),
  ];

  return {
    schemaVersion: 1,
    updatedAt: toLocalDateTime(),
    store: {
      name: '青木造型',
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
        tag: '超值热销',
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
        tag: '尊贵权益',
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
    members,
    transactions,
    counters: { memberSeq: 1007, cardSeq: 880009, txSeq: 10 },
  };
}

function loadDemoDb() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.members) && parsed.store) return parsed;
    }
  } catch {
    // ignore
  }
  const seed = createSeedData();
  saveDemoDb(seed);
  return seed;
}

function saveDemoDb(db) {
  db.updatedAt = toLocalDateTime();
  try {
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore
  }
}

function getDemoAuth() {
  try {
    const raw = localStorage.getItem(DEMO_PWD_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { password: '123456', isDefaultPassword: true };
}

function saveDemoAuth(auth) {
  try {
    localStorage.setItem(DEMO_PWD_KEY, JSON.stringify(auth));
  } catch {
    // ignore
  }
}

function nextTx(db) {
  db.counters.txSeq = (db.counters.txSeq || 0) + 1;
  const dateStr = toLocalDateStr();
  return {
    id: `TX${dateStr.replaceAll('-', '')}${String(db.counters.txSeq).padStart(4, '0')}`,
    txNo: `MS${dateStr.replaceAll('-', '')}${String(db.counters.txSeq).padStart(4, '0')}`,
    dateStr,
    createdAt: toLocalDateTime(),
  };
}

function cashDelta(tx) {
  if (!tx || tx.type === 'refund') return 0;
  return roundMoney(tx.amount || 0);
}

function buildDashboard(db) {
  const today = toLocalDateStr();
  let todayRevenue = 0;
  let todayCardSpend = 0;
  let todayConsumeCount = 0;
  let todayNewCards = 0;
  let todayRechargeCount = 0;
  let todayRefundAmount = 0;
  const paymentTotals = { '微信支付': 0, '支付宝': 0, '现金': 0, '银行卡': 0 };

  for (const tx of db.transactions) {
    if (tx.dateStr !== today) continue;
    const cd = cashDelta(tx);
    todayRevenue = roundMoney(todayRevenue + cd);
    if (tx.cardDeductAmount) todayCardSpend = roundMoney(todayCardSpend + roundMoney(tx.cardDeductAmount));
    if (tx.type === 'consume' || tx.type === 'walk_in') todayConsumeCount += 1;
    if (tx.type === 'issue') todayNewCards += 1;
    if (tx.type === 'recharge' || tx.type === 'visit_topup') todayRechargeCount += 1;
    if (tx.type === 'refund') todayRefundAmount = roundMoney(todayRefundAmount + Math.abs(roundMoney(tx.amount)));
    if (Object.prototype.hasOwnProperty.call(paymentTotals, tx.paymentMethod) && cd > 0) {
      paymentTotals[tx.paymentMethod] = roundMoney(paymentTotals[tx.paymentMethod] + cd);
    }
  }

  const last7Days = [];
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = toLocalDateStr(d);
    const dayTxs = db.transactions.filter((t) => t.dateStr === dateStr);
    let revenue = 0;
    let cardSpend = 0;
    let consumeCount = 0;
    let rechargeCount = 0;
    for (const tx of dayTxs) {
      revenue = roundMoney(revenue + cashDelta(tx));
      cardSpend = roundMoney(cardSpend + roundMoney(tx.cardDeductAmount || 0));
      if (tx.type === 'consume' || tx.type === 'walk_in') consumeCount += 1;
      if (tx.type === 'issue' || tx.type === 'recharge' || tx.type === 'visit_topup') rechargeCount += 1;
    }
    last7Days.push({
      date: dateStr,
      label: `${d.getMonth() + 1}/${d.getDate()} ${weekdays[d.getDay()]}`,
      shortLabel: `${d.getMonth() + 1}/${d.getDate()}`,
      revenue,
      cardSpend,
      consumeCount,
      rechargeCount,
    });
  }

  let activeCardsCount = 0;
  let totalStoredBalance = 0;
  let totalRemainingVisits = 0;
  const alerts = [];
  const now = new Date();
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
  const in30 = addDays(today, 30);

  for (const m of db.members) {
    if (m.birthday && m.birthday.slice(5, 7) === currentMonth) {
      alerts.push({
        id: `bday-${m.id}`,
        level: 'info',
        kind: 'birthday',
        title: `${m.name} 本月生日`,
        detail: `手机 ${m.phone} · 可发送生日祝福与到店礼遇`,
        memberId: m.id,
      });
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
          const limit = (c.totalVisits || 10) <= 5 ? 1 : 2;
          if (c.remainingVisits !== null && c.remainingVisits <= limit) {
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
        if (c.expiresAt && c.expiresAt >= today && c.expiresAt <= in30) {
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
    paymentBreakdown: Object.entries(paymentTotals).map(([method, amount]) => ({ method, amount })),
    last7Days,
    alerts: alerts.slice(0, 8),
    recentTransactions: db.transactions.slice(0, 8),
  };
}

function buildTransactions(db, queryString = '') {
  const qs = new URLSearchParams(queryString.replace(/^\?/, ''));
  const startDate = qs.get('startDate') || '';
  const endDate = qs.get('endDate') || '';
  const type = qs.get('type') || '';
  const paymentMethod = qs.get('paymentMethod') || '';
  const keyword = (qs.get('keyword') || '').trim().toLowerCase();

  const filtered = db.transactions.filter((tx) => {
    if (startDate && tx.dateStr < startDate) return false;
    if (endDate && tx.dateStr > endDate) return false;
    if (type && tx.type !== type) return false;
    if (paymentMethod && tx.paymentMethod !== paymentMethod) return false;
    if (keyword) {
      const hay = [tx.txNo, tx.memberName, tx.memberPhone, tx.cardNo, tx.barber, tx.remark, ...(tx.items || []).map((i) => i.name)]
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
  const byPayment = { '微信支付': 0, '支付宝': 0, '现金': 0, '银行卡': 0 };

  for (const tx of filtered) {
    const cd = cashDelta(tx);
    totalCashIncome = roundMoney(totalCashIncome + cd);
    if (tx.cardDeductAmount) totalCardSpend = roundMoney(totalCardSpend + roundMoney(tx.cardDeductAmount));
    if (tx.type === 'refund') totalRefund = roundMoney(totalRefund + Math.abs(roundMoney(tx.amount)));
    if (tx.type === 'consume' || tx.type === 'walk_in') consumeCount += 1;
    if (tx.type === 'recharge' || tx.type === 'visit_topup') rechargeCount += 1;
    if (tx.type === 'issue') newCardCount += 1;
    if (Object.prototype.hasOwnProperty.call(byPayment, tx.paymentMethod) && cd > 0) {
      byPayment[tx.paymentMethod] = roundMoney(byPayment[tx.paymentMethod] + cd);
    }
  }

  return {
    transactions: filtered,
    summary: { count: filtered.length, totalCashIncome, totalCardSpend, totalRefund, consumeCount, rechargeCount, newCardCount, byPayment },
  };
}

export function handleStaticDemoRequest(path, method = 'GET', body = null, token = '') {
  const [pathname, query = ''] = path.split('?');
  const db = loadDemoDb();
  const auth = getDemoAuth();

  if (pathname === '/api/auth/status' && method === 'GET') {
    return {
      storeName: db.store?.name || '青木造型',
      isDefaultPassword: Boolean(auth.isDefaultPassword),
      lanUrls: [],
      localUrl: window.location.origin + window.location.pathname,
    };
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const pwd = String(body?.password || '');
    if (!pwd || pwd !== auth.password) {
      const err = new Error('管理员密码错误，请重新输入');
      err.status = 401;
      throw err;
    }
    return {
      token: `demo_${Date.now()}`,
      username: '管理员',
      isDefaultPassword: Boolean(auth.isDefaultPassword),
      lanUrls: [],
      localUrl: window.location.origin + window.location.pathname,
    };
  }

  if (!token) {
    const err = new Error('登录已过期或未登录，请输入管理员密码进入');
    err.status = 401;
    throw err;
  }

  if (pathname === '/api/auth/session' && method === 'GET') {
    return {
      authenticated: true,
      username: '管理员',
      isDefaultPassword: Boolean(auth.isDefaultPassword),
      lanUrls: [],
      localUrl: window.location.origin + window.location.pathname,
    };
  }
  if (pathname === '/api/auth/logout' && method === 'POST') return { message: '已安全退出登录' };
  if (pathname === '/api/auth/change-password' && method === 'POST') {
    if (body.oldPassword !== auth.password) throw new Error('当前原密码不正确');
    if (!body.newPassword || body.newPassword.length < 4 || body.newPassword.length > 32) throw new Error('新密码长度须在 4–32 位之间');
    if (body.confirmPassword !== undefined && body.newPassword !== body.confirmPassword) throw new Error('两次输入的新密码不一致');
    saveDemoAuth({ password: body.newPassword, isDefaultPassword: false });
    return { message: '管理员密码已更新', isDefaultPassword: false };
  }

  if (pathname === '/api/state' && method === 'GET') return db;
  if (pathname === '/api/dashboard' && method === 'GET') return buildDashboard(db);
  if (pathname === '/api/transactions' && method === 'GET') return buildTransactions(db, query);

  if (pathname === '/api/members' && method === 'POST') {
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    if (!name) throw new Error('请填写顾客姓名');
    if (!phone) throw new Error('请填写顾客手机号');
    db.counters.memberSeq = (db.counters.memberSeq || 1000) + 1;
    const member = {
      id: `M${db.counters.memberSeq}`,
      name,
      phone,
      gender: body.gender || '男',
      birthday: body.birthday || '',
      preferredBarber: body.preferredBarber || '',
      hairNotes: String(body.hairNotes || '').trim(),
      notes: String(body.notes || '').trim(),
      createdAt: toLocalDateTime(),
      cards: [],
    };
    db.members.unshift(member);
    let card = null;
    let transaction = null;
    if (body.card) {
      const c = body.card;
      db.counters.cardSeq = (db.counters.cardSeq || 880000) + 1;
      const tpl = db.cardTemplates.find((t) => t.id === c.templateId);
      const type = c.type || tpl?.type || 'stored_value';
      const pay = roundMoney(c.payAmount ?? tpl?.price ?? 0);
      const bonus = type === 'stored_value' ? roundMoney(c.bonusAmount ?? tpl?.bonus ?? 0) : 0;
      card = {
        id: `C${db.counters.cardSeq}`,
        cardNo: String(c.cardNo || `MS${db.counters.cardSeq}`).trim(),
        type,
        templateName: String(c.templateName || tpl?.name || '自定义会员卡').trim(),
        balance: type === 'visit_card' ? 0 : roundMoney(pay + bonus),
        totalRecharged: type === 'visit_card' ? 0 : pay,
        totalBonus: bonus,
        discount: Math.min(1, Math.max(0.1, Number(c.discount ?? tpl?.discount ?? 1))),
        totalVisits: type === 'visit_card' ? Math.max(1, Number(c.visitCount ?? tpl?.visitCount ?? 10)) : null,
        remainingVisits: type === 'visit_card' ? Math.max(1, Number(c.visitCount ?? tpl?.visitCount ?? 10)) : null,
        visitUnitLabel: type === 'visit_card' ? String(c.visitUnitLabel ?? tpl?.visitUnitLabel ?? '精剪洗吹') : '',
        status: 'active',
        pin: String(c.pin || '').trim(),
        expiresAt: addDays(toLocalDateStr(), Number(c.durationDays ?? tpl?.durationDays ?? 730)),
        issuedAt: toLocalDateTime(),
        closedAt: null,
        closedReason: '',
      };
      member.cards.push(card);
      if (c.recordPayment !== false) {
        transaction = {
          ...nextTx(db),
          memberId: member.id,
          memberName: member.name,
          memberPhone: member.phone,
          cardId: card.id,
          cardNo: card.cardNo,
          cardType: card.type,
          type: 'issue',
          paymentMethod: c.paymentMethod || '微信支付',
          amount: pay,
          bonusAmount: bonus,
          cardDeductAmount: 0,
          visitsDelta: card.totalVisits || 0,
          balanceAfter: card.type !== 'visit_card' ? card.balance : null,
          visitsAfter: card.remainingVisits,
          discountApplied: card.discount,
          originalAmount: pay,
          items: [{ name: card.templateName, price: pay, qty: 1 }],
          barber: c.barber || member.preferredBarber || '',
          operator: db.store.operator || '前台收银',
          remark: String(c.remark || '').trim(),
        };
        db.transactions.unshift(transaction);
      }
    }
    saveDemoDb(db);
    return { member, card, transaction };
  }

  const memMatch = pathname.match(/^\/api\/members\/([^/]+)$/);
  if (memMatch && method === 'PATCH') {
    const m = db.members.find((x) => x.id === memMatch[1]);
    if (!m) throw new Error('未找到该会员');
    Object.assign(m, {
      name: String(body.name ?? m.name).trim() || m.name,
      phone: String(body.phone ?? m.phone).trim() || m.phone,
      gender: body.gender ?? m.gender,
      birthday: body.birthday ?? m.birthday,
      preferredBarber: body.preferredBarber ?? m.preferredBarber,
      hairNotes: body.hairNotes ?? m.hairNotes,
      notes: body.notes ?? m.notes,
    });
    saveDemoDb(db);
    return { member: m };
  }

  const extraMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards$/);
  if (extraMatch && method === 'POST') {
    const m = db.members.find((x) => x.id === extraMatch[1]);
    if (!m) throw new Error('未找到该会员');
    const tpl = db.cardTemplates.find((t) => t.id === body.templateId);
    const type = body.type || tpl?.type || 'stored_value';
    const pay = roundMoney(body.payAmount ?? tpl?.price ?? 0);
    const bonus = type === 'stored_value' ? roundMoney(body.bonusAmount ?? tpl?.bonus ?? 0) : 0;
    db.counters.cardSeq = (db.counters.cardSeq || 880000) + 1;
    const card = {
      id: `C${db.counters.cardSeq}`,
      cardNo: String(body.cardNo || `MS${db.counters.cardSeq}`).trim(),
      type,
      templateName: String(body.templateName || tpl?.name || '自定义会员卡').trim(),
      balance: type === 'visit_card' ? 0 : roundMoney(pay + bonus),
      totalRecharged: type === 'visit_card' ? 0 : pay,
      totalBonus: bonus,
      discount: Math.min(1, Math.max(0.1, Number(body.discount ?? tpl?.discount ?? 1))),
      totalVisits: type === 'visit_card' ? Math.max(1, Number(body.visitCount ?? tpl?.visitCount ?? 10)) : null,
      remainingVisits: type === 'visit_card' ? Math.max(1, Number(body.visitCount ?? tpl?.visitCount ?? 10)) : null,
      visitUnitLabel: type === 'visit_card' ? String(body.visitUnitLabel ?? tpl?.visitUnitLabel ?? '精剪洗吹') : '',
      status: 'active',
      pin: String(body.pin || '').trim(),
      expiresAt: addDays(toLocalDateStr(), Number(body.durationDays ?? tpl?.durationDays ?? 730)),
      issuedAt: toLocalDateTime(),
      closedAt: null,
      closedReason: '',
    };
    m.cards.push(card);
    const transaction = {
      ...nextTx(db),
      memberId: m.id,
      memberName: m.name,
      memberPhone: m.phone,
      cardId: card.id,
      cardNo: card.cardNo,
      cardType: card.type,
      type: 'issue',
      paymentMethod: body.paymentMethod || '微信支付',
      amount: pay,
      bonusAmount: bonus,
      cardDeductAmount: 0,
      visitsDelta: card.totalVisits || 0,
      balanceAfter: card.type !== 'visit_card' ? card.balance : null,
      visitsAfter: card.remainingVisits,
      discountApplied: card.discount,
      originalAmount: pay,
      items: [{ name: card.templateName, price: pay, qty: 1 }],
      barber: body.barber || m.preferredBarber || '',
      operator: db.store.operator || '前台收银',
      remark: String(body.remark || '').trim(),
    };
    db.transactions.unshift(transaction);
    saveDemoDb(db);
    return { member: m, card, transaction };
  }

  const rechMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards\/([^/]+)\/recharge$/);
  if (rechMatch && method === 'POST') {
    const m = db.members.find((x) => x.id === rechMatch[1]);
    const c = m?.cards.find((x) => x.id === rechMatch[2]);
    if (!m || !c) throw new Error('未找到对应会员卡');
    const pay = roundMoney(body.amount || 0);
    if (c.type === 'visit_card') {
      const addV = Math.max(1, Number(body.addVisits || 5));
      c.remainingVisits = (c.remainingVisits || 0) + addV;
      c.totalVisits = (c.totalVisits || 0) + addV;
      const tx = {
        ...nextTx(db),
        memberId: m.id,
        memberName: m.name,
        memberPhone: m.phone,
        cardId: c.id,
        cardNo: c.cardNo,
        cardType: c.type,
        type: 'visit_topup',
        paymentMethod: body.paymentMethod || '微信支付',
        amount: pay,
        bonusAmount: 0,
        cardDeductAmount: 0,
        visitsDelta: addV,
        balanceAfter: null,
        visitsAfter: c.remainingVisits,
        discountApplied: c.discount,
        originalAmount: pay,
        items: [{ name: `次卡续次 +${addV}次`, price: pay, qty: addV }],
        barber: body.barber || m.preferredBarber || '',
        operator: db.store.operator || '前台收银',
        remark: String(body.remark || '').trim(),
      };
      db.transactions.unshift(tx);
      saveDemoDb(db);
      return { member: m, card: c, transaction: tx };
    }
    const bonus = roundMoney(body.bonusAmount || 0);
    c.balance = roundMoney((c.balance || 0) + pay + bonus);
    c.totalRecharged = roundMoney((c.totalRecharged || 0) + pay);
    c.totalBonus = roundMoney((c.totalBonus || 0) + bonus);
    if (body.extendDays) c.expiresAt = addDays(c.expiresAt || toLocalDateStr(), Number(body.extendDays));
    const tx = {
      ...nextTx(db),
      memberId: m.id,
      memberName: m.name,
      memberPhone: m.phone,
      cardId: c.id,
      cardNo: c.cardNo,
      cardType: c.type,
      type: 'recharge',
      paymentMethod: body.paymentMethod || '微信支付',
      amount: pay,
      bonusAmount: bonus,
      cardDeductAmount: 0,
      visitsDelta: 0,
      balanceAfter: c.balance,
      visitsAfter: null,
      discountApplied: c.discount,
      originalAmount: pay,
      items: [{ name: `储值充值（实充¥${pay}${bonus > 0 ? `送¥${bonus}` : ''}）`, price: pay, qty: 1 }],
      barber: body.barber || m.preferredBarber || '',
      operator: db.store.operator || '前台收银',
      remark: String(body.remark || '').trim(),
    };
    db.transactions.unshift(tx);
    saveDemoDb(db);
    return { member: m, card: c, transaction: tx };
  }

  const patchCardMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards\/([^/]+)$/);
  if (patchCardMatch && method === 'PATCH') {
    const m = db.members.find((x) => x.id === patchCardMatch[1]);
    const c = m?.cards.find((x) => x.id === patchCardMatch[2]);
    if (!m || !c) throw new Error('未找到对应会员卡');
    if (body.action === 'toggle_lost') c.status = c.status === 'lost' ? 'active' : 'lost';
    else if (body.action === 'replace_card') c.cardNo = String(body.newCardNo || '').trim();
    else if (body.action === 'update_pin') c.pin = String(body.pin || '').trim();
    else if (body.action === 'update_expiry') c.expiresAt = String(body.expiresAt || '').trim();
    else if (body.action === 'update_discount') c.discount = Math.min(1, Math.max(0.1, Number(body.discount)));
    saveDemoDb(db);
    return { member: m, card: c };
  }

  const refundMatch = pathname.match(/^\/api\/members\/([^/]+)\/cards\/([^/]+)\/refund$/);
  if (refundMatch && method === 'POST') {
    const m = db.members.find((x) => x.id === refundMatch[1]);
    const c = m?.cards.find((x) => x.id === refundMatch[2]);
    if (!m || !c) throw new Error('未找到对应会员卡');
    const refundAmount = roundMoney(body.amount !== undefined ? body.amount : c.balance || 0);
    const prevBalance = c.balance;
    const prevVisits = c.remainingVisits;
    c.balance = 0;
    c.remainingVisits = c.type === 'visit_card' ? 0 : c.remainingVisits;
    c.status = 'closed';
    c.closedAt = toLocalDateTime();
    c.closedReason = String(body.reason || '顾客申请退卡').trim();
    const tx = {
      ...nextTx(db),
      memberId: m.id,
      memberName: m.name,
      memberPhone: m.phone,
      cardId: c.id,
      cardNo: c.cardNo,
      cardType: c.type,
      type: 'refund',
      paymentMethod: body.paymentMethod || '原路退回',
      amount: -refundAmount,
      bonusAmount: 0,
      cardDeductAmount: 0,
      visitsDelta: c.type === 'visit_card' ? -(prevVisits || 0) : 0,
      balanceAfter: 0,
      visitsAfter: c.type === 'visit_card' ? 0 : null,
      discountApplied: c.discount || 1,
      originalAmount: -refundAmount,
      items: [{ name: `退卡结算（原余额¥${prevBalance}）`, price: -refundAmount, qty: 1 }],
      barber: body.barber || '',
      operator: db.store.operator || '前台收银',
      remark: c.closedReason,
    };
    db.transactions.unshift(tx);
    saveDemoDb(db);
    return { member: m, card: c, transaction: tx };
  }

  if (pathname === '/api/consume' && method === 'POST') {
    const items = Array.isArray(body.items) ? body.items : [];
    const mode = body.mode;
    if (mode === 'walk_in') {
      const total = roundMoney(items.reduce((s, i) => s + roundMoney(i.price) * Number(i.qty), 0));
      const payable = roundMoney(body.payableAmount ?? total);
      const tx = {
        ...nextTx(db),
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
        discountApplied: total > 0 ? roundMoney(payable / total) : 1,
        originalAmount: total,
        items: items.length ? items : [{ name: '到店美发消费', price: payable, qty: 1 }],
        barber: body.barber || '',
        operator: db.store.operator || '前台收银',
        remark: String(body.remark || '').trim(),
      };
      db.transactions.unshift(tx);
      saveDemoDb(db);
      return { transaction: tx };
    }

    const m = db.members.find((x) => x.id === body.memberId);
    const c = m?.cards.find((x) => x.id === body.cardId);
    if (!m || !c) throw new Error('未找到对应会员卡');
    if (c.status !== 'active') throw new Error('该会员卡当前不可消费');
    if (c.pin && String(body.pin || '').trim() !== c.pin) throw new Error('消费密码不正确');

    const origTotal = roundMoney(items.reduce((s, i) => s + roundMoney(i.price) * Number(i.qty), 0));
    if (mode === 'visit_card') {
      const visits = Math.max(1, Number(body.visitsToDeduct || 1));
      if ((c.remainingVisits || 0) < visits) throw new Error('次卡剩余次数不足');
      const extra = roundMoney(body.cashExtra || 0);
      c.remainingVisits = Math.max(0, (c.remainingVisits || 0) - visits);
      const tx = {
        ...nextTx(db),
        memberId: m.id,
        memberName: m.name,
        memberPhone: m.phone,
        cardId: c.id,
        cardNo: c.cardNo,
        cardType: c.type,
        type: 'consume',
        paymentMethod: extra > 0 ? `卡扣${visits}次 + ${body.paymentMethod || '微信支付'}` : '卡扣次',
        amount: extra,
        bonusAmount: 0,
        cardDeductAmount: 0,
        visitsDelta: -visits,
        balanceAfter: null,
        visitsAfter: c.remainingVisits,
        discountApplied: 1,
        originalAmount: origTotal,
        items: items.length ? items : [{ name: c.visitUnitLabel || c.templateName, price: 0, qty: visits }],
        barber: body.barber || m.preferredBarber || '',
        operator: db.store.operator || '前台收银',
        remark: String(body.remark || '').trim(),
      };
      db.transactions.unshift(tx);
      saveDemoDb(db);
      return { member: m, card: c, transaction: tx };
    }

    const useBal = mode === 'stored_value' || body.paySource === 'balance';
    const disc = Math.min(1, Math.max(0.1, Number(body.discount ?? c.discount ?? 1)));
    const payable = roundMoney(body.payableAmount ?? roundMoney(origTotal * disc));
    let cardDeduct = 0;
    let cashAmt = 0;
    let pm = body.paymentMethod || '微信支付';
    if (useBal) {
      if ((c.balance || 0) < payable) throw new Error('卡内余额不足');
      c.balance = roundMoney(c.balance - payable);
      cardDeduct = payable;
      cashAmt = 0;
      pm = '卡扣余额';
    } else {
      cashAmt = payable;
    }
    const tx = {
      ...nextTx(db),
      memberId: m.id,
      memberName: m.name,
      memberPhone: m.phone,
      cardId: c.id,
      cardNo: c.cardNo,
      cardType: c.type,
      type: 'consume',
      paymentMethod: pm,
      amount: cashAmt,
      bonusAmount: 0,
      cardDeductAmount: cardDeduct,
      visitsDelta: 0,
      balanceAfter: c.type !== 'visit_card' ? c.balance : null,
      visitsAfter: null,
      discountApplied: disc,
      originalAmount: origTotal,
      items: items.length ? items : [{ name: body.customItemName || '到店美发消费', price: origTotal, qty: 1 }],
      barber: body.barber || m.preferredBarber || '',
      operator: db.store.operator || '前台收银',
      remark: String(body.remark || '').trim(),
    };
    db.transactions.unshift(tx);
    saveDemoDb(db);
    return { member: m, card: c, transaction: tx };
  }

  if (pathname === '/api/settings/store' && method === 'PUT') {
    db.store = { ...db.store, ...body };
    saveDemoDb(db);
    return { store: db.store };
  }
  if (pathname === '/api/settings/card-templates' && method === 'POST') {
    const tpl = { id: `tpl-${Date.now().toString(36)}`, ...body };
    db.cardTemplates.push(tpl);
    saveDemoDb(db);
    return { template: tpl, cardTemplates: db.cardTemplates };
  }
  const tplM = pathname.match(/^\/api\/settings\/card-templates\/([^/]+)$/);
  if (tplM && method === 'PUT') {
    const idx = db.cardTemplates.findIndex((t) => t.id === tplM[1]);
    if (idx >= 0) db.cardTemplates[idx] = { ...db.cardTemplates[idx], ...body };
    saveDemoDb(db);
    return { template: db.cardTemplates[idx], cardTemplates: db.cardTemplates };
  }
  if (tplM && method === 'DELETE') {
    db.cardTemplates = db.cardTemplates.filter((t) => t.id !== tplM[1]);
    saveDemoDb(db);
    return { cardTemplates: db.cardTemplates };
  }
  if (pathname === '/api/settings/services' && method === 'POST') {
    const srv = { id: `srv-${Date.now().toString(36)}`, ...body };
    db.services.push(srv);
    saveDemoDb(db);
    return { service: srv, services: db.services };
  }
  const srvM = pathname.match(/^\/api\/settings\/services\/([^/]+)$/);
  if (srvM && method === 'PUT') {
    const idx = db.services.findIndex((s) => s.id === srvM[1]);
    if (idx >= 0) db.services[idx] = { ...db.services[idx], ...body };
    saveDemoDb(db);
    return { service: db.services[idx], services: db.services };
  }
  if (srvM && method === 'DELETE') {
    db.services = db.services.filter((s) => s.id !== srvM[1]);
    saveDemoDb(db);
    return { services: db.services };
  }
  if (pathname === '/api/backup' && method === 'GET') {
    return db;
  }
  if (pathname === '/api/restore' && method === 'POST') {
    const next = { ...db, ...body, updatedAt: toLocalDateTime() };
    saveDemoDb(next);
    return { message: '数据恢复成功' };
  }
  if (pathname === '/api/reset-data' && method === 'POST') {
    if (body.mode === 'empty') {
      db.members = [];
      db.transactions = [];
      db.counters = { memberSeq: 1000, cardSeq: 880000, txSeq: 0 };
    } else {
      const fresh = createSeedData();
      saveDemoDb(fresh);
      return { message: '已恢复演示数据', db: fresh };
    }
    saveDemoDb(db);
    return { message: '已清空顾客与流水数据', db };
  }

  throw new Error(`不支持的操作：${method} ${pathname}`);
}
