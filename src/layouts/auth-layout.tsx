import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { PrintMonth } from '@/print-month'
import { Logo } from '@/components/ui'

import { useCurrentUserQuery } from '@/lib/app/auth/queries'
import { isUnauthorizedError } from '@/lib/auth/guards'
import {
  getSessionState,
  markSessionAuthenticated,
  markSessionSignedOut,
} from '@/lib/auth/session-state'
import { ROUTES } from '@/lib/constants/routes'

interface AuthLayoutProps {
  children: ReactNode
  title: string
  subtitle?: string
  redirectAuthenticated?: boolean
}

export function AuthLayout({
  children,
  title,
  subtitle,
  redirectAuthenticated = true,
}: AuthLayoutProps) {
  const [initialSessionState] = useState(getSessionState)
  const navigate = useNavigate()
  const currentUserQuery = useCurrentUserQuery(
    redirectAuthenticated && initialSessionState === 'unknown',
  )

  useEffect(() => {
    if (!redirectAuthenticated) return

    if (currentUserQuery.isSuccess) {
      markSessionAuthenticated()
      void navigate({ to: ROUTES.dashboard, replace: true })
      return
    }

    if (
      currentUserQuery.isError &&
      isUnauthorizedError(currentUserQuery.error)
    ) {
      markSessionSignedOut()
    }
  }, [
    currentUserQuery.error,
    currentUserQuery.isError,
    currentUserQuery.isSuccess,
    navigate,
    redirectAuthenticated,
  ])

  return (
    <div className="min-h-dvh lg:grid lg:h-dvh lg:grid-cols-2 lg:grid-rows-1">
      {/* Left Panel - Decorative */}
      <aside className="relative hidden min-h-dvh overflow-hidden lg:block lg:h-full">
        <DecorativePanel />
      </aside>

      {/* Right Panel - Form Content */}
      <main className="flex min-h-dvh flex-col overflow-y-auto bg-canvas lg:h-full">
        {/* Mobile Header */}
        <header className="lg:hidden p-4 flex justify-center">
          <Link to="/" className="focus-ring rounded-lg">
            <Logo size="md" />
          </Link>
        </header>

        {/* Form Container */}
        <div className="flex flex-1 items-center justify-center px-4 py-8">
          <div className="w-full max-w-md">
            {/* Title Section */}
            <div className="text-center mb-8 animate-fade-in-up">
              <h1 className="text-3xl sm:text-4xl font-display font-semibold text-ink tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-3 text-graphite text-lg">{subtitle}</p>
              )}
            </div>

            {/* Form Content */}
            <div className="animate-fade-in-up stagger-2">{children}</div>
          </div>
        </div>

        {/* Footer */}
        <footer className="py-4 px-4 text-center">
          <p className="text-sm text-muted">
            <a className="underline" href="/demo/trackers">
              Try a sample workspace
            </a>
          </p>
        </footer>
      </main>
    </div>
  )
}

function DecorativePanel() {
  return (
    <div className="flex h-full flex-col bg-soft px-14 py-8">
      <a href="/">
        <Logo size="lg" />
      </a>
      <div className="flex flex-1 items-center justify-center [container-type:size]">
        {/* Leave room for the rotated paper and bindings. */}
        <div className="w-full max-w-[calc(100cqh-2.5rem)]">
          <PrintMonth />
        </div>
      </div>
      <p className="text-3xl font-display italic">
        A day away doesn’t erase yesterday.
      </p>
    </div>
  )
}
