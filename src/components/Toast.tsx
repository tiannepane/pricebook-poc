import { useEffect, useState } from 'react'
import { colors, groupLabel } from '../theme'
import { usePricebook } from '../state/store'

// Cross-module notification CUE — represented, not built. It implies the floor
// update also reaches the AM where they actually work (Pipeline / Workspace),
// without faking those modules. Styled clearly as a platform notification,
// separate from the PriceBook surface. Auto-dismisses; passive (no actions).
export function Toast() {
  const { state } = usePricebook()
  const note = state.notification
  const [visible, setVisible] = useState(false)
  const [shown, setShown] = useState(note)

  useEffect(() => {
    if (!note) {
      setVisible(false)
      return
    }
    setShown(note)
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 5000)
    return () => clearTimeout(t)
  }, [note?.id])

  if (!shown) return null

  return (
    <div
      style={{
        position: 'fixed',
        top: 70,
        right: 20,
        width: 312,
        zIndex: 60,
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 13,
        boxShadow: '0 10px 30px rgba(26,26,26,0.13), 0 2px 6px rgba(26,26,26,0.06)',
        padding: '12px 14px',
        display: 'flex',
        gap: 11,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateX(0)' : 'translateX(14px)',
        transition: 'opacity 280ms ease, transform 280ms ease',
        pointerEvents: 'none',
      }}
    >
      <img
        src="/vailent_logo.jpg"
        alt=""
        width={26}
        height={26}
        style={{ borderRadius: 7, flexShrink: 0, objectFit: 'cover' }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ ...groupLabel, color: colors.text }}>{shown.source}</span>
          <span style={{ fontSize: 10.5, color: colors.textMuted }}>· now</span>
        </div>
        <span style={{ fontSize: 12.5, color: colors.text, lineHeight: 1.4 }}>
          {shown.message}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 11,
            color: colors.textMuted,
            marginTop: 1,
          }}
        >
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: 999,
              background: colors.accentSolid,
            }}
          />
          Also in Pipeline · Workspace
        </span>
      </div>
    </div>
  )
}
