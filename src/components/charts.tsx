import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

const GRID = '#1F2939'
const AXIS = '#5F6B80'

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

function smooth(pts: [number, number][]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const t = 0.17
    d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`
  }
  return d
}

function niceMax(v: number) {
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / exp
  return (n <= 1.2 ? 1.2 : n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 3 ? 3 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 6 ? 6 : n <= 8 ? 8 : 10) * exp
}

export function Sparkline({ data, color = '#7567F8', width = 88, height = 32 }: { data: number[]; color?: string; width?: number; height?: number }) {
  const id = useId()
  const min = Math.min(...data)
  const max = Math.max(...data)
  const pts = data.map((v, i) => [(i / (data.length - 1)) * width, height - 3 - ((v - min) / (max - min || 1)) * (height - 6)]) as [number, number][]
  const line = smooth(pts)
  return (
    <svg width={width} height={height} className="shrink-0 overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r="2.5" fill={color} />
    </svg>
  )
}

export interface Series {
  name: string
  data: number[]
  color: string
  fill?: boolean
  dashed?: boolean
  width?: number
}

function Tooltip({ left, title, children }: { left: string; title: string; children: ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 min-w-40 -translate-x-1/2 rounded-control border border-line bg-elevated/95 px-3 py-2.5 shadow-pop backdrop-blur"
      style={{ left }}
    >
      <div className="mb-1.5 text-micro font-medium tracking-wide text-subtle uppercase">{title}</div>
      {children}
    </div>
  )
}

export function LineChart({
  labels,
  series,
  height = 260,
  format = String,
  min: minProp,
  splitAt,
  splitLabel,
}: {
  labels: string[]
  series: Series[]
  height?: number
  format?: (v: number) => string
  min?: number
  /** index where live data begins; earlier points render as imported history */
  splitAt?: number
  splitLabel?: [string, string]
}) {
  const uid = useId().replace(/:/g, '')
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const H = height
  const compact = W < 520
  const pad = { l: compact ? 40 : 52, r: 8, t: splitAt !== undefined ? 26 : 12, b: 26 }
  const all = series.flatMap((s) => s.data)
  const lo = minProp ?? 0
  const max = niceMax(Math.max(...all) - lo) + lo
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + (max - lo) * t)
  const x = (i: number) => pad.l + (i / (labels.length - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - lo) / (max - lo)) * (H - pad.t - pad.b)
  const every = Math.ceil(labels.length / Math.max(2, Math.floor((W - 60) / 64)))

  return (
    <div ref={ref} className="relative w-full" style={{ height: H }}>
      {W > 0 && (
        <svg
          width={W}
          height={H}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            const i = Math.round(((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)) * (labels.length - 1))
            setHover(Math.max(0, Math.min(labels.length - 1, i)))
          }}
        >
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.name} id={`${uid}-f${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity=".2" />
                <stop offset="1" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
            {splitAt !== undefined && (
              <>
                <clipPath id={`${uid}-hist`}>
                  <rect x="0" y="0" width={x(splitAt)} height={H} />
                </clipPath>
                <clipPath id={`${uid}-live`}>
                  <rect x={x(splitAt)} y="0" width={W} height={H} />
                </clipPath>
                <pattern id={`${uid}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" strokeOpacity=".035" strokeWidth="3" />
                </pattern>
              </>
            )}
          </defs>
          {splitAt !== undefined && (
            <g>
              <rect x={pad.l} y={pad.t} width={x(splitAt) - pad.l} height={H - pad.t - pad.b} fill={`url(#${uid}-hatch)`} />
              <line x1={x(splitAt)} x2={x(splitAt)} y1={6} y2={H - pad.b} stroke="#4E9BFF" strokeOpacity=".5" strokeDasharray="2 3" />
              <text x={x(splitAt) - 8} y={14} textAnchor="end" fill={AXIS} fontSize="11">
                {splitLabel?.[0] ?? 'Imported history'}
              </text>
              <text x={x(splitAt) + 8} y={14} fill="#4E9BFF" fontSize="11" fontWeight="500">
                {splitLabel?.[1] ?? 'Live sync'}
              </text>
            </g>
          )}
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} strokeDasharray={i ? '2 4' : undefined} />
              <text x={pad.l - 10} y={y(t) + 4} textAnchor="end" fill={AXIS} fontSize="11" className="tabular">
                {format(t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            i % every === 0 || i === labels.length - 1 ? (
              <text key={l + i} x={x(i)} y={H - 6} textAnchor="middle" fill={hover === i ? '#F4F6FC' : AXIS} fontSize="11">
                {l}
              </text>
            ) : null,
          )}
          {series.map((s, si) => {
            const d = smooth(s.data.map((v, i) => [x(i), y(v)]))
            const area = `${d} L${x(s.data.length - 1)},${y(lo)} L${x(0)},${y(lo)} Z`
            const stroke = (clip?: string, faded?: boolean) => (
              <path
                d={d}
                fill="none"
                stroke={s.color}
                strokeOpacity={faded ? 0.45 : 1}
                strokeWidth={s.width ?? 2}
                strokeDasharray={s.dashed || faded ? '4 4' : undefined}
                strokeLinecap="round"
                clipPath={clip}
              />
            )
            return (
              <g key={s.name}>
                {s.fill && <path d={area} fill={`url(#${uid}-f${si})`} />}
                {splitAt !== undefined ? (
                  <>
                    {stroke(`url(#${uid}-hist)`, true)}
                    {stroke(`url(#${uid}-live)`)}
                  </>
                ) : (
                  stroke()
                )}
              </g>
            )
          })}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="#33405A" />
              {series.map((s) => (
                <circle key={s.name} cx={x(hover)} cy={y(s.data[hover])} r="4" fill="#0D111B" stroke={s.color} strokeWidth="2" />
              ))}
            </g>
          )}
        </svg>
      )}
      {hover !== null && W > 0 && (
        <Tooltip left={`${Math.min(Math.max(x(hover), 90), W - 90)}px`} title={labels[hover] + (splitAt !== undefined ? (hover < splitAt ? ' · Imported' : ' · Live') : '')}>
          {series.map((s) => (
            <div key={s.name} className="flex items-center justify-between gap-5 text-meta">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="size-2 rounded-full" style={{ background: s.color }} />
                {s.name}
              </span>
              <span className="font-semibold text-fg tabular">{format(s.data[hover])}</span>
            </div>
          ))}
        </Tooltip>
      )}
    </div>
  )
}

