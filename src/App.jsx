import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Scissors,
  Users,
  ReceiptText,
  Settings,
  CreditCard,
  CalendarDays,
  Database,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { api, getAuthToken, setAuthToken, isStaticDemoMode } from './api';
import ToastStack from './components/Toast';
import { ReceiptModal, ShiftPrintModal } from './components/ReceiptModal';
import IssueCardModal from './components/IssueCardModal';
import RechargeModal from './components/RechargeModal';
import MemberDetailDrawer from './components/MemberDetailDrawer';
import LoginPage from './components/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CheckoutPage from './pages/CheckoutPage';
import MembersPage from './pages/MembersPage';
import TransactionsPage from './pages/TransactionsPage';
import SettingsPage from './pages/SettingsPage';

const NAV_ITEMS = [
  { key: 'dashboard', label: '营业工作台', mobileLabel: '工作台', desc: '今日营收、走势与前台提醒', icon: LayoutDashboard },
  { key: 'checkout', label: '消费收银台', mobileLabel: '收银', desc: '会员卡扣余额 / 扣次 / 散客收银', icon: Scissors },
  { key: 'members', label: '会员与卡管理', mobileLabel: '会员', desc: '顾客档案、办卡、挂失与退卡', icon: Users },
  { key: 'transactions', label: '流水与交班', mobileLabel: '流水', desc: '账单明细、CSV 导出与日结单', icon: ReceiptText },
  { key: 'settings', label: '卡种与设置', mobileLabel: '设置', desc: '卡方案模板、密码安全与备份', icon: Settings },
];

