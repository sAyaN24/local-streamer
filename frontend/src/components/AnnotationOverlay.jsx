import { useEffect, useState } from 'react'
import { toAbsolute } from '../utils/pupilRelative.js'

// Renders live annotation strokes on top of the video. Each stroke's `points` are stored
// pupil-relative (see hooks/useAnnotations.js); they're resolved back to absolute 0-1
// frame-normalized coordinates against the *current* `pupil` reading on every render, which
// is what makes strokes visually track the pupil's live position/size. The svg's 0-100
// viewBox (stretched to fill via preserveAspectRatio="none") then maps those 1:1 regardless
// of the container's actual pixel size.
export default function AnnotationOverlay({ strokes = [], colorForUser, visible = true, pupil }) {
  // Rendered pixel size, needed to draw shapes (arrows) undistorted despite the stretched viewBox.
  const [svg, setSvg] = useState(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    if (!svg) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(svg)
    return () => observer.disconnect()
  }, [svg])

  if (!visible) return null

  return (
    <svg
      ref={setSvg}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {strokes.map((stroke) => {
        const color = stroke.color ?? colorForUser?.(stroke.userId) ?? '#f43f5e'
        return <Stroke key={stroke.strokeId} stroke={stroke} color={color} pupil={pupil} size={size} />
      })}
    </svg>
  )
}

// Icon-style arrow from a to b (viewBox units): a straight shaft and an open head with its arms
// at 45 degrees. Built in screen pixels, then mapped back, so it keeps its shape at any angle and
// aspect ratio.
function arrowPath(a, b, { width, height }) {
  if (!width || !height) return null
  const sx = width / 100
  const sy = height / 100
  const dx = (b.x - a.x) * sx
  const dy = (b.y - a.y) * sy
  const length = Math.hypot(dx, dy)
  if (length < 2) return null

  const angle = Math.atan2(dy, dx)
  const armLength = Math.min(18, length * 0.6)
  const arm = (spread) => {
    const x = b.x - (armLength * Math.cos(angle + spread)) / sx
    const y = b.y - (armLength * Math.sin(angle + spread)) / sy
    return `${x},${y}`
  }

  // The head is one subpath so the tip gets a sharp mitred corner.
  return `M${a.x},${a.y} L${b.x},${b.y} M${arm(Math.PI / 4)} L${b.x},${b.y} L${arm(-Math.PI / 4)}`
}

function Stroke({ stroke, color, pupil, size }) {
  const points = (stroke.points ?? []).map((p) => {
    const abs = toAbsolute(p, pupil)
    return { x: abs.x * 100, y: abs.y * 100 }
  })
  if (points.length === 0) return null

  if (stroke.tool === 'pen') {
    if (points.length < 2) return null
    const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
    return <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  }

  if (stroke.tool === 'rectangle') {
    const [a, b] = points.length > 1 ? points : [points[0], points[0]]
    const x = Math.min(a.x, b.x)
    const y = Math.min(a.y, b.y)
    return (
      <rect
        x={x}
        y={y}
        width={Math.abs(b.x - a.x)}
        height={Math.abs(b.y - a.y)}
        fill="none"
        stroke={color}
        strokeWidth={3}
        vectorEffect="non-scaling-stroke"
      />
    )
  }

  if (stroke.tool === 'circle') {
    const [a, b] = points.length > 1 ? points : [points[0], points[0]]
    const cx = (a.x + b.x) / 2
    const cy = (a.y + b.y) / 2
    const rx = Math.abs(b.x - a.x) / 2
    const ry = Math.abs(b.y - a.y) / 2
    return (
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx || 0.5}
        ry={ry || 0.5}
        fill="none"
        stroke={color}
        strokeWidth={3}
        vectorEffect="non-scaling-stroke"
      />
    )
  }

  if (stroke.tool === 'arrow') {
    const d = arrowPath(points[0], points[points.length - 1], size)
    if (!d) return null
    return <path d={d} fill="none" stroke={color} strokeWidth={4} strokeLinecap="butt" strokeLinejoin="miter" vectorEffect="non-scaling-stroke" />
  }

  if (stroke.tool === 'text') {
    const p = points[0]
    return (
      <text x={p.x} y={p.y} fill={color} fontSize="3" fontWeight="600" className="font-sans">
        {stroke.text}
      </text>
    )
  }

  return null
}
