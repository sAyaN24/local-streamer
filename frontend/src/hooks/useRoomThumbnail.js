import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { getRoomThumbnail } from '../api/rooms.js'

const REFRESH_MS = 10_000

// Object URL of the room's latest preview frame, refreshed every REFRESH_MS, or
// null when there is none. (A plain <img src> can't be used: the endpoint needs
// the Authorization header.)
export function useRoomThumbnail(roomId, enabled) {
  const { token } = useAuth()
  const [url, setUrl] = useState(null)

  useEffect(() => {
    if (!enabled || !token) return
    let cancelled = false
    let timer
    let current = null

    const show = (next) => {
      const previous = current
      current = next
      setUrl(next)
      // Revoked a tick later so the <img> has moved off the old URL first.
      if (previous) setTimeout(() => URL.revokeObjectURL(previous), 1000)
    }

    const load = async () => {
      if (!document.hidden) {
        try {
          const blob = await getRoomThumbnail(roomId, token)
          if (!cancelled) show(URL.createObjectURL(blob))
        } catch {
          // No recent frame (or the server is unreachable): never leave a stale one up.
          if (!cancelled) show(null)
        }
      }
      if (!cancelled) timer = setTimeout(load, REFRESH_MS)
    }
    load()

    return () => {
      cancelled = true
      clearTimeout(timer)
      if (current) URL.revokeObjectURL(current)
      setUrl(null)
    }
  }, [roomId, enabled, token])

  return url
}
