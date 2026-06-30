// Lightweight stroke line-icons. Single component, 1.6px strokes,
// rounded caps — matches Vailent's thin geometric nav iconography.

export type IconName =
  | 'today'
  | 'pipeline'
  | 'deals'
  | 'calendar'
  | 'tradepass'
  | 'catalog'
  | 'signal'
  | 'canopy'
  | 'analytics'
  | 'pricebook'
  | 'integrations'
  | 'settings'
  | 'search'
  | 'bell'
  | 'chat'
  | 'chevron-down'
  | 'plus'
  | 'sparkle'
  | 'source'
  | 'check'
  | 'alert'
  | 'refresh'

const paths: Record<IconName, React.ReactNode> = {
  today: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  ),
  pipeline: (
    <>
      <rect x="3.5" y="4.5" width="5" height="15" rx="1.5" />
      <rect x="10" y="4.5" width="5" height="10" rx="1.5" />
      <rect x="16.5" y="4.5" width="4" height="7" rx="1.5" />
    </>
  ),
  deals: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M8.5 7.5V6.2a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.3M3.5 12.5h17" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 9.5h16M8.5 3.8v3.4M15.5 3.8v3.4" />
    </>
  ),
  tradepass: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M3.5 9.5h17M7 14h5M7 16h3" />
    </>
  ),
  catalog: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.4" />
      <rect x="13" y="4" width="7" height="7" rx="1.4" />
      <rect x="4" y="13" width="7" height="7" rx="1.4" />
      <rect x="13" y="13" width="7" height="7" rx="1.4" />
    </>
  ),
  signal: (
    <>
      <path d="M5 19V13M9.5 19V8.5M14 19v-7M18.5 19V6" />
    </>
  ),
  canopy: (
    <>
      <path d="M12 3.5C7 3.5 3.5 7.5 3.5 11.5h17C20.5 7.5 17 3.5 12 3.5Z" />
      <path d="M12 11.5v8M8.5 11.5l-1 8M15.5 11.5l1 8" />
    </>
  ),
  analytics: (
    <>
      <path d="M4 4v16h16" />
      <path d="M8 14l3-3 2.5 2.5L19 8" />
    </>
  ),
  pricebook: (
    <>
      <path d="M5 4.5h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2v-13Z" />
      <path d="M5 17.5a2 2 0 0 1 2-2h11M9 8.5h5M9 11.5h5" />
    </>
  ),
  integrations: (
    <>
      <path d="M9 4.5v4M15 4.5v4" />
      <rect x="6.5" y="8.5" width="11" height="6" rx="2" />
      <path d="M12 14.5v3a2.5 2.5 0 0 1-2.5 2.5H8" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </>
  ),
  bell: (
    <>
      <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5H4.5s2-1.5 2-6.5Z" />
      <path d="M10 19.5a2 2 0 0 0 4 0" />
    </>
  ),
  chat: (
    <>
      <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3.5V6.5Z" />
    </>
  ),
  'chevron-down': <path d="M6 9.5l6 6 6-6" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  sparkle: (
    <path d="M12 3.5l1.8 4.7 4.7 1.8-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.8L12 3.5Z" />
  ),
  source: (
    <>
      <path d="M7 3.8h6l4 4V19.2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.8a1 1 0 0 1 1-1Z" />
      <path d="M13 3.8V8h4" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  alert: (
    <>
      <path d="M12 4.2 21 19.2H3L12 4.2Z" />
      <path d="M12 10.2v4" />
      <path d="M12 16.9h.01" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11.5a8 8 0 0 0-13.7-5.2L3.5 9" />
      <path d="M4 4.5V9h4.5" />
      <path d="M4 12.5a8 8 0 0 0 13.7 5.2L20.5 15" />
      <path d="M20 19.5V15h-4.5" />
    </>
  ),
}

export function Icon({
  name,
  size = 18,
  color = 'currentColor',
  strokeWidth = 1.6,
  style,
}: {
  name: IconName
  size?: number
  color?: string
  strokeWidth?: number
  style?: React.CSSProperties
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block', flexShrink: 0, ...style }}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
