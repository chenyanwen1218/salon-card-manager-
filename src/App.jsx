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
} from 'lucide-react';
import { api } from './api';
import ToastStack from './components/Toast';
import { ReceiptModal, ShiftPrintModal } from './components/ReceiptModal';
import IssueCardModal from './components/IssueCardModal';
import RechargeModal from './components/RechargeModal';
import MemberDetailDrawer from './components/MemberDetailDrawer';
import DashboardPage from './pages/DashboardPage';
import CheckoutPage from './pages/CheckoutPage';
import MembersPage from './pages/MembersPage';
import TransactionsPage from './pages/TransactionsPage';
import SettingsPage from './pages/SettingsPage';

const NAV_ITEMS = [
  { key: 'dashboard', label: '营业工作台', desc: '今日营收、走势与前台提醒', icon: LayoutDashboard },
  { key: 'checkout', label: '消费收银台', desc: '会员卡扣余额 / 扣次 / 散客收银', icon: Scissors },
  { key: 'members', label: '会员与卡管理', desc: '顾客档案、办卡、挂失与退卡', icon: Users },
  { key: 'transactions', label: '流水与交班', desc: '账单明细、CSV 导出与日结单', icon: ReceiptText },
  { key: 'settings', label: '卡种与设置', desc: '卡方案模板、价目表与备份', icon: Settings },
];

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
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
    } catch (err) {
      notify('error', `加载数据失败：${err.message}`);
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  return (
    <div className="app-shell">
      {/* Dark Obsidian Sidebar */}
      <aside className="sidebar no-print">
        <div className="sidebar-brand">
          <div className="brand-emblem">
            <Scissors size={20} strokeWidth={2.2} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="brand-title">{db?.store?.name || '慕尚造型沙龙'}</div>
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
                onClick={() => setActivePage(item.key)}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, opacity: 0.8 }}>
            <Database size={12} />
            <span>本地文件自动保存 · 隐私安全</span>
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
              className="num"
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
          </div>
        </header>

        <main className="workspace">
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
            <SettingsPage db={db} onRefresh={loadAll} onNotify={notify} />
          )}
        </main>
      </div>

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
