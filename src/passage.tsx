import { captions, drawingDays, storyDates } from './drawing-days'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export function Horizon() {
  return (
    <div className="landscape" aria-hidden="true">
      <div className="sundisc" />
      <svg preserveAspectRatio="none" viewBox="0 0 1440 230">
        <path
          fill="var(--color-ridge)"
          opacity=".58"
          d="M0 44Q144 48 270 91T648 144Q1040 119 1440 0V230H0Z"
        />
        <path
          fill="var(--color-hill)"
          d="M0 71Q229 130 448 108T923 137Q1198 173 1440 66V230H0Z"
        />
        <path
          fill="var(--color-charcoal)"
          d="M0 131Q129 98 406 157T972 145Q1191 97 1440 116V230H0Z"
        />
        <path
          fill="var(--color-charcoal)"
          d="M0 159Q333 221 694 184T1440 170V230H0Z"
        />
      </svg>
    </div>
  )
}

export function Passage({ days = drawingDays }: { days?: Array<number> }) {
  const total = days.length === 30 ? 'thirty' : 'twenty-nine'
  return (
    <section className="passage" aria-label="Six weeks of drawing">
      <div className="stage">
        <Horizon />
        <div className="story-caption">
          <div className="folio">
            01 &nbsp; / &nbsp; A sketchbook in six weeks
          </div>
          <div className="fixed-copy">
            <h2>
              Wednesday got away from you.
              <br />
              <em>Thursday still counts.</em>
            </h2>
            <p>
              Monday and Tuesday still count. Five drawings in the first week,{' '}
              {total} days of drawing in six weeks.
            </p>
          </div>
          <div className="changing-copy" aria-hidden="true">
            {captions.map(([first, last], i) => (
              <h2 key={first}>
                {first}
                <br />
                <em>{i === captions.length - 1 ? total + ' days.' : last}</em>
              </h2>
            ))}
          </div>
        </div>
        <div className="dates-window" aria-hidden="true">
          <div className="six-weeks">
            {weekdays.map((w) => (
              <small key={w}>{w}</small>
            ))}
            {storyDates.map((day) => {
              const number = days.indexOf(day) + 1
              return (
                <div key={day}>
                  <b className={number ? 'impression' : ''}>{number || '–'}</b>
                </div>
              )
            })}
          </div>
        </div>
        <div className="tally" aria-hidden="true">
          <b>{days.length}</b> <span>days</span> of drawing
        </div>
      </div>
    </section>
  )
}

export function Sketch({ avoid }: { avoid: boolean }) {
  return (
    <svg
      className="sketch"
      aria-hidden="true"
      viewBox="0 0 240 95"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className={avoid ? 'drawn' : ''}>
        <path
          pathLength="1"
          d="M34 85Q120 78 205 86M72 29L81 77Q106 85 133 76L142 29C141 18 75 18 72 29S141 40 142 29M77 48Q110 55 139 46M120 60L145 8L169 5M98 57a2 2 0 1 1-1 2M112 69a3 3 0 1 1 1 0M155 38C180 51 196 35 191 13Q165 12 155 38L182 21"
        />
      </g>
      <g className={!avoid ? 'drawn' : ''}>
        <path
          pathLength="1"
          d="M12 16Q60 7 119 29Q171 8 226 16V77Q168 70 119 90Q62 70 12 77ZM119 29V90M32 31Q60 27 98 41M32 45Q60 41 98 55M32 59Q60 55 86 65M141 41Q170 28 206 31M141 55Q173 42 206 45M176 15V61L184 53L193 58V14"
        />
      </g>
    </svg>
  )
}

export function StampField({
  reached,
  revealed = reached,
}: {
  reached: boolean
  revealed?: boolean
}) {
  return (
    <div
      className={'souvenir' + (reached ? ' reached' : '')}
      aria-hidden="true"
    >
      <div className="field">
        {storyDates.map((day) => (
          <i
            key={day}
            style={
              {
                animationDelay: Math.abs(28 - day) * 13 + 'ms',
                '--i': day,
                '--rise':
                  Math.round(Math.sin(day * 0.85) * 55) +
                  (3 - Math.floor((day - 1) / 7)) * 30 +
                  'px',
                '--turn': ((day % 7) - 3) * 10 + 'deg',
              } as React.CSSProperties
            }
            className={
              drawingDays.includes(day) || (day === 28 && reached)
                ? 'impression'
                : ''
            }
          />
        ))}
      </div>
      {revealed && (
        <svg
          viewBox="0 0 340 160"
          className="reward"
          fill="var(--color-paper)"
          stroke="var(--color-ink)"
          strokeWidth="2"
        >
          {[
            'var(--color-charcoal)',
            'var(--color-graphite)',
            'var(--color-haze)',
          ].map((color, i) => (
            <g
              key={color}
              transform={
                'translate(40 ' +
                (54 + 27 * i) +
                ') rotate(' +
                (-14 + i * 5) +
                ')'
              }
            >
              <path d="M0 9L26 0H250V18H26Z" />
              <path fill={color} d="M26 0H250V18H26L30 9Z" />
              <path d="M30 9H250M231 0V18M236 0V18" />
              <path fill="var(--color-ink)" d="M0 9L9 6V12Z" />
            </g>
          ))}
          <path
            fill="var(--color-achievement)"
            d="M221 48h38a42 42 0 0 1 0 84h-38z"
          />
          <path
            fill="none"
            stroke="var(--color-paper)"
            strokeWidth="6"
            d="m240 91 13 13 25-30"
          />
        </svg>
      )}
    </div>
  )
}
