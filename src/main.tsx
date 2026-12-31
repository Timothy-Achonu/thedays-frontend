import './styles.css'
import './book.css'
import './daylight.css'
import { isDemo } from './workspace'

const PRELOAD_RELOAD_STORAGE_KEY = 'thedays:last-preload-reload'
const PRELOAD_RELOAD_WINDOW_MS = 60_000

window.addEventListener('vite:preloadError', (event) => {
  const failureKey = event.payload.message

  try {
    const storedReload = window.sessionStorage.getItem(
      PRELOAD_RELOAD_STORAGE_KEY,
    )
    const previousReload = storedReload
      ? (JSON.parse(storedReload) as {
          failureKey?: string
          timestamp?: number
        })
      : null
    const recentlyReloadedForFailure =
      previousReload?.failureKey === failureKey &&
      typeof previousReload.timestamp === 'number' &&
      Date.now() - previousReload.timestamp < PRELOAD_RELOAD_WINDOW_MS

    if (recentlyReloadedForFailure) return

    window.sessionStorage.setItem(
      PRELOAD_RELOAD_STORAGE_KEY,
      JSON.stringify({ failureKey, timestamp: Date.now() }),
    )
  } catch {
    // Without session storage, let the route error render instead of risking a loop.
    return
  }

  event.preventDefault()
  window.location.reload()
})

async function boot() {
  const root = document.getElementById('app')!
  if (location.pathname === '/') {
    const [
      { LandingPage },
      { getContext, Provider },
      { createRoot, hydrateRoot },
    ] = await Promise.all([
      import('./landing-page'),
      import('./integrations/tanstack-query/root-provider'),
      import('react-dom/client'),
    ])
    const page = (
      <Provider {...getContext()}>
        <LandingPage />
      </Provider>
    )
    if (root.firstElementChild) hydrateRoot(root, page)
    else createRoot(root).render(page)
    return
  }
  root.replaceChildren()
  document.documentElement.classList.remove('workspace')
  document.querySelector('link[rel=canonical]')?.remove()
  document.title = isDemo
    ? 'Sample workspace · TheDays'
    : 'TheDays · Your progress'
  if (isDemo) {
    if (!/^\/demo\/(dashboard|settings|trackers)(\/|$)/.test(location.pathname))
      history.replaceState(null, '', '/demo/trackers')
    const [{ axiosClient }, { createDemo }] = await Promise.all([
      import('./lib/common/axios-client'),
      import('./demo'),
    ])
    axiosClient.defaults.adapter = createDemo()
  }
  await import('./application')
}
void boot().catch(() => {
  document.getElementById('app')!.innerHTML =
    '<p role="alert">TheDays could not load. <a href="">Reload this page</a></p>'
})
