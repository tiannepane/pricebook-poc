import { useState } from 'react'
import { colors, radius } from '../theme'
import { Icon } from './Icon'

export function TopBar({ breadcrumb = 'Today' }: { breadcrumb?: string }) {
  return (
    <header
      style={{
        height: 64,
        flexShrink: 0,
        borderBottom: `1px solid ${colors.border}`,
        background: colors.appBg,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        padding: '0 28px',
      }}
    >
      {/* Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 13.5, fontWeight: 500, color: colors.textMuted }}>
          {breadcrumb}
        </span>
      </div>

      {/* Search */}
      <SearchInput />

      {/* Flexible gap pushes the action cluster to the far right */}
      <div style={{ flex: 1 }} />

      {/* Right cluster — spread out toward the right edge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <NewButton />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <IconButton name="bell" />
          <IconButton name="chat" />
        </div>
        <Avatar />
      </div>
    </header>
  )
}

function SearchInput() {
  const [focus, setFocus] = useState(false)
  return (
    <div
      style={{
        flex: 1,
        maxWidth: 420,
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        height: 36,
        padding: '0 10px 0 12px',
        background: colors.surface,
        border: `1px solid ${focus ? '#DAD6CE' : colors.border}`,
        borderRadius: radius.field,
        boxShadow: focus ? '0 0 0 3px rgba(26,26,26,0.04)' : 'none',
        transition: 'border-color 120ms ease, box-shadow 120ms ease',
      }}
    >
      <Icon name="search" size={16} color={colors.textMuted} />
      <input
        placeholder="Search deals, customers, products…"
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          flex: 1,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          fontSize: 13,
          color: colors.text,
        }}
      />
      <span
        style={{
          fontSize: 10.5,
          fontWeight: 600,
          color: colors.textMuted,
          background: colors.appBg,
          border: `1px solid ${colors.border}`,
          borderRadius: 6,
          padding: '2px 6px',
          lineHeight: 1.3,
          flexShrink: 0,
        }}
      >
        ⌘K
      </span>
    </div>
  )
}

function NewButton() {
  const [hover, setHover] = useState(false)
  return (
    <button
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        height: 36,
        padding: '0 14px 0 11px',
        background: hover ? '#000' : colors.buttonPrimary,
        color: '#fff',
        borderRadius: radius.field,
        fontSize: 13,
        fontWeight: 600,
        transition: 'background 120ms ease',
      }}
    >
      <Icon name="plus" size={16} color="#fff" strokeWidth={2} />
      New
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

function Avatar() {
  return (
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: 999,
        marginLeft: 2,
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
      SR
    </div>
  )
}
