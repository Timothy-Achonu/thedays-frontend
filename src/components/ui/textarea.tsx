import { forwardRef, useId } from 'react'
import type { ReactNode, TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

interface TextareaProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'size'
> {
  label: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, error, hint, className, id, disabled, required, ...props },
    ref,
  ) => {
    const generatedId = useId()
    const textareaId = id || generatedId
    const errorId = `${textareaId}-error`
    const hintId = `${textareaId}-hint`
    const hasError = Boolean(error)

    return (
      <div className={cn('w-full', className)}>
        <label
          htmlFor={textareaId}
          className={cn(
            'mb-1.5 block text-sm font-medium',
            hasError ? 'text-danger' : 'text-graphite',
            disabled && 'text-muted',
          )}
        >
          {label}
          {required && <span className="ml-0.5 text-muted">*</span>}
        </label>

        <textarea
          ref={ref}
          id={textareaId}
          rows={3}
          disabled={disabled}
          required={required}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : hint ? hintId : undefined}
          className={cn(
            'w-full resize-y rounded-xl border bg-paper px-4 py-3 font-body text-base',
            'transition-all duration-200 ease-out',
            'placeholder:text-muted',
            'focus-ring',
            hasError
              ? 'border-danger text-danger-hover focus:border-danger'
              : 'border-control text-ink hover:border-ink focus:border-ink',
            disabled &&
              'cursor-not-allowed border-control bg-soft text-muted',
          )}
          {...props}
        />

        {hasError && (
          <p
            id={errorId}
            role="alert"
            className="mt-1.5 flex items-center gap-1 text-sm text-danger"
          >
            {error}
          </p>
        )}

        {hint && !hasError && (
          <p id={hintId} className="mt-1.5 text-sm text-muted">
            {hint}
          </p>
        )}
      </div>
    )
  },
)

Textarea.displayName = 'Textarea'

interface BadgeProps {
  children: ReactNode
  tone?: 'practice' | 'abstinence' | 'neutral'
  className?: string
}

const badgeTones = {
  practice: 'bg-soft text-graphite ring-divider',
  abstinence: 'bg-paper text-graphite ring-divider',
  neutral: 'bg-soft text-graphite ring-divider',
}

export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
