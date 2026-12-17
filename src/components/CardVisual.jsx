import React from 'react';
import { Lock, AlertTriangle, Sparkles } from 'lucide-react';
import { formatDiscount, cardStatusLabel } from '../utils/format';

export default function CardVisual({ card, storeName = '慕尚造型沙龙', compact = false }) {
  let themeClass = 'vip-card-stored';
  if (card.status === 'closed') {
    themeClass = 'vip-card-closed';
  } else if (card.status === 'lost') {
    themeClass = 'vip-card-lost';
  } else if (card.type === 'visit_card') {
    themeClass = 'vip-card-visit';
  } else if (card.type === 'discount_card') {
    themeClass = 'vip-card-discount';
  }

  return (
    <div className={`vip-card ${themeClass}`} style={compact ? { minHeight: 138, padding: '16px 18px' } : undefined}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <div style={{ fontSize: 11, letterSpacing: '0.12em', opacity: 0.78, textTransform: 'uppercase' }}>
            {storeName} · MEMBER CLUB
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>{card.templateName}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {card.pin && (
            <span
              title="已设置消费密码"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                fontSize: 11,
                padding: '3px 8px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.14)',
              }}
            >
              <Lock size={11} /> 密码保护
            </span>
          )}
          {card.status !== 'active' && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: 999,
                background: card.status === 'lost' ? 'rgba(239,68,68,0.28)' : 'rgba(255,255,255,0.16)',
              }}
            >
              <AlertTriangle size={11} /> {cardStatusLabel(card.status)}
            </span>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16, gap: 12 }}>
        <div>
          {card.type === 'visit_card' ? (
            <div>
              <span className="num" style={{ fontSize: 30, fontWeight: 800, lineHeight: 1 }}>
                {card.remainingVisits ?? 0}
              </span>
              <span style={{ fontSize: 13, opacity: 0.8, marginLeft: 4 }}>
                / {card.totalVisits ?? 0} 次（{card.visitUnitLabel || '通用项目'}）
              </span>
            </div>
          ) : card.type === 'discount_card' ? (
            <div>
              <span className="num" style={{ fontSize: 30, fontWeight: 800, lineHeight: 1 }}>
                {formatDiscount(card.discount)}
              </span>
              <span style={{ fontSize: 13, opacity: 0.85, marginLeft: 10 }}>
                {card.balance > 0 ? `卡内余额 ¥${Number(card.balance).toFixed(2)}` : '到店现付享折'}
              </span>
            </div>
          ) : (
            <div>
              <span style={{ fontSize: 13, opacity: 0.75, marginRight: 4 }}>余额</span>
              <span className="num" style={{ fontSize: 30, fontWeight: 800, lineHeight: 1, color: '#f7dba6' }}>
                ¥{Number(card.balance || 0).toFixed(2)}
              </span>
            </div>
          )}
        </div>

        <div style={{ textAlign: 'right', fontSize: 12, opacity: 0.85 }}>
          {card.discount < 0.999 && card.type !== 'discount_card' && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#f4d49d', fontWeight: 600, marginBottom: 4 }}>
              <Sparkles size={12} /> 享 {formatDiscount(card.discount)}
            </div>
          )}
          <div className="num" style={{ letterSpacing: '0.08em', fontWeight: 600 }}>{card.cardNo}</div>
          <div style={{ fontSize: 11, opacity: 0.75 }}>
            {card.expiresAt ? `有效期至 ${card.expiresAt}` : '长期有效'}
          </div>
        </div>
      </div>
    </div>
  );
}
