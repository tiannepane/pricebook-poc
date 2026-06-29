import { useState } from 'react'
import { colors } from '../theme'
import { PDPane } from './PDPane'
import { AMPane } from './AMPane'

type ActivePane = 'pd' | 'am' | null

// Two-pane split, divided down the middle by a clear vertical divider.
// Whichever pane you interact with gets a subtle "active" treatment; the other
// stays fully visible and at rest — never dimmed, so propagation is always seen.
export function SplitScreen() {
  const [active, setActive] = useState<ActivePane>(null)

  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 0 }}>
      <Pane active={active === 'pd'} onActivate={() => setActive('pd')}>
        <PDPane active={active === 'pd'} />
      </Pane>

      <div style={{ width: 1, background: colors.border, flexShrink: 0 }} />

      <Pane active={active === 'am'} onActivate={() => setActive('am')}>
        <AMPane active={active === 'am'} />
      </Pane>
    </div>
  )
}

function Pane({
  active,
  onActivate,
  children,
}: {
  active: boolean
  onActivate: () => void
  children: React.ReactNode
}) {
  return (
    <div
      onFocusCapture={onActivate}
      onPointerDownCapture={onActivate}
      style={{
        position: 'relative',
        flex: 1,
        minWidth: 0,
        height: '100%',
      }}
    >
      {/* thin warm accent bar — fades in when this pane is active */}
      <span
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: colors.accentSolid,
          opacity: active ? 1 : 0,
          transition: 'opacity 180ms ease',
          zIndex: 2,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          height: '100%',
          overflowY: 'auto',
          padding: '32px 44px 48px',
        }}
      >
        {/* Cap content width per pane so numbers stay readable on wide monitors */}
        <div style={{ maxWidth: 620, margin: '0 auto' }}>{children}</div>
      </div>
    </div>
  )
}
