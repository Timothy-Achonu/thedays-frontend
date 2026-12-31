import { useEffect, useRef } from 'react'
import { storyFrame } from './drawing-days'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
function set(el: HTMLElement, name: string, n: number, unit = '') {
  const value = n.toFixed(4) + unit
  if (el.style.getPropertyValue(name) !== value)
    el.style.setProperty(name, value)
}

export function useDaylight(days: Array<number>) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (
      !root.current ||
      typeof matchMedia === 'undefined' ||
      !('IntersectionObserver' in window) ||
      !('ResizeObserver' in window)
    )
      return
    const element = root.current
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let cleanup = animate(element, days, preference.matches)
    const sync = () => {
      cleanup?.()
      cleanup = animate(element, days, preference.matches)
    }
    preference.addEventListener('change', sync)
    return () => {
      preference.removeEventListener('change', sync)
      cleanup?.()
    }
  }, [days])
  return root
}

function animate(root: HTMLElement, days: Array<number>, reduced: boolean) {
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const story = get('.passage'),
    stage = get('.stage'),
    desk = get('.desk'),
    light = get('.reading-light')
  const sketch = get('.spread article'),
    field = get('.souvenir'),
    end = get('.ending')
  const cells = Array.from(
    story.querySelectorAll<HTMLElement>('.six-weeks > div'),
  )
  const titles = Array.from(
    story.querySelectorAll<HTMLElement>('.changing-copy h2'),
  )
  const count = get('.tally b'),
    unit = get('.tally span')
  const timelines =
    typeof CSS !== 'undefined' && CSS.supports('animation-timeline: view()')
  const desktop = matchMedia('(hover:hover) and (pointer:fine)')
  let last = -1,
    scene = -1,
    raf = 0,
    dirty = true
  const sky = get('.stage .landscape'),
    dates = get('.dates-window')
  const records = [desk, story, sketch, field, end].map((el) => ({
    el,
    top: 0,
    height: 0,
  }))
  let vh = 0,
    stageHeight = 0
  let pinnedProgress: number | undefined
  const anchor = end.getBoundingClientRect().top
  story.classList.toggle('playing', !reduced)
  if (anchor < innerHeight && scrollY > 0)
    window.scrollBy(0, end.getBoundingClientRect().top - anchor)

  const show = (p: number) => {
    const frame = storyFrame(p, days)
    if (last !== frame.elapsed) {
      cells.forEach((cell, i) => {
        if (
          last >= 0 &&
          (i < Math.min(last, frame.elapsed) - 1 ||
            i >= Math.max(last, frame.elapsed))
        )
          return
        cell.classList.toggle('pending', i >= frame.elapsed)
        cell.classList.toggle('present', i + 1 === frame.elapsed)
      })
      if (count.textContent !== String(frame.count)) {
        count.textContent = String(frame.count)
        unit.textContent = frame.count === 1 ? 'day' : 'days'
        if (!reduced && last >= 0 && !root.classList.contains('simple-motion'))
          count.animate(
            [{ transform: 'translateY(.22em)' }, { transform: 'none' }],
            { duration: 120, easing: 'ease-out' },
          )
      }
      last = frame.elapsed
    }
    if (scene !== frame.scene) {
      titles.forEach((title, i) =>
        title.classList.toggle('current', i === frame.scene),
      )
      scene = frame.scene
    }
  }
  if (reduced) {
    show(1)
    return
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      entry.target.classList.toggle('in-view', entry.isIntersecting)
  })
  root.querySelectorAll('.orbit-logo').forEach((el) => observer.observe(el))
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    tracking = false
  function schedule() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(update)
  }
  function resize() {
    dirty = true
    schedule()
  }
  function leave() {
    tracking = false
    light.classList.remove('lit')
    desk.style.removeProperty('--lean')
    desk.style.removeProperty('--tilt')
    desk.style.removeProperty('--shadow-x')
    schedule()
  }
  function follow(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || !desktop.matches) return
    tx = e.clientX
    ty = e.clientY
    if (!tracking) {
      x = tx
      y = ty
    }
    tracking = true
    light.classList.add('lit')
    light.classList.toggle(
      'quiet',
      !!(e.target as Element).closest('a,button,h1,h2,p'),
    )
    schedule()
  }
  let deskCenter = 0,
    deskWidth = 1
  // When several consecutive frames miss their budget, move marks in groups.
  let previousTime = 0,
    slowFrames = 0
  function update(now = performance.now()) {
    const interval = now - previousTime
    previousTime = now
    if (!root.classList.contains('simple-motion') && innerWidth <= 800) {
      slowFrames = interval > 42 && interval < 350 ? slowFrames + 1 : 0
      if (slowFrames >= 4) root.classList.add('simple-motion')
    }
    raf = 0
    let scroll = window.scrollY
    if (dirty) {
      vh = innerHeight
      const previousStageHeight = stageHeight
      stageHeight = stage.getBoundingClientRect().height
      for (const record of records) {
        const box = record.el.getBoundingClientRect()
        const top = box.top + scroll
        // Re-anchor only a pinned story whose scroll range moved or changed.
        if (
          record.el === story &&
          pinnedProgress !== undefined &&
          (record.top !== top ||
            record.height !== box.height ||
            previousStageHeight !== stageHeight)
        ) {
          const target = top + pinnedProgress * (box.height - stageHeight)
          window.scrollTo({ top: target, behavior: 'instant' })
          scroll = window.scrollY
        }
        record.top = top
        record.height = box.height
        if (record.el === desk) {
          deskCenter = box.left + box.width / 2
          deskWidth = box.width
        }
      }
      dirty = false
    }
    if (tracking) {
      x += (tx - x) * 0.2
      y += (ty - y) * 0.2
      light.style.transform =
        'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.5) schedule()
    }
    for (const { el, top, height } of records) {
      const t = top - scroll
      const progress = clamp((vh - t) / (vh + height))
      if (el === story) {
        const position = -t / Math.max(1, height - stageHeight)
        pinnedProgress = position >= 0 && position <= 1 ? position : undefined
        const p = clamp(position)
        show(p)
        const pull = clamp((p - 0.55) / 0.12)
        if (!timelines) {
          const sun =
            p < 0.31 ? clamp((p - 0.08) / 0.21) : 1 - clamp((p - 0.31) / 0.14)

          set(
            sky,
            '--night',
            Math.max(
              clamp(1 - Math.abs(p - 0.26) * 8),
              clamp((p - 0.7) / 0.3) * 0.85,
            ),
          )
          set(
            sky,
            '--sun-x',
            p < 0.31 ? 10 + p * 250 : 88 - (p - 0.31) * 115,
            '%',
          )
          set(sky, '--sun-y', 66 + sun * 24, '%')
          set(sky, '--travel', progress)
        }
        set(dates, '--zoom', 1 + (1 - pull) * 1.55)
        set(dates, '--extra', pull)
      } else if (el === desk) {
        const exit = clamp((vh * 0.5 - t - height * 0.5) / vh)
        set(el, '--exit', exit)
        if (tracking) {
          const lean = clamp((x - deskCenter) / deskWidth + 0.5) - 0.5
          set(el, '--lean', lean * 5, 'deg')
          set(el, '--tilt', (clamp((y - t) / height) - 0.5) * -5, 'deg')
          set(el, '--shadow-x', lean * -32, 'px')
        }
      } else if (el === field && timelines) {
        continue
      } else if (el === end) {
        set(el, '--travel', clamp((vh - t) / Math.min(height, vh)))
      } else {
        set(
          el,
          '--entry',
          clamp((vh - t) / (Math.min(height, vh * 0.5) + vh * 0.14)),
        )
      }
    }
  }
  const dimensions = new ResizeObserver(resize)
  dimensions.observe(root)
  window.addEventListener('resize', resize)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('pointermove', follow, { passive: true })
  document.addEventListener('pointerleave', leave)
  window.addEventListener('blur', leave)
  document.addEventListener('visibilitychange', resize)
  update()
  return () => {
    observer.disconnect()
    dimensions.disconnect()
    window.removeEventListener('resize', resize)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('pointermove', follow)
    document.removeEventListener('pointerleave', leave)
    window.removeEventListener('blur', leave)
    document.removeEventListener('visibilitychange', resize)
    leave()
    cancelAnimationFrame(raf)
    for (const el of [desk, field, end, sketch, dates, sky])
      el.removeAttribute('style')
  }
}
