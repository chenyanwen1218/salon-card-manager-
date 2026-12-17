import React, { useState, useMemo } from 'react';
import { Search, CreditCard, Scissors, Wallet, UserPlus, AlertCircle, Ban } from 'lucide-react';
import {
  formatMoney,
  formatDiscount,
  cardTypeLabel,
  cardStatusLabel,
  cardStatusBadgeClass,
} from '../utils/format';

export default function MembersPage({
  members = [],
  onOpenMember,
  onOpenIssueCard,
  onOpenRecharge,
  onGoCheckout,
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      const cards = m.cards || [];
      if (q) {
        const hay = [
          m.name,
          m.phone,
          m.preferredBarber,
          m.hairNotes,
          ...cards.map((c) => `${c.cardNo} ${c.templateName}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (filter === 'all') return true;
      if (filter === 'stored_value') return cards.some((c) => c.type === 'stored_value' && c.status === 'active');
      if (filter === 'visit_card') return cards.some((c) => c.type === 'visit_card' && c.status === 'active');
      if (filter === 'discount_card') return cards.some((c) => c.type === 'discount_card' && c.status === 'active');
      if (filter === 'low') {
        return cards.some(
          (c) =>
            c.status === 'active' &&
            ((c.type === 'stored_value' && c.balance < 100) ||
              (c.type === 'visit_card' &&
                (c.remainingVisits ?? 0) <= ((c.totalVisits || 10) <= 5 ? 1 : 2)))
        );
      }
      if (filter === 'lost') return cards.some((c) => c.status === 'lost');
      return true;
    });
  }, [members, query, filter]);

  const filterTabs = [
    { key: 'all', label: `全部 (${members.length})` },
    { key: 'stored_value', label: '储值卡' },
    { key: 'visit_card', label: '项目次卡' },
    { key: 'discount_card', label: '折扣卡' },
    { key: 'low', label: '余额/余次预警' },
    { key: 'lost', label: '已挂失' },
  ];

  return (
    <div className="card card-pad">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 360px' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 380 }}>
            <Search
              size={15}
              color="var(--ink-muted)"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 34 }}
              placeholder="搜索姓名 / 手机号 / 卡号 / 发型师..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <button type="button" className="btn btn-gold" onClick={() => onOpenIssueCard(null)}>
          <UserPlus size={15} /> 新客办卡
        </button>
      </div>

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {filterTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`btn btn-sm ${filter === t.key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filteredMembers.length === 0 ? (
        <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--ink-muted)' }}>
          <CreditCard size={28} style={{ opacity: 0.4, marginBottom: 8 }} />
          <div>没有符合条件的会员记录</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>顾客信息</th>
                <th>名下会员卡</th>
                <th>指定发型师 & 偏好</th>
                <th>开户日期</th>
                <th style={{ textAlign: 'right' }}>快捷操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((m) => {
                const cards = m.cards || [];
                const firstActive = cards.find((c) => c.status === 'active');
                return (
                  <tr key={m.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <strong style={{ fontSize: 14 }}>{m.name}</strong>
                        <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{m.gender || ''}</span>
                      </div>
                      <div className="num" style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                        {m.phone}
                      </div>
                    </td>

                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {cards.map((c) => {
                          const visitWarnLimit = (c.totalVisits || 10) <= 5 ? 1 : 2;
                          const isLow =
                            c.status === 'active' &&
                            ((c.type === 'stored_value' && c.balance < 100) ||
                              (c.type === 'visit_card' && (c.remainingVisits ?? 0) <= visitWarnLimit));
                          const showDiscountRate = c.type === 'discount_card' && !c.templateName.includes('折');

                          return (
                            <div
                              key={c.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                flexWrap: 'wrap',
                                fontSize: 12.5,
                              }}
                            >
                              <span className="badge badge-gold" style={{ padding: '2px 7px', fontSize: 11 }}>
                                {cardTypeLabel(c.type)}
                              </span>
                              <span style={{ fontWeight: 600 }}>{c.templateName}</span>
                              <span className="num" style={{ color: 'var(--ink-muted)' }}>{c.cardNo}</span>
                              <span className="num" style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
                                {c.type === 'visit_card'
                                  ? `余 ${c.remainingVisits ?? 0}/${c.totalVisits ?? 0} 次`
                                  : c.type === 'discount_card'
                                  ? `${showDiscountRate ? formatDiscount(c.discount) : ''}${c.balance > 0 ? `${showDiscountRate ? ' · ' : ''}余 ${formatMoney(c.balance)}` : '到店享折'}`
                                  : `余额 ${formatMoney(c.balance)}`}
                              </span>
                              {c.status !== 'active' ? (
                                <span className={`badge ${cardStatusBadgeClass(c.status)}`} style={{ fontSize: 11, padding: '1px 7px' }}>
                                  {c.status === 'lost' ? <Ban size={10} /> : null}
                                  {cardStatusLabel(c.status)}
                                </span>
                              ) : isLow ? (
                                <span className="badge badge-warn" style={{ fontSize: 11, padding: '1px 7px' }}>
                                  <AlertCircle size={10} /> 快用完
                                </span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </td>

                    <td style={{ maxWidth: 240 }}>
                      {m.preferredBarber && (
                        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{m.preferredBarber}</div>
                      )}
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {m.hairNotes || '—'}
                      </div>
                    </td>

                    <td className="num" style={{ fontSize: 12.5, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                      {m.createdAt?.slice(0, 10)}
                    </td>

                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {firstActive && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onGoCheckout(m, firstActive)}
                            >
                              <Scissors size={12} /> 消费
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onOpenRecharge(m, firstActive)}
                            >
                              <Wallet size={12} /> {firstActive.type === 'visit_card' ? '续次' : '充值'}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenMember(m.id)}
                        >
                          详情
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
