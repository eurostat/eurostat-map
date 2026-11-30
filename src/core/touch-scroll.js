// Touch in the compact layout. On the first view, one finger scrolls the page up and down, so that a map does not trap
// the page. Once the reader has zoomed in, one finger moves the map in any direction (the page is scrolled from around
// the map, or after returning to the first view). Two fingers pinch and move it.
//
// The `touch-action: pan-y` style lets the browser scroll vertically; but d3-zoom cancels every touch movement it
// follows, and a cancelled movement does not scroll. So on the first view each one-finger gesture is classified when it
// starts to move: a vertical one is left to the page. A zoomed map has `touch-action: none`.
import { zoomTransform } from 'd3-zoom'

// pixels a finger moves before the gesture is classified
const DECIDE = 6

const isHome = (node) => zoomTransform(node).k === 1

/**
 * Lets the page scroll under a finger on the first view only. The browser reads the style when a touch begins, so it is
 * set whenever the view changes.
 *
 * @param {object} svg d3 selection of the map's svg
 * @param {{k: number}} transform the zoom transform now
 */
export function updateTouchAction(svg, transform) {
    // the legends and titles around the map let the page scroll at every zoom. The map itself, once zoomed, does not
    // (a browser which ignores this on part of an svg is held by d3-zoom cancelling the movements it follows)
    svg.style('touch-action', 'pan-y')
    svg.select('.em-drawing-group').style('touch-action', transform.k === 1 ? null : 'none')
}

/** @param {object} svg d3 selection of the map's svg, with its zoom behaviour already applied */
export function scrollWithOneFinger(svg) {
    const start = svg.on('touchstart.zoom')
    const move = svg.on('touchmove.zoom')
    const cancel = svg.on('touchcancel.zoom')
    if (!move) return
    let gesture = null // { x, y, mode: undefined | 'page' | 'map' }

    svg.on('touchstart.zoom', function (event, ...args) {
        if (event.touches.length === 1) gesture = { x: event.touches[0].clientX, y: event.touches[0].clientY }
        else if (gesture) gesture.mode = 'map'
        return start?.call(this, event, ...args)
    })
    svg.on('touchmove.zoom', function (event, ...args) {
        // two fingers, or a zoomed map: the map's gesture
        if (event.touches.length > 1 || !gesture || !isHome(this)) return move.call(this, event, ...args)
        if (!gesture.mode) {
            const dx = event.touches[0].clientX - gesture.x
            const dy = event.touches[0].clientY - gesture.y
            if (Math.hypot(dx, dy) >= DECIDE) gesture.mode = Math.abs(dy) > Math.abs(dx) ? 'page' : 'map'
        }
        if (gesture.mode === 'map') return move.call(this, event, ...args)
        // the page scrolls. The map cannot move on its first view anyway: d3 still follows the finger, so that a swipe
        // is not later taken for a tap
        Object.defineProperty(event, 'preventDefault', { value: () => {}, configurable: true })
        return move.call(this, event, ...args)
    })
    svg.on('touchcancel.zoom', function (event, ...args) {
        // the browser took the touch over to scroll: two quick swipes are not a double tap
        if (this.__zooming) this.__zooming.taps = 0
        gesture = null
        return cancel?.call(this, event, ...args)
    })
    svg.on('touchend.scrollcheck', (event) => {
        if (!event.touches.length) gesture = null
    })
    updateTouchAction(svg, zoomTransform(svg.node()))
}
