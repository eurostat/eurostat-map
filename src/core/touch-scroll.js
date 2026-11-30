// Touch in the compact layout. One finger scrolls the page up and down, everywhere on the map, zoomed in or not, so
// that a map never traps the page. A finger starting sideways moves a zoomed map; two fingers pinch and move it.
//
// The `touch-action: pan-y` style lets the browser scroll vertically; but d3-zoom cancels every touch movement it
// follows, and a cancelled movement does not scroll. So each one-finger gesture is classified when it starts to move:
// a vertical one is left to the page, a sideways one is given to the map.
import { zoomTransform } from 'd3-zoom'

// pixels a finger moves before the gesture is classified
const DECIDE = 6

const isHome = (node) => zoomTransform(node).k === 1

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
        if (event.touches.length > 1 || !gesture) return move.call(this, event, ...args)
        if (!gesture.mode) {
            const dx = event.touches[0].clientX - gesture.x
            const dy = event.touches[0].clientY - gesture.y
            if (Math.hypot(dx, dy) >= DECIDE) gesture.mode = Math.abs(dy) > Math.abs(dx) ? 'page' : 'map'
        }
        if (gesture.mode === 'map') return move.call(this, event, ...args)
        // the page scrolls. A map which is not zoomed in cannot move anyway: d3 still follows the finger, so that a
        // swipe is not later taken for a tap. A zoomed one stays where it is.
        if (!isHome(this)) return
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
    svg.style('touch-action', 'pan-y')
}
