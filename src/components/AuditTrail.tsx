import { useEffect, useState } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import { usePricebook, type AuditEntry } from '../state/store'

// PD override audit ledger (spec §6) — a clean table inside a white Vailent
// dashboard card, consistent with the portfolio and quote cards. Columns
// auto-size so nothing truncates; the gap is the single price column. Clean
// alignment lets the leakage pattern (same AM × account × low tier, worsening
// gaps) read at a glance.

// "24 Jun 2026, 3:38 PM" → "24 Jun" (year/time are noise for the pattern).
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
      <span style={groupLabel}>Override Audit Trail</span>

      {/* white Vailent dashboard card — same fill / radius / shadow as the others */}
      <section
        style={{
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: radius.card,
          boxShadow: shadow.card,
          padding: '6px 18px 8px',
          overflowX: 'auto', // fallback only on very narrow widths
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>Acct Manager</Th>
              <Th>Customer</Th>
              <Th>Tier</Th>
              <Th>Product</Th>
              <Th right>Gap</Th>
              <Th wide>Reason</Th>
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

function Th({
  children,
  right,
  wide,
}: {
  children: React.ReactNode
  right?: boolean
  wide?: boolean
}) {
  return (
    <th
      style={{
        ...groupLabel,
        fontSize: 9,
        letterSpacing: '0.06em',
        textAlign: right ? 'right' : 'left',
        padding: '9px 14px 9px 0',
        borderBottom: `1px solid ${colors.border}`,
        whiteSpace: 'nowrap',
        width: wide ? '100%' : undefined, // Reason absorbs the slack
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
  const gap = entry.quoted - entry.floor // negative

  // Flash the live entry when it lands from "Create offer".
  const [flashing, setFlashing] = useState(false)
  useEffect(() => {
    if (entry.live && auditPulse > 0) {
      setFlashing(true)
      const t = setTimeout(() => setFlashing(false), 1200)
      return () => clearTimeout(t)
    }
  }, [auditPulse]) // eslint-disable-line react-hooks/exhaustive-deps

  const td: React.CSSProperties = {
    fontSize: 11.5,
    color: colors.text,
    padding: '11px 14px 11px 0',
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
      <td style={{ ...td, textAlign: 'right' }}>
        <GapCell gap={gap} leak={leak} />
      </td>
      <td style={{ ...td, color: colors.textMuted }}>{entry.reason}</td>
    </tr>
  )
}

// Gap: red + severity-scaled for leakage breaches; muted/neutral for defensible.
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
  const sev = Math.min(Math.abs(gap), 5) / 5 // bigger gap → stronger red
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

// Compact, prominent tier badge — A green, B neutral, C amber (no blue).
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
