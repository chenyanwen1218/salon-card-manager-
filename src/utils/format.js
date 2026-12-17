export function formatMoney(value) {
  const n = Number(value || 0);
  if (Number.isNaN(n)) return '¥0.00';
  const sign = n < 0 ? '-' : '';
  return `${sign}¥${Math.abs(n).toLocaleString('zh-CN', {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMoneyExact(value) {
  const n = Number(value || 0);
  if (Number.isNaN(n)) return '¥0.00';
  const sign = n < 0 ? '-' : '';
  return `${sign}¥${Math.abs(n).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDiscount(rate) {
  const n = Number(rate ?? 1);
  if (n >= 0.999) return '无折扣';
  const zhe = Math.round(n * 1000) / 100;
  return `${zhe}折`;
}

export function cardTypeLabel(type) {
  if (type === 'stored_value') return '储值卡';
  if (type === 'visit_card') return '项目次卡';
  if (type === 'discount_card') return '折扣卡';
  return '散客';
}

export function txTypeLabel(type) {
  const map = {
    issue: '办卡开卡',
    recharge: '卡内充值',
    visit_topup: '次卡续次',
    consume: '会员消费',
    refund: '退卡结算',
    walk_in: '散客收银',
  };
  return map[type] || type;
}

export function txTypeBadgeClass(type) {
  if (type === 'issue' || type === 'recharge' || type === 'visit_topup') return 'badge-gold';
  if (type === 'consume') return 'badge-good';
  if (type === 'refund') return 'badge-danger';
  return 'badge-neutral';
}

export function cardStatusLabel(status) {
  if (status === 'active') return '正常使用';
  if (status === 'lost') return '已挂失';
  if (status === 'closed') return '已退卡';
  return status;
}

export function cardStatusBadgeClass(status) {
  if (status === 'active') return 'badge-good';
  if (status === 'lost') return 'badge-danger';
  return 'badge-neutral';
}

export function exportTransactionsCsv(transactions, filename = '理发店会员流水账单.csv') {
  const headers = [
    '交易单号',
    '时间',
    '顾客姓名',
    '手机号',
    '会员卡号',
    '卡类型',
    '业务类型',
    '支付/扣款方式',
    '实收金额',
    '赠送金额',
    '卡扣金额',
    '次卡变动',
    '消费后余额',
    '消费后余次',
    '服务项目',
    '发型师',
    '操作员',
    '备注',
  ];

  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    tx.txNo,
    tx.createdAt,
    tx.memberName,
    tx.memberPhone,
    tx.cardNo,
    cardTypeLabel(tx.cardType),
    txTypeLabel(tx.type),
    tx.paymentMethod,
    tx.amount ?? 0,
    tx.bonusAmount || 0,
    tx.cardDeductAmount || 0,
    tx.visitsDelta || 0,
    tx.balanceAfter ?? '',
    tx.visitsAfter ?? '',
    (tx.items || []).map((i) => `${i.name}x${i.qty}`).join(' + '),
    tx.barber || '',
    tx.operator || '',
    tx.remark || '',
  ]);

  const csvContent = '﻿' + [headers, ...rows].map((r) => r.map(escape).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function addDaysFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + Number(days));
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
