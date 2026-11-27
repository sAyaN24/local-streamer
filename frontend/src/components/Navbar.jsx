import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import Avatar from './Avatar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { colorForUser, initialsForName } from '../utils/userColor.js'

export default function Navbar() {
  const navigate = useNavigate()
  const { user, isAuthenticated, logout } = useAuth()

  const handleAvatarClick = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="frosted sticky top-0 z-30 border-b border-black/5 dark:border-white/10">
      <div className="mx-auto flex h-11 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Logo to={isAuthenticated ? '/dashboard' : '/login'} />

        <div className="flex items-center gap-4">
          <ThemeToggle />

          {isAuthenticated ? (
            <>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  title="Admin"
                  className="flex items-center gap-1.5 text-xs text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              <button
                onClick={handleAvatarClick}
                title="Log out"
                className="flex items-center gap-2 rounded-full"
              >
                <Avatar name={user.name} initials={initialsForName(user.name)} color={colorForUser(user.id)} size="sm" />
                <span className="hidden sm:inline text-xs text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
                  {user.name}
                </span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-xs text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                Log in
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
