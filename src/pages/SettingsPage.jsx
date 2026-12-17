import React, { useState, useRef, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  Store,
  CreditCard,
  Scissors,
  Database,
  ShieldCheck,
  Smartphone,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Save,
  Copy,
  Check,
  LogOut,
  KeyRound,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../api';
import { formatMoney, formatDiscount, cardTypeLabel } from '../utils/format';

export default function SettingsPage({ db, initialTab = 'store', onRefresh, onNotify, onLogout }) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [storeForm, setStoreForm] = useState({ ...db.store });
  const [newBarber, setNewBarber] = useState('');
  const [savingStore, setSavingStore] = useState(false);

  // Admin password form
  const [pwdForm, setPwdForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const lanUrls = db.lanUrls || [];
  const mobileUrl = lanUrls[0] || db.localUrl || window.location.origin;

  useEffect(() => {
    let cancelled = false;
    if (mobileUrl) {
      QRCode.toDataURL(mobileUrl, {
        width: 180,
        margin: 1,
        color: { dark: '#141418', light: '#ffffff' },
      })
        .then((url) => {
          if (!cancelled) setQrDataUrl(url);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [mobileUrl]);

  async function handleCopyMobileUrl() {
    try {
      await navigator.clipboard.writeText(mobileUrl);
      setCopiedUrl(true);
      onNotify('success', '手机访问地址已复制到剪贴板');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onNotify('info', `请手动输入：${mobileUrl}`);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwdForm.newPassword.length < 4) {
      return onNotify('error', '新密码长度至少 4 位');
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      return onNotify('error', '两次输入的新密码不一致');
    }
    setSavingPwd(true);
    try {
      await api.changePassword(pwdForm);
      onNotify('success', '管理员密码已更新');
      setPwdForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setSavingPwd(false);
    }
  }

  async function handleDownloadBackup() {
    try {
      await api.downloadBackup();
      onNotify('success', '已下载完整数据备份');
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  // New Card Template state
  const [tplForm, setTplForm] = useState({
    type: 'stored_value',
    name: '',
    tag: '推荐',
    price: 500,
    bonus: 80,
    discount: 0.9,
    durationDays: 730,
    visitCount: 10,
    visitUnitLabel: '精剪洗吹',
    description: '',
  });

  // New Service state
  const [srvForm, setSrvForm] = useState({
    name: '',
    category: '剪发',
    price: 58,
    durationMin: 30,
  });
  const [editingSrv, setEditingSrv] = useState(null);

  const fileInputRef = useRef(null);

  async function handleSaveStore(e) {
    e.preventDefault();
    setSavingStore(true);
    try {
      await api.updateStore(storeForm);
      onNotify('success', '门店与小票设置已保存');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    } finally {
      setSavingStore(false);
    }
  }

  function handleAddBarber() {
    const name = newBarber.trim();
    if (!name) return;
    if ((storeForm.barbers || []).includes(name)) return onNotify('info', '该发型师已在列表中');
    setStoreForm({ ...storeForm, barbers: [...(storeForm.barbers || []), name] });
    setNewBarber('');
  }

  function handleRemoveBarber(name) {
    setStoreForm({ ...storeForm, barbers: (storeForm.barbers || []).filter((b) => b !== name) });
  }

  async function handleAddTemplate(e) {
    e.preventDefault();
    if (!tplForm.name.trim()) return onNotify('error', '请填写卡方案名称');
    try {
      await api.createCardTemplate({
        ...tplForm,
        price: Number(tplForm.price || 0),
        bonus: tplForm.type === 'stored_value' ? Number(tplForm.bonus || 0) : 0,
        discount: Number(tplForm.discount || 1),
        durationDays: Number(tplForm.durationDays || 730),
        visitCount: tplForm.type === 'visit_card' ? Number(tplForm.visitCount || 10) : null,
      });
      onNotify('success', '新会员卡方案已添加');
      setTplForm({ ...tplForm, name: '', description: '' });
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleDeleteTemplate(id) {
    try {
      await api.deleteCardTemplate(id);
      onNotify('success', '卡方案已删除');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleAddService(e) {
    e.preventDefault();
    if (!srvForm.name.trim()) return onNotify('error', '请填写项目名称');
    try {
      await api.createService({
        ...srvForm,
        price: Number(srvForm.price || 0),
        durationMin: Number(srvForm.durationMin || 30),
      });
      onNotify('success', '服务项目已添加');
      setSrvForm({ ...srvForm, name: '' });
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleSaveServiceEdit(srv) {
    try {
      await api.updateService(srv.id, {
        name: srv.name,
        category: srv.category,
        price: Number(srv.price),
        durationMin: Number(srv.durationMin || 30),
        enabled: srv.enabled !== false,
      });
      setEditingSrv(null);
      onNotify('success', '项目已更新');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleDeleteService(id) {
    try {
      await api.deleteService(id);
      onNotify('success', '项目已删除');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  async function handleRestoreFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!window.confirm(`确认使用备份文件覆盖当前所有数据吗？（文件共含 ${(parsed.members || []).length} 位会员）`)) {
        e.target.value = '';
        return;
      }
      await api.restoreBackup(parsed);
      onNotify('success', '数据已从备份文件恢复');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message || '备份文件解析失败');
    } finally {
      e.target.value = '';
    }
  }

  async function handleResetData(mode) {
    const promptText =
      mode === 'empty'
        ? '确认清空全部演示顾客与流水数据吗？（保留门店设置、卡方案模板和价目表，适合正式开业前初始化！）'
        : '确认恢复演示数据吗？当前顾客与流水数据将被重置为演示样例。';
    if (!window.confirm(promptText)) return;
    try {
      await api.resetData(mode);
      onNotify('success', mode === 'empty' ? '已清空演示数据，现在可以开始正式办卡！' : '已恢复演示数据');
      onRefresh();
    } catch (err) {
      onNotify('error', err.message);
    }
  }

  const tabs = [
    { key: 'store', label: '门店与小票设置', icon: Store },
    { key: 'security', label: '管理员与手机访问', icon: ShieldCheck },
    { key: 'templates', label: '会员卡方案模板', icon: CreditCard },
    { key: 'services', label: '服务项目价目表', icon: Scissors },
    { key: 'data', label: '数据备份与恢复', icon: Database },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              className={`btn ${tab === t.key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab(t.key)}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'store' && (
        <form className="card card-pad" onSubmit={handleSaveStore} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h3 className="card-title">门店抬头与收银小票信息</h3>
            <p className="card-desc">修改后将同步显示在左侧导航与打印小票顶部</p>
          </div>

          <div className="form-grid-2">
            <div>
              <label className="form-label">理发店 / 沙龙名称</label>
              <input
                className="input"
                value={storeForm.name || ''}
                onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label">门店联系电话</label>
              <input
                className="input"
                value={storeForm.phone || ''}
                onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <label className="form-label">门店地址（显示在小票上）</label>
              <input
                className="input"
                value={storeForm.address || ''}
                onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label">前台默认操作员名称</label>
              <input
                className="input"
                value={storeForm.operator || ''}
                onChange={(e) => setStoreForm({ ...storeForm, operator: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="form-label">小票底部温馨提示</label>
            <input
              className="input"
              value={storeForm.receiptFooter || ''}
              onChange={(e) => setStoreForm({ ...storeForm, receiptFooter: e.target.value })}
            />
          </div>

          {/* Barbers List */}
          <div style={{ paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <label className="form-label">店内发型师团队（用于办卡指定与收银选择）</label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10, maxWidth: 420 }}>
              <input
                className="input"
                placeholder="输入发型师花名或称呼，例如：阿凯"
                value={newBarber}
                onChange={(e) => setNewBarber(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBarber();
                  }
                }}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddBarber}>
                <Plus size={15} /> 添加
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(storeForm.barbers || []).map((b) => (
                <span
                  key={b}
                  className="badge badge-gold"
                  style={{ padding: '6px 10px', fontSize: 13, gap: 8 }}
                >
                  {b}
                  <button
                    type="button"
                    onClick={() => handleRemoveBarber(b)}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', padding: 0 }}
                    title="移除"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-gold" disabled={savingStore}>
              <Save size={15} /> {savingStore ? '保存中...' : '保存门店设置'}
            </button>
          </div>
        </form>
      )}

      {tab === 'security' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 18 }}>
          {/* Admin Password Card */}
          <form className="card card-pad" onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                <KeyRound size={18} />
              </div>
              <div>
                <h3 className="card-title">修改管理员登录密码</h3>
                <p className="card-desc">所有顾客余额、手机号与退卡设置均需登录后查看</p>
              </div>
            </div>

            {db.isDefaultPassword && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--status-warn-bg)',
                  color: 'var(--status-warn)',
                  fontSize: 12.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>当前仍在使用初始默认密码 <strong>123456</strong>，建议立即修改。</span>
              </div>
            )}

            <div>
              <label className="form-label">当前原密码</label>
              <input
                type="password"
                className="input"
                placeholder="输入当前管理员密码"
                value={pwdForm.oldPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, oldPassword: e.target.value })}
                autoComplete="current-password"
                required
              />
            </div>
            <div className="form-grid-2">
              <div>
                <label className="form-label">新密码（4–32 位）</label>
                <input
                  type="password"
                  className="input"
                  placeholder="输入新密码"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div>
                <label className="form-label">确认新密码</label>
                <input
                  type="password"
                  className="input"
                  placeholder="再次输入新密码"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 4 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
                <LogOut size={14} /> 退出并锁屏
              </button>
              <button type="submit" className="btn btn-gold" disabled={savingPwd}>
                <Save size={15} /> {savingPwd ? '保存中...' : '确认修改密码'}
              </button>
            </div>
          </form>

          {/* Mobile LAN Access Card */}
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                <Smartphone size={18} />
              </div>
              <div>
                <h3 className="card-title">手机端打开方式（局域网免安装）</h3>
                <p className="card-desc">让手机和收银电脑连同一个 Wi-Fi，扫码或输网址即可办卡收银</p>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: 14,
                borderRadius: 14,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                flexWrap: 'wrap',
              }}
            >
              {qrDataUrl && (
                <div
                  style={{
                    padding: 8,
                    borderRadius: 12,
                    background: '#ffffff',
                    border: '1px solid var(--border)',
                    boxShadow: 'var(--shadow-sm)',
                    flexShrink: 0,
                  }}
                >
                  <img src={qrDataUrl} alt="手机扫码访问二维码" width={132} height={132} style={{ display: 'block' }} />
                </div>
              )}
              <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>推荐手机访问网址（连接同一 Wi-Fi）</div>
                <div
                  className="num"
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: 'var(--gold)',
                    marginTop: 4,
                    wordBreak: 'break-all',
                  }}
                >
                  {mobileUrl}
                </div>
                {lanUrls.length > 1 && (
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-secondary)' }}>
                    其他网卡地址：{lanUrls.slice(1).join(' / ')}
                  </div>
                )}
                <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyMobileUrl}>
                    {copiedUrl ? <Check size={14} color="var(--status-good)" /> : <Copy size={14} />}
                    {copiedUrl ? '已复制' : '复制手机网址'}
                  </button>
                </div>
              </div>
            </div>

            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
              提示：首次用手机连接时，如果手机打不开，请确认手机与电脑连着同一个路由器 Wi-Fi，并且允许 Node.js 通过 Windows 防火墙。所有数据依然统一保存在收银电脑本地。
            </div>
          </div>
        </div>
      )}

      {tab === 'templates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card card-pad">
            <div className="card-header">
              <div>
                <h3 className="card-title">新增会员卡方案模板</h3>
                <p className="card-desc">配置常用充值赠送、项目次卡或折扣卡方案，前台办卡一键选中</p>
              </div>
            </div>
            <form onSubmit={handleAddTemplate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-3">
                <div>
                  <label className="form-label">卡种类型</label>
                  <select
                    className="select"
                    value={tplForm.type}
                    onChange={(e) => setTplForm({ ...tplForm, type: e.target.value })}
                  >
                    <option value="stored_value">储值卡</option>
                    <option value="visit_card">项目次卡</option>
                    <option value="discount_card">折扣卡</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">方案名称 *</label>
                  <input
                    className="input"
                    placeholder="例如：储值卡 · 充800送150"
                    value={tplForm.name}
                    onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">实收售价 (¥)</label>
                  <input
                    type="number"
                    min="0"
                    className="input num"
                    value={tplForm.price}
                    onChange={(e) => setTplForm({ ...tplForm, price: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-3">
                {tplForm.type === 'stored_value' ? (
                  <div>
                    <label className="form-label">赠送金额 (¥)</label>
                    <input
                      type="number"
                      min="0"
                      className="input num"
                      value={tplForm.bonus}
                      onChange={(e) => setTplForm({ ...tplForm, bonus: e.target.value })}
                    />
                  </div>
                ) : tplForm.type === 'visit_card' ? (
                  <>
                    <div>
                      <label className="form-label">包含次数</label>
                      <input
                        type="number"
                        min="1"
                        className="input num"
                        value={tplForm.visitCount}
                        onChange={(e) => setTplForm({ ...tplForm, visitCount: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label">适用项目名称</label>
                      <input
                        className="input"
                        value={tplForm.visitUnitLabel}
                        onChange={(e) => setTplForm({ ...tplForm, visitUnitLabel: e.target.value })}
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="form-label">会员折扣（0.85 = 8.5折）</label>
                    <input
                      type="number"
                      min="0.1"
                      max="1"
                      step="0.01"
                      className="input num"
                      value={tplForm.discount}
                      onChange={(e) => setTplForm({ ...tplForm, discount: e.target.value })}
                    />
                  </div>
                )}

                {tplForm.type !== 'discount_card' && (
                  <div>
                    <label className="form-label">享受折扣（1 = 无折扣）</label>
                    <input
                      type="number"
                      min="0.1"
                      max="1"
                      step="0.01"
                      className="input num"
                      value={tplForm.discount}
                      onChange={(e) => setTplForm({ ...tplForm, discount: e.target.value })}
                    />
                  </div>
                )}

                <div>
                  <label className="form-label">有效天数</label>
                  <input
                    type="number"
                    min="30"
                    className="input num"
                    value={tplForm.durationDays}
                    onChange={(e) => setTplForm({ ...tplForm, durationDays: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  className="input"
                  placeholder="方案说明（选填，显示在办卡选择卡片下方）"
                  value={tplForm.description}
                  onChange={(e) => setTplForm({ ...tplForm, description: e.target.value })}
                />
                <button type="submit" className="btn btn-gold">
                  <Plus size={15} /> 添加方案
                </button>
              </div>
            </form>
          </div>

          <div className="card card-pad">
            <h3 className="card-title" style={{ marginBottom: 14 }}>当前已配置卡方案（{db.cardTemplates.length} 个）</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
              {db.cardTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="badge badge-gold">{cardTypeLabel(tpl.type)}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--status-danger)' }}
                        onClick={() => handleDeleteTemplate(tpl.id)}
                        title="删除模板"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 8 }}>{tpl.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
                      {tpl.description || `售价 ${formatMoney(tpl.price)} · 折扣 ${formatDiscount(tpl.discount)}`}
                    </div>
                  </div>
                  <div className="num" style={{ fontSize: 12, color: 'var(--ink-muted)', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    有效 {tpl.durationDays} 天
                    {tpl.type === 'visit_card' && tpl.visitCount ? ` · ${tpl.visitCount} 次` : ''}
                    {tpl.type === 'stored_value' && tpl.bonus > 0 ? ` · 赠 ${formatMoney(tpl.bonus)}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'services' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card card-pad">
            <h3 className="card-title" style={{ marginBottom: 12 }}>添加理发/美容服务项目</h3>
            <form onSubmit={handleAddService} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ flex: '2 1 180px' }}
                placeholder="项目名称，例如：头皮深层清洁"
                value={srvForm.name}
                onChange={(e) => setSrvForm({ ...srvForm, name: e.target.value })}
                required
              />
              <select
                className="select"
                style={{ width: 120 }}
                value={srvForm.category}
                onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value })}
              >
                <option value="剪发">剪发</option>
                <option value="洗护">洗护</option>
                <option value="烫染">烫染</option>
                <option value="其他">其他</option>
              </select>
              <input
                type="number"
                min="0"
                className="input num"
                style={{ width: 120 }}
                placeholder="价格 ¥"
                value={srvForm.price}
                onChange={(e) => setSrvForm({ ...srvForm, price: e.target.value })}
              />
              <input
                type="number"
                min="5"
                className="input num"
                style={{ width: 110 }}
                placeholder="时长(分)"
                value={srvForm.durationMin}
                onChange={(e) => setSrvForm({ ...srvForm, durationMin: e.target.value })}
              />
              <button type="submit" className="btn btn-gold">
                <Plus size={15} /> 添加项目
              </button>
            </form>
          </div>

          <div className="card card-pad">
            <h3 className="card-title" style={{ marginBottom: 12 }}>当前服务价目表（{db.services.length} 项）</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>项目名称</th>
                    <th>分类</th>
                    <th style={{ textAlign: 'right' }}>门店原价 (¥)</th>
                    <th style={{ textAlign: 'right' }}>时长</th>
                    <th>收银台显示</th>
                    <th style={{ textAlign: 'right' }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {db.services.map((srv) => {
                    const isEditing = editingSrv && editingSrv.id === srv.id;
                    return (
                      <tr key={srv.id}>
                        <td>
                          {isEditing ? (
                            <input
                              className="input"
                              value={editingSrv.name}
                              onChange={(e) => setEditingSrv({ ...editingSrv, name: e.target.value })}
                            />
                          ) : (
                            <strong>{srv.name}</strong>
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <select
                              className="select"
                              value={editingSrv.category}
                              onChange={(e) => setEditingSrv({ ...editingSrv, category: e.target.value })}
                            >
                              <option value="剪发">剪发</option>
                              <option value="洗护">洗护</option>
                              <option value="烫染">烫染</option>
                              <option value="其他">其他</option>
                            </select>
                          ) : (
                            <span className="badge badge-neutral">{srv.category}</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {isEditing ? (
                            <input
                              type="number"
                              className="input num"
                              style={{ width: 100, textAlign: 'right' }}
                              value={editingSrv.price}
                              onChange={(e) => setEditingSrv({ ...editingSrv, price: e.target.value })}
                            />
                          ) : (
                            <strong className="num">{formatMoney(srv.price)}</strong>
                          )}
                        </td>
                        <td className="num" style={{ textAlign: 'right', color: 'var(--ink-muted)' }}>
                          {srv.durationMin || 30} 分钟
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`badge ${srv.enabled !== false ? 'badge-good' : 'badge-neutral'}`}
                            style={{ border: 'none', cursor: 'pointer' }}
                            onClick={async () => {
                              await api.updateService(srv.id, { ...srv, enabled: srv.enabled === false });
                              onRefresh();
                            }}
                          >
                            {srv.enabled !== false ? '显示中' : '已隐藏'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {isEditing ? (
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-gold btn-sm"
                                onClick={() => handleSaveServiceEdit(editingSrv)}
                              >
                                保存
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setEditingSrv(null)}
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setEditingSrv({ ...srv })}
                              >
                                编辑
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ color: 'var(--status-danger)' }}
                                onClick={() => handleDeleteService(srv.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'data' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 18 }}>
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 className="card-title">本地数据备份与恢复</h3>
            <p style={{ fontSize: 13, color: 'var(--ink-secondary)', margin: 0, lineHeight: 1.6 }}>
              软件所有顾客资料、会员卡余额、剩余次数与流水均保存在本地文件 <code>data/salon-db.json</code> 中。
              建议每周点击下方「下载完整备份」存一份到 U 盘或网盘，电脑更换时可一键恢复。
            </p>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              当前数据概览：共 <strong className="num">{db.members.length}</strong> 位会员、
              <strong className="num"> {db.members.reduce((s, m) => s + (m.cards || []).length, 0)}</strong> 张会员卡、
              <strong className="num"> {db.transactions.length}</strong> 条历史流水。
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <button type="button" className="btn btn-primary" onClick={handleDownloadBackup}>
                <Download size={15} /> 下载完整数据备份 (JSON)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} /> 从备份文件恢复
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleRestoreFile}
              />
            </div>
          </div>

          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 className="card-title">正式开业初始化 / 演示数据</h3>
            <p style={{ fontSize: 13, color: 'var(--ink-secondary)', margin: 0, lineHeight: 1.6 }}>
              当前软件内置了 7 位示例顾客和近 7 天演示账单，方便您先体验办卡、充值、扣次和打印小票流程。
              熟悉后正式投入使用前，可一键清空演示数据。
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <button type="button" className="btn btn-danger" onClick={() => handleResetData('empty')}>
                <Trash2 size={15} /> 清空演示数据（正式启用）
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => handleResetData('demo')}>
                <RotateCcw size={15} /> 重置为演示数据
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