export function Columns({
  labels,
  data,
  color = '#F16B75',
  height = 200,
  format = String,
  splitAt,
}: {
  labels: string[]
  data: number[]
  color?: string
  height?: number
  format?: (v: number) => string
  splitAt?: number
}) {
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const H = height
  const pad = { l: 34, r: 4, t: 12, b: 24 }
  const max = niceMax(Math.max(...data))
  const slot = (W - pad.l - pad.r) / labels.length
  const bw = Math.min(22, slot * 0.56)
  const y = (v: number) => (v / max) * (H - pad.t - pad.b)
  return (
    <div ref={ref} className="relative w-full" style={{ height: H }}>
      {W > 0 && (
        <svg width={W} height={H} onMouseLeave={() => setHover(null)}>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={H - pad.b - y(max * t)} y2={H - pad.b - y(max * t)} stroke={GRID} strokeDasharray={t ? '2 4' : undefined} />
              <text x={pad.l - 8} y={H - pad.b - y(max * t) + 4} textAnchor="end" fill={AXIS} fontSize="11">
                {format(max * t)}
              </text>
            </g>
          ))}
          {data.map((v, i) => {
            const cx = pad.l + slot * (i + 0.5)
            const hist = splitAt !== undefined && i < splitAt
            return (
              <g key={i} onMouseEnter={() => setHover(i)}>
                <rect x={cx - slot / 2} y={pad.t} width={slot} height={H - pad.t - pad.b} fill={hover === i ? '#ffffff06' : 'transparent'} />
                <rect
                  x={cx - bw / 2}
                  y={H - pad.b - y(v)}
                  width={bw}
                  height={y(v)}
                  rx={4}
                  fill={color}
                  fillOpacity={hist ? 0.32 : hover === i ? 1 : 0.85}
                  stroke={hist ? color : 'none'}
                  strokeOpacity={0.5}
                  strokeDasharray={hist ? '3 2' : undefined}
                />
                {(i % Math.ceil(labels.length / Math.max(2, Math.floor(W / 44))) === 0 || i === labels.length - 1) && (
                  <text x={cx} y={H - 6} textAnchor="middle" fill={hover === i ? '#F4F6FC' : AXIS} fontSize="11">
                    {labels[i]}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      )}
      {hover !== null && W > 0 && (
        <Tooltip left={`${Math.min(Math.max(pad.l + slot * (hover + 0.5), 80), W - 80)}px`} title={`${labels[hover]} · ${splitAt !== undefined && hover < splitAt ? 'Imported' : 'Live'}`}>
          <div className="text-body font-semibold text-fg tabular">{format(data[hover])}</div>
        </Tooltip>
      )}
    </div>
  )
}

export function Donut({ segments, size = 160, thickness = 14, center }: { segments: { value: number; color: string; label?: string }[]; size?: number; thickness?: number; center?: ReactNode }) {
  const [hover, setHover] = useState<number | null>(null)
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  const total = segments.reduce((a, s) => a + s.value, 0)
  let offset = 0
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1C2638" strokeWidth={thickness} />
        {segments.map((s, i) => {
          const len = (s.value / total) * c
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={hover === i ? thickness + 3 : thickness}
              strokeDasharray={`${Math.max(len - 2.5, 0.5)} ${c}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              opacity={hover === null || hover === i ? 1 : 0.35}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          )
          offset += len
          return el
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        {hover !== null && segments[hover].label ? (
          <>
            <span className="text-[22px] font-semibold tracking-tight text-fg tabular">{Math.round((segments[hover].value / total) * 1000) / 10}%</span>
            <span className="text-meta text-muted">{segments[hover].label}</span>
          </>
        ) : (
          center
        )}
      </div>
    </div>
  )
}

export function GroupedBars({
  labels,
  series,
  height = 220,
  format = String,
}: {
  labels: string[]
  series: { name: string; data: number[]; color: string; gradient?: [string, string] }[]
  height?: number
  format?: (v: number) => string
}) {
  const uid = useId().replace(/:/g, '')
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const H = height
  const pad = { l: 38, r: 4, t: 10, b: 24 }
  const max = niceMax(Math.max(...series.flatMap((s) => s.data)))
  const slot = (W - pad.l - pad.r) / labels.length
  const bw = Math.min(14, (slot * 0.62) / series.length)
  const y = (v: number) => (v / max) * (H - pad.t - pad.b)
  return (
    <div ref={ref} className="relative w-full" style={{ height: H }}>
      {W > 0 && (
        <svg width={W} height={H} onMouseLeave={() => setHover(null)}>
          <defs>
            {series.map((s, i) =>
              s.gradient ? (
                <linearGradient key={i} id={`${uid}-g${i}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor={s.gradient[0]} />
                  <stop offset="1" stopColor={s.gradient[1]} />
                </linearGradient>
              ) : null,
            )}
          </defs>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={H - pad.b - y(max * t)} y2={H - pad.b - y(max * t)} stroke={GRID} strokeDasharray={t ? '2 4' : undefined} />
              <text x={pad.l - 8} y={H - pad.b - y(max * t) + 4} textAnchor="end" fill={AXIS} fontSize="11">
                {format(max * t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) => {
            const cx = pad.l + slot * (i + 0.5)
            const groupW = bw * series.length + (series.length - 1) * 3
            return (
              <g key={l} onMouseEnter={() => setHover(i)}>
                <rect x={cx - slot / 2} y={pad.t} width={slot} height={H - pad.t - pad.b} rx={6} fill={hover === i ? '#ffffff07' : 'transparent'} />
                {series.map((s, si) => (
                  <rect
                    key={s.name}
                    x={cx - groupW / 2 + si * (bw + 3)}
                    y={H - pad.b - y(s.data[i])}
                    width={bw}
                    height={y(s.data[i])}
                    rx={Math.min(4, bw / 2)}
                    fill={s.gradient ? `url(#${uid}-g${si})` : s.color}
                  />
                ))}
                <text x={cx} y={H - 6} textAnchor="middle" fill={hover === i ? '#F4F6FC' : AXIS} fontSize="11">
                  {l}
                </text>
              </g>
            )
          })}
        </svg>
      )}
      {hover !== null && W > 0 && (
        <Tooltip left={`${Math.min(Math.max(pad.l + slot * (hover + 0.5), 90), W - 90)}px`} title={labels[hover]}>
          {series.map((s) => (
            <div key={s.name} className="flex items-center justify-between gap-5 text-meta">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="size-2 rounded-full" style={{ background: s.color }} />
                {s.name}
              </span>
              <span className="font-semibold text-fg tabular">{format(s.data[hover])}</span>
            </div>
          ))}
        </Tooltip>
      )}
    </div>
  )
}

export function RingGauge({ value, color = '#7567F8', size = 72, thickness = 7, children }: { value: number; color?: string; size?: number; thickness?: number; children?: ReactNode }) {
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1F2A3C" strokeWidth={thickness} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} className="transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  )
}
