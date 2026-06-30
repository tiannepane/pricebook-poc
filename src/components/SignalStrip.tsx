import { colors, radius, shadow, groupLabel } from '../theme'
import { Sparkline } from './Sparkline'
import type { Signal } from '../state/store'

// Two real, daily FRED feedstock drivers — WTI and Henry Hub. Crude →
// ethylene/propylene; gas → ethane → ethylene: genuinely what moves PE/PP
// economics. Both formatted equally; each is a daily series with a timestamp.
export function SignalStrip({
  wti,
  henryHub,
}: {
  wti: Signal
  henryHub: Signal
}) {
  return (
    <section
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.cardLg,
        boxShadow: shadow.card,
        padding: 18,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 0 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <SignalBlock s={wti} />
        </div>
        <div style={{ width: 1, background: colors.borderSoft, margin: '0 22px', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <SignalBlock s={henryHub} />
        </div>
      </div>
    </section>
  )
}

function SignalBlock({ s }: { s: Signal }) {
  const dirColor =
    s.direction === 'down'
      ? colors.alert
      : s.direction === 'up'
        ? colors.success
        : colors.textMuted

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={groupLabel}>{s.label}</span>
          <span
            style={{
              fontSize: 10,
              fontWeight: 500,
              color: colors.textMuted,
              opacity: 0.7,
              letterSpacing: '0.02em',
            }}
          >
            {s.code}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 6 }}>
          <span
            style={{
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: colors.text,
              lineHeight: 1,
            }}
          >
            ${s.value.toFixed(2)}
          </span>
          <span style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted }}>
            {s.unit}
          </span>
        </div>

        <div style={{ marginTop: 8 }}>
          <DeltaPill s={s} />
        </div>
      </div>

      {s.series && (
        <Sparkline
          data={s.series}
          width={132}
          height={46}
          color={dirColor}
          fill
          strokeWidth={1.8}
        />
      )}
    </div>
  )
}

// Consistent trend indicator for every signal: ▲/▼ X% since <ref>, or "flat"
// when essentially unchanged. Colored by direction.
function DeltaPill({ s }: { s: Signal }) {
  const pct = s.deltaPct ?? 0
  const essentiallyFlat = s.direction === 'flat' || Math.abs(pct) < 0.05
  const down = s.direction === 'down'
  const color = essentiallyFlat ? colors.textMuted : down ? colors.alert : colors.success
  const bg = essentiallyFlat
    ? colors.appBgDeep
    : down
      ? 'rgba(229,84,75,0.12)'
      : 'rgba(46,158,91,0.12)'

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        background: bg,
        color,
        borderRadius: 999,
        padding: '3px 9px',
        fontSize: 12,
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      {essentiallyFlat ? 'flat' : `${down ? '▼' : '▲'} ${Math.abs(pct).toFixed(1)}%`}
    </span>
  )
}
