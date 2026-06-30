import { useState } from 'react'
import { colors, radius } from '../theme'
import type { ProductHistory } from '../data/priceHistory'

type Range = '3M' | '1Y' | '5Y' | 'All'
const RANGES: Range[] = ['3M', '1Y', '5Y', 'All']
const DAY = 86_400_000
const NOW = Date.parse('2026-06-25')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Recommended (target) vs Floor (bound) vs Sold (actual) over time. The gap
// between Recommended and the Sold points is margin leakage made visible.
export function PriceHistoryChart({ history }: { history: ProductHistory }) {
  const [range, setRange] = useState<Range>('1Y')

  const cutoff =
    range === '3M' ? NOW - 90 * DAY
    : range === '1Y' ? NOW - 365 * DAY
    : range === '5Y' ? NOW - 5 * 365 * DAY
    : 0

  const rec = history.recommended.filter((p) => Date.parse(p.t) >= cutoff)
  const flr = history.floor.filter((p) => Date.parse(p.t) >= cutoff)
  const sold = history.sold.filter((p) => Date.parse(p.t) >= cutoff)

  const W = 720
  const H = 220
  const padL = 34
  const padR = 14
  const padT = 12
  const padB = 26

  const vals = [...rec, ...flr, ...sold].map((p) => p.v)
  const minV = Math.floor(Math.min(...vals) - 2)
  const maxV = Math.ceil(Math.max(...vals) + 2)
  const minT = cutoff || Math.min(...rec.map((p) => Date.parse(p.t)))
  const maxT = NOW

  const xs = (t: string | number) =>
    padL + ((Number(typeof t === 'string' ? Date.parse(t) : t) - minT) / (maxT - minT)) * (W - padL - padR)
  const ys = (v: number) => padT + (1 - (v - minV) / (maxV - minV)) * (H - padT - padB)

  const path = (pts: { t: string; v: number }[]) =>
    pts.map((p, i) => `${i ? 'L' : 'M'}${xs(p.t).toFixed(1)} ${ys(p.v).toFixed(1)}`).join(' ')

  // floor value at a given date (nearest monthly point) — to flag below-floor sales
  const floorAt = (t: string) => {
    const ms = Date.parse(t)
    let best = flr[0]
    let bd = Infinity
    for (const f of flr) {
      const d = Math.abs(Date.parse(f.t) - ms)
      if (d < bd) {
        bd = d
        best = f
      }
    }
    return best?.v ?? -Infinity
  }

  // y gridlines (4)
  const yTicks = Array.from({ length: 4 }, (_, i) => round1(minV + ((maxV - minV) * i) / 3))
  // x labels (4)
  const xTicks = Array.from({ length: 4 }, (_, i) => minT + ((maxT - minT) * i) / 3)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Legend />
        <div style={{ display: 'inline-flex', gap: 2, padding: 3, background: colors.appBgDeep, border: `1px solid ${colors.border}`, borderRadius: 999 }}>
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                color: r === range ? '#fff' : colors.textMuted,
                background: r === range ? colors.buttonPrimary : 'transparent',
                border: '1px solid transparent',
                borderRadius: 999,
                padding: '4px 11px',
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: radius.card,
          padding: '12px 12px 6px',
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
          {/* y gridlines + labels */}
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={padL} y1={ys(v)} x2={W - padR} y2={ys(v)} stroke={colors.borderSoft} strokeWidth={1} />
              <text x={padL - 6} y={ys(v) + 3} textAnchor="end" fontSize={9} fill={colors.textMuted}>
                {v}¢
              </text>
            </g>
          ))}

          {/* x labels */}
          {xTicks.map((t, i) => (
            <text key={i} x={xs(t)} y={H - 8} textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'} fontSize={9} fill={colors.textMuted}>
              {fmtTick(t, range)}
            </text>
          ))}

          {/* floor — quiet dashed grey */}
          <path d={path(flr)} fill="none" stroke={colors.textMuted} strokeWidth={1.3} strokeDasharray="4 3" opacity={0.7} />
          {/* recommended — the target, dark solid */}
          <path d={path(rec)} fill="none" stroke={colors.text} strokeWidth={2} strokeLinejoin="round" />

          {/* sold — actual sales; red when below floor (leakage breach) */}
          {sold.map((s, i) => {
            const breach = s.v < floorAt(s.t)
            return (
              <circle
                key={i}
                cx={xs(s.t)}
                cy={ys(s.v)}
                r={2.8}
                fill={breach ? colors.alert : colors.accentSolid}
                stroke="#fff"
                strokeWidth={1}
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
}

function Legend() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
      <LegendItem color={colors.text} label="Recommended" />
      <LegendItem color={colors.textMuted} label="Floor" dashed />
      <LegendItem color={colors.accentSolid} label="Sold" dot />
      <span style={{ fontSize: 10.5, color: colors.textMuted }}>
        <span style={{ color: colors.alert, fontWeight: 700 }}>●</span> below floor
      </span>
    </div>
  )
}

function LegendItem({ color, label, dashed, dot }: { color: string; label: string; dashed?: boolean; dot?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: colors.textMuted }}>
      {dot ? (
        <span style={{ width: 7, height: 7, borderRadius: 999, background: color }} />
      ) : (
        <span style={{ width: 16, height: 0, borderTop: `2px ${dashed ? 'dashed' : 'solid'} ${color}` }} />
      )}
      {label}
    </span>
  )
}

function round1(n: number) {
  return Math.round(n)
}

function fmtTick(ms: number, range: Range): string {
  const d = new Date(ms)
  const y = d.getUTCFullYear()
  if (range === '5Y' || range === 'All') return String(y)
  return `${MONTHS[d.getUTCMonth()]} '${String(y).slice(2)}`
}
