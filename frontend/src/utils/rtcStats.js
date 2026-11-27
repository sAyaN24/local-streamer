// Turns the WebRTC stats report of a received video track into display values.
// Rates (bitrate, loss, buffer delay) are measured between this report and the
// previous one, so they are null on the first sample.
export function parseVideoStats(report, previous) {
  const all = Array.from(report.values())
  const inbound = all.find((s) => s.type === 'inbound-rtp' && (s.kind ?? s.mediaType) === 'video')
  if (!inbound) return { sample: null, stats: null }

  // Chromium names the active pair on the transport; Firefox flags the pair itself.
  const transport = all.find((s) => s.type === 'transport' && s.selectedCandidatePairId)
  const pair = transport
    ? report.get(transport.selectedCandidatePairId)
    : all.find((s) => s.type === 'candidate-pair' && (s.selected || (s.nominated && s.state === 'succeeded')))
  const localCandidate = pair && report.get(pair.localCandidateId)
  const codec = report.get(inbound.codecId)

  // Counters restart when the stream is replaced, so only compare like with like.
  const before = previous?.id === inbound.id ? previous : null
  const delta = (key) => (before && inbound[key] != null ? inbound[key] - before[key] : null)
  const seconds = before ? (inbound.timestamp - before.timestamp) / 1000 : 0

  const bytes = delta('bytesReceived')
  const lost = delta('packetsLost')
  const received = delta('packetsReceived')
  const buffered = delta('jitterBufferDelay')
  const emitted = delta('jitterBufferEmittedCount')
  const decoded = delta('framesDecoded')

  return {
    sample: inbound,
    stats: {
      bitrateKbps: bytes != null && seconds > 0 ? (bytes * 8) / seconds / 1000 : null,
      packetLossPct:
        lost != null && received != null && lost + received > 0
          ? (Math.max(0, lost) / (Math.max(0, lost) + received)) * 100
          : null,
      jitterMs: inbound.jitter != null ? inbound.jitter * 1000 : null,
      bufferMs: emitted > 0 ? (buffered / emitted) * 1000 : null,
      rttMs: pair?.currentRoundTripTime != null ? pair.currentRoundTripTime * 1000 : null,
      protocol: localCandidate?.protocol?.toUpperCase() ?? null,
      width: inbound.frameWidth ?? null,
      height: inbound.frameHeight ?? null,
      fps: inbound.framesPerSecond ?? (decoded != null && seconds > 0 ? decoded / seconds : null),
      codec: codec?.mimeType?.split('/')[1] ?? null,
      framesDropped: inbound.framesDropped ?? null,
      freezes: inbound.freezeCount ?? null,
    },
  }
}
