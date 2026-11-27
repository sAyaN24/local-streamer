import { Link } from 'react-router-dom'
import { Users, Clock } from 'lucide-react'
import RoomThumbnail from './RoomThumbnail.jsx'

const STATUS_STYLES = {
  live: 'text-rose-600 dark:text-rose-400',
  scheduled: 'text-orange-700 dark:text-orange-400',
  ended: 'text-slate-500 dark:text-slate-400',
}

const STATUS_LABEL = {
  live: 'Live',
  scheduled: 'Scheduled',
  ended: 'Ended',
}

export default function RoomCard({ room }) {
  const isLive = room.status === 'live'

  return (
    <div className="tile flex flex-col overflow-hidden text-center transition duration-500 ease-out hover:scale-[1.02] hover:shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
      <div className="flex flex-1 flex-col items-center px-6 pt-8">
        <p className={`flex items-center gap-1.5 text-xs font-semibold ${STATUS_STYLES[room.status]}`}>
          {isLive && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
          {STATUS_LABEL[room.status]}
        </p>
        <h3 className="mt-1.5 line-clamp-2 text-2xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-white">
          {room.title}
        </h3>
        <p className="mt-1.5 text-[15px] text-slate-500 dark:text-slate-400">Hosted by {room.host}</p>

        <Link
          to={`/room/${room.id}`}
          aria-disabled={room.status === 'ended'}
          className={`btn-primary mt-4 ${room.status === 'ended' ? 'pointer-events-none !bg-slate-100 !text-slate-500 dark:!bg-slate-800 dark:!text-slate-400' : ''}`}
        >
          {isLive ? 'Join stream' : room.status === 'scheduled' ? 'View details' : 'Stream ended'}
        </Link>
      </div>

      <div className="mx-4 mt-6">
        <RoomThumbnail roomId={room.id} status={room.status} />
      </div>

      <div className="flex items-center justify-center gap-5 py-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" /> {room.viewers}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" /> {room.startedAt}
        </span>
      </div>
    </div>
  )
}
