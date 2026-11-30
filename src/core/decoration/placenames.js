import { csv } from 'd3-fetch'
import { projectToMap } from '../geo/proj4'

/** Radius of a place's dot and where its name starts from it, in screen pixels. */
export const MARKER_OFFSET = { r: 2.2, dx: 4, dy: -3 }

// resolved when used: nothing may touch `window` while the module loads (the package is importable in Node)
const defaultPlacenamesURL = () =>
    window.location.hostname.includes('ec.europa.eu')
        ? 'https://ec.europa.eu/eurostat/cache/GISCO/pub/euronym/v3/UTF_LATIN/50/EUR.csv'
        : 'https://raw.githubusercontent.com/eurostat/euronym/main/pub/v3/UTF_LATIN/50/EUR.csv'

const listeners = new Map() // svg id -> its zoom listener

// Load once and store all labels
export async function loadPlacenames(out, url = defaultPlacenamesURL()) {
    const raw = await csv(url)
    let filtered = raw
    if (out.placenamesFilter_) filtered = out.placenamesFilter_(raw)
    out._placenameLabels = filtered
    return filtered
}

export async function addPlacenameLabels(out) {
    if (!out._placenameLabels) {
        await loadPlacenames(out, out.placenamesSource_)
    }

    // Initial append
    appendPlacenameLabels(out)

    // Update on zoom/pan: one listener for each map's svg, however often it is built again
    const event = 'estatmap:zoomend-' + out.svgId_
    window.removeEventListener(event, listeners.get(out.svgId_))
    const listener = (e) => updatePlacenameLabels(e.detail, e.detail.__lastTransform)
    listeners.set(out.svgId_, listener)
    window.addEventListener(event, listener)
}

/**
 * Append filtered placenames to SVG and scale immediately based on zoom.
 */
export function appendPlacenameLabels(out) {
    const svg = out.svg_
    const zoomFactor = out.__lastTransform?.k || 1 // current zoom scale

    const filtered = getFilteredPlacenames(out)

    // Remove old
    svg.select('#em-placenames').remove()

    // Append group
    const group = svg
        .select('#em-zoom-group-' + out.svgId_)
        .append('g')
        .attr('id', 'em-placenames')
        .attr('class', 'em-placenames')
        .attr('pointer-events', 'none')

    // Join texts
    const texts = group
        .selectAll('text')
        .data(filtered)
        .join('text')
        .attr('x', (d) => d.screenX)
        .attr('y', (d) => d.screenY)
        .text((d) => d.name)
        .attr('class', 'em-placename')
        // Font-size scaled immediately based on zoom
        .attr('data-fs', (d) => (out.placenamesFontSize_ || 13) * d.sizeFactor) // base size, used by the live counter-scaling in zoom.js
        .attr('font-size', (d) => `${((out.placenamesFontSize_ || 13) * d.sizeFactor) / zoomFactor}px`)
        .attr('font-weight', (d) => (d.sizeFactor > 1 ? 'bold' : 'normal'))
        .attr('dy', '-0.35em')

    // Halo for readability, scaled with zoom
    const baseStrokeWidth = 3
    texts
        .clone(true)
        .lower()
        .attr('class', 'em-placename-halo')
        .attr('data-sw', baseStrokeWidth) // base width, used by scaleStrokeWidths in zoom.js
        // as wide on screen at every zoom: the variable is the zoom factor, or 1 while strokes are kept by the browser
        .style('stroke-width', `calc(${baseStrokeWidth}px / var(--em-zoom-k, 1))`)

    if (out.placenamesMarker_) {
        // a dot on each place, its name to the top right
        group.selectAll('text').attr('dx', MARKER_OFFSET.dx / zoomFactor).attr('dy', MARKER_OFFSET.dy / zoomFactor)
        group
            .selectAll('circle')
            .data(filtered)
            .join('circle')
            .attr('class', 'em-placename-marker')
            .attr('cx', (d) => d.screenX)
            .attr('cy', (d) => d.screenY)
            .attr('r', MARKER_OFFSET.r / zoomFactor)
    }

    out.placenameGroup_ = group
}

const getFilteredPlacenames = function (out) {
    if (!out._placenameLabels) return []

    const projection = out._projection
    const width = out.width_
    const height = out.height_
    const resolution = out.position_.z
    const padding = 30
    const maxLabels = 500

    const t = out.__lastTransform || { k: 1, x: 0, y: 0 }

    // --- visible viewport in BASE SVG COORDS ---
    const x0 = t.invertX(0) - padding
    const y0 = t.invertY(0) - padding
    const x1 = t.invertX(width) + padding
    const y1 = t.invertY(height) + padding

    const filtered = []
    // a projection of the page's own, from longitude and latitude to the map: for geometries it projected itself
    const own = out.placenamesProjection_
    if (t.k < (out.placenamesMinZoom_ || 0)) return filtered
    // the most prominent places first: they are the ones kept where there is not room for all
    const labels = own ? [...out._placenameLabels].sort((a, b) => b.rs - a.rs) : out._placenameLabels
    const taken = own ? labelsAlready(out, t) : []

    for (const d of labels) {
        const rs = +d.rs
        const r1 = +d.r1
        if (!rs || (!own && resolution > rs)) continue

        const lon = +d.lon
        const lat = +d.lat

        // 4326 → map CRS → base SVG
        const [sx, sy] = own ? own([lon, lat]) : projection(projectToMap(out, lon, lat))

        // viewport test in BASE coords
        if (sx < x0 || sx > x1 || sy < y0 || sy > y1) continue

        let here = resolution
        if (own) {
            // metres to a pixel at this place, from the length on the map of a hundredth of a degree northwards
            const [nx, ny] = own([lon, lat + 0.01])
            here = 1111 / (Math.hypot(nx - sx, ny - sy) * t.k)
            if (!(here <= rs)) continue
            // the room the name takes, left out where another is already
            const size = (out.placenamesFontSize_ || 13) / t.k
            const box = [sx, sy - 1.35 * size, sx + 0.55 * size * d.name.length, sy]
            if (taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue
            taken.push(box)
        }

        filtered.push({
            ...d,
            screenX: sx, // unchanged
            screenY: sy, // unchanged
            sizeFactor: here > r1 ? 1 : 1.1,
        })

        if (filtered.length >= maxLabels) break
    }

    return filtered
}

/** The boxes, in map coordinates, of the names the map already shows (its labels). */
function labelsAlready(out, t) {
    const zoomGroup = out.svg_?.node()?.querySelector('#em-zoom-group-' + out.svgId_)
    const frame = zoomGroup?.getScreenCTM?.()?.inverse()
    if (!frame) return []
    return Array.from(zoomGroup.querySelectorAll('#em-labels .em-geographic-label'))
        .filter((label) => label.style.visibility !== 'hidden')
        .map((label) => {
            const r = label.getBoundingClientRect()
            const from = new DOMPoint(r.left, r.top).matrixTransform(frame)
            const to = new DOMPoint(r.right, r.bottom).matrixTransform(frame)
            return [from.x, from.y, to.x, to.y]
        })
}

/**
 * Recompute label positions & size on zoom/pan
 */
export function updatePlacenameLabels(out, transform, maxLabels = 2000, padding = 10) {
    if (!out._placenameLabels || !out._projection) return
    appendPlacenameLabels(out, maxLabels, padding)
}
