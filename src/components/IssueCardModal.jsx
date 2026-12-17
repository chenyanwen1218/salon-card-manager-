import React, { useState, useEffect } from 'react';
import { X, CreditCard, Sparkles, Check } from 'lucide-react';
import { api } from '../api';
import { formatMoney, formatDiscount, addDaysFromToday } from '../utils/format';

const PAYMENT_METHODS = ['微信支付', '支付宝', '现金', '银行卡'];

export default function IssueCardModal({ store, cardTemplates = [], existingMember = null, onClose, onSuccess, onNotify }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('男');
  const [birthday, setBirthday] = useState('');
  const [preferredBarber, setPreferredBarber] = useState(store?.barbers?.[0] || '');
  const [hairNotes, setHairNotes] = useState('');
  const [notes, setNotes] = useState('');

  const [cardType, setCardType] = useState('stored_value');
  const [selectedTplId, setSelectedTplId] = useState('');
  const [templateName, setTemplateName] = useState('储值尊享卡 · 充500送80');
  const [paid, setPaid] = useState(500);
  const [bonus, setBonus] = useState(80);
  const [discount, setDiscount] = useState(0.9);
  const [visitCount, setVisitCount] = useState(10);
  const [visitUnitLabel, setVisitUnitLabel] = useState('精剪洗吹');
  const [expiresAt, setExpiresAt] = useState(addDaysFromToday(730));
  const [cardNo, setCardNo] = useState('');
  const [pin, setPin] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('微信支付');
  const [barber, setBarber] = useState(existingMember?.preferredBarber || store?.barbers?.[0] || '');
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredTemplates = cardTemplates.filter((t) => t.type === cardType);

  useEffect(() => {
    const first = cardTemplates.find((t) => t.type === cardType);
    if (first) {
      applyTemplate(first);
    } else {
      setSelectedTplId('');
      if (cardType === 'stored_value') {
        setTemplateName('储值会员卡');
        setPaid(500);
        setBonus(50);
        setDiscount(0.9);
        setExpiresAt(addDaysFromToday(730));
      } else if (cardType === 'visit_card') {
        setTemplateName('项目次卡');
        setPaid(380);
        setBonus(0);
        setDiscount(1);
        setVisitCount(10);
        setVisitUnitLabel('精剪洗吹');
        setExpiresAt(addDaysFromToday(365));
      } else {
        setTemplateName('折扣会员卡');
        setPaid(99);
        setBonus(0);
        setDiscount(0.88);
        setExpiresAt(addDaysFromToday(730));
      }
    }
  }, [cardType]);

  function applyTemplate(tpl) {
    setSelectedTplId(tpl.id);
    setTemplateName(tpl.name);
    setPaid(tpl.price);
    setBonus(tpl.type === 'stored_value' ? tpl.bonus || 0 : 0);
    setDiscount(tpl.discount ?? 1);
    if (tpl.type === 'visit_card') {
      setVisitCount(tpl.visitCount || 10);
      setVisitUnitLabel(tpl.visitUnitLabel || '精剪洗吹');
    }
    setExpiresAt(addDaysFromToday(tpl.durationDays || 730));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!existingMember) {
      if (!name.trim()) return onNotify('error', '请输入顾客姓名');
      if (!phone.trim() || phone.trim().length < 7) return onNotify('error', '请输入有效的手机号');
    }
    if (cardType === 'visit_card' && Number(visitCount) <= 0) {
      return onNotify('error', '购卡次数必须大于 0');
    }
    if (pin && !/^\d{4,6}$/.test(pin.trim())) {
      return onNotify('error', '消费密码须为 4-6 位数字或留空');
    }

    setSubmitting(true);
    try {
      const cardPayload = {
        type: cardType,
        templateName: templateName.trim(),
        paid: Number(paid || 0),
        bonus: cardType === 'stored_value' ? Number(bonus || 0) : 0,
        discount: Number(discount || 1),
        visitCount: cardType === 'visit_card' ? Number(visitCount || 1) : null,
        visitUnitLabel: cardType === 'visit_card' ? visitUnitLabel.trim() : '',
        expiresAt,
        cardNo: cardNo.trim(),
        pin: pin.trim(),
        paymentMethod,
        barber,
        operator: store?.operator || '前台收银',
        remark: remark.trim(),
      };

      let result;
      if (existingMember) {
        result = await api.issueExtraCard(existingMember.id, cardPayload);
      } else {
        result = await api.createMember({
          name: name.trim(),
          phone: phone.trim(),
          gender,
          birthday,
          preferredBarber,
          hairNotes: hairNotes.trim(),
          notes: notes.trim(),
          paymentMethod,
          barber,
          operator: store?.operator || '前台收银',
          remark: remark.trim(),
          card: cardPayload,
        });
      }

      onNotify('success', `办卡成功！卡号 ${result.card.cardNo}`);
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
      <div className="modal-panel modal-panel-lg" onClick={(e) => e.stopPropagation()}>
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
              <CreditCard size={18} />
            </div>
            <div>
              <h3 className="modal-title">
                {existingMember ? `为 ${existingMember.name} 加办新会员卡` : '新顾客办卡开户'}
              </h3>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                支持储值卡、项目次卡与折扣卡，办卡完成可直接打印收银小票
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Customer info section */}
            {!existingMember ? (
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, color: 'var(--ink-primary)' }}>
                  一、顾客基本信息
                </div>
                <div className="form-grid-3">
                  <div>
                    <label className="form-label">顾客姓名 *</label>
                    <input
                      className="input"
                      placeholder="例如：张先生 / 李小姐"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">手机号码 *</label>
                    <input
                      className="input"
                      placeholder="用于快速查找会员卡"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">性别 / 生日</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <select className="select" style={{ width: 86 }} value={gender} onChange={(e) => setGender(e.target.value)}>
                        <option value="男">男</option>
                        <option value="女">女</option>
                      </select>
                      <input
                        type="date"
                        className="input"
                        value={birthday}
                        onChange={(e) => setBirthday(e.target.value)}
                        title="生日（用于生日提醒）"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginTop: 12 }}>
                  <div>
                    <label className="form-label">指定发型师（选填）</label>
                    <select
                      className="select"
                      value={preferredBarber}
                      onChange={(e) => {
                        setPreferredBarber(e.target.value);
                        setBarber(e.target.value);
                      }}
                    >
                      <option value="">无固定指定</option>
                      {(store?.barbers || []).map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">发型偏好 / 顾客备注（选填）</label>
                    <input
                      className="input"
                      placeholder="例如：两侧铲青、偏冷茶棕、少打薄"
                      value={hairNotes}
                      onChange={(e) => setHairNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ) : (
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
                  <span style={{ fontWeight: 700 }}>{existingMember.name}</span>
                  <span className="num" style={{ marginLeft: 10, color: 'var(--ink-secondary)', fontSize: 13 }}>
                    {existingMember.phone}
                  </span>
                </div>
                <span className="badge badge-gold">当前已持有 {(existingMember.cards || []).length} 张卡</span>
              </div>
            )}

            {/* Card Type & Templates */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>二、选择卡种与方案</div>
                <div className="segmented">
                  {[
                    { key: 'stored_value', label: '储值卡' },
                    { key: 'visit_card', label: '项目次卡' },
                    { key: 'discount_card', label: '折扣卡' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`segmented-btn ${cardType === item.key ? 'active' : ''}`}
                      onClick={() => setCardType(item.key)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTemplates.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))',
                    gap: 8,
                    marginBottom: 14,
                  }}
                >
                  {filteredTemplates.map((tpl) => {
                    const active = selectedTplId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        style={{
                          textAlign: 'left',
                          padding: '11px 13px',
                          borderRadius: 12,
                          border: active ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                          background: active ? 'var(--gold-soft)' : '#ffffff',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-primary)' }}>{tpl.name}</span>
                          {active && <Check size={14} color="var(--gold)" />}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>{tpl.description}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Customizable card parameters */}
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                <div className="form-grid-3">
                  <div>
                    <label className="form-label">卡片名称</label>
                    <input
                      className="input"
                      value={templateName}
                      onChange={(e) => {
                        setTemplateName(e.target.value);
                        setSelectedTplId('');
                      }}
                    />
                  </div>
                  <div>
                    <label className="form-label">
                      {cardType === 'stored_value' ? '实充金额 (¥)' : cardType === 'visit_card' ? '购卡实收 (¥)' : '开卡费/起充 (¥)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="input num"
                      value={paid}
                      onChange={(e) => {
                        setPaid(e.target.value);
                        setSelectedTplId('');
                      }}
                    />
                  </div>
                  {cardType === 'stored_value' ? (
                    <div>
                      <label className="form-label">赠送金额 (¥)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className="input num"
                        value={bonus}
                        onChange={(e) => {
                          setBonus(e.target.value);
                          setSelectedTplId('');
                        }}
                      />
                    </div>
                  ) : cardType === 'visit_card' ? (
                    <div>
                      <label className="form-label">包含总次数</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        className="input num"
                        value={visitCount}
                        onChange={(e) => {
                          setVisitCount(e.target.value);
                          setSelectedTplId('');
                        }}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="form-label">会员折扣（0.88 = 8.8折）</label>
                      <input
                        type="number"
                        min="0.1"
                        max="1"
                        step="0.01"
                        className="input num"
                        value={discount}
                        onChange={(e) => {
                          setDiscount(e.target.value);
                          setSelectedTplId('');
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="form-grid-3" style={{ marginTop: 12 }}>
                  {cardType === 'visit_card' ? (
                    <div>
                      <label className="form-label">适用项目名称</label>
                      <input
                        className="input"
                        placeholder="例如：精剪洗吹"
                        value={visitUnitLabel}
                        onChange={(e) => setVisitUnitLabel(e.target.value)}
                      />
                    </div>
                  ) : cardType === 'stored_value' ? (
                    <div>
                      <label className="form-label">会员折扣（0.9 = 9折，1 = 无折扣）</label>
                      <input
                        type="number"
                        min="0.1"
                        max="1"
                        step="0.01"
                        className="input num"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="form-label">生效预览</label>
                      <div style={{ padding: '9px 12px', borderRadius: 10, background: '#fff', border: '1px solid var(--border)', fontSize: 13 }}>
                        全场享 <strong style={{ color: 'var(--gold)' }}>{formatDiscount(discount)}</strong>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="form-label">有效期至</label>
                    <input
                      type="date"
                      className="input num"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="form-label">实体卡号（留空自动生成）</label>
                    <input
                      className="input num"
                      placeholder="如刷卡可直接输入"
                      value={cardNo}
                      onChange={(e) => setCardNo(e.target.value)}
                    />
                  </div>
                </div>

                {cardType === 'stored_value' && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: '9px 12px',
                      borderRadius: 10,
                      background: '#fff',
                      border: '1px solid var(--gold-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 13,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink-secondary)' }}>
                      <Sparkles size={14} color="var(--gold)" /> 开卡到账预览
                    </span>
                    <span>
                      实充 <strong className="num">{formatMoney(paid)}</strong> + 赠送 <strong className="num">{formatMoney(bonus)}</strong> = 卡内到账{' '}
                      <strong className="num" style={{ color: 'var(--gold)', fontSize: 15 }}>
                        {formatMoney(Number(paid || 0) + Number(bonus || 0))}
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Payment & optional PIN */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>三、收款与安全选项</div>
              <div className="form-grid-3">
                <div>
                  <label className="form-label">收款方式</label>
                  <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">接待 / 办卡发型师</label>
                  <select className="select" value={barber} onChange={(e) => setBarber(e.target.value)}>
                    <option value="">不指定</option>
                    {(store?.barbers || []).map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">消费密码（选填 4-6 位数字）</label>
                  <input
                    type="password"
                    maxLength={6}
                    className="input num"
                    placeholder="留空则消费无需密码"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <label className="form-label">办卡备注（选填）</label>
                <input
                  className="input"
                  placeholder="例如：老客转介绍、赠送一次洗吹等"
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
              {submitting ? '正在开卡...' : `确认办卡 · 实收 ${formatMoney(paid)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
