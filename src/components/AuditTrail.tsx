import { useEffect, useState } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import { usePricebook, type AuditEntry } from '../state/store'
import { cents } from '../data/format'

// PD override audit feed (spec §6) — ranked rows, tier pills, leak vs defensible
// tone. A live override lands at the top with a green flash (visible travel).
export function AuditTrail() {
  const { state } = usePricebook()
  const { audit, auditPulse } = state

  return (
    <section
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.cardLg,
        boxShadow: shadow.card,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '13px 16px',
          borderBottom: `1px solid ${colors.borderSoft}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={groupLabel}>Override Audit Trail</span>
        <span style={{ fontSize: 11.5, color: colors.textMuted }}>
          {audit.length} entries
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {audit.map((e, i) => (
          <AuditRow
            key={e.id}
            entry={e}
            auditPulse={auditPulse}
            last={i === audit.length - 1}
          />
        ))}
      </div>
    </section>
  )
}

function AuditRow({
  entry,
  auditPulse,
  last,
}: {
  entry: AuditEntry
  auditPulse: number
  last: boolean
}) {
  const leak = entry.tone === 'leak'
  const gap = entry.quoted - entry.floor // negative
  const dollarImpact = entry.impact.includes('$')

  // Flash the live entry when it lands.
  const [flashing, setFlashing] = useState(false)
  useEffect(() => {
    if (entry.live && auditPulse > 0) {
      setFlashing(true)
      const t = setTimeout(() => setFlashing(false), 1200)
      return () => clearTimeout(t)
    }
  }, [auditPulse]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        padding: '12px 16px',
        borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
        animation: flashing ? 'landingPulse 1200ms ease' : undefined,
      }}
    >
      {/* left: who / what / why */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <TierTag tier={entry.tier} />
          <span style={{ fontSize: 13.5, fontWeight: 600, color: colors.text }}>
            {entry.customer}
          </span>
          <span style={{ fontSize: 12.5, color: colors.textMuted }}>· {entry.product}</span>
        </div>
        <span style={{ fontSize: 11.5, color: colors.textMuted }}>
          {entry.am} · {entry.when}
        </span>
        <span style={{ fontSize: 12, color: colors.text }}>“{entry.reason}”</span>
      </div>

      {/* right: the economics */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 3,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: leak ? colors.alert : colors.text,
            letterSpacing: '-0.01em',
          }}
        >
          {gap}¢
        </span>
        <span style={{ fontSize: 11, color: colors.textMuted }}>
          floor {cents(entry.floor)} → {cents(entry.quoted)}
        </span>
        <span
          style={{
            fontSize: 11.5,
            fontWeight: dollarImpact ? 600 : 500,
            color: leak && dollarImpact ? colors.alert : colors.textMuted,
          }}
        >
          {entry.impact}
        </span>
      </div>
    </div>
  )
}

// Compact tier pill — subtle tints (no blue): A green, B neutral, C amber.
function TierTag({ tier }: { tier: string }) {
  const map: Record<string, { color: string; bg: string }> = {
    A: { color: colors.success, bg: 'rgba(46,158,91,0.12)' },
    B: { color: colors.textMuted, bg: colors.appBgDeep },
    C: { color: colors.warning, bg: 'rgba(232,144,42,0.13)' },
  }
  const s = map[tier] ?? map.B
  return (
    <span
      style={{
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: '0.02em',
        color: s.color,
        background: s.bg,
        border: `1px solid ${tier === 'B' ? colors.border : 'transparent'}`,
        borderRadius: 999,
        padding: '2px 8px',
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
      }}
    >
      Tier {tier}
    </span>
  )
}
