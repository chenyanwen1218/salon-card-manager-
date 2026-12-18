import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Scissors,
  Users,
  Clock,
  Settings,
  Plus,
  Search,
  X,
  RotateCcw,
  Download,
  Upload,
  Trash2,
  Smartphone,
  CheckCircle2,
  Lock,
  Delete,
  Pencil,
} from 'lucide-react';
import {
  loadAppData,
  saveAppData,
  createDemoState,
  createMember,
  rechargeMember,
  useHaircut,
  undoLog,
  updateMember,
  deleteMember,
  updateSettings,
  exportBackupFile,
  parseBackupFile,
  clearAllData,
  todayStr,
} from './storage';

const VISIT_PRESETS = [5, 10, 20, 30];

export default function App() {
  const [data, setData] = useState(() => loadAppData());
  const [locked, setLocked] = useState(() => Boolean(loadAppData().passcode));
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState('members'); // 'members' | 'logs' | 'settings'
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [logFilter, setLogFilter] = useState('all'); // 'all' | 'use' | 'recharge'

  // Bottom sheets
  const [addOpen, setAddOpen] = useState(false);
  const [rechargeTarget, setRechargeTarget] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [editingMember, setEditingMember] = useState(false);

  // Add form state
  const [addForm, setAddForm] = useState({ name: '', phone: '', note: '', visits: 10, amount: '' });
  // Recharge form state
  const [rechForm, setRechForm] = useState({ visits: 10, amount: '', note: '' });
  // Edit form state
  const [editForm, setEditForm] = useState({ name: '', phone: '', note: '' });

  // Settings local forms
  const [storeNameDraft, setStoreNameDraft] = useState(data.storeName);
  const [pinDraft, setPinDraft] = useState('');

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);

  // Toast with optional 1-tap undo
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setStoreNameDraft(data.storeName);
    document.title = `${data.storeName || '青木造型'} · 剪发次卡记录`;
  }, [data.storeName]);

  useEffect(() => {
    const inAndroidApp = Boolean(window.AndroidBackup);
    const standalone =
      inAndroidApp ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    function onBeforeInstall(e) {
      e.preventDefault();
      setInstallPrompt(e);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // Support Android hardware back button inside APK
  useEffect(() => {
    window.__aomuBackHandler = () => {
      if (addOpen) {
        setAddOpen(false);
        return true;
      }
      if (rechargeTarget) {
        setRechargeTarget(null);
        return true;
      }
      if (detailId) {
        setDetailId(null);
        return true;
      }
      if (tab !== 'members') {
        setTab('members');
        return true;
      }
      return false;
    };
    return () => {
      delete window.__aomuBackHandler;
    };
  }, [addOpen, rechargeTarget, detailId, tab]);

  function showToast(text, { error = false, undoLogId = null } = {}) {
    clearTimeout(toastTimer.current);
    setToast({ text, error, undoLogId });
    toastTimer.current = setTimeout(() => setToast(null), undoLogId ? 4500 : 2600);
  }

  function handlePinDigit(digit) {
    setPinError('');
    const next = pinInput + digit;
    if (next.length > 4) return;
    setPinInput(next);
    if (next.length === 4) {
      if (next === data.passcode) {
        setLocked(false);
        setPinInput('');
      } else {
        setPinError('密码不对，请重试');
        setTimeout(() => setPinInput(''), 300);
      }
    }
  }

  async function handleInstallClick() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    }
  }

  function handleUseOnce(memberId) {
    try {
      const res = useHaircut(data, memberId);
      setData(res.next);
      showToast(`${res.member.name} 剪发扣 1 次，剩余 ${res.member.remaining} 次`, {
        undoLogId: res.log.id,
      });
    } catch (err) {
      showToast(err.message, { error: true });
    }
  }

  function handleUndo(logId) {
    try {
      const res = undoLog(data, logId);
      setData(res.next);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, { error: true });
    }
  }

  function handleOpenAdd() {
    setAddForm({ name: '', phone: '', note: '', visits: 10, amount: '' });
    setAddOpen(true);
  }

  function handleSaveAdd(e) {
    e.preventDefault();
    try {
      const res = createMember(data, addForm);
      setData(res.next);
      setAddOpen(false);
      showToast(`已添加 ${res.member.name}（剩余 ${res.member.remaining} 次）`);
    } catch (err) {
      showToast(err.message, { error: true });
    }
  }

  function handleOpenRecharge(member) {
    setRechargeTarget(member);
    setRechForm({ visits: 10, amount: '', note: '' });
  }

  function handleSaveRecharge(e) {
    e.preventDefault();
    if (!rechargeTarget) return;
    try {
      const res = rechargeMember(data, rechargeTarget.id, rechForm);
      setData(res.next);
      setRechargeTarget(null);
      showToast(`${res.member.name} 充值成功，当前剩余 ${res.member.remaining} 次`, {
        undoLogId: res.log.id,
      });
    } catch (err) {
      showToast(err.message, { error: true });
    }
  }

  function handleOpenDetail(member) {
    setDetailId(member.id);
    setEditingMember(false);
    setEditForm({ name: member.name, phone: member.phone || '', note: member.note || '' });
  }

  function handleSaveEdit(e) {
    e.preventDefault();
    try {
      const res = updateMember(data, detailId, editForm);
      setData(res.next);
      setEditingMember(false);
      showToast('顾客信息已保存');
    } catch (err) {
      showToast(err.message, { error: true });
    }
  }

  function handleDeleteMember(member) {
    if (!window.confirm(`确定删除「${member.name}」及其所有充值/剪发记录吗？此操作无法撤销。`)) return;
    const next = deleteMember(data, member.id);
    setData(next);
    setDetailId(null);
    showToast(`已删除 ${member.name}`);
  }

  async function handleImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseBackupFile(text);
      if (!window.confirm(`确认导入备份吗？（共包含 ${restored.members.length} 位顾客，将覆盖当前手机内数据）`)) {
        e.target.value = '';
        return;
      }
      setData(restored);
      showToast(`已成功恢复 ${restored.members.length} 位顾客数据`);
    } catch (err) {
      showToast(err.message || '备份文件无效', { error: true });
    } finally {
      e.target.value = '';
    }
  }

  function handleClearAll() {
    if (!window.confirm('确定清空当前手机里的全部顾客和记录，开始正式记账吗？')) return;
    const next = clearAllData(data);
    setData(next);
    showToast('已清空，现在可以开始添加真实顾客了');
  }

  function handleSaveStoreName(e) {
    e.preventDefault();
    const next = updateSettings(data, { storeName: storeNameDraft });
    setData(next);
    showToast('门店名称已保存');
  }

  function handleSavePasscode(e) {
    e.preventDefault();
    const clean = pinDraft.trim();
    if (clean && !/^\d{4}$/.test(clean)) {
      return showToast('请输入 4 位纯数字密码（留空则关闭锁屏）', { error: true });
    }
    const next = updateSettings(data, { passcode: clean });
    setData(next);
    setPinDraft('');
    showToast(clean ? '已开启 4 位数字锁屏密码' : '已关闭锁屏密码');
  }

  const filteredMembers = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return data.members.filter((m) => {
      if (onlyLow && m.remaining > 2) return false;
      if (!kw) return true;
      return (
        m.name.toLowerCase().includes(kw) ||
        (m.phone || '').toLowerCase().includes(kw) ||
        (m.note || '').toLowerCase().includes(kw)
      );
    });
  }, [data.members, search, onlyLow]);

  const totalRemaining = useMemo(
    () => data.members.reduce((sum, m) => sum + (m.remaining || 0), 0),
    [data.members]
  );

  const lowCount = useMemo(
    () => data.members.filter((m) => m.remaining <= 2).length,
    [data.members]
  );

  const filteredLogs = useMemo(() => {
    if (logFilter === 'all') return data.logs;
    if (logFilter === 'use') return data.logs.filter((l) => l.type === 'use');
    return data.logs.filter((l) => l.type !== 'use');
  }, [data.logs, logFilter]);

  const todaySummary = useMemo(() => {
    const prefix = todayStr();
    let todayUsed = 0;
    let todayRecharged = 0;
    let todayAmount = 0;
    for (const l of data.logs) {
      if (!l.time || !l.time.startsWith(prefix)) continue;
      if (l.type === 'use') todayUsed += l.visits || 0;
      else {
        todayRecharged += l.visits || 0;
        todayAmount += l.amount || 0;
      }
    }
    return { todayUsed, todayRecharged, todayAmount };
  }, [data.logs]);

  const detailMember = useMemo(
    () => data.members.find((m) => m.id === detailId) || null,
    [data.members, detailId]
  );

  const detailLogs = useMemo(
    () => (detailMember ? data.logs.filter((l) => l.memberId === detailMember.id) : []),
    [data.logs, detailMember]
  );

  // Optional Lock Screen
  if (locked && data.passcode) {
    return (
      <div className="lock-screen">
        <div className="brand-icon" style={{ width: 52, height: 52, borderRadius: 15, marginBottom: 12 }}>
          <Scissors size={24} strokeWidth={2.2} />
        </div>
        <div style={{ fontSize: 20, fontWeight: 800 }}>{data.storeName}</div>
        <div style={{ fontSize: 13, color: '#a6a3b3', marginTop: 6 }}>请输入 4 位数字密码解锁</div>

        <div className="lock-dots">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`lock-dot ${pinInput.length > i ? 'filled' : ''}`} />
          ))}
        </div>

        <div style={{ height: 20, fontSize: 13, color: '#ff8a80', marginBottom: 12 }}>{pinError}</div>

        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, idx) =>
            k === '' ? (
              <div key={idx} />
            ) : (
              <button
                key={idx}
                type="button"
                className="key-btn"
                onClick={() => (k === 'del' ? setPinInput((s) => s.slice(0, -1)) : handlePinDigit(k))}
              >
                {k === 'del' ? <Delete size={20} /> : k}
              </button>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-frame">
      {/* Top Bar */}
      <header className="app-header">
        <div className="header-row">
          <div className="brand">
            <div className="brand-icon">
              <Scissors size={20} strokeWidth={2.4} />
            </div>
            <div>
              <div className="brand-title">{data.storeName}</div>
              <div className="brand-sub">本地存储 · 剪发次卡记录本</div>
            </div>
          </div>
          <button type="button" className="header-add-btn" onClick={handleOpenAdd}>
            <Plus size={18} strokeWidth={2.6} /> 新增 / 充值
          </button>
        </div>

        {tab === 'members' && (
          <div className="header-stats num">
            <span className="stat-pill">
              顾客 <strong>{data.members.length}</strong> 位
            </span>
            <span className="stat-pill">
              总剩余 <strong>{totalRemaining}</strong> 次
            </span>
            {lowCount > 0 && (
              <span className="stat-pill">
                快用完 <strong>{lowCount}</strong> 位
              </span>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="app-body">
        {data.isDemo && tab === 'members' && (
          <div className="demo-banner">
            <span>当前含 3 条示例数据，可直接点「剪发 -1」试用</span>
            <button type="button" className="demo-clear-btn" onClick={handleClearAll}>
              清空开始记账
            </button>
          </div>
        )}

        {/* TAB 1: CUSTOMERS */}
        {tab === 'members' && (
          <>
            <div className="search-wrap">
              <Search size={17} className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="搜索顾客姓名或手机号..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="清空搜索">
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="filter-row">
              <button
                type="button"
                className={`chip ${!onlyLow ? 'active' : ''}`}
                onClick={() => setOnlyLow(false)}
              >
                全部顾客 ({data.members.length})
              </button>
              <button
                type="button"
                className={`chip ${onlyLow ? 'active' : ''}`}
                onClick={() => setOnlyLow(true)}
              >
                快用完 ≤2次 ({lowCount})
              </button>
            </div>

            {filteredMembers.length === 0 ? (
              <div className="empty-state">
                <Scissors size={30} color="var(--gold)" />
                <div className="empty-title">
                  {data.members.length === 0 ? '还没有顾客记录' : '没找到匹配的顾客'}
                </div>
                <div style={{ fontSize: 13, marginBottom: 14 }}>
                  {data.members.length === 0
                    ? '点右上角「新增 / 充值」录入第一位顾客，数据直接保存在本机手机'
                    : '换个名字或手机号试试看'}
                </div>
                {data.members.length === 0 && (
                  <button type="button" className="btn btn-gold" onClick={handleOpenAdd}>
                    <Plus size={16} /> 新增第一位顾客
                  </button>
                )}
              </div>
            ) : (
              <div className="member-list">
                {filteredMembers.map((m) => {
                  const badgeClass =
                    m.remaining <= 0 ? 'remain-zero' : m.remaining <= 2 ? 'remain-low' : 'remain-ok';
                  return (
                    <div key={m.id} className="member-card">
                      <div className="member-top" onClick={() => handleOpenDetail(m)}>
                        <div style={{ minWidth: 0 }}>
                          <div className="member-name">{m.name}</div>
                          <div className="member-meta">
                            {[m.phone, m.note].filter(Boolean).join(' · ') || `累计充值 ${m.totalRecharged} 次 · 已剪 ${m.totalUsed} 次`}
                          </div>
                        </div>
                        <span className={`remain-badge num ${badgeClass}`}>剩 {m.remaining} 次</span>
                      </div>

                      <div className="member-actions">
                        {m.remaining > 0 ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-grow"
                            onClick={() => handleUseOnce(m.id)}
                          >
                            <Scissors size={16} /> 剪发 -1 次
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-gold btn-grow"
                            onClick={() => handleOpenRecharge(m)}
                          >
                            <Plus size={16} /> 余次已用完 · 去充值
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ minWidth: 88 }}
                          onClick={() => handleOpenRecharge(m)}
                        >
                          <Plus size={15} /> 充值
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: LOGS */}
        {tab === 'logs' && (
          <>
            <div className="summary-strip num">
              <div className="summary-box">
                <div className="summary-label">今日剪发</div>
                <div className="summary-val">{todaySummary.todayUsed} 次</div>
              </div>
              <div className="summary-box">
                <div className="summary-label">今日充值</div>
                <div className="summary-val">
                  {todaySummary.todayRecharged} 次
                  {todaySummary.todayAmount > 0 && (
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--gold)', marginLeft: 4 }}>
                      (¥{todaySummary.todayAmount})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="filter-row">
              {[
                { k: 'all', label: '全部记录' },
                { k: 'use', label: '剪发扣次' },
                { k: 'recharge', label: '充值记录' },
              ].map((f) => (
                <button
                  key={f.k}
                  type="button"
                  className={`chip ${logFilter === f.k ? 'active' : ''}`}
                  onClick={() => setLogFilter(f.k)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredLogs.length === 0 ? (
              <div className="empty-state">
                <Clock size={28} color="var(--gold)" />
                <div className="empty-title">暂无记录</div>
                <div style={{ fontSize: 13 }}>每次给顾客充值或剪发扣次都会自动记录在这里</div>
              </div>
            ) : (
              <div className="member-list">
                {filteredLogs.map((log) => {
                  const isUse = log.type === 'use';
                  return (
                    <div key={log.id} className="log-item">
                      <div className="log-left">
                        <div className={`log-icon ${isUse ? 'log-icon-use' : 'log-icon-recharge'}`}>
                          {isUse ? <Scissors size={17} /> : <Plus size={18} />}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="log-name">{log.memberName}</div>
                          <div className="log-sub num">
                            {log.time}
                            {log.note ? ` · ${log.note}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="log-right num">
                        <div className={`log-delta ${isUse ? 'log-delta-use' : 'log-delta-recharge'}`}>
                          {isUse ? '-1 次' : `+${log.visits} 次`}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          剩 {log.remainingAfter} 次
                        </div>
                        <button type="button" className="undo-link" onClick={() => handleUndo(log.id)}>
                          撤销
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 3: SETTINGS & MOBILE APP INSTALL */}
        {tab === 'settings' && (
          <>
            {/* Install as Mobile App Card */}
            <div className="panel">
              <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Smartphone size={18} color="var(--gold)" />
                {window.AndroidBackup
                  ? '安卓独立 App 运行中'
                  : isStandalone
                  ? '已安装为手机桌面 App'
                  : '安装到手机桌面（离线也能用）'}
              </h3>
              <p className="panel-desc">
                {window.AndroidBackup
                  ? '你正在使用青木造型安卓离线版 App，所有顾客充值与剪发记录直接保存在本机手机，无需联网即可使用。'
                  : isStandalone
                  ? '你正在以独立 App 模式使用，所有顾客充值与剪发记录都直接保存在本机手机中，断网也能打开。'
                  : '添加到手机桌面后，图标和普通 App 一样点开即用，所有数据直接保存在本机手机，无需登录服务器。'}
              </p>

              {!isStandalone && installPrompt && (
                <button
                  type="button"
                  className="btn btn-gold btn-lg"
                  style={{ width: '100%', marginBottom: 12 }}
                  onClick={handleInstallClick}
                >
                  一键安装到手机桌面
                </button>
              )}

              {!isStandalone && (
                <div style={{ background: 'var(--bg-subtle)', borderRadius: 12, padding: 12, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--ink)' }}>
                    手机添加桌面图标步骤：
                  </div>
                  <div className="guide-step">
                    <span className="guide-num">1</span>
                    <span>
                      <strong>苹果 iPhone（Safari）</strong>：用 Safari 打开本页 → 点底部中间「分享」按钮 → 选择
                      <strong>「添加到主屏幕」</strong>。
                    </span>
                  </div>
                  <div className="guide-step">
                    <span className="guide-num">2</span>
                    <span>
                      <strong>安卓手机（Chrome / Edge / 华为 / 小米浏览器）</strong>：点右上角菜单「⋮」→ 选择
                      <strong>「安装应用」</strong>或<strong>「添加到主屏幕」</strong>。
                    </span>
                  </div>
                  <div className="guide-step" style={{ marginBottom: 0 }}>
                    <span className="guide-num">3</span>
                    <span>
                      如用微信打开，点右上角「···」→ 选择<strong>「在浏览器打开」</strong>后再添加桌面。
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Store Name */}
            <form className="panel" onSubmit={handleSaveStoreName}>
              <h3 className="panel-title">门店名称</h3>
              <p className="panel-desc">显示在顶部标题与导出的备份文件名中</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="input"
                  value={storeNameDraft}
                  onChange={(e) => setStoreNameDraft(e.target.value)}
                  placeholder="青木造型"
                />
                <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }}>
                  保存
                </button>
              </div>
            </form>

            {/* Optional 4-digit Lock */}
            <form className="panel" onSubmit={handleSavePasscode}>
              <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={16} color="var(--gold)" /> 锁屏密码（选填）
              </h3>
              <p className="panel-desc">
                {data.passcode
                  ? '已开启 4 位数字密码保护，下次打开需输入密码；留空保存可关闭。'
                  : '当前未开启锁屏，打开秒进首页；如需防他人查看，可设置 4 位数字密码。'}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  className="input num"
                  placeholder={data.passcode ? '输入新4位密码（留空关闭）' : '设置 4 位数字密码'}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
                <button type="submit" className="btn btn-outline" style={{ flexShrink: 0 }}>
                  {data.passcode ? '更新 / 关闭' : '开启'}
                </button>
              </div>
            </form>

            {/* Backup & Restore */}
            <div className="panel">
              <h3 className="panel-title">数据备份与恢复</h3>
              <p className="panel-desc">
                所有数据直接保存在这台手机里（换手机或清缓存前建议先导出备份文件）。
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => {
                    exportBackupFile(data);
                    showToast('已导出数据备份文件，请妥善保存');
                  }}
                >
                  <Download size={17} /> 导出备份文件（防丢失）
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={16} /> 从备份文件恢复数据
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  style={{ display: 'none' }}
                  onChange={handleImportFile}
                />

                {data.isDemo && (
                  <button type="button" className="btn btn-gold" onClick={handleClearAll}>
                    <Trash2 size={16} /> 清空示例数据，正式启用
                  </button>
                )}

                {!data.isDemo && data.members.length === 0 && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      const demo = createDemoState(data.storeName, data.passcode);
                      saveAppData(demo);
                      setData(demo);
                      showToast('已重新载入示例数据');
                    }}
                  >
                    载入 3 条示例数据体验
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Bottom Tab Navigation */}
      <nav className="bottom-nav" aria-label="底部导航">
        <button
          type="button"
          className={`nav-btn ${tab === 'members' ? 'active' : ''}`}
          onClick={() => setTab('members')}
        >
          <Users size={20} />
          <span>顾客</span>
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'logs' ? 'active' : ''}`}
          onClick={() => setTab('logs')}
        >
          <Clock size={20} />
          <span>明细</span>
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          <Settings size={20} />
          <span>设置</span>
        </button>
      </nav>

      {/* Bottom Sheet 1: Add Customer */}
      {addOpen && (
        <div className="sheet-backdrop" onClick={() => setAddOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h3 className="sheet-title">新增顾客 / 充值</h3>
              <button type="button" className="sheet-close" onClick={() => setAddOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form className="sheet-body" onSubmit={handleSaveAdd}>
              <div className="form-group">
                <label className="form-label">顾客姓名（必填）</label>
                <input
                  type="text"
                  className="input"
                  placeholder="例如：陈先生"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">充值剪发次数</label>
                <div className="presets" style={{ marginBottom: 8 }}>
                  {VISIT_PRESETS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`preset-btn num ${Number(addForm.visits) === v ? 'active' : ''}`}
                      onClick={() => setAddForm({ ...addForm, visits: v })}
                    >
                      {v} 次
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  className="input num"
                  placeholder="或手动输入次数（如 10）"
                  value={addForm.visits}
                  onChange={(e) => setAddForm({ ...addForm, visits: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">充值实收金额（元，选填）</label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  className="input num"
                  placeholder="例如：200"
                  value={addForm.amount}
                  onChange={(e) => setAddForm({ ...addForm, amount: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">手机号（选填，方便搜索）</label>
                <input
                  type="tel"
                  className="input num"
                  placeholder="选填"
                  value={addForm.phone}
                  onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">备注（选填，如发型偏好）</label>
                <input
                  type="text"
                  className="input"
                  placeholder="选填"
                  value={addForm.note}
                  onChange={(e) => setAddForm({ ...addForm, note: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-gold btn-lg" style={{ width: '100%', marginTop: 4 }}>
                <CheckCircle2 size={17} /> 确认保存
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Sheet 2: Recharge Existing Customer */}
      {rechargeTarget && (
        <div className="sheet-backdrop" onClick={() => setRechargeTarget(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h3 className="sheet-title">给 {rechargeTarget.name} 充值次数</h3>
              <button type="button" className="sheet-close" onClick={() => setRechargeTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <form className="sheet-body" onSubmit={handleSaveRecharge}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--gold-soft)',
                  color: '#7c4f16',
                  fontSize: 13.5,
                  marginBottom: 14,
                }}
              >
                当前剩余 <strong className="num">{rechargeTarget.remaining}</strong> 次，累计充值{' '}
                <strong className="num">{rechargeTarget.totalRecharged}</strong> 次
              </div>

              <div className="form-group">
                <label className="form-label">增加次数</label>
                <div className="presets" style={{ marginBottom: 8 }}>
                  {VISIT_PRESETS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`preset-btn num ${Number(rechForm.visits) === v ? 'active' : ''}`}
                      onClick={() => setRechForm({ ...rechForm, visits: v })}
                    >
                      +{v} 次
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  className="input num"
                  value={rechForm.visits}
                  onChange={(e) => setRechForm({ ...rechForm, visits: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">本次实收金额（元，选填）</label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  className="input num"
                  placeholder="例如：200"
                  value={rechForm.amount}
                  onChange={(e) => setRechForm({ ...rechForm, amount: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">备注（选填）</label>
                <input
                  type="text"
                  className="input"
                  placeholder="选填"
                  value={rechForm.note}
                  onChange={(e) => setRechForm({ ...rechForm, note: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-gold btn-lg" style={{ width: '100%', marginTop: 4 }}>
                <Plus size={17} /> 确认增加 {Number(rechForm.visits) || 0} 次
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Sheet 3: Customer Detail */}
      {detailMember && (
        <div className="sheet-backdrop" onClick={() => setDetailId(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h3 className="sheet-title">{detailMember.name}</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="sheet-close"
                  onClick={() => setEditingMember((v) => !v)}
                  aria-label="编辑顾客"
                >
                  <Pencil size={16} />
                </button>
                <button type="button" className="sheet-close" onClick={() => setDetailId(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="sheet-body">
              {editingMember ? (
                <form onSubmit={handleSaveEdit} style={{ marginBottom: 16 }}>
                  <div className="form-group">
                    <label className="form-label">顾客姓名</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">手机号</label>
                    <input
                      type="tel"
                      className="input num"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">备注</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.note}
                      onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" className="btn btn-primary btn-grow">
                      保存修改
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setEditingMember(false)}
                    >
                      取消
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="detail-stats num">
                    <div className="detail-stat">
                      <div className="detail-stat-num gold">{detailMember.remaining}</div>
                      <div className="detail-stat-label">剩余次数</div>
                    </div>
                    <div className="detail-stat">
                      <div className="detail-stat-num">{detailMember.totalRecharged}</div>
                      <div className="detail-stat-label">累计充值</div>
                    </div>
                    <div className="detail-stat">
                      <div className="detail-stat-num">{detailMember.totalUsed}</div>
                      <div className="detail-stat-label">累计剪发</div>
                    </div>
                  </div>

                  {(detailMember.phone || detailMember.note || detailMember.totalPaid > 0) && (
                    <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginBottom: 14, lineHeight: 1.6 }}>
                      {detailMember.phone && <div>手机：{detailMember.phone}</div>}
                      {detailMember.totalPaid > 0 && <div>累计充值金额：¥{detailMember.totalPaid}</div>}
                      {detailMember.note && <div>备注：{detailMember.note}</div>}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-lg btn-grow"
                      onClick={() => handleUseOnce(detailMember.id)}
                    >
                      <Scissors size={17} /> 剪发 -1 次
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold btn-lg"
                      onClick={() => {
                        const target = detailMember;
                        setDetailId(null);
                        handleOpenRecharge(target);
                      }}
                    >
                      <Plus size={17} /> 充值
                    </button>
                  </div>
                </>
              )}

              <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 10 }}>
                该顾客历史记录 ({detailLogs.length})
              </div>

              {detailLogs.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '12px 0' }}>
                  暂无记录
                </div>
              ) : (
                <div className="member-list" style={{ marginBottom: 18 }}>
                  {detailLogs.map((log) => {
                    const isUse = log.type === 'use';
                    return (
                      <div key={log.id} className="log-item" style={{ padding: '10px 12px' }}>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>
                            {isUse ? '剪发扣 1 次' : `充值 +${log.visits} 次${log.amount > 0 ? `（¥${log.amount}）` : ''}`}
                          </div>
                          <div className="log-sub num">
                            {log.time} · 当时剩 {log.remainingAfter} 次
                          </div>
                        </div>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleUndo(log.id)}>
                          <RotateCcw size={13} /> 撤销
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                className="btn btn-danger btn-sm"
                style={{ width: '100%' }}
                onClick={() => handleDeleteMember(detailMember)}
              >
                <Trash2 size={14} /> 删除该顾客
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.error ? 'err' : ''}`} role="status">
          <span>{toast.text}</span>
          {toast.undoLogId && (
            <button
              type="button"
              className="toast-undo"
              onClick={() => {
                handleUndo(toast.undoLogId);
                setToast(null);
              }}
            >
              撤销
            </button>
          )}
        </div>
      )}
    </div>
  );
}
