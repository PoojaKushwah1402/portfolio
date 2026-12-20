import JourneyRuntime from './JourneyRuntime'
import Drive from './sections/Drive'
import Finale from './sections/Finale'
import Header from './sections/Header'
import Loading from './sections/Loading'
import Play from './sections/Play'
import './styles/base.css'
import './styles/journey.css'
import './styles/toolkit.css'
import './styles/play.css'
import './styles/finale.css'

/** The page is served in its plain, readable version. Browsers that run scripts switch to the loading state before the first paint. */
const SHOW_LOADING = "document.documentElement.classList.replace('still', 'loading')"

export default function Journey() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SHOW_LOADING }} />
      <div id="probe" aria-hidden="true" />
      <div id="backdrop" aria-hidden="true" />
      <canvas id="world" aria-hidden="true" />
      <main id="page">
        <Header />
        <Drive />
        <Play />
        <Finale />
      </main>
      <Loading />
      <JourneyRuntime />
    </>
  )
}
