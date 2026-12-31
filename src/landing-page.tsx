import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Daybook } from './daybook'
import { currentUserQueryOptions } from '@/lib/app/auth/queries'
import { getCurrentUser } from '@/lib/app/auth/services'
import { isUnauthorizedError } from '@/lib/auth/guards'
import {
  SESSION_STATE_STORAGE_KEY,
  markSessionAuthenticated,
  markSessionSignedOut,
} from '@/lib/auth/session-state'
import { parseApiError } from '@/lib/utils/api-error'

export function LandingPage() {
  // Match the static Daybook until hydration, even with a populated app cache.
  const queryClient = useQueryClient()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const { data, error, fetchStatus, refetch } = useQuery({
    ...currentUserQueryOptions,
    enabled: mounted,
    queryFn: ({ signal }) => getCurrentUser(signal, 8000),
  })

  useEffect(() => {
    const refresh = () => void refetch({ cancelRefetch: false })
    const onRestore = (event: PageTransitionEvent) => {
      if (event.persisted) refresh()
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_STATE_STORAGE_KEY) return
      // A request started before a login or logout may describe the old cookie.
      void queryClient.cancelQueries({
        queryKey: currentUserQueryOptions.queryKey,
      })
      refresh()
    }
    window.addEventListener('pageshow', onRestore)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('pageshow', onRestore)
      window.removeEventListener('storage', onStorage)
    }
  }, [queryClient, refetch])

  function sessionState() {
    if (!mounted || fetchStatus === 'fetching') return 'pending'
    if (fetchStatus === 'paused') return 'unavailable'
    if (
      isUnauthorizedError(error) ||
      parseApiError(error).code === 'EMAIL_NOT_VERIFIED'
    )
      return 'guest'
    if (error || !data) return 'unavailable'
    return 'authenticated'
  }

  const session = sessionState()
  useEffect(() => {
    if (session === 'authenticated') markSessionAuthenticated()
    if (session === 'guest') markSessionSignedOut()
  }, [session])

  return <Daybook session={session} />
}
