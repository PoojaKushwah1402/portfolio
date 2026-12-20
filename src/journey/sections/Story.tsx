import { Fragment } from 'react'
import { about, pins } from '../content'

/** The story, printed on the valley once it has turned into a map: heading and text, then a pin for each fact. */
export default function Story() {
  return (
    <section id="about" aria-label="My story">
      <h2>
        {about.title.map((line) => (
          <Fragment key={line}><span>{line}</span>{' '}</Fragment>
        ))}
      </h2>
      <p className="lead">{about.text}</p>
      <ol className="pins">
        {pins.map(({ fact, note }) => (
          <li key={fact}>
            <i />
            <p>
              <strong>{fact}</strong>
              <span>{note}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
