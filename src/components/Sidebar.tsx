import { useState, useEffect } from 'react'
import { colors, radius, shadow, groupLabel } from '../theme'
import { Icon, type IconName } from './Icon'
import { CUSTOMERS } from '../data/customers'
import { usePricebook } from '../state/store'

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

export function Sidebar({ view }: { view: 'pd' | 'am' }) {
  const [panelOpen, setPanelOpen] = useState(false)

  // Cmd+K / Ctrl+K — AM only
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && view === 'am') {
        e.preventDefault()
        setPanelOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [view])

  // Auto-close when switching away from AM
  useEffect(() => {
    if (view !== 'am') setPanelOpen(false)
  }, [view])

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

      <AskVailent
        amActive={view === 'am'}
        panelOpen={panelOpen}
        onToggle={() => { if (view === 'am') setPanelOpen((v) => !v) }}
      />

      {panelOpen && view === 'am' && (
        <VailentPanel onClose={() => setPanelOpen(false)} />
      )}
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

function AskVailent({
  amActive,
  panelOpen,
  onToggle,
}: {
  amActive: boolean
  panelOpen: boolean
  onToggle: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onToggle}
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
        boxShadow: panelOpen || hover ? shadow.accent : '0 4px 12px rgba(245,160,74,0.20)',
        transform: hover && amActive ? 'translateY(-1px)' : 'none',
        transition: 'box-shadow 150ms ease, transform 150ms ease',
        textAlign: 'left',
        cursor: amActive ? 'pointer' : 'default',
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

// ── Ask Vailent panel — AM only, scripted, no free-text ──────────────────

interface QA {
  id: string
  q: string
  a: string
}

function VailentPanel({ onClose }: { onClose: () => void }) {
  const { state } = usePricebook()
  const [answering, setAnswering] = useState<string | null>(null)

  const customer = CUSTOMERS.find((c) => c.id === state.quote.customerId)

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  if (!customer) return null

  const last = customer.orderHistory[0]
  const prevSame = customer.orderHistory.find((o, i) => i > 0 && o.product === last.product)
  const shortName = customer.name.split(' ')[0]

  const QAs: QA[] = [
    {
      id: 'last-order',
      q: `What was ${shortName}'s last order?`,
      a: `Most recent: ${last.qty.toLocaleString()} lb ${last.product} at ${last.price}¢/lb on ${last.date}.${
        prevSame
          ? ` Prior ${prevSame.product}: ${prevSame.qty.toLocaleString()} lb at ${prevSame.price}¢/lb on ${prevSame.date}.`
          : ''
      }`,
    },
    {
      id: 'standing',
      q: `What is ${shortName}'s tier and credit standing?`,
      a: `Tier ${customer.tier}, active for ${customer.tenure} with ${customer.orders} orders on record. Annual spend ${customer.annualSpend}. Credit: ${customer.compliance.credit}. Typical cadence: ${customer.cadence}.`,
    },
  ]

  const active = answering ? (QAs.find((q) => q.id === answering) ?? null) : null

  return (
    <div
      style={{
        position: 'fixed',
        left: 246,
        bottom: 72,
        width: 296,
        zIndex: 1000,
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radius.cardLg,
        boxShadow: shadow.raised,
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderBottom: `1px solid ${colors.borderSoft}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Icon name="sparkle" size={14} color={colors.accentSolid} strokeWidth={1.7} />
          <span style={{ fontSize: 13, fontWeight: 600, color: colors.text }}>Ask Vailent</span>
        </div>
        <button
          onClick={onClose}
          style={{
            color: colors.textMuted,
            fontSize: 17,
            lineHeight: 1,
            padding: '2px 4px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          ×
        </button>
      </div>

      {/* Body */}
      {active ? (
        <div style={{ padding: '13px 14px', display: 'flex', flexDirection: 'column', gap: 9 }}>
          <span style={{ fontSize: 11, color: colors.textMuted }}>{active.q}</span>
          <span style={{ fontSize: 13, color: colors.text, lineHeight: 1.55 }}>{active.a}</span>
          <button
            onClick={() => setAnswering(null)}
            style={{
              alignSelf: 'flex-start',
              marginTop: 3,
              fontSize: 12,
              fontWeight: 600,
              color: colors.textMuted,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            Ask another
          </button>
        </div>
      ) : (
        <div>
          {QAs.map((qa, i) => (
            <QuestionRow
              key={qa.id}
              question={qa.q}
              last={i === QAs.length - 1}
              onClick={() => setAnswering(qa.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function QuestionRow({
  question,
  last,
  onClick,
}: {
  question: string
  last: boolean
  onClick: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        padding: '11px 14px',
        borderBottom: last ? 'none' : `1px solid ${colors.borderSoft}`,
        background: hover ? colors.appBg : 'transparent',
        textAlign: 'left',
        fontSize: 13,
        color: colors.text,
        transition: 'background 100ms ease',
      }}
    >
      <Icon name="sparkle" size={12} color={colors.textMuted} strokeWidth={1.5} style={{ flexShrink: 0 }} />
      {question}
    </button>
  )
}
