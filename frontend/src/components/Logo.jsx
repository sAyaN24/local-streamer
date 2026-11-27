import { Radio } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-1.5 text-slate-900 dark:text-white">
      <Radio className="h-4 w-4" strokeWidth={2} />
      <span className="text-sm font-semibold tracking-tight">BB Eye Care</span>
    </Link>
  )
}
