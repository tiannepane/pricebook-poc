import { colors, radius, shadow, groupLabel } from '../theme'
import { usePricebook } from '../state/store'
import { Icon } from './Icon'

// "Vailent insights · Live" card (spec §1.3(f), §5 optional) — echoes their
// right-rail insight pattern. Appears ONLY when the human has logged relational
// intel that flagged a product. It surfaces no external data; it just makes the
// human's read impossible to miss. Renders nothing when there's no intel flag.
export function LiveInsights() {
  const { state } = usePricebook()
  const flagged = state.products.filter(
    (p) => p.intelNote && p.status === 'stale',
  )
  if (flagged.length === 0) return null

  return (
    <section
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.card,
        boxShadow: shadow.card,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 14px',
          background: 'linear-gradient(90deg, rgba(245,160,74,0.12), rgba(244,194,107,0.05))',
          borderBottom: `1px solid ${colors.borderSoft}`,
        }}
      >
        <Icon name="sparkle" size={14} color={colors.accentSolid} strokeWidth={1.7} />
        <span style={{ ...groupLabel, color: colors.text }}>Vailent insights</span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            marginLeft: 'auto',
            fontSize: 10.5,
            fontWeight: 600,
            color: colors.success,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: colors.success,
              boxShadow: '0 0 0 3px rgba(46,158,91,0.16)',
            }}
          />
          Live
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {flagged.map((p, i) => (
          <div
            key={p.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '11px 14px',
              borderTop: i === 0 ? 'none' : `1px solid ${colors.borderSoft}`,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                background: colors.warning,
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 12.5, color: colors.text, lineHeight: 1.4 }}>
              <strong style={{ fontWeight: 600 }}>{p.product}</strong> flagged for review —{' '}
              <span style={{ color: colors.textMuted }}>supplier intel logged</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
