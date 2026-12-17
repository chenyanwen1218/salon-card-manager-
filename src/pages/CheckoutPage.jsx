import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  UserCheck,
  UserX,
  Plus,
  Minus,
  Trash2,
  Lock,
  Scissors,
  AlertTriangle,
  Sparkles,
  CreditCard,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api';
import { formatMoney, formatMoneyExact, formatDiscount, cardTypeLabel } from '../utils/format';

const PAYMENT_METHODS = ['微信支付', '支付宝', '现金', '银行卡'];

export default function CheckoutPage({
  members = [],
  services = [],
  store,
  preselectedMemberId,
  preselectedCardId,
  onClearPreselect,
  onOpenIssueCard,
  onSuccess,
  onNotify,
}) {
  const [customerMode, setCustomerMode] = useState('member'); // 'member' | 'walk_in'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState(preselectedMemberId || '');
  const [selectedCardId, setSelectedCardId] = useState(preselectedCardId || '');

  const [cart, setCart] = useState([]);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [visitsToDeduct, setVisitsToDeduct] = useState(1);
  const [cashExtra, setCashExtra] = useState(0);
  const [discountPaySource, setDiscountPaySource] = useState('cash'); // for discount_card: 'cash' | 'balance'
  const [paymentMethod, setPaymentMethod] = useState('微信支付');
  const [barber, setBarber] = useState(store?.barbers?.[0] || '');
  const [pin, setPin] = useState('');
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync if navigated directly from MemberDetailDrawer or Dashboard
  useEffect(() => {
    if (preselectedMemberId) {
      setCustomerMode('member');
      setSelectedMemberId(preselectedMemberId);
      const m = members.find((x) => x.id === preselectedMemberId);
      const targetCard =
        (preselectedCardId && m?.cards?.find((c) => c.id === preselectedCardId && c.status === 'active')) ||
        m?.cards?.find((c) => c.status === 'active');
      setSelectedCardId(targetCard ? targetCard.id : '');
      onClearPreselect?.();
    }
  }, [preselectedMemberId, preselectedCardId, members]);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const activeCards = useMemo(
    () => (selectedMember?.cards || []).filter((c) => c.status === 'active'),
    [selectedMember]
  );

  const selectedCard = useMemo(() => {
    if (!activeCards.length) return null;
    return activeCards.find((c) => c.id === selectedCardId) || activeCards[0];
  }, [activeCards, selectedCardId]);

  useEffect(() => {
    if (selectedCard) {
      setSelectedCardId(selectedCard.id);
      setPin('');
      if (selectedCard.type === 'visit_card') {
        setDiscountPaySource('cash');
      } else if (selectedCard.type === 'discount_card') {
        setDiscountPaySource(selectedCard.balance > 0 ? 'balance' : 'cash');
      }
    }
  }, [selectedCard?.id]);

  const memberSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return members
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          (m.cards || []).some((c) => c.cardNo.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [members, searchQuery]);

  const enabledServices = useMemo(() => services.filter((s) => s.enabled !== false), [services]);
  const categories = useMemo(() => ['全部', ...Array.from(new Set(enabledServices.map((s) => s.category || '其他')))], [enabledServices]);
  const [activeCategory, setActiveCategory] = useState('全部');

  const visibleServices =
    activeCategory === '全部'
      ? enabledServices
      : enabledServices.filter((s) => (s.category || '其他') === activeCategory);

  const originalTotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0),
    [cart]
  );

  const effectiveDiscount =
    customerMode === 'member' && selectedCard && selectedCard.type !== 'visit_card'
      ? Number(selectedCard.discount || 1)
      : 1;

  const discountedTotal = Math.round(originalTotal * effectiveDiscount * 100) / 100;

  function addServiceToCart(srv) {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.id === srv.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { id: srv.id, name: srv.name, price: Number(srv.price), qty: 1 }];
    });
  }

  function addCustomItem(e) {
    e.preventDefault();
    const label = customItemName.trim();
    const price = Number(customItemPrice);
    if (!label) return onNotify('error', '请输入自定义项目名称');
    if (Number.isNaN(price) || price < 0) return onNotify('error', '请输入有效金额');
    setCart((prev) => [...prev, { id: `custom-${Date.now()}`, name: label, price, qty: 1 }]);
    setCustomItemName('');
    setCustomItemPrice('');
  }

  function updateQty(id, delta) {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  function removeItem(id) {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }

  function resetForm() {
    setCart([]);
    setVisitsToDeduct(1);
    setCashExtra(0);
    setPin('');
    setRemark('');
  }

  async function handleConfirmCheckout() {
    if (customerMode === 'walk_in') {
      if (cart.length === 0) return onNotify('error', '请先选择至少一项消费项目');
      setSubmitting(true);
      try {
        const res = await api.consume({
          mode: 'walk_in',
          items: cart.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
          paymentMethod,
          barber,
          operator: store?.operator || '前台收银',
          remark,
        });
        onNotify('success', `散客收银完成，实收 ${formatMoneyExact(res.transaction.amount)}`);
        resetForm();
        onSuccess(res.transaction);
      } catch (err) {
        onNotify('error', err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Member checkout
    if (!selectedMember) return onNotify('error', '请先搜索并选择会员');
    if (!selectedCard) return onNotify('error', '该会员名下暂无可用状态的会员卡');
    if (cart.length === 0 && selectedCard.type !== 'visit_card') {
      return onNotify('error', '请先选择消费项目');
    }

    setSubmitting(true);
    try {
      let payload;
      if (selectedCard.type === 'visit_card') {
        payload = {
          mode: 'visit_card',
          memberId: selectedMember.id,
          cardId: selectedCard.id,
          visitsToDeduct: Number(visitsToDeduct),
          cashExtra: Number(cashExtra || 0),
          paymentMethod,
          items: cart.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
          barber,
          pin,
          operator: store?.operator || '前台收银',
          remark,
        };
      } else if (selectedCard.type === 'stored_value') {
        payload = {
          mode: 'stored_value',
          memberId: selectedMember.id,
          cardId: selectedCard.id,
          items: cart.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
          discount: selectedCard.discount || 1,
          pin,
          barber,
          operator: store?.operator || '前台收银',
          remark,
        };
      } else {
        payload = {
          mode: 'discount_card',
          memberId: selectedMember.id,
          cardId: selectedCard.id,
          paySource: discountPaySource,
          items: cart.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
          discount: selectedCard.discount || 1,
          paymentMethod,
          pin,
          barber,
          operator: store?.operator || '前台收银',
          remark,
        };
      }

      const res = await api.consume(payload);
      onNotify('success', '会员消费结算成功！');
      resetForm();
      onSuccess(res.transaction);
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="checkout-grid">
      {/* Left Column: Customer Selection & Service Menu */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Customer Selector Card */}
        <div className="card card-pad">
          <div className="card-header" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="segmented">
                <button
                  type="button"
                  className={`segmented-btn ${customerMode === 'member' ? 'active' : ''}`}
                  onClick={() => setCustomerMode('member')}
                >
                  <UserCheck size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
                  会员卡扣费
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${customerMode === 'walk_in' ? 'active' : ''}`}
                  onClick={() => {
                    setCustomerMode('walk_in');
                    setPin('');
                  }}
                >
                  <UserX size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
                  散客原价收银
                </button>
              </div>
            </div>
            {customerMode === 'member' && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpenIssueCard(null)}>
                <CreditCard size={13} /> 现场办卡
              </button>
            )}
          </div>

          {customerMode === 'member' ? (
            <div>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  color="var(--ink-muted)"
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  className="input"
                  style={{ paddingLeft: 34 }}
                  placeholder="搜会员姓名 / 手机号 / 实体卡号..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery.trim() && (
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
                      zIndex: 25,
                      overflow: 'hidden',
                    }}
                  >
                    {memberSearchResults.length === 0 ? (
                      <div style={{ padding: '14px', fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center' }}>
                        未找到该会员
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          style={{ marginLeft: 10 }}
                          onClick={() => {
                            setSearchQuery('');
                            onOpenIssueCard(null);
                          }}
                        >
                          立即办卡
                        </button>
                      </div>
                    ) : (
                      memberSearchResults.map((m) => {
                        const actCount = (m.cards || []).filter((c) => c.status === 'active').length;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedMemberId(m.id);
                              const first = (m.cards || []).find((c) => c.status === 'active');
                              setSelectedCardId(first ? first.id : '');
                              setBarber(m.preferredBarber || store?.barbers?.[0] || '');
                              setSearchQuery('');
                              setPin('');
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '10px 14px',
                              border: 'none',
                              borderBottom: '1px solid var(--border)',
                              background: '#ffffff',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <div>
                              <span style={{ fontWeight: 700 }}>{m.name}</span>
                              <span className="num" style={{ marginLeft: 10, fontSize: 12.5, color: 'var(--ink-muted)' }}>
                                {m.phone}
                              </span>
                              {m.preferredBarber && (
                                <span className="badge badge-neutral" style={{ marginLeft: 8 }}>{m.preferredBarber}</span>
                              )}
                            </div>
                            <span className="badge badge-gold">{actCount} 张可用卡</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {selectedMember ? (
                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 12,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 16, fontWeight: 800 }}>{selectedMember.name}</span>
                        <span className="num" style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{selectedMember.phone}</span>
                        {selectedMember.preferredBarber && (
                          <span className="badge badge-gold">指定：{selectedMember.preferredBarber}</span>
                        )}
                      </div>
                      {selectedMember.hairNotes && (
                        <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
                          <Scissors size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                          发型偏好：{selectedMember.hairNotes}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setSelectedMemberId('');
                        setSelectedCardId('');
                      }}
                    >
                      更换会员
                    </button>
                  </div>

                  {/* Active Card Picker */}
                  {activeCards.length === 0 ? (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        background: 'var(--status-warn-bg)',
                        color: 'var(--status-warn)',
                        fontSize: 13,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <AlertTriangle size={16} />
                      该会员名下暂无可用会员卡（可能已挂失或已退卡），请办新卡或改用散客收银。
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))', gap: 10 }}>
                      {activeCards.map((c) => {
                        const active = selectedCard?.id === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedCardId(c.id)}
                            style={{
                              textAlign: 'left',
                              padding: '12px 14px',
                              borderRadius: 12,
                              border: active ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                              background: active ? 'var(--gold-soft)' : '#ffffff',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: 13, fontWeight: 700 }}>{c.templateName}</span>
                              <span className="badge badge-gold">{cardTypeLabel(c.type)}</span>
                            </div>
                            <div className="num" style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                              {c.cardNo}
                            </div>
                            <div className="num" style={{ marginTop: 8, fontSize: 16, fontWeight: 800, color: 'var(--ink-primary)' }}>
                              {c.type === 'visit_card'
                                ? `余 ${c.remainingVisits ?? 0} 次（${c.visitUnitLabel}）`
                                : c.type === 'discount_card'
                                ? `${formatDiscount(c.discount)}${c.balance > 0 ? ` · 余 ${formatMoney(c.balance)}` : ''}`
                                : `余额 ${formatMoneyExact(c.balance)} · ${formatDiscount(c.discount)}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ marginTop: 12, fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  提示：可先搜索选择会员，或在左侧切换为「散客原价收银」直接点单收款。
                </div>
              )}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
              当前为<strong>散客收银模式</strong>，按项目原价计费，支持微信、支付宝、现金或银行卡结算。
            </div>
          )}
        </div>

        {/* Service Catalog Card */}
        <div className="card card-pad">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h3 className="card-title">快捷点选服务项目</h3>
              <p className="card-desc">点击项目加入右侧结算单，支持加减数量或手输金额</p>
            </div>
            <div className="segmented" style={{ flexWrap: 'wrap' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`segmented-btn ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="service-grid">
            {visibleServices.map((srv) => (
              <button
                key={srv.id}
                type="button"
                className="service-tile"
                onClick={() => addServiceToCart(srv)}
              >
                <div className="service-tile-name">{srv.name}</div>
                <div className="service-tile-meta">
                  <span>{srv.durationMin || 30} 分钟</span>
                  <strong className="num" style={{ fontSize: 15, color: 'var(--gold)' }}>
                    {formatMoney(srv.price)}
                  </strong>
                </div>
              </button>
            ))}
          </div>

          {/* Custom item / manual amount entry */}
          <form
            onSubmit={addCustomItem}
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <input
              className="input"
              style={{ flex: '1 1 160px' }}
              placeholder="自定义项目名（如：加做造型 / 洗发水）"
              value={customItemName}
              onChange={(e) => setCustomItemName(e.target.value)}
            />
            <input
              type="number"
              min="0"
              className="input num"
              style={{ width: 110 }}
              placeholder="金额 ¥"
              value={customItemPrice}
              onChange={(e) => setCustomItemPrice(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm">
              <Plus size={14} /> 加一项
            </button>
          </form>
        </div>
      </div>

      {/* Right Column: Settlement Cart */}
      <div
        className="card card-pad"
        style={{
          position: 'sticky',
          top: 84,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h3 className="card-title">本次结算清单</h3>
          {cart.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCart([])}>
              清空
            </button>
          )}
        </div>

        {/* Cart items */}
        {cart.length === 0 ? (
          <div
            style={{
              padding: '28px 16px',
              textAlign: 'center',
              border: '1px dashed var(--border-strong)',
              borderRadius: 12,
              color: 'var(--ink-muted)',
              fontSize: 13,
            }}
          >
            {selectedCard?.type === 'visit_card'
              ? '次卡可直接扣次核销，也可在左侧点选对应项目'
              : '请在左侧点击服务项目加入结算单'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {cart.map((item) => {
              const lineFinal = Math.round(item.price * item.qty * effectiveDiscount * 100) / 100;
              return (
                <div
                  key={item.id}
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
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{item.name}</div>
                    <div className="num" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {formatMoney(item.price)} × {item.qty}
                      {effectiveDiscount < 0.999 && (
                        <span> → 折后 {formatMoneyExact(lineFinal)}</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.id, -1)}>
                      <Minus size={12} />
                    </button>
                    <span className="num" style={{ width: 20, textAlign: 'center', fontWeight: 700, fontSize: 13 }}>
                      {item.qty}
                    </span>
                    <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '4px 7px' }} onClick={() => updateQty(item.id, 1)}>
                      <Plus size={12} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '4px 6px', color: 'var(--status-danger)' }} onClick={() => removeItem(item.id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Calculation & Card Specific Controls */}
        {customerMode === 'member' && selectedCard?.type === 'visit_card' ? (
          <div style={{ padding: 14, borderRadius: 12, background: 'var(--gold-soft)', border: '1px solid var(--gold-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>扣减次卡次数</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setVisitsToDeduct((v) => Math.max(1, v - 1))}
                >
                  <Minus size={12} />
                </button>
                <span className="num" style={{ fontSize: 18, fontWeight: 800, minWidth: 36, textAlign: 'center' }}>
                  {visitsToDeduct} 次
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setVisitsToDeduct((v) => Math.min(selectedCard.remainingVisits || 1, v + 1))}
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
              核销后剩余 <strong className="num">{Math.max(0, (selectedCard.remainingVisits || 0) - visitsToDeduct)}</strong> 次
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label className="form-label" style={{ margin: 0, whiteSpace: 'nowrap' }}>额外现付补差 ¥</label>
              <input
                type="number"
                min="0"
                className="input num"
                value={cashExtra}
                onChange={(e) => setCashExtra(e.target.value)}
              />
            </div>
            {Number(cashExtra) > 0 && (
              <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>{pm}</option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ink-secondary)' }}>
              <span>项目原价合计</span>
              <span className="num">{formatMoneyExact(originalTotal)}</span>
            </div>

            {effectiveDiscount < 0.999 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--gold)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={13} /> 会员折扣（{formatDiscount(effectiveDiscount)}）
                </span>
                <span className="num">优惠 -{formatMoneyExact(originalTotal - discountedTotal)}</span>
              </div>
            )}

            {customerMode === 'member' && selectedCard?.type === 'discount_card' && (
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${discountPaySource === 'cash' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => setDiscountPaySource('cash')}
                >
                  折扣后现付
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${discountPaySource === 'balance' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  disabled={(selectedCard.balance || 0) < discountedTotal}
                  onClick={() => setDiscountPaySource('balance')}
                >
                  卡扣余额 ({formatMoney(selectedCard.balance)})
                </button>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                paddingTop: 8,
                borderTop: '1px solid var(--border)',
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 700 }}>
                {customerMode === 'member' && (selectedCard?.type === 'stored_value' || discountPaySource === 'balance')
                  ? '卡扣金额'
                  : '应收金额'}
              </span>
              <span className="num" style={{ fontSize: 26, fontWeight: 800, color: 'var(--ink-primary)' }}>
                {formatMoneyExact(discountedTotal)}
              </span>
            </div>

            {customerMode === 'member' && (selectedCard?.type === 'stored_value' || discountPaySource === 'balance') && (
              <div className="num" style={{ fontSize: 12, color: 'var(--ink-secondary)', textAlign: 'right' }}>
                卡内余额 {formatMoneyExact(selectedCard?.balance || 0)} → 扣后余{' '}
                <strong>{formatMoneyExact(Math.max(0, (selectedCard?.balance || 0) - discountedTotal))}</strong>
              </div>
            )}
          </div>
        )}

        {/* Payment method (when paying cash/digital) */}
        {!(
          customerMode === 'member' &&
          (selectedCard?.type === 'stored_value' ||
            (selectedCard?.type === 'discount_card' && discountPaySource === 'balance') ||
            (selectedCard?.type === 'visit_card' && Number(cashExtra) <= 0))
        ) && (
          <div>
            <label className="form-label">收款方式</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(72px, 1fr))', gap: 6 }}>
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm}
                  type="button"
                  className={`btn btn-sm ${paymentMethod === pm ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPaymentMethod(pm)}
                >
                  {pm}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Optional PIN if card has PIN */}
        {customerMode === 'member' && selectedCard?.pin && (
          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Lock size={12} /> 该卡已开启消费密码（请向顾客核实）
            </label>
            <input
              type="password"
              maxLength={6}
              className="input num"
              placeholder="输入 4-6 位消费密码"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </div>
        )}

        <div className="form-grid-2">
          <div>
            <label className="form-label">服务发型师</label>
            <select className="select" value={barber} onChange={(e) => setBarber(e.target.value)}>
              <option value="">不指定</option>
              {(store?.barbers || []).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">小票备注</label>
            <input
              className="input"
              placeholder="选填"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="btn btn-gold btn-lg"
          disabled={submitting}
          onClick={handleConfirmCheckout}
        >
          {submitting ? (
            '正在结算...'
          ) : (
            <>
              <CheckCircle2 size={18} /> 确认结算并出小票
            </>
          )}
        </button>
      </div>
    </div>
  );
}
