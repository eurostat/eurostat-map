// Takes the reader to a region, e.g. one found with a search box: the map glides there and the region is pointed out,
// on its symbol where the map has symbols (wherever a Dorling cartogram has put it).
import { select } from 'd3-selection'
import { zoomIdentity, zoomTransform } from 'd3-zoom'
import { getRegionsSelector } from './utils'
import { showSymbolRing, hideSymbolRing } from './symbol-ring'

const HIGHLIGHT = 'em-found'

/**
 * @param {object} map
 * @param {string|string[]} ids a region id, or several shown together (e.g. the cells of one region)
 * @param {object} [options]
 * @param {number} [options.duration=1200] milliseconds of the movement
 * @param {number} [options.fill=0.2] share of the map the region should take up, as far as the zoom limits allow
 * @param {boolean} [options.tooltip=false] show the tooltip of the (first) region on arriving, as hovering it would
 * @returns {Promise<boolean>} resolves once there: false if the map has no such region
 */
function showTooltip(map, node) {
    const layer = map.layers_?.[0] || map
    const write = layer.tooltip_?.textFunction || map.tooltip_?.textFunction
    const datum = select(node).datum()
    if (!map._tooltip || !write || !datum) return
    const box = node.getBoundingClientRect()
    const at = { pageX: box.left + box.width / 2 + window.scrollX, pageY: box.top + box.height / 2 + window.scrollY }
    map._tooltip.mouseover(write(datum, layer), at)
}

export function zoomToRegion(map, ids, { duration = 1200, fill = 0.2, tooltip = false } = {}) {
    if (!map.svg_ || !map.__zoomBehavior) return Promise.resolve(false)
    const wanted = new Set([].concat(ids).map(String))
    const matches = (d) => wanted.has(String(d?.properties?.id))
    const zoomGroup = map.svg_.select('#em-zoom-group-' + map.svgId_)

    map.svg_.selectAll('.' + HIGHLIGHT).classed(HIGHLIGHT, false)
    hideSymbolRing()
    const symbols = zoomGroup.selectAll('g.em-centroid').filter((d) => matches(d)).nodes().filter((n) => n.firstElementChild)
    const regions = map.svg_.selectAll(getRegionsSelector(map)).filter((d) => matches(d)).nodes()
    const targets = symbols.length ? symbols : regions
    if (!targets.length) return Promise.resolve(false)

    // the box around the targets, in the coordinates of the zoomed group
    const boxes = targets.map((node) => {
        const box = node.getBBox()
        const [, dx = 0, dy = 0] = /translate\(\s*([^,\s)]+)[,\s]+([^)\s]+)/.exec(node.getAttribute('transform') || '') || []
        return [box.x + +dx, box.y + +dy, box.x + box.width + +dx, box.y + box.height + +dy]
    })
    const [x0, y0, x1, y1] = boxes.reduce(([a, b, c, d], [e, f, g, h]) => [Math.min(a, e), Math.min(b, f), Math.max(c, g), Math.max(d, h)])
    const [low, high] = map.__zoomBehavior.scaleExtent()
    const k = Math.max(low, Math.min(high, fill * Math.min(map.width_ / (x1 - x0 || 1), map.height_ / (y1 - y0 || 1))))
    const centred = zoomIdentity.translate(map.width_ / 2 - (k * (x0 + x1)) / 2, map.height_ / 2 - (k * (y0 + y1)) / 2).scale(k)
    // kept within the limits of panning, as a gesture would be: a map not zoomed in stays where it is
    const view = [
        [0, 0],
        [map.width_, map.height_],
    ]
    const transform = map.__zoomBehavior.constrain()(centred, view, map.__zoomBehavior.translateExtent())

    return new Promise((resolve) => {
        const arrive = () => {
            if (symbols.length) showSymbolRing(symbols[0].firstElementChild)
            // on top of its neighbours, so that its whole outline shows
            else regions.forEach((node) => select(node).classed(HIGHLIGHT, true).raise())
            if (tooltip) showTooltip(map, targets[0])
            resolve(true)
        }
        // nothing to move (e.g. places spread over the whole map): arrive at once
        const now = zoomTransform(map.svg_.node())
        const still = Math.abs(now.k - transform.k) < 1e-6 && Math.hypot(now.x - transform.x, now.y - transform.y) < 0.5
        if (still || !(duration > 0)) {
            map.svg_.call(map.__zoomBehavior.transform, transform)
            arrive()
        } else {
            map.svg_.transition().duration(duration).call(map.__zoomBehavior.transform, transform).on('end', arrive).on('interrupt', () => resolve(false))
        }
    })
}
