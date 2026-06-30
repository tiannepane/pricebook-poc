import { useState, useRef } from 'react'
import { colors, radius } from '../theme'
import type { ProductHistory } from '../data/priceHistory'
import { buildHistoryCsv, downloadCsv } from '../data/csv'

type Range = '3M' | '1Y' | '5Y' | 'All'
const RANGES: Range[] = ['3M', '1Y', '5Y', 'All']
const DAY = 86_400_000
const NOW = Date.parse('2026-06-25')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface ChartTooltip {
  svgX: number
  svgY: number
  date: string
  price: string
  label: string
}

function fmtDate(isoDate: string): string {
  const d = new Date(isoDate)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

// Recommended (target) vs Floor (bound) vs Sold (actual) over time.
// Sold points encode performance: green = at/above rec, amber = below rec, red = below floor.
export function PriceHistoryChart({
  history,
  productName,
  batchRef,
}: {
  history: ProductHistory
  productName: string
  batchRef: string
}) {
  const [range, setRange] = useState<Range>('1Y')
  const [tooltip, setTooltip] = useState<ChartTooltip | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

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

  // Nearest floor value at a given date.
  const floorAt = (t: string) => {
    const ms = Date.parse(t)
    let best = flr[0]
    let bd = Infinity
    for (const f of flr) {
      const d = Math.abs(Date.parse(f.t) - ms)
      if (d < bd) { bd = d; best = f }
    }
    return best?.v ?? -Infinity
  }

  // Nearest recommended value at a given date.
  const recAt = (t: string) => {
    const ms = Date.parse(t)
    let best = rec[0]
    let bd = Infinity
    for (const r of rec) {
      const d = Math.abs(Date.parse(r.t) - ms)
      if (d < bd) { bd = d; best = r }
    }
    return best?.v ?? Infinity
  }

  // Three-tier performance encoding.
  const soldColor = (s: { v: number; t: string }) => {
    if (s.v >= recAt(s.t)) return colors.success   // held the line
    if (s.v >= floorAt(s.t)) return colors.warning  // soft — below rec but above floor
    return colors.alert                              // breach
  }

  // y gridlines (4)
  const yTicks = Array.from({ length: 4 }, (_, i) => Math.round(minV + ((maxV - minV) * i) / 3))
  // x labels (4)
  const xTicks = Array.from({ length: 4 }, (_, i) => minT + ((maxT - minT) * i) / 3)

  const handleExport = () => {
    const csv = buildHistoryCsv(productName, batchRef, rec, flr, sold)
    downloadCsv(`${productName}_${batchRef}_price-history.csv`, csv)
  }

  // Full-area hover: convert clientX to SVG coordinate, find nearest point across
  // all three series by timestamp proximity, snap tooltip to that point.
  const handleMouseMove = (e: React.MouseEvent<SVGRectElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const svgX = (e.clientX - rect.left) * (W / rect.width)
    const tMs = minT + ((svgX - padL) / (W - padL - padR)) * (maxT - minT)

    let bestDist = Infinity
    let result: ChartTooltip | null = null

    const consider = (pts: { t: string; v: number }[], label: string) => {
      for (const p of pts) {
        const d = Math.abs(Date.parse(p.t) - tMs)
        if (d < bestDist) {
          bestDist = d
          result = { svgX: xs(p.t), svgY: ys(p.v), date: fmtDate(p.t), price: `${p.v}¢/lb`, label }
        }
      }
    }

    consider(rec, 'Recommended')
    consider(flr, 'Floor')
    for (const s of sold) {
      const d = Math.abs(Date.parse(s.t) - tMs)
      if (d < bestDist) {
        bestDist = d
        result = { svgX: xs(s.t), svgY: ys(s.v), date: fmtDate(s.t), price: `${s.v}¢/lb`, label: s.customer }
      }
    }

    if (result) setTooltip(result)
  }

  const hide = () => setTooltip(null)

  const TW = 122
  const TH = 50

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Legend />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
          <ExportCsvButton onClick={handleExport} />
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
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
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
            <text
              key={i}
              x={xs(t)}
              y={H - 8}
              textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}
              fontSize={9}
              fill={colors.textMuted}
            >
              {fmtTick(t, range)}
            </text>
          ))}

          {/* floor — quiet dashed grey */}
          <path d={path(flr)} fill="none" stroke={colors.textMuted} strokeWidth={1.3} strokeDasharray="4 3" opacity={0.7} />
          {/* recommended — the target, dark solid */}
          <path d={path(rec)} fill="none" stroke={colors.text} strokeWidth={2} strokeLinejoin="round" />

          {/* Sold dots — consistent size; color encodes performance vs rec/floor */}
          {sold.map((s, i) => (
            <circle
              key={`sold-${i}`}
              cx={xs(s.t)}
              cy={ys(s.v)}
              r={3}
              fill={soldColor(s)}
              stroke="#fff"
              strokeWidth={1}
            />
          ))}

          {/* Tooltip */}
          {tooltip && (() => {
            const isRight = tooltip.svgX > W * 0.55
            const tx = isRight ? tooltip.svgX - TW - 10 : tooltip.svgX + 10
            const ty = Math.max(padT, Math.min(tooltip.svgY - TH / 2, H - padB - TH))
            return (
              <g pointerEvents="none">
                <line
                  x1={tooltip.svgX} y1={padT}
                  x2={tooltip.svgX} y2={H - padB}
                  stroke={colors.border}
                  strokeWidth={1}
                  strokeDasharray="3 2"
                />
                <rect
                  x={tx} y={ty}
                  width={TW} height={TH}
                  rx={5} ry={5}
                  fill={colors.surface}
                  stroke={colors.border}
                  strokeWidth={1}
                />
                <text x={tx + 9} y={ty + 14} fontSize={9} fill={colors.textMuted} fontFamily="Inter, -apple-system, sans-serif">
                  {tooltip.date}
                </text>
                <text x={tx + 9} y={ty + 28} fontSize={11} fill={colors.text} fontFamily="Inter, -apple-system, sans-serif" fontWeight="700">
                  {tooltip.price}
                </text>
                <text x={tx + 9} y={ty + 42} fontSize={9} fill={colors.textMuted} fontFamily="Inter, -apple-system, sans-serif">
                  {tooltip.label}
                </text>
              </g>
            )
          })()}

          {/* Full-area hover capture — last child so it sits on top and receives
              all mouse events across the plot area with no dead zones. */}
          <rect
            x={padL}
            y={padT}
            width={W - padL - padR}
            height={H - padT - padB}
            fill="transparent"
            style={{ cursor: 'crosshair' }}
            onMouseMove={handleMouseMove}
            onMouseLeave={hide}
          />
        </svg>
      </div>
    </div>
  )
}

