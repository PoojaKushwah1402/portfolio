import { person, road, stats } from '../content'
import Company from './Company'
import Currently from './Currently'
import Legend from './Legend'
import LocalTime from './LocalTime'
import Story from './Story'

/** Everything along the road: the opening, the five companies, and the valley once it has turned into a map. */
export default function Drive() {
  return (
    <div className="drive" id="top">
      <div className="stage">
        <header className="opening">
          <h1 data-opening data-depth="50" data-depth-stacked="46">{person.name}</h1>
          <p className="role" data-opening data-depth="42" data-depth-stacked="40">
            {person.role}
            <span className="trait">{person.trait}</span>
            <span className="status">
              <strong>{person.open}</strong> · {person.place}
              <LocalTime timeZone={person.timeZone} />
            </span>
            <Currently lines={person.currently} />
          </p>
          <p className="painted">{person.line.join(' ')}</p>
          <div className="facts" data-opening data-depth="22" data-depth-stacked="62">
            <dl className="stats">
              {stats.map(({ value, label }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>
        <section id="work" aria-label="The receipts">
          {road.map((company, i) => <Company key={company.id} company={company} index={i} />)}
        </section>
        <div className="sheet">
          <Story />
          <Legend />
        </div>
      </div>
    </div>
  )
}
