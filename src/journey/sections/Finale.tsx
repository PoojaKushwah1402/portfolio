import { contact } from '../content'
import ContactIcon from './ContactIcon'
import MessageForm from './MessageForm'

const external = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})

/** Plays the whole way back. One stands beside the last picture, the other below the form on narrow screens. */
const ToTop = () => (
  <a className="again" href="#top" data-to="top" aria-label="Back to the start">
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20V4.5M5 11.5l7-7 7 7" />
    </svg>
  </a>
)

/** Say hi: the opening once more, at the end of the day. The painted words on the lane are the heading. */
export default function Finale() {
  return (
    <footer className="finale" id="contact" aria-label="Say hi">
      <div className="end">
        <h2 className="painted">{contact.title}</h2>
        <div className="invite">
          <i className="veil" data-ending data-depth="46" />
          <p className="ask" data-ending data-depth="46">{contact.ask}</p>
          <p className="big" data-ending data-depth="46">{contact.headline}</p>
          <p className="role" data-ending data-depth="46">
            {contact.text}
            <strong>{contact.open}</strong>
          </p>
        </div>
        <div className="letter" data-ending data-depth="22">
          <MessageForm />
          <ul className="links">
            {contact.links.map(({ name, handle, href }) => (
              <li key={name}>
                <a href={href} {...external(href)}>
                  <ContactIcon name={name} />
                  <span>
                    <strong>{name}</strong>
                    {handle}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <ToTop />
        <div className="foot">
          <p>{contact.footer}</p>
          <ToTop />
        </div>
      </div>
    </footer>
  )
}
