import { useState } from 'react'
import { ROUTES } from './lib/constants/routes'
import { Logo } from './components/ui/logo'

import { useDaylight } from './daylight'
import { drawingDays, withFebruary28 } from './drawing-days'
import { DrawingCalendar } from './print-month'
import { Horizon, Passage, Sketch, StampField } from './passage'

type LandingSession = 'pending' | 'guest' | 'authenticated' | 'unavailable'

const appOrigin = import.meta.env.VITE_APP_ORIGIN?.replace(/\/+$/, '') ?? ''
const dashboard = appOrigin + ROUTES.dashboard

export function Daybook({ session = 'pending' }: { session?: LandingSession }) {
  const guest = session === 'guest'
  const pending = session === 'pending'
  const authenticated = session === 'authenticated'
  const [avoid, setAvoid] = useState(false)
  const [reached, setReached] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const days = reached ? withFebruary28 : drawingDays
  const toggleDay = () => {
    setReached(!reached)
    setRevealed(false)
  }
  const root = useDaylight(days)
  const [review, setReview] = useState('')
  const [setback, setSetback] = useState(false)
  return (
    <div ref={root} className="daybook">
      <div aria-hidden="true" className="reading-light" />
      <nav className="measure">
        <Logo size="lg" orbit />
        <div>
          {pending ? (
            <div
              className="account-placeholder"
              role="status"
              aria-label="Checking session"
            />
          ) : guest ? (
            <>
              <a href={appOrigin + ROUTES.login}>Sign in</a>
              <a className="ink-link" href={appOrigin + ROUTES.register}>
                Get started
              </a>
            </>
          ) : (
            <a className="ink-link workspace-link" href={dashboard}>
              Open TheDays
            </a>
          )}
        </div>
      </nav>
      <main>
        <section className="cover measure">
          <div>
            <div className="folio">
              <i /> A daily habit tracker
            </div>
            <h1>
              <span>Look at all</span>
              <br />
              <span>the days you</span>
              <br />
              <em>showed up.</em>
            </h1>
            <p>
              Keep counting the days you practise a habit or leave one behind. A
              missed day never takes away the ones you’ve earned.
            </p>
            <div className="actions">
              {authenticated ? (
                <>
                  <a className="press" href={dashboard}>
                    Continue tracking <span>↗</span>
                  </a>
                  <a href={appOrigin + '/demo/trackers/drawing'}>
                    Try the demo ↗
                  </a>
                </>
              ) : (
                <>
                  <a
                    className="press"
                    href={appOrigin + '/demo/trackers/drawing'}
                  >
                    Try TheDays <span>↗</span>
                  </a>
                  {pending ? (
                    <div className="account-placeholder" />
                  ) : (
                    <a href={guest ? appOrigin + ROUTES.register : dashboard}>
                      {guest ? 'Create an account' : 'Open TheDays'}
                    </a>
                  )}
                </>
              )}
            </div>
            {guest && <small>No sign-up needed to try it.</small>}
          </div>
          <div className="desk">
            <div className="window-light" aria-hidden="true" />
            <DrawingCalendar days={days} onMark={toggleDay} />
          </div>
        </section>
        <Passage days={days} />
        <section className="measure spread">
          <div>
            <div className="folio">02 &nbsp; / &nbsp; Two ways to count</div>
            <h2>
              Doing something.
              <br />
              <em>Or leaving it behind.</em>
            </h2>
            <div className="actions">
              {['Practice', 'Abstinence'].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={avoid === !!i}
                  onClick={() => {
                    setAvoid(!!i)
                    setSetback(false)
                    setReview('')
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <article>
            <Sketch avoid={avoid} />
            <h3>{avoid ? 'Days without soda' : 'Days I read'}</h3>
            <p>
              {avoid
                ? 'Review yesterday after it ends. You can record a setback today, but only a finished day can count as on track.'
                : 'A single page counts. Mark today as soon as you’ve read, or come back to fill in an earlier day.'}
            </p>
            <div className="actions">
              {(avoid
                ? ['Yesterday on track', 'Setback today']
                : ['Mark today']
              ).map((label) => (
                <button
                  className="press"
                  key={label}
                  onClick={() =>
                    label === 'Setback today'
                      ? (!setback ||
                          window.confirm('Clear today’s sample setback?')) &&
                        setSetback(!setback)
                      : setReview(review === label ? '' : label)
                  }
                  aria-pressed={
                    label === 'Setback today' ? setback : review === label
                  }
                >
                  {(label === 'Setback today' ? setback : review === label)
                    ? 'Undo ' + label.toLowerCase()
                    : label}
                </button>
              ))}
            </div>
            <p role="status">
              <i
                aria-hidden="true"
                className={review ? 'sample-mark impression' : 'sample-mark'}
              />
              {setback ? 'Entry saved. ' : ''}
              {review ? '13 completed days' : '12 completed days'}
            </p>
          </article>
        </section>
        <section className="measure spread milestone">
          <div>
            <div className="folio">03 &nbsp; / &nbsp; A personal landmark</div>
            <h2>
              {reached ? 'Thirty days' : 'One more day'}
              <br />
              <em>{reached ? 'of drawing.' : 'to thirty.'}</em>
            </h2>
            <p>
              You chose a new set of pencils for thirty days of drawing. When
              you reach thirty, you can celebrate in your own time.
            </p>
            <button
              className="press"
              onClick={() => (reached ? setRevealed(!revealed) : toggleDay())}
            >
              {reached
                ? revealed
                  ? 'Put the pencils away'
                  : 'Reveal your pencils'
                : 'Fill in February 28 →'}
            </button>
            {reached && (
              <button className="undo-entry" onClick={toggleDay}>
                Undo February 28
              </button>
            )}
          </div>
          <div>
            <StampField reached={reached} revealed={revealed} />
            <h3 aria-live="polite">
              {reached ? '✳ Landmark reached · 30 / 30' : '29 / 30 days'}
            </h3>
          </div>
        </section>
        <section className="ending">
          <Horizon />
          <div className="afterglow" aria-hidden="true">
            {days.map((day, i) => (
              <i
                key={day}
                style={{
                  left: (i % 2 === 0 ? 3 : 79) + ((day * 7) % 18) + '%',
                  top: 7 + ((day * 37) % 74) + '%',
                  rotate: day * 13 + 'deg',
                  width: 6 + (day % 12) + 'px',
                }}
              />
            ))}
          </div>
          <Logo variant="mark" size="xl" inverted orbit />
          <div className="measure">
            <div className="folio">04 &nbsp; / &nbsp; Your turn</div>
            <h2>
              There are more
              <br />
              <em>days ahead.</em>
            </h2>
            <p>
              {reached
                ? 'Thirty days of drawing. What comes next?'
                : 'What would you like to count?'}
            </p>
            <div className="actions">
              {pending ? (
                <div className="account-placeholder" />
              ) : (
                <a
                  className="press"
                  href={guest ? appOrigin + ROUTES.register : dashboard}
                >
                  {guest
                    ? 'Create your first tracker'
                    : authenticated
                      ? 'Go to dashboard'
                      : 'Open TheDays'}{' '}
                  ↗
                </a>
              )}
              <a href={appOrigin + '/demo/trackers'}>Explore sample trackers</a>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
