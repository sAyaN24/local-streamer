import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'

export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-black">
      <header className="border-b border-black/5 dark:border-white/10">
        <div className="mx-auto flex h-11 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md text-center">
          <h1 className="text-4xl font-semibold tracking-[-0.025em] text-slate-900 dark:text-white sm:text-5xl">
            {title}
          </h1>
          {subtitle && <p className="mt-3 text-lg text-slate-500 dark:text-slate-400 sm:text-xl">{subtitle}</p>}

          <div className="mx-auto mt-10 max-w-sm text-left">{children}</div>

          {footer && <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">{footer}</p>}
        </div>
      </main>
    </div>
  )
}
