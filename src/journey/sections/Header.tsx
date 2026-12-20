import { nav, person } from '../content'

/** The name, the five sections, and on phones a button that opens them as a full list. */
export default function Header() {
  return (
    <>
      <div className="haze" aria-hidden="true" />
      <header className="nav">
        <a className="name" href="#top" data-to="top">{person.name}</a>
        <button className="opener" type="button" aria-expanded="false" aria-controls="sections">Menu</button>
        <nav id="sections" aria-label="Sections">
          {nav.map(({ label, id }) => (
            <a key={id} href={`#${id}`} data-to={id}>{label}</a>
          ))}
        </nav>
      </header>
    </>
  )
}
