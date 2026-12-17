import React from 'react';
import { Printer, X } from 'lucide-react';
import { formatMoneyExact, formatDiscount, txTypeLabel, cardTypeLabel } from '../utils/format';

export function ReceiptModal({ transaction, store, onClose }) {
  if (!transaction) return null;
  const isRefund = transaction.type === 'refund';
  const isVisit = transaction.cardType === 'visit_card';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header no-print">
          <h3 className="modal-title">收银小票预览</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ background: '#f4f3ef', padding: '22px 16px' }}>
          <div className="receipt-paper">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.06em' }}>
                {store?.name || '慕尚造型沙龙'}
              </div>
              {store?.address && <div style={{ fontSize: 11, color: '#444', marginTop: 3 }}>{store.address}</div>}
              {store?.phone && <div style={{ fontSize: 11, color: '#444' }}>服务热线：{store.phone}</div>}
              <div
                style={{
                  marginTop: 8,
                  display: 'inline-block',
                  padding: '2px 10px',
                  border: '1px solid #111',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {txTypeLabel(transaction.type)}单
              </div>
            </div>

            <div className="receipt-divider" />

            <div className="num" style={{ fontSize: 11.5, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div>单号：{transaction.txNo}</div>
              <div>时间：{transaction.createdAt}</div>
              <div>顾客：{transaction.memberName} {transaction.memberPhone ? `(${transaction.memberPhone})` : ''}</div>
              {transaction.cardNo && (
                <div>
                  卡号：{transaction.cardNo}（{cardTypeLabel(transaction.cardType)}）
                </div>
              )}
              {transaction.barber && <div>服务发型师：{transaction.barber}</div>}
              <div>收银经办：{transaction.operator || '前台收银'}</div>
            </div>

            <div className="receipt-divider" />

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px dashed #aaa' }}>
                  <th style={{ textAlign: 'left', paddingBottom: 4 }}>项目</th>
                  <th style={{ textAlign: 'center', paddingBottom: 4, width: 32 }}>数</th>
                  <th style={{ textAlign: 'right', paddingBottom: 4 }}>金额</th>
                </tr>
              </thead>
              <tbody>
                {(transaction.items || []).map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '4px 0' }}>{item.name}</td>
                    <td className="num" style={{ textAlign: 'center' }}>{item.qty}</td>
                    <td className="num" style={{ textAlign: 'right' }}>
                      {formatMoneyExact(item.price * item.qty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="receipt-divider" />

            <div className="num" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              {(transaction.type === 'consume' || transaction.type === 'walk_in') &&
                transaction.originalAmount > 0 &&
                transaction.discountApplied < 0.999 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>原价合计 / 折扣</span>
                    <span>
                      {formatMoneyExact(transaction.originalAmount)} × {formatDiscount(transaction.discountApplied)}
                    </span>
                  </div>
                )}

              {transaction.amount !== 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13.5 }}>
                  <span>{isRefund ? '实退金额' : '现金/扫码实收'}</span>
                  <span>{formatMoneyExact(transaction.amount)}</span>
                </div>
              )}

              {transaction.cardDeductAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13.5 }}>
                  <span>会员卡余额扣减</span>
                  <span>-{formatMoneyExact(transaction.cardDeductAmount)}</span>
                </div>
              )}

              {transaction.bonusAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>本次赠送金额</span>
                  <span>+{formatMoneyExact(transaction.bonusAmount)}</span>
                </div>
              )}

              {transaction.visitsDelta !== 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <span>次卡次数变动</span>
                  <span>{transaction.visitsDelta > 0 ? `+${transaction.visitsDelta}` : transaction.visitsDelta} 次</span>
                </div>
              )}

              {transaction.balanceAfter !== null && transaction.balanceAfter !== undefined && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, paddingTop: 4, borderTop: '1px dotted #bbb', fontWeight: 700 }}>
                  <span>卡内剩余储值余额</span>
                  <span>{formatMoneyExact(transaction.balanceAfter)}</span>
                </div>
              )}

              {isVisit && transaction.visitsAfter !== null && transaction.visitsAfter !== undefined && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, paddingTop: 4, borderTop: '1px dotted #bbb', fontWeight: 700 }}>
                  <span>卡内剩余可用次数</span>
                  <span>{transaction.visitsAfter} 次</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginTop: 2 }}>
                <span>结算方式</span>
                <span>{transaction.paymentMethod}</span>
              </div>

              {transaction.remark && (
                <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>备注：{transaction.remark}</div>
              )}
            </div>

            <div className="receipt-divider" />

            <div style={{ textAlign: 'center', fontSize: 11, color: '#444' }}>
              {store?.receiptFooter || '感谢惠顾，欢迎下次光临！'}
            </div>
          </div>
        </div>

        <div className="modal-footer no-print">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            关闭
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> 打印小票
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShiftPrintModal({ dateLabel, summary, transactions, store, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel modal-panel-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header no-print">
          <h3 className="modal-title">日结交班汇总单打印预览</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{store?.name || '慕尚造型沙龙'} · 营业日结汇总单</div>
            <div className="num" style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
              统计区间：{dateLabel} · 打印时间：{new Date().toLocaleString('zh-CN')}
            </div>
          </div>

          <div className="form-grid-3" style={{ marginBottom: 16 }}>
            <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>实收营业总额</div>
              <div className="num" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{formatMoneyExact(summary.totalCashIncome)}</div>
            </div>
            <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>会员卡扣余额消耗</div>
              <div className="num" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{formatMoneyExact(summary.totalCardSpend)}</div>
            </div>
            <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>总流水笔数</div>
              <div className="num" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                {summary.count} 笔（新开卡 {summary.newCardCount} / 充值 {summary.rechargeCount} / 消费 {summary.consumeCount}）
              </div>
            </div>
          </div>

          <div className="form-grid-2" style={{ marginBottom: 16 }}>
            {Object.entries(summary.byPayment || {}).map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                <span>{k}</span>
                <strong className="num">{formatMoneyExact(v)}</strong>
              </div>
            ))}
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>顾客</th>
                  <th>类型</th>
                  <th>方式</th>
                  <th>明细</th>
                  <th style={{ textAlign: 'right' }}>实收</th>
                  <th style={{ textAlign: 'right' }}>卡扣</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="num">{tx.createdAt.slice(5, 16)}</td>
                    <td>{tx.memberName}</td>
                    <td>{txTypeLabel(tx.type)}</td>
                    <td>{tx.paymentMethod}</td>
                    <td>{(tx.items || []).map((i) => i.name).join('、')}</td>
                    <td className="num" style={{ textAlign: 'right', fontWeight: 600 }}>{formatMoneyExact(tx.amount)}</td>
                    <td className="num" style={{ textAlign: 'right' }}>
                      {tx.cardDeductAmount ? formatMoneyExact(tx.cardDeductAmount) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="modal-footer no-print">
          <button type="button" className="btn btn-secondary" onClick={onClose}>关闭</button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> 打印交班单
          </button>
        </div>
      </div>
    </div>
  );
}
