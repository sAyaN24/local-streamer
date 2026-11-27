import { useEffect, useState } from 'react'
import { ConnectionQuality, RoomEvent } from 'livekit-client'
import { parseVideoStats } from '../utils/rtcStats.js'

const POLL_MS = 1000

// LiveKit's own rating (sent by the server every few seconds) of this viewer's
// connection and of the video source's connection.
export function useConnectionQuality({ room, status, videoTrack }) {
  const [quality, setQuality] = useState({ own: ConnectionQuality.Unknown, source: ConnectionQuality.Unknown })
  const [reconnecting, setReconnecting] = useState(false)

  useEffect(() => {
    if (!room) return

    const read = () => {
      const publisher = Array.from(room.remoteParticipants.values()).find((p) =>
        Array.from(p.videoTrackPublications.values()).some((pub) => pub.track && pub.track === videoTrack),
      )
      setQuality({
        own: room.localParticipant.connectionQuality,
        source: publisher?.connectionQuality ?? ConnectionQuality.Unknown,
      })
    }
    const onReconnecting = () => setReconnecting(true)
    const onReconnected = () => {
      setReconnecting(false)
      read()
    }

    read()
    room.on(RoomEvent.ConnectionQualityChanged, read)
    room.on(RoomEvent.Reconnecting, onReconnecting)
    room.on(RoomEvent.Reconnected, onReconnected)
    return () => {
      room.off(RoomEvent.ConnectionQualityChanged, read)
      room.off(RoomEvent.Reconnecting, onReconnecting)
      room.off(RoomEvent.Reconnected, onReconnected)
      setReconnecting(false)
    }
  }, [room, status, videoTrack])

  if (status === 'error' || status === 'disconnected' || reconnecting) {
    return { own: ConnectionQuality.Lost, source: ConnectionQuality.Unknown, reconnecting }
  }
  if (status !== 'connected') {
    return { own: ConnectionQuality.Unknown, source: ConnectionQuality.Unknown, reconnecting }
  }
  return { ...quality, reconnecting }
}

// Detailed figures for the received video, polled only while `enabled`.
export function useVideoStats(videoTrack, enabled) {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    if (!enabled || !videoTrack) return
    let cancelled = false
    let timer
    let previous = null

    const poll = async () => {
      try {
        const report = await videoTrack.getRTCStatsReport()
        if (cancelled) return
        if (report) {
          const next = parseVideoStats(report, previous)
          previous = next.sample
          setStats(next.stats)
        }
      } catch {
        if (!cancelled) setStats(null)
      }
      if (!cancelled) timer = setTimeout(poll, POLL_MS)
    }
    poll()

    return () => {
      cancelled = true
      clearTimeout(timer)
      setStats(null)
    }
  }, [videoTrack, enabled])

  return stats
}
