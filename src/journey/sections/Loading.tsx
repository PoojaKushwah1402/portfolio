const ROAD = 'M112 148C96 124 150 116 168 100S150 78 122 72 92 58 112 50 132 44 128 40'

/** Covers the page until the valley is ready. The engine draws the road as it loads: see `report` in engine/app. */
export default function Loading() {
  return (
    <div id="loading" role="status">
      <div className="picture" aria-hidden="true">
        <i className="sun" />
        <svg viewBox="0 0 240 150" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path className="peaks" d="M10 92 62 34l20 22 14-14 26 30M230 92l-46-56-22 26-12-12-20 22" />
          <path className="road" d={ROAD} pathLength={100} />
          <path className="done" d={ROAD} pathLength={100} />
        </svg>
      </div>
      <p>Loading the valley</p>
      <b aria-hidden="true" />
    </div>
  )
}
