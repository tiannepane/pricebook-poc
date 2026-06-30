import { useState } from 'react'
import { colors, radius } from '../theme'
import { Icon } from './Icon'

export type PersonaView = 'pd' | 'am'

// Vailent platform top bar: breadcrumb/context (left), command search (center),
// persona toggle + action cluster (right). Identical across personas.
export function TopBar({
  context = 'PriceBook',
  view,
  onViewChange,
}: {
  context?: string
  view: PersonaView
  onViewChange: (v: PersonaView) => void
}) {
  return (
    <header
      style={{
        height: 60,
        flexShrink: 0,
        borderBottom: `1px solid ${colors.border}`,
        background: colors.appBg,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '0 22px',
      }}
    >
      {/* Breadcrumb / context */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <Icon name="pricebook" size={17} color={colors.text} strokeWidth={1.7} />
        <span style={{ fontSize: 14.5, fontWeight: 600, color: colors.text }}>{context}</span>
      </div>

      {/* Persona toggle */}
      <PersonaToggle view={view} onViewChange={onViewChange} />

      <div style={{ flex: 1 }} />

      {/* Action cluster */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <IconButton name="bell" />
        <IconButton name="chat" />
        <PersonaBadge view={view} />
      </div>
    </header>
  )
}

// The active persona, top-right — changes as the toggle switches PD ↔ AM.
function PersonaBadge({ view }: { view: PersonaView }) {
  const persona =
    view === 'pd'
      ? { initials: 'MC', name: 'Maya Chen', role: 'Product Director' }
      : { initials: 'SR', name: 'Sam Rivera', role: 'Account Manager' }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginLeft: 4, paddingLeft: 10, borderLeft: `1px solid ${colors.border}` }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.25 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: colors.text, whiteSpace: 'nowrap' }}>
          {persona.name}
        </span>
        <span style={{ fontSize: 10.5, color: colors.textMuted, whiteSpace: 'nowrap' }}>
          {persona.role}
        </span>
      </div>
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 999,
          background: 'linear-gradient(135deg, #C9C4BB 0%, #E4E0D8 100%)',
          color: colors.text,
          fontSize: 11,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          border: `1px solid ${colors.border}`,
        }}
      >
        {persona.initials}
      </div>
    </div>
  )
}

function PersonaToggle({
  view,
  onViewChange,
}: {
  view: PersonaView
  onViewChange: (v: PersonaView) => void
}) {
  return (
    <div
      style={{
        flexShrink: 0,
        display: 'inline-flex',
        gap: 2,
        padding: 3,
        background: colors.appBgDeep,
        border: `1px solid ${colors.border}`,
        borderRadius: 999,
      }}
    >
      <Segment active={view === 'pd'} onClick={() => onViewChange('pd')}>
        Product Director
      </Segment>
      <Segment active={view === 'am'} onClick={() => onViewChange('am')}>
        Account Manager
      </Segment>
    </div>
  )
}

function Segment({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      style={{
        fontSize: 12,
        fontWeight: 600,
        color: active ? '#fff' : colors.textMuted,
        background: active ? colors.buttonPrimary : 'transparent',
        border: '1px solid transparent',
        boxShadow: active ? '0 1px 2px rgba(26,26,26,0.12)' : 'none',
        borderRadius: 999,
        padding: '6px 13px',
        whiteSpace: 'nowrap',
        transition: 'background 120ms ease, color 120ms ease',
      }}
    >
      {children}
    </button>
  )
}

function IconButton({ name }: { name: 'bell' | 'chat' }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 36,
        height: 36,
        borderRadius: radius.field,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: hover ? colors.surface : 'transparent',
        border: `1px solid ${hover ? colors.border : 'transparent'}`,
        transition: 'background 120ms ease, border-color 120ms ease',
      }}
    >
      <Icon name={name} size={18} color={colors.textMuted} />
    </button>
  )
}

