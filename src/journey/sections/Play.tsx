import type { CSSProperties } from 'react'
import { photos, play, type Photo } from '../content'

const hangStyle = ({ hang }: Photo) =>
  ({ '--w': hang.width, '--drop': `${hang.drop}px`, '--tall': hang.tall }) as CSSProperties

const Print = ({ photo }: { photo: Photo }) => (
  <li style={hangStyle(photo)}>
    <button type="button" aria-expanded="false">
      <img src={`/journey/photos/${photo.id}.webp`} alt="" style={{ objectPosition: photo.hang.focus ?? '50% 50%' }} />
      <span className="words">
        <strong>{photo.title}</strong>
        <span>{photo.headline}</span>
        <span className="more">
          <span>
            {photo.story}
            <small>{photo.tags}</small>
          </span>
        </span>
      </span>
    </button>
  </li>
)

/** Off the clock: twelve prints standing in evening snow, on a sheet that slides in over the map. */
export default function Play() {
  return (
    <section className="play" id="play" aria-label="Off the clock">
      <div className="hold">
        <div className="sled">
          <span className="strip" aria-hidden="true" />
          <h2>{play.title[0]} <em>{play.title[1]}</em></h2>
          <p className="intro">
            {play.text} <span className="hover">Hover any of these.</span><span className="tap">Tap any of these.</span>
          </p>
          <ul className="prints">
            {photos.map((photo) => <Print key={photo.id} photo={photo} />)}
          </ul>
        </div>
      </div>
    </section>
  )
}
