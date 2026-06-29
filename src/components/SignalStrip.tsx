import { colors, radius, shadow, groupLabel } from '../theme'
import { Sparkline } from './Sparkline'
import type { Signal } from '../state/store'

export function SignalStrip({
  wti,
  henryHub,
  ppi,
}: {
  wti: Signal
  henryHub: Signal
  ppi: Signal[]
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
      {/* WTI — the star (spec §5) */}
      <WtiBlock wti={wti} />

      <div style={{ height: 1, background: colors.borderSoft, margin: '16px 0' }} />

      {/* Secondary / macro chips */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 10,
        }}
      >
        <HenryHubChip s={henryHub} />
        {ppi.map((p) => (
          <PpiChip key={p.code} s={p} />
        ))}
      </div>
    </section>
  )
}

function WtiBlock({ wti }: { wti: Signal }) {
  const down = wti.direction === 'down'
  const deltaColor = down ? colors.alert : colors.success
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={groupLabel}>{wti.label}</span>
          <span
            style={{
              fontSize: 10,
              fontWeight: 500,
              color: colors.textMuted,
              opacity: 0.7,
              letterSpacing: '0.02em',
            }}
          >
            {wti.code}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 6 }}>
          <span
            style={{
              fontSize: 34,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: colors.text,
              lineHeight: 1,
            }}
          >
            ${wti.value.toFixed(2)}
          </span>
          <span style={{ fontSize: 14, fontWeight: 500, color: colors.textMuted }}>
            {wti.unit}
          </span>
        </div>

        {wti.deltaPct != null && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 9 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                background: down ? 'rgba(229,84,75,0.12)' : 'rgba(46,158,91,0.12)',
                color: deltaColor,
                borderRadius: 999,
                padding: '3px 9px',
                fontSize: 12,
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              {down ? '▼' : '▲'} {Math.abs(wti.deltaPct).toFixed(1)}%
            </span>
            {wti.sinceLabel && (
              <span style={{ fontSize: 11.5, color: colors.textMuted }}>
                {wti.sinceLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {wti.series && (
        <Sparkline
          data={wti.series}
          width={150}
          height={56}
          color={down ? colors.alert : colors.success}
          strokeWidth={2}
        />
      )}
    </div>
  )
}

function HenryHubChip({ s }: { s: Signal }) {
  return (
    <ChipShell label={s.label} code={s.code}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: colors.text, letterSpacing: '-0.01em' }}>
            ${s.value.toFixed(2)}
          </span>
          <span style={{ fontSize: 11, color: colors.textMuted }}>{s.unit}</span>
        </div>
        {s.series && (
          <Sparkline
            data={s.series}
            width={52}
            height={22}
            color={colors.textMuted}
            fill={false}
            strokeWidth={1.5}
            showEndDot={false}
          />
        )}
      </div>
    </ChipShell>
  )
}

function PpiChip({ s }: { s: Signal }) {
  return (
    <ChipShell label={s.label} code={s.code}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
        <span style={{ fontSize: 20, fontWeight: 700, color: colors.text, letterSpacing: '-0.01em' }}>
          {s.value.toFixed(3)}
        </span>
        <span style={{ fontSize: 11, color: colors.textMuted }}>index</span>
      </div>
    </ChipShell>
  )
}

function ChipShell({
  label,
  code,
  children,
}: {
  label: string
  code: string
  children: React.ReactNode
}) {
  return (
    <div
      style={{
        background: colors.appBg,
        border: `1px solid ${colors.border}`,
        borderRadius: 12,
        padding: '11px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        minHeight: 92,
      }}
    >
      <div
        style={{
          ...groupLabel,
          fontSize: 9.5,
          lineHeight: 1.35,
          // allow up to ~3 lines for long PPI titles, then ellipsize
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {label}
      </div>
      <div style={{ marginTop: 'auto' }}>{children}</div>
      <span
        style={{
          fontSize: 9,
          fontWeight: 500,
          color: colors.textMuted,
          opacity: 0.7,
          letterSpacing: '0.03em',
        }}
      >
        {code}
      </span>
    </div>
  )
}
