import { useState } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import { Icon, type IconName } from './Icon'

type NavItem = { label: string; icon: IconName; pill?: string; dot?: boolean }

const WORKSPACE: NavItem[] = [
  { label: 'Today', icon: 'today' },
  { label: 'Deals', icon: 'deals', pill: '12' },
  { label: 'Calendar', icon: 'calendar' },
]
const PLATFORM: NavItem[] = [
  { label: 'Pipeline', icon: 'pipeline', dot: true },
  { label: 'TradePass', icon: 'tradepass' },
  { label: 'Catalog', icon: 'catalog' },
  { label: 'Signal', icon: 'signal' },
  { label: 'Canopy', icon: 'canopy' },
  { label: 'Analytics', icon: 'analytics' },
]
const SYSTEM: NavItem[] = [
  { label: 'Integrations', icon: 'integrations' },
  { label: 'Settings', icon: 'settings' },
]

// PriceBook lives inside Pipeline — Pipeline is the active platform item.
const ACTIVE = 'Pipeline'

export function Sidebar() {
  return (
    <aside
      style={{
        width: 234,
        flexShrink: 0,
        height: '100%',
        background: colors.surface,
        borderRight: `1px solid ${colors.border}`,
        display: 'flex',
        flexDirection: 'column',
        padding: '16px 12px 12px',
      }}
    >
      <BrandRow />
      <WorkspaceSwitcher />

      <nav
        style={{
          marginTop: 16,
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <NavGroup title="Workspace" items={WORKSPACE} />
        <NavGroup title="Vailent Platform" items={PLATFORM} />
        <NavGroup title="System" items={SYSTEM} />
      </nav>

      <AskVailent />
      <UserRow />
    </aside>
  )
}

function BrandRow() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 8px 0', marginBottom: 14 }}>
      <img
        src="/vailent_logo.jpg"
        alt="Vailent"
        width={26}
        height={26}
        style={{ borderRadius: 7, display: 'block', objectFit: 'cover', flexShrink: 0 }}
      />
      <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', color: colors.text }}>
        Vailent
      </span>
      <span
        style={{
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: '0.06em',
          color: colors.textMuted,
          border: `1px solid ${colors.border}`,
          borderRadius: 5,
          padding: '2px 5px',
          lineHeight: 1,
        }}
      >
        PRO
      </span>
    </div>
  )
}

function WorkspaceSwitcher() {
  const [hover, setHover] = useState(false)
  return (
    <button
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        width: '100%',
        padding: '7px 8px',
        borderRadius: radius.field,
        border: `1px solid ${colors.border}`,
        background: hover ? colors.appBg : colors.surface,
        textAlign: 'left',
        transition: 'background 120ms ease',
      }}
    >
      <div
        style={{
          width: 26,
          height: 26,
          borderRadius: 8,
          background: colors.text,
          color: '#fff',
          fontSize: 10.5,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        PP
      </div>
      <span
        style={{
          flex: 1,
          fontSize: 13,
          fontWeight: 600,
          color: colors.text,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        Polaris Polymers
      </span>
      <Icon name="chevron-down" size={15} color={colors.textMuted} />
    </button>
  )
}

function NavGroup({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <div>
      <div style={{ ...groupLabel, padding: '0 10px', marginBottom: 6 }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {items.map((it) => (
          <NavRow key={it.label} item={it} active={it.label === ACTIVE} />
        ))}
      </div>
    </div>
  )
}

function NavRow({ item, active }: { item: NavItem; active: boolean }) {
  const [hover, setHover] = useState(false)
  const bg = active ? '#F1EFEA' : hover ? '#F7F6F3' : 'transparent'
  const fg = active ? colors.text : colors.textMuted
  return (
    <button
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        padding: '7px 10px',
        borderRadius: 9,
        background: bg,
        color: fg,
        transition: 'background 110ms ease, color 110ms ease',
      }}
    >
      <Icon name={item.icon} size={17} color={fg} strokeWidth={active ? 1.8 : 1.6} />
      <span style={{ flex: 1, textAlign: 'left', fontSize: 13, fontWeight: active ? 600 : 500 }}>
        {item.label}
      </span>
      {item.dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: 999,
            background: colors.accentSolid,
            boxShadow: '0 0 0 3px rgba(245,160,74,0.16)',
            flexShrink: 0,
          }}
        />
      )}
      {item.pill && (
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 600,
            color: colors.textMuted,
            background: colors.appBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 999,
            padding: '1px 7px',
            lineHeight: 1.5,
            flexShrink: 0,
          }}
        >
          {item.pill}
        </span>
      )}
    </button>
  )
}

function AskVailent() {
  const [hover, setHover] = useState(false)
  return (
    <button
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        marginTop: 12,
        width: '100%',
        background: colors.accentGradient,
        borderRadius: 14,
        padding: '12px 13px',
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        boxShadow: hover ? shadow.accent : '0 4px 12px rgba(245,160,74,0.20)',
        transform: hover ? 'translateY(-1px)' : 'none',
        transition: 'box-shadow 150ms ease, transform 150ms ease',
        textAlign: 'left',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            background: 'rgba(255,255,255,0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon name="sparkle" size={15} color="#fff" strokeWidth={1.7} />
        </div>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: '#fff', letterSpacing: '-0.005em' }}>
          Ask Vailent
        </span>
      </div>
      <span
        style={{
          alignSelf: 'flex-start',
          fontSize: 10.5,
          fontWeight: 600,
          color: '#fff',
          background: 'rgba(255,255,255,0.22)',
          borderRadius: 999,
          padding: '3px 9px',
          lineHeight: 1.3,
        }}
      >
        ⌘K to open
      </span>
    </button>
  )
}

function UserRow() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 8px 2px', marginTop: 4 }}>
      <div
        style={{
          width: 26,
          height: 26,
          borderRadius: 999,
          background: 'linear-gradient(135deg, #C9C4BB 0%, #E4E0D8 100%)',
          color: colors.text,
          fontSize: 10,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          border: `1px solid ${colors.border}`,
        }}
      >
        JR
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: colors.text, lineHeight: 1.25 }}>
          Jordan Reyes
        </span>
        <span style={{ fontSize: 10.5, color: colors.textMuted, lineHeight: 1.25 }}>
          Polaris Polymers
        </span>
      </div>
    </div>
  )
}
