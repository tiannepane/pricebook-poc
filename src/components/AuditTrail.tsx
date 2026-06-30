import { useEffect, useState } from 'react'
import { colors, radius, shadow, groupLabel, sectionHeading } from '../theme'
import { usePricebook, type AuditEntry } from '../state/store'
import { TierInfo } from './TierInfo'
import { Icon } from './Icon'

function shortWhen(w: string): string {
  if (w === 'just now') return w
  return w.split(',')[0].replace(/\s20\d\d$/, '')
}

const minus = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(n)}¢`

export function AuditTrail() {
  const { state } = usePricebook()
  const { audit, auditPulse } = state

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={sectionHeading}>Override Audit Trail</div>
        <span style={{ fontSize: 13, color: colors.textMuted }}>
          {audit.length} recent entries
        </span>
      </div>

      <section
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: radius.card,
            boxShadow: shadow.card,
            padding: '2px 16px 8px',
            overflowX: 'auto',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <Th minWidth={74}>Date</Th>
                <Th minWidth={110}>Acct Manager</Th>
                <Th minWidth={150}>Customer</Th>
                <Th minWidth={56}><TierInfo showIcon>Tier</TierInfo></Th>
                <Th minWidth={86}>Product</Th>
                <Th right minWidth={72}>Gap</Th>
                <Th>Reason</Th>
              </tr>
            </thead>
            <tbody>
              {audit.map((e, i) => (
                <AuditRow
                  key={e.id}
                  entry={e}
                  auditPulse={auditPulse}
                  last={i === audit.length - 1}
                />
              ))}
            </tbody>
          </table>
        </section>
    </div>
  )
}

// Th matches Portfolio's Th exactly: same groupLabel base, same fontSize, same
// padding, no letterSpacing override — so both tables share one visual grammar.
function Th({
  children,
  right,
  minWidth,
}: {
  children?: React.ReactNode
  right?: boolean
  minWidth?: number
}) {
  return (
    <th
      style={{
        ...groupLabel,
        fontSize: 10,
        textAlign: right ? 'right' : 'left',
        padding: '10px 12px 10px 0',
        borderBottom: `1px solid ${colors.border}`,
        whiteSpace: 'nowrap',
        minWidth: minWidth ?? undefined,
      }}
    >
      {children}
    </th>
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
  const gap = entry.quoted - entry.floor

  const [flashing, setFlashing] = useState(false)
  useEffect(() => {
    if (entry.live && auditPulse > 0) {
      setFlashing(true)
      const t = setTimeout(() => setFlashing(false), 1200)
      return () => clearTimeout(t)
    }
  }, [auditPulse]) // eslint-disable-line react-hooks/exhaustive-deps

  const td: React.CSSProperties = {
    fontSize: 13,
    color: colors.text,
    padding: '11px 12px 11px 0',
    borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  }

  return (
    <tr style={{ animation: flashing ? 'landingPulse 1200ms ease' : undefined }}>
      <td style={{ ...td, color: colors.textMuted }}>{shortWhen(entry.when)}</td>
      <td style={{ ...td, fontWeight: 600 }}>{entry.am}</td>
      <td style={td}>{entry.customer}</td>
      <td style={td}>
        <TierTag tier={entry.tier} />
      </td>
      <td style={td}>{entry.product}</td>
      <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
        <GapCell gap={gap} leak={leak} />
      </td>
      <td style={{ ...td, color: colors.textMuted }}>{entry.reason}</td>
    </tr>
  )
}

function GapCell({ gap, leak }: { gap: number; leak: boolean }) {
  if (!leak) {
    return (
      <span
        style={{
          fontSize: 11.5,
          fontWeight: 600,
          color: colors.textMuted,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {minus(gap)}
      </span>
    )
  }
  const sev = Math.min(Math.abs(gap), 5) / 5
  return (
    <span
      style={{
        display: 'inline-block',
        background: `rgba(229,84,75,${(0.12 + sev * 0.16).toFixed(2)})`,
        color: colors.alert,
        fontSize: 11.5,
        fontWeight: 700,
        borderRadius: 6,
        padding: '2px 8px',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {minus(gap)}
    </span>
  )
}

function TierTag({ tier }: { tier: string }) {
  const map: Record<string, { color: string; bg: string; border: string }> = {
    A: { color: colors.success, bg: 'rgba(46,158,91,0.15)', border: 'transparent' },
    B: { color: colors.textMuted, bg: colors.appBgDeep, border: colors.border },
    C: { color: colors.warning, bg: 'rgba(232,144,42,0.17)', border: 'transparent' },
  }
  const s = map[tier] ?? map.B
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 22,
        height: 20,
        padding: '0 6px',
        borderRadius: 6,
        fontSize: 11,
        fontWeight: 700,
        color: s.color,
        background: s.bg,
        border: `1px solid ${s.border}`,
      }}
    >
      {tier}
    </span>
  )
}
