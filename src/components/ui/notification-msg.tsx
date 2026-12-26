interface NotificationMsgProps {
  message?: string
  subtitle?: string
  tone?: 'success' | 'error' | 'warning'
}

export function NotificationMsg({
  message,
  subtitle,
  tone = 'success',
}: NotificationMsgProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col pr-2">
      {message ? (
        <p
          className={
            tone === 'error'
              ? 'font-display text-base font-semibold text-danger-hover'
              : tone === 'warning'
                ? 'font-display text-base font-semibold text-ink'
                : 'font-display text-base font-semibold text-ink'
          }
        >
          {message}
        </p>
      ) : null}
      {subtitle ? (
        <p className="mt-0.5 text-sm leading-6 text-graphite">{subtitle}</p>
      ) : null}
    </div>
  )
}
