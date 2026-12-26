import './styles.css'
import './book.css'
import './daylight.css'
import { isDemo } from './workspace'

async function boot() {
  const root = document.getElementById('app')!
  if (location.pathname === '/') {
    const [{ Daybook }, { createRoot, hydrateRoot }] = await Promise.all([
      import('./daybook'),
      import('react-dom/client'),
    ])
    if (root.firstElementChild) hydrateRoot(root, <Daybook />)
    else createRoot(root).render(<Daybook />)
    return
  }
  root.replaceChildren()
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