function ExportCsvButton({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontSize: 11.5,
        fontWeight: 600,
        color: colors.textMuted,
        background: hover ? colors.appBgDeep : 'transparent',
        border: `1px solid ${colors.border}`,
        borderRadius: radius.field,
        padding: '4px 10px',
        whiteSpace: 'nowrap',
        transition: 'background 120ms ease',
      }}
    >
      Export CSV
    </button>
  )
}

function Legend() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <LegendLine color={colors.text} label="Recommended" />
      <LegendLine color={colors.textMuted} label="Floor" dashed />
      <LegendDot color={colors.success} label="At/above rec" />
      <LegendDot color={colors.warning} label="Below rec" />
      <LegendDot color={colors.alert} label="Below floor" />
    </div>
  )
}

function LegendLine({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: colors.textMuted }}>
      <span style={{ width: 16, height: 0, borderTop: `2px ${dashed ? 'dashed' : 'solid'} ${color}` }} />
      {label}
    </span>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: colors.textMuted }}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: color }} />
      {label}
    </span>
  )
}

function fmtTick(ms: number, range: Range): string {
  const d = new Date(ms)
  const y = d.getUTCFullYear()
  if (range === '5Y' || range === 'All') return String(y)
  return `${MONTHS[d.getUTCMonth()]} '${String(y).slice(2)}`
}
