import { useState } from 'react'
import Navbar from '../components/Navbar.jsx'
import Avatar from '../components/Avatar.jsx'
import Field from '../components/Field.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useAdminUsers } from '../hooks/useAdminUsers.js'
import { createUser } from '../api/admin.js'
import { ApiError } from '../api/client.js'
import { formatAbsolute } from '../utils/formatDate.js'
import { colorForUser, initialsForName } from '../utils/userColor.js'

export default function Admin() {
  const { token } = useAuth()
  const { users, loading, error, refresh } = useAdminUsers(token)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 pb-24 pt-16 sm:px-6">
        <div className="text-center">
          <h1 className="headline">Admin</h1>
          <p className="subhead mt-3">Add accounts for the people who should be able to log in.</p>
        </div>

        <AddUserForm onCreated={refresh} />

        <h2 className="mt-14 text-2xl font-semibold tracking-tight">
          Users
        </h2>

        {loading && (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Loading users…</p>
        )}

        {!loading && error && (
          <div className="mt-4 flex items-center gap-3">
            <p className="text-sm text-rose-600 dark:text-rose-400">Couldn’t load users.</p>
            <button
              onClick={refresh}
              className="btn-secondary"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <ul className="tile mt-4 divide-y divide-slate-200 px-6 py-2 dark:divide-slate-800">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={u.name} initials={initialsForName(u.name)} color={colorForUser(u.id)} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{u.name}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {formatAbsolute(u.created_at)}
                  </span>
                  {u.role === 'admin' && (
                    <span className="rounded-full bg-slate-50 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Admin
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}

function AddUserForm({ onCreated }) {
  const { token } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('user')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      const created = await createUser({ email, password, name, role }, token)
      setSuccess(`Added ${created.name} (${created.email}).`)
      setName('')
      setEmail('')
      setPassword('')
      setRole('user')
      onCreated()
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError('An account with this email already exists.')
      } else if (err instanceof ApiError) {
        setError(err.detail || 'Something went wrong. Please try again.')
      } else {
        setError('Could not reach the server. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="tile mt-12 p-6 sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">Add a user</h2>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field
          label="Full name"
          type="text"
          required
          minLength={1}
          maxLength={128}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <label className="relative block">
          <select value={role} onChange={(e) => setRole(e.target.value)} className="field">
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <span className="field-label">Role</span>
        </label>
      </div>

      {error && <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {success && <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-400">{success}</p>}

      <button type="submit" disabled={submitting} className="btn-primary mt-5">
        {submitting ? 'Adding…' : 'Add user'}
      </button>
    </form>
  )
}
