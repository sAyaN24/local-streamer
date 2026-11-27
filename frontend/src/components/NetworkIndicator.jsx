import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useConnectionQuality, useVideoStats } from '../hooks/useNetworkStats.js'

// Keyed by LiveKit's ConnectionQuality values.
const LEVELS = {
  excellent: { label: 'Excellent', bars: 4, color: 'bg-emerald-400', text: 'text-emerald-400' },
  good: { label: 'Good', bars: 3, color: 'bg-amber-400', text: 'text-amber-400' },
  poor: { label: 'Poor', bars: 1, color: 'bg-rose-500', text: 'text-rose-400' },
  lost: { label: 'No connection', bars: 0, color: 'bg-rose-500', text: 'text-rose-400' },
  unknown: { label: 'Checking…', bars: 0, color: 'bg-slate-500', text: 'text-slate-400' },
}

export default function NetworkIndicator({ room, status, videoTrack }) {
  const [open, setOpen] = useState(false)
  const { own, source, reconnecting } = useConnectionQuality({ room, status, videoTrack })
  const stats = useVideoStats(videoTrack, open)

  const level = LEVELS[own] ?? LEVELS.unknown
  const label = reconnecting ? 'Reconnecting…' : level.label

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Network quality: ${label}. Show details`}
        title={`Network: ${label}`}
        className="flex h-8 items-center gap-2 rounded-full bg-white/10 px-3.5 text-xs text-slate-200 hover:bg-white/20 sm:text-sm"
      >
        <SignalBars level={level} />
        <span className="hidden sm:inline">{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Network statistics"
          className="absolute right-0 top-11 max-h-[75vh] w-72 overflow-y-auto rounded-2xl bg-slate-900/90 p-4 text-left shadow-2xl ring-1 ring-white/10 backdrop-blur-xl scrollbar-thin"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Network</h2>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close network statistics"
              className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <Section title="Connection">
            <Row label="Your connection" value={label} className={level.text} />
            <Row label="Video source" value={(LEVELS[source] ?? LEVELS.unknown).label} className={(LEVELS[source] ?? LEVELS.unknown).text} />
            <Row label="Round trip to server" value={format(stats?.rttMs, 0, ' ms')} />
            <Row label="Transport" value={stats?.protocol ?? '—'} />
          </Section>

          {videoTrack ? (
            <Section title="Incoming video">
              <Row label="Resolution" value={stats?.width ? `${stats.width} × ${stats.height}` : '—'} />
              <Row label="Frame rate" value={format(stats?.fps, 0, ' fps')} />
              <Row label="Bitrate" value={bitrate(stats?.bitrateKbps)} />
              <Row label="Codec" value={stats?.codec ?? '—'} />
              <Row label="Packet loss" value={format(stats?.packetLossPct, 1, '%')} />
              <Row label="Jitter" value={format(stats?.jitterMs, 1, ' ms')} />
              <Row label="Buffer delay" value={format(stats?.bufferMs, 0, ' ms')} />
              <Row label="Frames dropped" value={stats?.framesDropped ?? '—'} />
              {stats?.freezes != null && <Row label="Freezes" value={stats.freezes} />}
            </Section>
          ) : (
            <p className="mt-4 text-xs text-slate-400">No video is being received, so there are no video statistics.</p>
          )}
        </div>
      )}
    </div>
  )
}

function SignalBars({ level }) {
  return (
    <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      {[1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className={`w-[3px] rounded-sm ${bar <= level.bars ? level.color : 'bg-white/25'}`}
          style={{ height: `${bar * 25}%` }}
        />
      ))}
    </span>
  )
}

function Section({ title, children }) {
  return (
    <div className="mt-3">
      <h3 className="text-[11px] font-semibold text-slate-500">{title}</h3>
      <dl className="mt-1 divide-y divide-white/5">{children}</dl>
    </div>
  )
}

function Row({ label, value, className = 'text-slate-100' }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
      <dt className="text-slate-400">{label}</dt>
      <dd className={`tabular-nums ${className}`}>{value}</dd>
    </div>
  )
}

function format(value, digits, unit) {
  return value == null ? '—' : `${value.toFixed(digits)}${unit}`
}

function bitrate(kbps) {
  if (kbps == null) return '—'
  return kbps >= 1000 ? `${(kbps / 1000).toFixed(1)} Mbps` : `${Math.round(kbps)} kbps`
}
