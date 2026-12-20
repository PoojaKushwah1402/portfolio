import { Fragment } from 'react'
import { toolkit, type MapSymbolName } from '../content'
import Text from './Text'

const SYMBOLS: Record<MapSymbolName, React.ReactNode> = {
  peak: <path d="M3 23 11 9l5 8 3-5 8 11z" />,
  road: <path d="M8 27 13 3M22 27 17 3M15 6v3M15 14v4M15 23v4" />,
  sun: (
    <g className="sun">
      <circle cx="15" cy="15" r="5" />
      <path d="M15 2v4M15 24v4M2 15h4M24 15h4M6 6l2.5 2.5M21.5 21.5 24 24M24 6l-2.5 2.5M8.5 21.5 6 24" />
    </g>
  ),
  signal: <path d="M3 11c6-7 18-7 24 0M6 18c4-5 14-5 18 0M11 24c2-2 6-2 8 0" />,
  water: <path d="M3 9c4-4 8 4 12 0s8 4 12 0M3 16c4-4 8 4 12 0s8 4 12 0M3 23c4-4 8 4 12 0s8 4 12 0" />,
  pine: <path d="m15 3 6 9h-3l5 8H7l5-8H9zM15 20v7" />,
}

const MapSymbol = ({ name }: { name: MapSymbolName }) => (
  <svg viewBox="0 0 30 30" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {SYMBOLS[name]}
  </svg>
)

/** The toolkit: the legend printed further down the same map. */
export default function Legend() {
  return (
    <section className="legend" id="stack" aria-label="The toolkit">
      <div className="tools" data-column>
        <h2>{toolkit.title[0]} <em>{toolkit.title[1]}</em></h2>
        <dl>
          {toolkit.groups.map(({ name, symbol, tools }) => (
            <div key={name}>
              <MapSymbol name={symbol} />
              <dt>{name}</dt>
              <dd>
                {tools.map((tool, i) => (
                  <Fragment key={tool}><span>{tool}{i < tools.length - 1 && ','}</span>{' '}</Fragment>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <dl className="strengths" data-column>
        {toolkit.strengths.map(({ name, note }) => (
          <div key={name}>
            <dt><Text>{name}</Text></dt>
            <dd><Text>{note}</Text></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
