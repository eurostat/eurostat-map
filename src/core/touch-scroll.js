// The compact layout lets one finger scroll the page over a map which is not zoomed in. The `touch-action` style
// alone does not do that: d3-zoom cancels every touch movement it follows, and a cancelled movement does not scroll.
import { zoomTransform } from 'd3-zoom'

const isHome = (node) => zoomTransform(node).k === 1

/** @param {object} svg d3 selection of the map's svg, with its zoom behaviour already applied */
export function scrollWithOneFinger(svg) {
    const move = svg.on('touchmove.zoom')
    const cancel = svg.on('touchcancel.zoom')
    if (!move) return
    svg.on('touchmove.zoom', function (event, ...args) {
        // d3 still follows the finger, so that a swipe is not later taken for a tap, but may not stop the page
        if (event.touches.length === 1 && isHome(this)) Object.defineProperty(event, 'preventDefault', { value: () => {}, configurable: true })
        return move.call(this, event, ...args)
    })
    svg.on('touchcancel.zoom', function (event, ...args) {
        // the browser took the touch over to scroll: two quick swipes are not a double tap
        if (this.__zooming) this.__zooming.taps = 0
        return cancel?.call(this, event, ...args)
    })
    followZoom(svg)
}

/** Once zoomed in, a finger pans the map in every direction; before, it scrolls the page. */
export function followZoom(svg) {
    svg.style('touch-action', isHome(svg.node()) ? 'pan-y' : 'none')
}
