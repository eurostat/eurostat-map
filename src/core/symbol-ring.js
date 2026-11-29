// A ring around the symbol under the pointer. Where symbols crowd or overlap, a change of colour or outline is easy
// to miss. The ring is a separate HTML element laid over the page: drawing it inside the SVG would make the browser
// repaint every symbol of the map on each move, which is slow with thousands of them.

import { isMapMoving } from './map-motion.js'

const ID = 'em-symbol-ring'
const MIN_SIZE = 14
// room between the symbol and the ring
const MARGIN = 3

/** @param {Element} element the symbol to point out */
export function showSymbolRing(element) {
    if (isMapMoving()) return
    const box = element.getBoundingClientRect()
    let ring = document.getElementById(ID)
    if (!ring) {
        ring = document.createElement('div')
        ring.id = ID
        ring.className = 'em-symbol-ring'
        ring.setAttribute('aria-hidden', 'true')
        document.body.appendChild(ring)
    }
    const size = Math.max(MIN_SIZE, Math.max(box.width, box.height) + 2 * MARGIN)
    ring.style.width = ring.style.height = size + 'px'
    ring.style.left = box.left + box.width / 2 - size / 2 + window.scrollX + 'px'
    ring.style.top = box.top + box.height / 2 - size / 2 + window.scrollY + 'px'
    ring.style.display = 'block'
    // zooming or scrolling moves the symbol from under the ring
    window.addEventListener('wheel', hideSymbolRing, { once: true, passive: true })
    window.addEventListener('mousedown', hideSymbolRing, { once: true })
}

export function hideSymbolRing() {
    const ring = document.getElementById(ID)
    if (ring) ring.style.display = 'none'
}
