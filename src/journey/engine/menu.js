/**
 * The menu on small screens: the same links as in the bar, as a full list. While it is open the page behind stands still,
 * the tab key stays inside, and Escape closes it. Choosing a section closes it first, then the trip starts.
 */
export function createMenu({ button, list, page, hold }) {
  const small = matchMedia('(max-width: 699px)'),
    links = [...list.querySelectorAll('a')]
  let open = false
  const show = (on) => {
    if (on === open) return
    open = on
    document.documentElement.classList.toggle('menu', on)
    button.setAttribute('aria-expanded', on)
    button.textContent = on ? 'Close' : 'Menu'
    hold(on)
    if (on) {
      for (const part of page) {
        part.dataset.was = part.inert
        part.inert = true
      }
      requestAnimationFrame(() => links[0].focus({ preventScroll: true }))
    } else for (const part of page) part.inert = part.dataset.was === 'true'
  }
  const close = () => show(false)
  button.addEventListener('click', () => show(!open))
  for (const link of document.querySelectorAll('.nav [data-to]')) link.addEventListener('click', close)
  document.addEventListener('keydown', (e) => {
    if (!open) return
    if (e.key === 'Escape') {
      close()
      button.focus()
    }
    if (e.key === 'Tab') {
      const stops = [document.querySelector('.nav .name'), button, ...links],
        at = stops.indexOf(document.activeElement)
      e.preventDefault()
      stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus()
    }
  })
  list.addEventListener(
    'touchmove',
    (e) => {
      if (open) e.preventDefault()
    },
    { passive: false },
  )
  small.addEventListener('change', close)
  return { close }
}
