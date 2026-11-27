import { useState } from 'react'
import { Search } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import RoomCard from '../components/RoomCard.jsx'
import { useRooms } from '../hooks/useRooms.js'
import { toRoomCardProps } from '../utils/roomAdapter.js'

export default function Dashboard() {
  const [query, setQuery] = useState('')
  const { rooms, loading, error, refresh } = useRooms()

  const filtered = rooms.filter((r) => {
    const q = query.toLowerCase()
    return r.title.toLowerCase().includes(q) || r.host_name.toLowerCase().includes(q)
  })

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-16 sm:px-6">
        <div className="text-center">
          <h1 className="headline">Rooms</h1>
          <p className="subhead mt-3">Join a live session or catch up on a past one.</p>
        </div>

        <div className="relative mx-auto mt-8 max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rooms or hosts…"
            className="h-11 w-full rounded-full border border-transparent bg-white pl-11 pr-4 text-[15px] text-slate-900 outline-none transition-shadow focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 dark:bg-slate-900 dark:text-white"
          />
        </div>

        {loading && (
          <p className="mt-16 text-center text-sm text-slate-500 dark:text-slate-400">Loading rooms…</p>
        )}

        {!loading && error && (
          <div className="mt-16 flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">Couldn’t load rooms.</p>
            <button
              onClick={refresh}
              className="btn-secondary"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((room) => (
                <RoomCard key={room.id} room={toRoomCardProps(room)} />
              ))}
            </div>

            {filtered.length === 0 && (
              <p className="mt-16 text-center text-sm text-slate-500 dark:text-slate-400">
                {rooms.length === 0 ? 'No rooms yet.' : `No rooms match “${query}”.`}
              </p>
            )}
          </>
        )}
      </main>
    </div>
  )
}
