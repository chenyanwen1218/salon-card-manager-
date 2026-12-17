import React, { useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import { formatMoney } from '../utils/format';

// Validated categorical palette for surface #ffffff:
// 支付宝=#257de0, 微信支付=#00b894, 现金=#f2a600, 银行卡=#6a4ce2
export const PAYMENT_COLORS = {
  '微信支付': '#00b894',
  '支付宝': '#257de0',
  '现金': '#f2a600',
  '银行卡': '#6a4ce2',
};

export function Revenue7DayChart({ data }) {
  const [viewMode, setViewMode] = useState('chart');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 560;
  const height = 232;
  const padTop = 26;
  const padBottom = 34;
  const padLeft = 54;
  const padRight = 16;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => Math.max(d.revenue, d.cardSpend)), 400);
  const step = maxVal <= 500 ? 100 : maxVal <= 1500 ? 250 : maxVal <= 4000 ? 1000 : Math.ceil(maxVal / 4 / 500) * 500;
  const yMax = Math.ceil(maxVal / step) * step;
  const ticks = [];
  for (let v = 0; v <= yMax; v += step) ticks.push(v);

  const slotW = plotW / Math.max(data.length, 1);
  const barW = Math.min(22, Math.floor(slotW * 0.36));
  const gap = 2; // dataviz spec: 2px surface gap between adjacent bars

  const peakIdx = data.reduce((best, cur, idx) => (cur.revenue > (data[best]?.revenue || 0) ? idx : best), 0);

  return (
    <div className="card card-pad">
      <div className="card-header">
        <div>
          <h3 className="card-title">近 7 日营收走势</h3>
          <p className="card-desc">含办卡、充值、现付消费与散客实收，及储值卡扣消耗</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, color: 'var(--ink-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#a6722b', display: 'inline-block', flexShrink: 0 }} />
              实收营收
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#257de0', display: 'inline-block', flexShrink: 0 }} />
              储值卡扣减
            </span>
          </div>
          <div className="segmented" role="group" aria-label="切换图表或表格视图">
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'chart' ? 'active' : ''}`}
              onClick={() => setViewMode('chart')}
              title="柱状图视图"
            >
              <BarChart3 size={13} />
            </button>
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="表格视图"
            >
              <Table2 size={13} />
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'chart' ? (
        <div style={{ position: 'relative', width: '100%' }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
            role="img"
            aria-label="近7日实收营收与储值卡消耗柱状图"
          >
            {/* Horizontal solid hairline gridlines */}
            {ticks.map((tick) => {
              const y = padTop + plotH - (tick / yMax) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    x2={width - padRight}
                    y1={y}
                    y2={y}
                    stroke={tick === 0 ? 'var(--viz-axis)' : 'var(--viz-grid)'}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--ink-muted)"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {tick >= 10000 ? `${(tick / 1000).toFixed(0)}K` : tick}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {data.map((d, idx) => {
              const cx = padLeft + slotW * idx + slotW / 2;
              const revH = Math.max(0, (d.revenue / yMax) * plotH);
              const cardH = Math.max(0, (d.cardSpend / yMax) * plotH);
              const revX = cx - barW - gap / 2;
              const cardX = cx + gap / 2;
              const revY = padTop + plotH - revH;
              const cardY = padTop + plotH - cardH;
              const isHovered = hoveredIdx === idx;

              return (
                <g
                  key={d.date}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Wide invisible hit target */}
                  <rect
                    x={padLeft + slotW * idx}
                    y={padTop}
                    width={slotW}
                    height={plotH + padBottom}
                    fill={isHovered ? 'rgba(166, 114, 43, 0.05)' : 'transparent'}
                  />
                  {/* Revenue bar: 4px rounded top, square baseline */}
                  {revH > 0 && (
                    <path
                      d={`M ${revX} ${padTop + plotH} L ${revX} ${revY + Math.min(4, revH)} Q ${revX} ${revY} ${revX + Math.min(4, barW / 2)} ${revY} L ${revX + barW - Math.min(4, barW / 2)} ${revY} Q ${revX + barW} ${revY} ${revX + barW} ${revY + Math.min(4, revH)} L ${revX + barW} ${padTop + plotH} Z`}
                      fill="#a6722b"
                    />
                  )}
                  {/* Card spend bar */}
                  {cardH > 0 && (
                    <path
                      d={`M ${cardX} ${padTop + plotH} L ${cardX} ${cardY + Math.min(4, cardH)} Q ${cardX} ${cardY} ${cardX + Math.min(4, barW / 2)} ${cardY} L ${cardX + barW - Math.min(4, barW / 2)} ${cardY} Q ${cardX + barW} ${cardY} ${cardX + barW} ${cardY + Math.min(4, cardH)} L ${cardX + barW} ${padTop + plotH} Z`}
                      fill="#257de0"
                    />
                  )}

                  {/* Selective direct label on peak day only (never clutter every bar) */}
                  {idx === peakIdx && d.revenue > 0 && (
                    <text
                      x={revX + barW / 2}
                      y={revY - 7}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="var(--ink-primary)"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {formatMoney(d.revenue)}
                    </text>
                  )}

                  {/* X axis label */}
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={idx === data.length - 1 ? '700' : '400'}
                    fill={idx === data.length - 1 ? 'var(--ink-primary)' : 'var(--ink-muted)'}
                  >
                    {d.shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          {hoveredIdx !== null && data[hoveredIdx] && (
            <div
              className="chart-tooltip"
              style={{
                left: `${((padLeft + slotW * hoveredIdx + slotW / 2) / width) * 100}%`,
                top: 36,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 4, color: '#f4d49d' }}>{data[hoveredIdx].label}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14 }}>
                <span style={{ opacity: 0.8 }}>实收营收</span>
                <strong className="num">{formatMoney(data[hoveredIdx].revenue)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14 }}>
                <span style={{ opacity: 0.8 }}>卡扣消耗</span>
                <strong className="num">{formatMoney(data[hoveredIdx].cardSpend)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14 }}>
                <span style={{ opacity: 0.8 }}>消费 / 充值</span>
                <span className="num">{data[hoveredIdx].consumeCount}次 / {data[hoveredIdx].rechargeCount}笔</span>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th style={{ textAlign: 'right' }}>实收营收</th>
                <th style={{ textAlign: 'right' }}>储值卡扣减</th>
                <th style={{ textAlign: 'right' }}>消费客次</th>
                <th style={{ textAlign: 'right' }}>办卡/充值笔数</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date}>
                  <td className="num" style={{ fontWeight: 600 }}>{d.label}</td>
                  <td className="num" style={{ textAlign: 'right', fontWeight: 600 }}>{formatMoney(d.revenue)}</td>
                  <td className="num" style={{ textAlign: 'right' }}>{formatMoney(d.cardSpend)}</td>
                  <td className="num" style={{ textAlign: 'right' }}>{d.consumeCount}</td>
                  <td className="num" style={{ textAlign: 'right' }}>{d.rechargeCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PaymentBreakdownChart({ breakdown }) {
  const [hovered, setHovered] = useState(null);
  const total = breakdown.reduce((s, b) => s + (b.amount || 0), 0);
  const nonZero = breakdown.filter((b) => b.amount > 0);

  return (
    <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h3 className="card-title">今日收款渠道构成</h3>
          <p className="card-desc">按实际到账渠道汇总（不含卡扣余额）</p>
        </div>
        <span className="num" style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink-primary)' }}>
          合计 {formatMoney(total)}
        </span>
      </div>

      {/* Segmented proportional bar with 2px surface gaps */}
      {total > 0 ? (
        <div style={{ marginBottom: 18 }}>
          <div
            style={{
              display: 'flex',
              height: 18,
              borderRadius: 999,
              overflow: 'hidden',
              background: '#f1f0ec',
              gap: 2,
            }}
            role="img"
            aria-label="今日各支付渠道占比分布"
          >
            {nonZero.map((item) => {
              const pct = (item.amount / total) * 100;
              const color = PAYMENT_COLORS[item.method] || '#63636b';
              return (
                <div
                  key={item.method}
                  title={`${item.method}: ${formatMoney(item.amount)} (${pct.toFixed(1)}%)`}
                  onMouseEnter={() => setHovered(item.method)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    width: `${pct}%`,
                    background: color,
                    opacity: hovered && hovered !== item.method ? 0.55 : 1,
                    transition: 'opacity 0.15s ease',
                  }}
                />
              );
            })}
          </div>
        </div>
      ) : (
        <div
          style={{
            height: 18,
            borderRadius: 999,
            background: '#f1f0ec',
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11,
            color: 'var(--ink-muted)',
          }}
        >
          今日暂无实收流水
        </div>
      )}

      {/* Legend + exact tabular numbers */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {breakdown.map((item) => {
          const pct = total > 0 ? (item.amount / total) * 100 : 0;
          const color = PAYMENT_COLORS[item.method] || '#63636b';
          return (
            <div
              key={item.method}
              onMouseEnter={() => setHovered(item.method)}
              onMouseLeave={() => setHovered(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 8px',
                borderRadius: 8,
                background: hovered === item.method ? 'var(--bg-subtle)' : 'transparent',
                transition: 'background 0.12s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink-primary)' }}>{item.method}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="num" style={{ fontSize: 12, color: 'var(--ink-muted)', width: 44, textAlign: 'right' }}>
                  {pct.toFixed(1)}%
                </span>
                <span className="num" style={{ fontSize: 14, fontWeight: 700, width: 82, textAlign: 'right' }}>
                  {formatMoney(item.amount)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
