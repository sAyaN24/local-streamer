import { useRoomThumbnail } from '../hooks/useRoomThumbnail.js'

// Artwork shown when there is no video frame: an iris in a colour per status.
const ART = {
  live: {
    background: 'from-sky-100 via-indigo-100 to-fuchsia-100 dark:from-sky-950 dark:via-indigo-950 dark:to-fuchsia-950',
    iris: ['#7dd3fc', '#2563eb', '#312e81'],
    caption: 'Waiting for video',
  },
  scheduled: {
    background: 'from-amber-100 via-orange-100 to-rose-100 dark:from-amber-950 dark:via-orange-950 dark:to-rose-950',
    iris: ['#fcd34d', '#ea580c', '#7c2d12'],
    caption: 'Not started yet',
  },
  ended: {
    background: 'from-slate-50 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-800 dark:to-slate-700',
    iris: ['#d2d2d7', '#8e8e93', '#48484a'],
    caption: 'Session ended',
  },
}

export default function RoomThumbnail({ roomId, status }) {
  const frameUrl = useRoomThumbnail(roomId, status === 'live')
  const art = ART[status] ?? ART.ended

  return (
    <div className={`relative aspect-video overflow-hidden rounded-2xl bg-gradient-to-br ${art.background}`}>
      {frameUrl ? (
        <img src={frameUrl} alt="Latest frame from the stream" className="h-full w-full bg-black object-cover" />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2">
          <Iris id={`iris-${roomId}`} colors={art.iris} />
          <p className="text-xs text-slate-600 dark:text-slate-300">{art.caption}</p>
        </div>
      )}
    </div>
  )
}

function Iris({ id, colors: [inner, middle, outer] }) {
  return (
    <svg viewBox="0 0 100 100" className="h-3/5 drop-shadow-lg" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop offset="35%" stopColor={inner} />
          <stop offset="72%" stopColor={middle} />
          <stop offset="100%" stopColor={outer} />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill={`url(#${id})`} />
      {/* Fine radial fibres */}
      <circle cx="50" cy="50" r="32" fill="none" stroke="white" strokeOpacity="0.25" strokeWidth="24" strokeDasharray="0.8 3.2" />
      <circle cx="50" cy="50" r="18" fill="#0b0b0f" />
      <circle cx="57" cy="42" r="5" fill="white" fillOpacity="0.9" />
      <circle cx="44" cy="57" r="2" fill="white" fillOpacity="0.5" />
    </svg>
  )
}
