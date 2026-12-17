import React, { useState } from 'react';
import {
  Search,
  CreditCard,
  Scissors,
  AlertCircle,
  Printer,
  ChevronRight,
  Cake,
  Clock,
  Ban,
  Sparkles,
} from 'lucide-react';
import { Revenue7DayChart, PaymentBreakdownChart } from '../components/RevenueChart';
import { formatMoney, formatMoneyExact, txTypeLabel, txTypeBadgeClass, cardTypeLabel } from '../utils/format';

export default function DashboardPage({
  dashboard,
  members = [],
  store,
  onOpenIssueCard,
  onOpenMember,
  onOpenReceipt,
  onGoCheckout,
  onGoMembers,
}) {
  const [quickQuery, setQuickQuery] = useState('');

  if (!dashboard) {
    return (
      <div className="card card-pad" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
        正在加载工作台数据...
      </div>
    );
  }

  const { summary, paymentBreakdown, last7Days, alerts, recentTransactions } = dashboard;

  const matchedMembers = quickQuery.trim()
    ? members.filter((m) => {
        const q = quickQuery.trim().toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          (m.cards || []).some((c) => c.cardNo.toLowerCase().includes(q))
        );
      }).slice(0, 5)
    : [];

  return (
    <div>
      {/* Quick Front-Desk Lookup Ribbon */}
      <div
        className="card card-pad"
        style={{
          marginBottom: 18,
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
          background: 'linear-gradient(90deg, #ffffff 0%, #fdfbf7 100%)',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 320px', maxWidth: 460 }}>
          <Search
            size={16}
            color="var(--ink-muted)"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="快速搜会员：输入姓名 / 手机号 / 卡号..."
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
          />
          {quickQuery.trim() && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                background: '#ffffff',
                border: '1px solid var(--border-strong)',
                borderRadius: 12,
                boxShadow: 'var(--shadow-md)',
                zIndex: 30,
                overflow: 'hidden',
              }}
            >
              {matchedMembers.length === 0 ? (
                <div style={{ padding: '14px 16px', fontSize: 13, color: 'var(--ink-muted)' }}>
                  未找到匹配会员，可直接点击右侧「新客办卡」建档
                </div>
              ) : (
                matchedMembers.map((m) => {
                  const firstCard = (m.cards || []).find((c) => c.status === 'active') || m.cards?.[0];
                  return (
                    <div
                      key={m.id}
                      style={{
                        padding: '10px 14px',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                          {m.name}{' '}
                          <span className="num" style={{ fontWeight: 400, color: 'var(--ink-muted)', fontSize: 12 }}>
                            {m.phone}
                          </span>
                        </div>
                        {firstCard && (
                          <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>
                            {cardTypeLabel(firstCard.type)} · {firstCard.cardNo} ·{' '}
                            {firstCard.type === 'visit_card'
                              ? `余 ${firstCard.remainingVisits ?? 0} 次`
                              : `余额 ${formatMoney(firstCard.balance)}`}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setQuickQuery('');
                            onGoCheckout(m, firstCard);
                          }}
                        >
                          去消费
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setQuickQuery('');
                            onOpenMember(m.id);
                          }}
                        >
                          详情
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => onGoCheckout(null, null)}>
            <Scissors size={15} /> 快速收银台
          </button>
          <button type="button" className="btn btn-gold" onClick={() => onOpenIssueCard(null)}>
            <CreditCard size={15} /> 新客办卡
          </button>
        </div>
      </div>

      {/* KPI Row (Hero figure + 3 Stat Tiles) */}
      <div className="kpi-grid">
        <div className="stat-tile stat-tile-hero">
          <div className="stat-label">今日实收营业总额</div>
          <div className="stat-value">{formatMoney(summary.todayRevenue)}</div>
          <div className="stat-sub">
            <span>新开卡 {summary.todayNewCards} 张</span>
            <span>·</span>
            <span>充值 {summary.todayRechargeCount} 笔</span>
            <span>·</span>
            <span>消费 {summary.todayConsumeCount} 客次</span>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">今日会员卡扣余额消耗</div>
          <div className="stat-value">{formatMoney(summary.todayCardSpend)}</div>
          <div className="stat-sub">
            <span>会员储值核销金额，不重复计入现金实收</span>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">全店未消耗储值总额</div>
          <div className="stat-value">{formatMoney(summary.totalStoredBalance)}</div>
          <div className="stat-sub">
            <span>活跃会员 {summary.totalMembers} 人 · 在用卡 {summary.activeCardsCount} 张</span>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">在用次卡剩余总次数</div>
          <div className="stat-value">
            {summary.totalRemainingVisits} <span style={{ fontSize: 16, fontWeight: 500, color: 'var(--ink-muted)' }}>次</span>
          </div>
          <div className="stat-sub">
            <span>覆盖洗剪吹、护理等各类项目次卡</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="dash-grid">
        <Revenue7DayChart data={last7Days} />
        <PaymentBreakdownChart breakdown={paymentBreakdown} />
      </div>

      {/* Bottom Row: Recent Activity + Front-desk Alerts */}
      <div className="dash-bottom-grid">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">最新办卡与消费动态</h3>
              <p className="card-desc">实时记录前台每一笔开卡、充值、扣次与收银流水</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onGoMembers}>
              全部会员 <ChevronRight size={14} />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 13.5 }}>
              暂无流水记录，点击右上角「新客办卡」或「快速收银台」开始使用
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>顾客 / 卡号</th>
                    <th>业务</th>
                    <th>项目明细</th>
                    <th style={{ textAlign: 'right' }}>金额 / 变动</th>
                    <th style={{ textAlign: 'right' }}>小票</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="num" style={{ color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                        {tx.createdAt.slice(5, 16)}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{tx.memberName}</div>
                        {tx.cardNo && <div className="num" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{tx.cardNo}</div>}
                      </td>
                      <td>
                        <span className={`badge ${txTypeBadgeClass(tx.type)}`}>{txTypeLabel(tx.type)}</span>
                      </td>
                      <td style={{ maxWidth: 220 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {(tx.items || []).map((i) => i.name).join('、')}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          {tx.paymentMethod} {tx.barber ? `· ${tx.barber}` : ''}
                        </div>
                      </td>
                      <td className="num" style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        {tx.cardDeductAmount > 0
                          ? `卡扣 ${formatMoney(tx.cardDeductAmount)}`
                          : tx.visitsDelta !== 0
                          ? `${tx.visitsDelta > 0 ? '+' : ''}${tx.visitsDelta}次`
                          : formatMoneyExact(tx.amount)}
                      </td>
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

        {/* Actionable Alerts Panel */}
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">前台贴心提醒</h3>
              <p className="card-desc">余额不足、次卡用完、生日与到期提醒</p>
            </div>
            <span className="badge badge-gold">{alerts.length} 条提醒</span>
          </div>

          {alerts.length === 0 ? (
            <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 13.5 }}>
              <Sparkles size={22} color="var(--gold)" style={{ marginBottom: 6 }} />
              <div>当前卡片状态良好，暂无预警事项</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {alerts.map((a) => {
                const Icon =
                  a.kind === 'birthday'
                    ? Cake
                    : a.kind === 'lost'
                    ? Ban
                    : a.kind === 'expiring'
                    ? Clock
                    : AlertCircle;
                const badgeCls =
                  a.level === 'danger' ? 'badge-danger' : a.level === 'warning' ? 'badge-warn' : 'badge-gold';

                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onOpenMember(a.memberId)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '11px 13px',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 11,
                      transition: 'border-color 0.15s ease, background 0.15s ease',
                    }}
                  >
                    <span className={`badge ${badgeCls}`} style={{ padding: 6, borderRadius: 8, marginTop: 1 }}>
                      <Icon size={14} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink-primary)' }}>{a.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>{a.detail}</div>
                    </div>
                    <ChevronRight size={15} color="var(--ink-muted)" style={{ marginTop: 3 }} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
