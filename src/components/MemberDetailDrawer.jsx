import React, { useState } from 'react';
import {
  X,
  Phone,
  Scissors,
  Edit3,
  CreditCard,
  Wallet,
  Ban,
  RotateCcw,
  Lock,
  Printer,
  AlertTriangle,
  Plus,
  Check,
} from 'lucide-react';
import { api } from '../api';
import CardVisual from './CardVisual';
import {
  formatMoney,
  formatMoneyExact,
  formatDiscount,
  cardTypeLabel,
  cardStatusLabel,
  cardStatusBadgeClass,
  txTypeLabel,
  txTypeBadgeClass,
} from '../utils/format';

export default function MemberDetailDrawer({
  member,
  transactions = [],
  store,
  onClose,
  onRefresh,
  onGoCheckout,
  onOpenRecharge,
  onAddCard,
  onOpenReceipt,
  onNotify,
}) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [form, setForm] = useState({
    name: member.name,
    phone: member.phone,
    gender: member.gender || '男',
    birthday: member.birthday || '',
    preferredBarber: member.preferredBarber || '',
    hairNotes: member.hairNotes || '',
    notes: member.notes || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Inline card tool panels: { cardId, mode: 'replace' | 'pin' | 'refund' | 'lost' }
  const [activeTool, setActiveTool] = useState(null);
  const [toolInput, setToolInput] = useState('');
  const [refundReason, setRefundReason] = useState('顾客申请退卡');
  const [busyCardId, setBusyCardId] = useState(null);

  const memberTxs = transactions.filter((t) => t.memberId === member.id).slice(0, 10);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateMember(member.id, form);
      onNotify('success', '顾客资料已保存');
      setEditingProfile(false);
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleToggleLost(card) {
    setBusyCardId(card.id);
    try {
      const res = await api.patchCard(member.id, card.id, { action: 'toggle_lost' });
      onNotify('success', res.card.status === 'lost' ? `卡号 ${card.cardNo} 已挂失冻结` : `卡号 ${card.cardNo} 已解除挂失`);
      setActiveTool(null);
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setBusyCardId(null);
    }
  }

  async function handleReplaceCard(card) {
    if (!toolInput.trim()) return onNotify('error', '请输入新的实体卡号');
    setBusyCardId(card.id);
    try {
      await api.patchCard(member.id, card.id, { action: 'replace_card', newCardNo: toolInput.trim() });
      onNotify('success', `补卡成功，新卡号 ${toolInput.trim()}`);
      setActiveTool(null);
      setToolInput('');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setBusyCardId(null);
    }
  }

  async function handleUpdatePin(card) {
    if (toolInput && !/^\d{4,6}$/.test(toolInput.trim())) {
      return onNotify('error', '密码须为 4-6 位数字（留空清除密码）');
    }
    setBusyCardId(card.id);
    try {
      await api.patchCard(member.id, card.id, { action: 'update_pin', pin: toolInput.trim() });
      onNotify('success', toolInput.trim() ? '消费密码已设置' : '已取消消费密码');
      setActiveTool(null);
      setToolInput('');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setBusyCardId(null);
    }
  }

  async function handleRefund(card) {
    setBusyCardId(card.id);
    try {
      const res = await api.refundCard(member.id, card.id, {
        amount: Number(toolInput || 0),
        reason: refundReason.trim() || '顾客申请退卡',
        operator: store?.operator || '前台收银',
      });
      onNotify('success', `退卡结算完成，实退 ${formatMoney(res.transaction.amount)}`);
      setActiveTool(null);
      onRefresh();
      if (res.transaction) onOpenReceipt(res.transaction);
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setBusyCardId(null);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            background: '#ffffff',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{member.name}</h2>
              <span className="badge badge-gold">{member.gender || '男'} · {member.id}</span>
              {member.preferredBarber && (
                <span className="badge badge-neutral">
                  <Scissors size={11} /> {member.preferredBarber}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6, fontSize: 13, color: 'var(--ink-secondary)' }}>
              <span className="num" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Phone size={13} /> {member.phone}
              </span>
              {member.birthday && <span className="num">生日：{member.birthday}</span>}
              <span>开户：{member.createdAt?.slice(0, 10)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setEditingProfile((v) => !v)}
            >
              <Edit3 size={13} /> {editingProfile ? '取消编辑' : '编辑资料'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Profile & Hair Notes */}
          {editingProfile ? (
            <form className="card card-pad" onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>修改顾客资料</div>
              <div className="form-grid-2">
                <div>
                  <label className="form-label">姓名</label>
                  <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="form-label">手机号</label>
                  <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
                </div>
              </div>
              <div className="form-grid-3">
                <div>
                  <label className="form-label">性别</label>
                  <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="男">男</option>
                    <option value="女">女</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">生日</label>
                  <input type="date" className="input" value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">指定发型师</label>
                  <select className="select" value={form.preferredBarber} onChange={(e) => setForm({ ...form, preferredBarber: e.target.value })}>
                    <option value="">无</option>
                    {(store?.barbers || []).map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">发型 / 理发偏好</label>
                <input
                  className="input"
                  value={form.hairNotes}
                  onChange={(e) => setForm({ ...form, hairNotes: e.target.value })}
                  placeholder="例如：两侧铲短、头顶留长、不推销"
                />
              </div>
              <div>
                <label className="form-label">其他备注</label>
                <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingProfile(false)}>取消</button>
                <button type="submit" className="btn btn-gold btn-sm" disabled={savingProfile}>
                  <Check size={14} /> {savingProfile ? '保存中...' : '保存资料'}
                </button>
              </div>
            </form>
          ) : (member.hairNotes || member.notes) ? (
            <div
              style={{
                padding: '12px 15px',
                borderRadius: 12,
                background: '#ffffff',
                border: '1px solid var(--border)',
                fontSize: 13,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {member.hairNotes && (
                <div><strong style={{ color: 'var(--gold)' }}>发型偏好：</strong>{member.hairNotes}</div>
              )}
              {member.notes && (
                <div style={{ color: 'var(--ink-secondary)' }}><strong>备注：</strong>{member.notes}</div>
              )}
            </div>
          ) : null}

          {/* Member Cards */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>名下会员卡（{(member.cards || []).length} 张）</div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onAddCard(member)}>
                <Plus size={14} /> 加办一张卡
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {(member.cards || []).map((card) => {
                const isTool = activeTool && activeTool.cardId === card.id;
                const isBusy = busyCardId === card.id;

                return (
                  <div key={card.id} className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <CardVisual card={card} storeName={store?.name} compact />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--ink-muted)', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        累计实充 <strong className="num" style={{ color: 'var(--ink-primary)' }}>{formatMoney(card.totalRecharged)}</strong>
                        {card.totalBonus > 0 && ` · 累计赠送 ${formatMoney(card.totalBonus)}`}
                        {card.type !== 'visit_card' && ` · 折扣 ${formatDiscount(card.discount)}`}
                      </div>
                      <span className={`badge ${cardStatusBadgeClass(card.status)}`}>
                        {cardStatusLabel(card.status)}
                      </span>
                    </div>

                    {card.status === 'closed' && card.closedReason && (
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', background: 'var(--bg-subtle)', padding: '6px 10px', borderRadius: 8 }}>
                        退卡说明：{card.closedReason}（{card.closedAt?.slice(0, 16)}）
                      </div>
                    )}

                    {/* Card Action Toolbar */}
                    {card.status !== 'closed' && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                        {card.status === 'active' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onGoCheckout(member, card)}
                          >
                            <Scissors size={13} /> 去消费
                          </button>
                        )}
                        {card.status === 'active' && (
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={() => onOpenRecharge(member, card)}
                          >
                            <Wallet size={13} /> {card.type === 'visit_card' ? '续次' : '充值'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isBusy}
                          onClick={() => handleToggleLost(card)}
                        >
                          <Ban size={13} /> {card.status === 'lost' ? '解除挂失' : '挂失冻结'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setActiveTool(isTool && activeTool.mode === 'replace' ? null : { cardId: card.id, mode: 'replace' });
                            setToolInput('');
                          }}
                        >
                          <RotateCcw size={13} /> 补换卡号
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setActiveTool(isTool && activeTool.mode === 'pin' ? null : { cardId: card.id, mode: 'pin' });
                            setToolInput('');
                          }}
                        >
                          <Lock size={13} /> {card.pin ? '改/清密码' : '设密码'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setActiveTool(isTool && activeTool.mode === 'refund' ? null : { cardId: card.id, mode: 'refund' });
                            setToolInput(card.type === 'visit_card' ? '0' : String(card.balance || 0));
                            setRefundReason('顾客申请退卡');
                          }}
                        >
                          <AlertTriangle size={13} /> 退卡
                        </button>
                      </div>
                    )}

                    {/* Inline Tool Panel */}
                    {isTool && activeTool.mode === 'replace' && (
                      <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
                          输入新的实体卡号（原卡号 {card.cardNo} 作废，余额与次数完整保留）：
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            className="input num"
                            placeholder="新卡号，例如 MS889901"
                            value={toolInput}
                            onChange={(e) => setToolInput(e.target.value)}
                          />
                          <button type="button" className="btn btn-primary btn-sm" disabled={isBusy} onClick={() => handleReplaceCard(card)}>
                            确认补卡
                          </button>
                        </div>
                      </div>
                    )}

                    {isTool && activeTool.mode === 'pin' && (
                      <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
                          设置 4-6 位数字消费密码（留空保存即取消密码）：
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            type="password"
                            maxLength={6}
                            className="input num"
                            placeholder="输入 4-6 位数字或留空清除"
                            value={toolInput}
                            onChange={(e) => setToolInput(e.target.value)}
                          />
                          <button type="button" className="btn btn-primary btn-sm" disabled={isBusy} onClick={() => handleUpdatePin(card)}>
                            保存
                          </button>
                        </div>
                      </div>
                    )}

                    {isTool && activeTool.mode === 'refund' && (
                      <div style={{ padding: 12, borderRadius: 10, background: 'var(--status-danger-bg)', border: '1px solid rgba(197,43,43,0.2)' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--status-danger)', marginBottom: 8 }}>
                          确认退卡结算（退卡后余额清零且不可恢复）
                        </div>
                        <div className="form-grid-2" style={{ marginBottom: 8 }}>
                          <div>
                            <label className="form-label">实退金额 (¥)</label>
                            <input
                              type="number"
                              min="0"
                              className="input num"
                              value={toolInput}
                              onChange={(e) => setToolInput(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="form-label">退卡原因</label>
                            <input
                              className="input"
                              value={refundReason}
                              onChange={(e) => setRefundReason(e.target.value)}
                            />
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTool(null)}>取消</button>
                          <button type="button" className="btn btn-danger btn-sm" disabled={isBusy} onClick={() => handleRefund(card)}>
                            确认退卡并退款
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Member Recent Transactions */}
          <div className="card card-pad">
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h3 className="card-title">近期消费与充值记录</h3>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>最近 {memberTxs.length} 条</span>
            </div>
            {memberTxs.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', fontSize: 13, color: 'var(--ink-muted)' }}>
                暂无消费或充值流水
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {memberTxs.map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span className={`badge ${txTypeBadgeClass(tx.type)}`}>{txTypeLabel(tx.type)}</span>
                        <span style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {(tx.items || []).map((i) => i.name).join('、')}
                        </span>
                      </div>
                      <div className="num" style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 4 }}>
                        {tx.createdAt} · {tx.paymentMethod} {tx.barber ? `· ${tx.barber}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div className="num" style={{ fontSize: 14, fontWeight: 700 }}>
                          {tx.cardDeductAmount > 0
                            ? `卡扣 ${formatMoneyExact(tx.cardDeductAmount)}`
                            : tx.visitsDelta !== 0
                            ? `${tx.visitsDelta > 0 ? '+' : ''}${tx.visitsDelta}次`
                            : formatMoneyExact(tx.amount)}
                        </div>
                        {tx.balanceAfter !== null && tx.balanceAfter !== undefined && (
                          <div className="num" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                            余 {formatMoney(tx.balanceAfter)}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="补打小票"
                        onClick={() => onOpenReceipt(tx)}
                      >
                        <Printer size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
