import React, { useState } from 'react';
import { X, Wallet, PlusCircle } from 'lucide-react';
import { api } from '../api';
import { formatMoney, addDaysFromToday } from '../utils/format';

const PAYMENT_METHODS = ['微信支付', '支付宝', '现金', '银行卡'];

const PRESET_RECHARGES = [
  { amount: 300, bonus: 30, label: '充300送30' },
  { amount: 500, bonus: 80, label: '充500送80' },
  { amount: 1000, bonus: 200, label: '充1000送200' },
  { amount: 2000, bonus: 500, label: '充2000送500' },
];

export default function RechargeModal({ member, card, store, onClose, onSuccess, onNotify }) {
  const isVisit = card.type === 'visit_card';
  const [amount, setAmount] = useState(isVisit ? 180 : 500);
  const [bonus, setBonus] = useState(isVisit ? 0 : 80);
  const [addVisits, setAddVisits] = useState(5);
  const [paymentMethod, setPaymentMethod] = useState('微信支付');
  const [barber, setBarber] = useState(member.preferredBarber || store?.barbers?.[0] || '');
  const [extendDays, setExtendDays] = useState(0);
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isVisit && Number(addVisits) <= 0) {
      return onNotify('error', '续次数量必须大于 0');
    }
    if (!isVisit && Number(amount) <= 0 && Number(bonus) <= 0) {
      return onNotify('error', '实充金额或赠送金额不能都为 0');
    }

    setSubmitting(true);
    try {
      const payload = {
        paymentMethod,
        barber,
        operator: store?.operator || '前台收银',
        remark: remark.trim(),
      };
      if (extendDays > 0) {
        payload.expiresAt = addDaysFromToday(extendDays);
      }
      if (isVisit) {
        payload.addVisits = Number(addVisits);
        payload.amount = Number(amount || 0);
      } else {
        payload.amount = Number(amount || 0);
        payload.bonus = Number(bonus || 0);
      }

      const result = await api.rechargeCard(member.id, card.id, payload);
      onNotify(
        'success',
        isVisit
          ? `续次成功！当前余 ${result.card.remainingVisits} 次`
          : `充值成功！当前余额 ${formatMoney(result.card.balance)}`
      );
      onSuccess(result);
      onClose();
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--gold-soft)',
                color: 'var(--gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isVisit ? <PlusCircle size={18} /> : <Wallet size={18} />}
            </div>
            <div>
              <h3 className="modal-title">{isVisit ? '次卡续次充值' : '会员卡续充'}</h3>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {member.name} · {card.cardNo} · {card.templateName}
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Current card status */}
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {isVisit ? '当前剩余次数' : '当前卡内余额'}
                </div>
                <div className="num" style={{ fontSize: 22, fontWeight: 800, marginTop: 2 }}>
                  {isVisit ? `${card.remainingVisits ?? 0} 次` : formatMoney(card.balance)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>充值后预计</div>
                <div className="num" style={{ fontSize: 20, fontWeight: 800, color: 'var(--gold)', marginTop: 2 }}>
                  {isVisit
                    ? `${(card.remainingVisits || 0) + Number(addVisits || 0)} 次`
                    : formatMoney(Number(card.balance || 0) + Number(amount || 0) + Number(bonus || 0))}
                </div>
              </div>
            </div>

            {!isVisit ? (
              <>
                <div>
                  <label className="form-label">快捷充值档位</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                    {PRESET_RECHARGES.map((p) => {
                      const active = Number(amount) === p.amount && Number(bonus) === p.bonus;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          className={`btn ${active ? 'btn-gold' : 'btn-secondary'}`}
                          onClick={() => {
                            setAmount(p.amount);
                            setBonus(p.bonus);
                          }}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-grid-2">
                  <div>
                    <label className="form-label">本次实充金额 (¥)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label">本次赠送金额 (¥)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={bonus}
                      onChange={(e) => setBonus(e.target.value)}
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="form-label">快捷续次</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[5, 10, 12, 20].map((v) => (
                      <button
                        key={v}
                        type="button"
                        className={`btn btn-sm ${Number(addVisits) === v ? 'btn-gold' : 'btn-secondary'}`}
                        style={{ flex: 1 }}
                        onClick={() => setAddVisits(v)}
                      >
                        +{v} 次
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-grid-2">
                  <div>
                    <label className="form-label">续加次数</label>
                    <input
                      type="number"
                      min="1"
                      className="input num"
                      value={addVisits}
                      onChange={(e) => setAddVisits(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label">实收金额 (¥)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-grid-2">
              <div>
                <label className="form-label">收款方式</label>
                <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">有效延期（选填）</label>
                <select
                  className="select"
                  value={extendDays}
                  onChange={(e) => setExtendDays(Number(e.target.value))}
                >
                  <option value={0}>保持原有效期 ({card.expiresAt || '长期'})</option>
                  <option value={365}>从今天顺延 1 年</option>
                  <option value={730}>从今天顺延 2 年</option>
                  <option value={1095}>从今天顺延 3 年</option>
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="form-label">经办发型师</label>
                <select className="select" value={barber} onChange={(e) => setBarber(e.target.value)}>
                  <option value="">不指定</option>
                  {(store?.barbers || []).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">备注</label>
                <input
                  className="input"
                  placeholder="选填"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn btn-gold" disabled={submitting}>
              {submitting
                ? '处理中...'
                : isVisit
                ? `确认续 ${addVisits} 次 · 实收 ${formatMoney(amount)}`
                : `确认充值 · 实收 ${formatMoney(amount)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
