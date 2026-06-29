import { useState } from 'react'
import { colors } from '../theme'
import { usePricebook, makeFreshState } from '../state/store'

// Tiny, out-of-the-way reset so the demo can be re-run cleanly during rehearsal
// or a live walk-through. Fixed bottom-right; deliberately quiet.
export function DemoControls() {
  const { setState } = usePricebook()
  const [hover, setHover] = useState(false)

  return (
    <button
      onClick={() => setState(makeFreshState())}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title="Reset the demo to its resting state"
      style={{
        position: 'fixed',
        right: 16,
        bottom: 14,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 11.5,
        fontWeight: 500,
        color: colors.textMuted,
        background: hover ? colors.surface : 'rgba(255,255,255,0.7)',
        border: `1px solid ${colors.border}`,
        borderRadius: 999,
        padding: '5px 11px',
        backdropFilter: 'blur(6px)',
        opacity: hover ? 1 : 0.65,
        transition: 'opacity 140ms ease, background 140ms ease',
      }}
    >
      <span style={{ fontSize: 13, lineHeight: 1 }}>↺</span>
      Reset demo
    </button>
  )
}
