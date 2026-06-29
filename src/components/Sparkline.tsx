// Thin sparkline — color encodes direction (spec §1.3(d)).
// Equidistant x-spacing; subtle area fill; colored end-dot.

export function Sparkline({
  data,
  width = 124,
  height = 40,
  color = '#6B6B6B',
  fill = true,
  strokeWidth = 1.7,
  showEndDot = true,
}: {
  data: number[]
  width?: number
  height?: number
  color?: string
  fill?: boolean
  strokeWidth?: number
  showEndDot?: boolean
}) {
  const pad = 4
  const innerH = height - pad * 2
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const stepX = width / (data.length - 1)

  const pts = data.map((v, i) => {
    const x = i * stepX
    const y = pad + innerH - ((v - min) / range) * innerH
    return [x, y] as const
  })

  const line = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ')

  const area =
    `${line} L${width.toFixed(1)} ${height} L0 ${height} Z`

  const gradId = `spark-${color.replace(/[^a-z0-9]/gi, '')}`
  const [ex, ey] = pts[pts.length - 1]

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      style={{ display: 'block', overflow: 'visible' }}
      aria-hidden="true"
    >
      {fill && (
        <>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.16} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gradId})`} />
        </>
      )}
      <path
        d={line}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showEndDot && (
        <circle cx={ex} cy={ey} r={2.6} fill={color} stroke="#fff" strokeWidth={1.4} />
      )}
    </svg>
  )
}
