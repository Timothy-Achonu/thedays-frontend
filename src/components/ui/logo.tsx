import { useId } from 'react'
import { cn } from '../../lib/utils/cn'

interface LogoProps {
  inverted?: boolean
  orbit?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'full' | 'mark'
  className?: string
}

const sizeStyles = {
  sm: { text: 'text-xl', icon: 'w-6 h-6' },
  md: { text: 'text-2xl', icon: 'w-8 h-8' },
  lg: { text: 'text-3xl', icon: 'w-10 h-10' },
  xl: { text: 'text-4xl', icon: 'w-12 h-12' },
}

export function Logo({
  size = 'md',
  variant = 'full',
  className,
  inverted = false,
  orbit,
}: LogoProps) {
  const styles = sizeStyles[size]

  const mark = (
    <LogoIcon
      inverted={inverted}
      className={cn(styles.icon, orbit && 'orbit-logo')}
    />
  )

  if (variant === 'mark') {
    return <div className={cn('inline-flex', className)}>{mark}</div>
  }

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      {mark}
      <span
        className={cn(
          'font-display font-semibold tracking-tight',
          inverted ? 'text-inverse' : 'text-ink',
          styles.text,
        )}
      >
        TheDays
      </span>
    </div>
  )
}

export function LogoIcon({
  className,
  inverted = false,
}: Pick<LogoProps, 'className' | 'inverted'>) {
  const id = useId()
  const primaryDot = inverted ? 'var(--color-paper)' : 'var(--color-charcoal)'
  const secondaryDot = inverted ? 'var(--color-haze)' : 'var(--color-muted)'
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Organic layered circles representing cumulative progress */}
      <defs>
        <linearGradient id={id + '-1'} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop
            offset="0%"
            stopColor={inverted ? 'var(--color-soft)' : 'var(--color-graphite)'}
          />
          <stop
            offset="100%"
            stopColor={inverted ? 'var(--color-paper)' : 'var(--color-ink)'}
          />
        </linearGradient>
        <linearGradient id={id + '-2'} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop
            offset="0%"
            stopColor={inverted ? 'var(--color-haze)' : 'var(--color-control)'}
          />
          <stop
            offset="100%"
            stopColor={inverted ? 'var(--color-control)' : 'var(--color-ridge)'}
          />
        </linearGradient>
      </defs>

      {/* Background organic shape */}
      <circle
        cx="24"
        cy="24"
        r="22"
        fill={inverted ? 'var(--color-charcoal)' : 'var(--color-paper)'}
      />

      {/* Stacked progress rings - representing accumulated days */}
      <circle
        cx="24"
        cy="24"
        r="18"
        fill="none"
        stroke={inverted ? 'var(--color-hill)' : 'var(--color-divider)'}
        strokeWidth="2.5"
      />

      <g className="logo-arcs">
        {/* Progress arc 1 - secondary */}
        <path
          d="M24 6 A18 18 0 0 1 42 24"
          fill="none"
          stroke={'url(#' + id + '-2)'}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Progress arc 2 - primary */}
        <path
          d="M42 24 A18 18 0 0 1 24 42"
          fill="none"
          stroke={'url(#' + id + '-1)'}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Progress arc 3 - continuing progress */}
        <path
          d="M24 42 A18 18 0 0 1 9 33"
          fill="none"
          stroke={'url(#' + id + '-2)'}
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>
      {/* Center dot - today's completion */}
      <circle cx="24" cy="24" r="5" fill={'url(#' + id + '-1)'} />

      <g className="logo-dots">
        {/* Small accent dots representing individual days */}
        <circle cx="24" cy="10" r="2" fill={primaryDot} />
        <circle cx="38" cy="24" r="2" fill={secondaryDot} />
        <circle cx="24" cy="38" r="2" fill={primaryDot} />
        <circle cx="12" cy="30" r="1.5" fill={secondaryDot} opacity="0.6" />
      </g>
    </svg>
  )
}