export default function App() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [authMeta, setAuthMeta] = useState({ storeName: '青木造型', isDefaultPassword: true });

  const [activePage, setActivePage] = useState('dashboard');
  const [settingsInitialTab, setSettingsInitialTab] = useState('store');
  const [db, setDb] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [toasts, setToasts] = useState([]);

  // Cross-page preselection for checkout
  const [checkoutPreselect, setCheckoutPreselect] = useState({ memberId: null, cardId: null });

  // Modals & Drawers
  const [issueModal, setIssueModal] = useState({ open: false, existingMember: null });
  const [rechargeModal, setRechargeModal] = useState({ member: null, card: null });
  const [detailMemberId, setDetailMemberId] = useState(null);
  const [receiptTx, setReceiptTx] = useState(null);
  const [shiftPrint, setShiftPrint] = useState(null);

  const notify = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [stateData, dashData] = await Promise.all([api.getState(), api.getDashboard()]);
      setDb(stateData);
      setDashboard(dashData);
      setRefreshTick((t) => t + 1);
      if (stateData?.store?.name) {
        setAuthMeta((prev) => ({ ...prev, storeName: stateData.store.name }));
        document.title = `${stateData.store.name} · 会员办卡与收银系统`;
      } else {
        document.title = '青木造型 · 会员办卡与收银系统';
      }
    } catch (err) {
      if (err.message && !err.message.includes('登录')) {
        notify('error', `加载数据失败：${err.message}`);
      }
    }
  }, [notify]);

  // Boot auth check
  useEffect(() => {
    let active = true;
    async function initAuth() {
      try {
        const status = await api.authStatus();
        if (!active) return;
        setAuthMeta(status);
        if (status.storeName) {
          document.title = `${status.storeName} · 会员办卡与收银系统`;
        }
        if (!getAuthToken()) {
          setAuthenticated(false);
          setCheckingAuth(false);
          return;
        }
        await api.checkSession();
        if (!active) return;
        setAuthenticated(true);
        setCheckingAuth(false);
        await loadAll();
      } catch {
        if (!active) return;
        setAuthToken('');
        setAuthenticated(false);
        setCheckingAuth(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, [loadAll]);

  // Global 401 listener
  useEffect(() => {
    function handleUnauthorized() {
      setAuthenticated(false);
      setDb(null);
      setDashboard(null);
      setIssueModal({ open: false, existingMember: null });
      setRechargeModal({ member: null, card: null });
      setDetailMemberId(null);
      setReceiptTx(null);
      setShiftPrint(null);
    }
    window.addEventListener('salon:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('salon:unauthorized', handleUnauthorized);
  }, []);

  async function handleLoggedIn(res) {
    setAuthenticated(true);
    setCheckingAuth(false);
    setActivePage('dashboard');
    setSettingsInitialTab('store');
    setAuthMeta((prev) => ({
      ...prev,
      storeName: res.storeName || prev.storeName,
      isDefaultPassword: Boolean(res.isDefaultPassword),
    }));
    await loadAll();
    notify('success', '管理员登录成功');
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // ignore network errors on logout
    } finally {
      setAuthToken('');
      setAuthenticated(false);
      setActivePage('dashboard');
      setSettingsInitialTab('store');
      setDb(null);
      setDashboard(null);
      setIssueModal({ open: false, existingMember: null });
      setRechargeModal({ member: null, card: null });
      setDetailMemberId(null);
      setReceiptTx(null);
      setShiftPrint(null);
      api.authStatus().then(setAuthMeta).catch(() => {});
    }
  }

  function handleOpenSettingsSecurity() {
    setSettingsInitialTab('security');
    setActivePage('settings');
  }

  function handleSelectPage(key) {
    if (key === 'settings' && activePage !== 'settings') {
      setSettingsInitialTab('store');
    }
    setActivePage(key);
  }

  const activeNav = NAV_ITEMS.find((n) => n.key === activePage) || NAV_ITEMS[0];
  const detailMember = db && detailMemberId ? db.members.find((m) => m.id === detailMemberId) || null : null;

  function handleGoCheckout(member, card) {
    setCheckoutPreselect({
      memberId: member ? member.id : null,
      cardId: card ? card.id : null,
    });
    setDetailMemberId(null);
    setActivePage('checkout');
  }

  const todayFormatted = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });

  if (checkingAuth) {
    return (
      <div className="login-shell">
        <div style={{ color: '#e2b874', fontSize: 14, letterSpacing: '0.04em' }}>正在验证管理员登录状态...</div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <LoginPage
        authMeta={authMeta}
        onLoggedIn={handleLoggedIn}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Dark Obsidian Sidebar */}
      <aside className="sidebar no-print">
        <div className="sidebar-brand">
          <div className="brand-emblem">
            <Scissors size={20} strokeWidth={2.2} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="brand-title">{db?.store?.name || authMeta.storeName}</div>
            <div className="brand-subtitle">会员办卡管理系统</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="主导航">
          <div className="nav-section-label">前台业务</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelectPage(item.key)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.key === 'members' && db && (
                  <span className="nav-badge">{db.members.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-quick-btn"
            onClick={() => setIssueModal({ open: true, existingMember: null })}
          >
            <CreditCard size={15} /> + 快速办理新卡
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, opacity: 0.78 }}>
              <Database size={12} />
              <span>本地加密保护</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                border: '1px solid rgba(255,255,255,0.14)',
                background: 'rgba(255,255,255,0.05)',
                color: '#d4d1df',
                borderRadius: 8,
                padding: '4px 8px',
                fontSize: 11.5,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              title="退出管理员登录"
            >
              <Lock size={11} /> 锁屏
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        <header className="topbar no-print">
          <div className="topbar-left">
            <div>
              <h1 className="page-title">{activeNav.label}</h1>
              <p className="page-subtitle">{activeNav.desc}</p>
            </div>
          </div>

          <div className="topbar-right">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                color: 'var(--ink-secondary)',
                padding: '6px 12px',
                borderRadius: 999,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
              }}
              className="num hide-on-mobile"
            >
              <CalendarDays size={14} color="var(--gold)" />
              <span>{todayFormatted}</span>
            </div>

            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => setIssueModal({ open: true, existingMember: null })}
            >
              <CreditCard size={14} /> 新客办卡
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
              title="退出管理员登录"
              aria-label="退出登录"
            >
              <Lock size={14} />
              <span className="hide-on-mobile">退出</span>
            </button>
          </div>
        </header>

        <main className="workspace">
          {isStaticDemoMode() && (
            <div
              className="security-banner no-print"
              style={{
                background: '#eff6ff',
                borderColor: 'rgba(37, 99, 235, 0.22)',
                color: '#1d4ed8',
              }}
            >
              <span>
                <strong>GitHub Pages 在线演示版</strong>：当前为网页体验环境（数据仅存当前浏览器）。正式门店营业请在收银电脑运行本地启动版。
              </span>
            </div>
          )}

          {db?.isDefaultPassword && activePage !== 'settings' && (
            <div className="security-banner no-print">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                <span>当前使用初始默认密码 <strong className="num">123456</strong>，建议尽快修改以保障顾客与营业数据安全。</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleOpenSettingsSecurity}
              >
                去修改密码 / 看手机访问二维码
              </button>
            </div>
          )}

          {activePage === 'dashboard' && (
            <DashboardPage
              dashboard={dashboard}
              members={db?.members || []}
              store={db?.store}
              onOpenIssueCard={(existingMember) => setIssueModal({ open: true, existingMember })}
              onOpenMember={(id) => setDetailMemberId(id)}
              onOpenReceipt={(tx) => setReceiptTx(tx)}
              onGoCheckout={handleGoCheckout}
              onGoMembers={() => setActivePage('members')}
            />
          )}

          {activePage === 'checkout' && (
            <CheckoutPage
              members={db?.members || []}
              services={db?.services || []}
              store={db?.store}
              preselectedMemberId={checkoutPreselect.memberId}
              preselectedCardId={checkoutPreselect.cardId}
              onClearPreselect={() => setCheckoutPreselect({ memberId: null, cardId: null })}
              onOpenIssueCard={(existingMember) => setIssueModal({ open: true, existingMember })}
              onSuccess={(tx) => {
                loadAll();
                if (tx) setReceiptTx(tx);
              }}
              onNotify={notify}
            />
          )}

          {activePage === 'members' && (
            <MembersPage
              members={db?.members || []}
              onOpenMember={(id) => setDetailMemberId(id)}
              onOpenIssueCard={(existingMember) => setIssueModal({ open: true, existingMember })}
              onOpenRecharge={(member, card) => setRechargeModal({ member, card })}
              onGoCheckout={handleGoCheckout}
            />
          )}

          {activePage === 'transactions' && (
            <TransactionsPage
              store={db?.store}
              refreshTick={refreshTick}
              onOpenReceipt={(tx) => setReceiptTx(tx)}
              onOpenShiftPrint={(payload) => setShiftPrint(payload)}
              onNotify={notify}
            />
          )}

          {activePage === 'settings' && db && (
            <SettingsPage
              db={db}
              initialTab={settingsInitialTab}
              onRefresh={loadAll}
              onNotify={notify}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom Tab Navigation */}
      <nav className="mobile-nav no-print" aria-label="手机底部导航">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.key;
          return (
            <button
              key={item.key}
              type="button"
              className={`mobile-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => handleSelectPage(item.key)}
            >
              <Icon size={19} />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Drawers */}
      {issueModal.open && db && (
        <IssueCardModal
          store={db.store}
          cardTemplates={db.cardTemplates}
          existingMember={issueModal.existingMember}
          onClose={() => setIssueModal({ open: false, existingMember: null })}
          onSuccess={({ transaction }) => {
            loadAll();
            if (transaction) setReceiptTx(transaction);
          }}
          onNotify={notify}
        />
      )}

      {rechargeModal.member && rechargeModal.card && db && (
        <RechargeModal
          member={rechargeModal.member}
          card={rechargeModal.card}
          store={db.store}
          onClose={() => setRechargeModal({ member: null, card: null })}
          onSuccess={({ transaction }) => {
            loadAll();
            if (transaction) setReceiptTx(transaction);
          }}
          onNotify={notify}
        />
      )}

      {detailMember && db && (
        <MemberDetailDrawer
          member={detailMember}
          transactions={db.transactions}
          store={db.store}
          onClose={() => setDetailMemberId(null)}
          onRefresh={loadAll}
          onGoCheckout={handleGoCheckout}
          onOpenRecharge={(member, card) => setRechargeModal({ member, card })}
          onAddCard={(member) => setIssueModal({ open: true, existingMember: member })}
          onOpenReceipt={(tx) => setReceiptTx(tx)}
          onNotify={notify}
        />
      )}

      {receiptTx && (
        <ReceiptModal
          transaction={receiptTx}
          store={db?.store}
          onClose={() => setReceiptTx(null)}
        />
      )}

      {shiftPrint && (
        <ShiftPrintModal
          dateLabel={shiftPrint.dateLabel}
          summary={shiftPrint.summary}
          transactions={shiftPrint.transactions}
          store={db?.store}
          onClose={() => setShiftPrint(null)}
        />
      )}

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
