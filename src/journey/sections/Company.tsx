import type { Company as CompanyFacts } from '../content'
import Text from './Text'

/** One company: its printed poster and the paper card beside it. */
export default function Company({ company, index }: { company: CompanyFacts; index: number }) {
  return (
    <article className={`stop ${index % 2 ? 'left' : 'right'}`} data-stop={index} id={company.id}>
      <div className="card" data-depth="25.5" data-depth-stacked="13">
        <header>
          <div>
            <p className="job">{company.role}</p>
            <p className="dates"><Text>{company.dates}</Text></p>
          </div>
          <img className="logo" src={`/logos/${company.logo}`} alt="" width="52" height="52" />
        </header>
        <p className="figure">
          <strong><Text>{company.stat}</Text></strong>
          <span><Text>{company.note}</Text></span>
        </p>
        <p className="summary">{company.summary}</p>
        <ul className="did">
          {company.did.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <ul className="tech" aria-label="Built with">
          {company.tech.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <div className="poster" data-depth="24" data-depth-stacked="15">
        <img src={`/journey/art/${company.art.src}`} alt={company.art.alt} decoding="async" />
        <h2>{company.name}</h2>
        <p>
          <span>{company.place}</span>
          <span>{company.year}</span>
        </p>
      </div>
    </article>
  )
}
