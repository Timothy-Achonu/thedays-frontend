export const isDemo =
  typeof window !== 'undefined' &&
  /^\/demo(?:\/|$)/.test(window.location.pathname)
