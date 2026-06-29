import { colors } from '../theme'
import { Icon } from './Icon'
import type { Status } from '../state/store'

// Confidence-badge chip (spec §1.3(a)): green ✓ "Current" vs amber "Needs review".
// Tinted bg + colored text, fully rounded (spec §1.4).

export function StatusChip({ status }: { status: Status }) {
  const current = status === 'current'
  const color = current ? colors.success : colors.warning
  const bg = current ? 'rgba(46,158,91,0.12)' : 'rgba(232,144,42,0.13)'
  const label = current ? 'Current' : 'Needs review'

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: bg,
        color,
        borderRadius: 999,
        padding: '4px 10px 4px 8px',
        fontSize: 11.5,
        fontWeight: 600,
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      {current ? (
        <Icon name="check" size={13} color={color} strokeWidth={2.2} />
      ) : (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: 999,
            background: color,
            display: 'inline-block',
          }}
        />
      )}
      {label}
    </span>
  )
}
