// @ts-nocheck
const star = (x: number, y: number, r: number) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1 .34-.34 1 0 .34.34 0 1-.34.34-1 0-.34-.34Z" fill="currentColor" stroke="none"/>`

const motifs: Record<string, string> = {
  'sec-intake': `<path d="m22 5-8 8 10 12 8-8m-18-4-9 6" opacity=".62" stroke-width="1.05"/>${star(22, 5, 3)}${star(14, 13, 4.5)}${star(24, 25, 4.3)}${star(32, 17, 2.7)}${star(5, 19, 2.4)}`,
  'sec-chart': `<path d="M2 5q16 5 32 0l-3 5H5Z" fill="currentColor" stroke="none"/><path d="M4 14h28M10 10l-1 16m17-16 1 16M6 26h6m12 0h6"/><path d="M17 10v4m2-4v4" stroke-width="1.25" opacity=".75"/>`,
  'sec-reading': `<path d="m1.5 24 7-8 3 4L20 7l8.5 12 2.5-3 3.5 6"/><path d="m11.5 20 2.5 4 6-17v11l5 5" fill="currentColor" opacity=".25" stroke="none"/>${star(7, 9, 2)}${star(29, 7, 2.25)}`,
  'sec-compat': `<path d="M2.5 23c12 2 14-13 24-10 5 1.5 6 7 2.5 9.5-3.1 2.4-7.7-.6-5.9-3.1 1-1.4 2.6-.7 3 .3M8 15c-3.3-2.1-1.9-7.6 2-8.4a5.5 5.5 0 0 1 8.9 2.8c2.5-.9 5 .2 6.2 2.1M8 15c2.2 1.2 5.4.5 5.4-1.8 0-1.4-1.6-2.1-2.6-1.3M13 24c3.5.5 5-1.2 8.5-1.6"/>${star(30, 7, 2.2)}`,
  'sec-trend': `<path d="M18 4c-7 7-9 14 0 21 9-7 7-14 0-21Z"/><path d="M14 25C6 25 3 20 2 16c6-1 11 3 12 9Zm8 0c8 0 11-5 12-9-6-1-11 3-12 9ZM8.5 16a12 12 0 0 1-2-7c2.6.4 4.4 1.4 5.6 2.8m15.4 4.2a12 12 0 0 0 2-7c-2.6.4-4.4 1.4-5.6 2.8" fill="currentColor" fill-opacity=".23"/>`,
}

export function installStarNav(tabs: HTMLButtonElement[]) {
  tabs.forEach((tab, index) => {
    const shape = motifs[tab.dataset.nav ?? '']
    if (!shape) return
    const flip = index % 2 === 1 ? 'translate(64 0) scale(-1 1)' : ''
    tab.insertAdjacentHTML('afterbegin', `
      <svg class="h5-nav-trace" viewBox="0 0 64 58" aria-hidden="true">
        <g transform="${flip}">
          <path pathLength="100" d="m5 37 9-26 24 6 17-12m-17 12 14 19-10 13" fill="none" stroke="currentColor" stroke-width=".8"/>
          <g>${star(5, 37, 2.6)}${star(14, 11, 2.7)}${star(38, 17, 1.75)}${star(55, 5, 3)}${star(52, 36, 3.6)}${star(42, 49, 2.2)}</g>
        </g>
      </svg>
      <svg class="h5-nav-mark" viewBox="0 0 36 30" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`)
    tab.addEventListener('click', () => {
      const nav = tab.closest('nav')!
      if (!nav.classList.contains('is-ready')) return
      nav.querySelector('.is-igniting')?.classList.remove('is-igniting')
      // Restart the short trace even when the user taps the same destination.
      void tab.offsetWidth
      tab.classList.add('is-igniting')
    })
  })
}
