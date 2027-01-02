import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import type { FormEvent } from 'react'
import { AuthLayout } from '@/layouts'
import { Button, Card, Input } from '@/components/ui'
import { ROUTES } from '@/lib/constants/routes'
import { useForgotPasswordMutation } from '@/lib/app/auth'
import { requireGuest } from '@/lib/auth/guards'
import { getAuthErrorMessage, getFieldError, parseApiError } from '@/lib/utils'
import { cn } from '@/lib/utils/cn'

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export const Route = createFileRoute('/forgot-password')({
  beforeLoad: requireGuest,
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [shakeForm, setShakeForm] = useState(false)
  const forgotPasswordMutation = useForgotPasswordMutation()

  const triggerShake = () => {
    setShakeForm(true)
    window.setTimeout(() => setShakeForm(false), 500)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setEmailError(null)
    setFormError(null)

    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail) {
      setEmailError('Email is required')
      triggerShake()
      return
    }

    if (!isValidEmail(normalizedEmail)) {
      setEmailError('Please enter a valid email address')
      triggerShake()
      return
    }

    forgotPasswordMutation.mutate(
      { email: normalizedEmail },
      {
        onSuccess: (response) => setConfirmation(response.message),
        onError: (error) => {
          const parsed = parseApiError(error)

          if (parsed.code === 'VALIDATION_ERROR') {
            setEmailError(
              getFieldError(parsed, 'email') ||
                'Please enter a valid email address',
            )
          } else {
            setFormError(getAuthErrorMessage(parsed.code))
          }

          triggerShake()
        },
      },
    )
  }

  const startOver = () => {
    setConfirmation(null)
    setFormError(null)
    setEmailError(null)
  }

  return (
    <AuthLayout
      title={confirmation ? 'Request received' : 'Reset your password'}
      subtitle={
        confirmation
          ? 'Reset links are sent only to verified accounts with a password.'
          : 'Enter your email and we’ll send recovery instructions'
      }
    >
      <Card
        variant="elevated"
        padding="lg"
        className={cn('animate-scale-in', shakeForm && 'animate-shake')}
      >
        {confirmation ? (
          <div className="text-center animate-fade-in" aria-live="polite">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-soft text-graphite">
              <MailIcon className="size-7" />
            </div>
            <p className="mt-5 text-graphite">{confirmation}</p>
            <p className="mt-2 text-sm text-muted">
              If you signed up with Google and don’t have a password, return
              to sign in and choose Google sign-in. If a reset link arrives,
              it expires after 30 minutes. Check your spam folder if you don’t
              see it.
            </p>
            <div className="mt-6 space-y-3">
              <Link
                to={ROUTES.login}
                className="flex w-full items-center justify-center rounded-xl bg-action px-6 py-3 text-lg font-medium text-inverse shadow-organic-sm transition-all duration-200 hover:bg-action-hover hover:shadow-organic-md focus-ring"
              >
                Back to sign in
              </Link>
              <button
                type="button"
                className="text-sm font-medium text-graphite hover:text-graphite focus-ring rounded"
                onClick={startOver}
              >
                Use a different email
              </button>
            </div>
          </div>
        ) : (
          <>
            {formError && (
              <div
                role="alert"
                className="mb-6 rounded-xl border border-danger bg-danger-soft p-4 animate-fade-in"
              >
                <p className="text-sm text-danger-hover">{formError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="animate-fade-in-up stagger-1">
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  error={emailError ?? undefined}
                  disabled={forgotPasswordMutation.isPending}
                  autoComplete="email"
                  autoFocus
                />
              </div>

              <div className="animate-fade-in-up stagger-2">
                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  isLoading={forgotPasswordMutation.isPending}
                  disabled={forgotPasswordMutation.isPending}
                >
                  Send reset link
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-graphite animate-fade-in stagger-3">
              Remembered your password?{' '}
              <Link
                to={ROUTES.login}
                className="font-semibold text-graphite hover:text-graphite focus-ring rounded"
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </Card>
    </AuthLayout>
  )
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}
