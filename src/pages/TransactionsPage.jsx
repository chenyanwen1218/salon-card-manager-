import React, { useState, useEffect, useCallback } from 'react';
import { Download, Printer, Search, RotateCcw } from 'lucide-react';
import { api } from '../api';
import {
  formatMoney,
  formatMoneyExact,
  txTypeLabel,
  txTypeBadgeClass,
  cardTypeLabel,
  exportTransactionsCsv,
  todayStr,
} from '../utils/format';

const PAYMENT_OPTIONS = ['微信支付', '支付宝', '现金', '银行卡', '卡扣余额', '卡扣次'];

function daysAgoStr(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function monthStartStr() {
  const d = new Date();
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
}

export default function TransactionsPage({ store, refreshTick, onOpenReceipt, onOpenShiftPrint, onNotify }) {
  const [preset, setPreset] = useState('7days');
  const [startDate, setStartDate] = useState(daysAgoStr(6));
  const [endDate, setEndDate] = useState(todayStr());
  const [type, setType] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [keyword, setKeyword] = useState('');

  const [data, setData] = useState({
    transactions: [],
    summary: {
      count: 0,
      totalCashIncome: 0,
      totalCardSpend: 0,
      totalRefund: 0,
      consumeCount: 0,
      rechargeCount: 0,
      newCardCount: 0,
      byPayment: { 微信支付: 0, 支付宝: 0, 现金: 0, 银行卡: 0 },
    },
  });
  const [loading, setLoading] = useState(false);

  const applyPreset = (key) => {
    setPreset(key);
    if (key === 'today') {
      setStartDate(todayStr());
      setEndDate(todayStr());
    } else if (key === '7days') {
      setStartDate(daysAgoStr(6));
      setEndDate(todayStr());
    } else if (key === 'month') {
      setStartDate(monthStartStr());
      setEndDate(todayStr());
    } else if (key === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getTransactions({ startDate, endDate, type, paymentMethod, keyword });
      setData(res);
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, type, paymentMethod, keyword, onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const dateLabel =
    startDate && endDate
      ? startDate === endDate
        ? startDate
        : `${startDate} 至 ${endDate}`
      : startDate
      ? `${startDate} 起`
      : endDate
      ? `截至 ${endDate}`
      : '全部历史';

  function handleExportCsv() {
    if (!data.transactions.length) {
      return onNotify('info', '当前筛选条件下暂无流水可导出');
    }
    exportTransactionsCsv(data.transactions, `理发店办卡流水_${todayStr()}.csv`);
    onNotify('success', `已导出 ${data.transactions.length} 条流水到 CSV 文件`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Filter & Actions Bar */}
      <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div className="segmented">
              {[
                { key: 'today', label: '今日' },
                { key: '7days', label: '近 7 天' },
                { key: 'month', label: '本月' },
                { key: 'all', label: '全部' },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className={`segmented-btn ${preset === p.key ? 'active' : ''}`}
                  onClick={() => applyPreset(p.key)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="date"
                className="input num"
                style={{ width: 142, padding: '6px 10px', fontSize: 13 }}
                value={startDate}
                onChange={(e) => {
                  setPreset('custom');
                  setStartDate(e.target.value);
                }}
              />
              <span style={{ color: 'var(--ink-muted)' }}>至</span>
              <input
                type="date"
                className="input num"
                style={{ width: 142, padding: '6px 10px', fontSize: 13 }}
                value={endDate}
                onChange={(e) => {
                  setPreset('custom');
                  setEndDate(e.target.value);
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onOpenShiftPrint({ dateLabel, summary: data.summary, transactions: data.transactions })}
            >
              <Printer size={14} /> 打印交班日结单
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExportCsv}>
              <Download size={14} /> 导出 Excel (CSV)
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search
              size={15}
              color="var(--ink-muted)"
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7 }}
              placeholder="搜索顾客 / 卡号 / 单号 / 项目 / 发型师..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 148, paddingTop: 7, paddingBottom: 7 }}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">全部业务类型</option>
            <option value="issue">办卡开卡</option>
            <option value="recharge">卡内充值</option>
            <option value="visit_topup">次卡续次</option>
            <option value="consume">会员消费</option>
            <option value="walk_in">散客收银</option>
            <option value="refund">退卡结算</option>
          </select>

          <select
            className="select"
            style={{ width: 148, paddingTop: 7, paddingBottom: 7 }}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            <option value="">全部结算方式</option>
            {PAYMENT_OPTIONS.map((pm) => (
              <option key={pm} value={pm}>{pm}</option>
            ))}
          </select>

          {(type || paymentMethod || keyword || preset !== '7days') && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                applyPreset('7days');
                setType('');
                setPaymentMethod('');
                setKeyword('');
              }}
            >
              <RotateCcw size={13} /> 重置
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="stat-tile stat-tile-hero">
          <div className="stat-label">区间实收营业总额</div>
          <div className="stat-value">{formatMoney(data.summary.totalCashIncome)}</div>
          <div className="stat-sub">
            <span>退卡流出 {formatMoney(data.summary.totalRefund)}</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">会员卡扣余额消耗</div>
          <div className="stat-value">{formatMoney(data.summary.totalCardSpend)}</div>
          <div className="stat-sub">
            <span>新开卡 {data.summary.newCardCount} · 充值 {data.summary.rechargeCount} · 消费 {data.summary.consumeCount}</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">线上收款（微信 + 支付宝）</div>
          <div className="stat-value">
            {formatMoney((data.summary.byPayment['微信支付'] || 0) + (data.summary.byPayment['支付宝'] || 0))}
          </div>
          <div className="stat-sub num">
            <span>微信 {formatMoney(data.summary.byPayment['微信支付'] || 0)}</span>
            <span>支付宝 {formatMoney(data.summary.byPayment['支付宝'] || 0)}</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">线下收款（现金 + 银行卡）</div>
          <div className="stat-value">
            {formatMoney((data.summary.byPayment['现金'] || 0) + (data.summary.byPayment['银行卡'] || 0))}
          </div>
          <div className="stat-sub num">
            <span>现金 {formatMoney(data.summary.byPayment['现金'] || 0)}</span>
            <span>刷卡 {formatMoney(data.summary.byPayment['银行卡'] || 0)}</span>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="card card-pad">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="card-title">流水账单明细</h3>
            <p className="card-desc">
              统计范围：{dateLabel} · 共 {data.summary.count} 条记录 {loading ? '（刷新中...）' : ''}
            </p>
          </div>
        </div>

        {data.transactions.length === 0 ? (
          <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 13.5 }}>
            当前筛选条件下没有匹配的流水记录
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>单号 / 时间</th>
                  <th>顾客 & 会员卡</th>
                  <th>业务类型</th>
                  <th>项目与说明</th>
                  <th>支付方式</th>
                  <th style={{ textAlign: 'right' }}>实收金额</th>
                  <th style={{ textAlign: 'right' }}>卡扣 / 次卡</th>
                  <th>发型师</th>
                  <th style={{ textAlign: 'right' }}>小票</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <div className="num" style={{ fontWeight: 600, fontSize: 12.5 }}>{tx.txNo}</div>
                      <div className="num" style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {tx.createdAt}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{tx.memberName}</div>
                      {tx.cardNo ? (
                        <div className="num" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          {tx.cardNo} · {cardTypeLabel(tx.cardType)}
                        </div>
                      ) : (
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>非会员散客</div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${txTypeBadgeClass(tx.type)}`}>{txTypeLabel(tx.type)}</span>
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      <div>{(tx.items || []).map((i) => `${i.name}${i.qty > 1 ? `×${i.qty}` : ''}`).join('、')}</div>
                      {tx.remark && (
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>备注：{tx.remark}</div>
                      )}
                    </td>
                    <td style={{ fontSize: 13 }}>{tx.paymentMethod}</td>
                    <td
                      className="num"
                      style={{
                        textAlign: 'right',
                        fontWeight: 700,
                        color: tx.amount < 0 ? 'var(--status-danger)' : tx.amount > 0 ? 'var(--ink-primary)' : 'var(--ink-muted)',
                      }}
                    >
                      {tx.amount !== 0 ? formatMoneyExact(tx.amount) : '—'}
                      {tx.bonusAmount > 0 && (
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--gold)' }}>
                          赠 +{formatMoney(tx.bonusAmount)}
                        </div>
                      )}
                    </td>
                    <td className="num" style={{ textAlign: 'right' }}>
                      {tx.cardDeductAmount > 0 ? (
                        <div>
                          <strong>{formatMoneyExact(tx.cardDeductAmount)}</strong>
                          {tx.balanceAfter !== null && tx.balanceAfter !== undefined && (
                            <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>余 {formatMoney(tx.balanceAfter)}</div>
                          )}
                        </div>
                      ) : tx.visitsDelta !== 0 ? (
                        <div>
                          <strong style={{ color: tx.visitsDelta > 0 ? 'var(--gold)' : 'var(--ink-primary)' }}>
                            {tx.visitsDelta > 0 ? `+${tx.visitsDelta}` : tx.visitsDelta} 次
                          </strong>
                          {tx.visitsAfter !== null && tx.visitsAfter !== undefined && (
                            <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>余 {tx.visitsAfter} 次</div>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{tx.barber || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="查看/打印小票"
                        onClick={() => onOpenReceipt(tx)}
                      >
                        <Printer size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
