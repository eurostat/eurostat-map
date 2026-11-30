// Dots for a dot density map, computed from planar (already projected) polygons: each area gets as many dots as its
// counts allow, one for every so many units, scattered inside it. The results are plain GeoJSON, to be drawn as custom
// geometries with projectionFunction(d3.geoIdentity()).
import { geoPath } from 'd3-geo'

const planar = geoPath()

/** A small seeded generator (mulberry32): the same data give the same dots every time. */
function random(seed) {
    let state = seed >>> 0
    return () => {
        state = (state + 0x6d2b79f5) >>> 0
        let t = state
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const polygonsOf = (geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [])

/** Whether a point is inside a ring: a ray from it crosses the ring an odd number of times. */
function polygonContains(ring, [x, y]) {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i]
        const [xj, yj] = ring[j]
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
    }
    return inside
}

/** Returns a function giving random points inside a feature, each of its parts in proportion to its area. */
function scatter(feature, next) {
    const parts = polygonsOf(feature.geometry).map((rings) => {
        const polygon = { type: 'Polygon', coordinates: rings }
        return { rings, area: Math.abs(planar.area(polygon)), bounds: planar.bounds(polygon) }
    })
    const total = parts.reduce((sum, p) => sum + p.area, 0)
    return () => {
        let at = next() * total
        const part = parts.find((p) => (at -= p.area) <= 0) || parts[0]
        if (!part) return null
        const [[x0, y0], [x1, y1]] = part.bounds
        const [outer, ...holes] = part.rings
        let point = [(x0 + x1) / 2, (y0 + y1) / 2]
        // a thin shape fills little of its box: after many misses the middle will do
        for (let attempt = 0; attempt < 60; attempt++) {
            const candidate = [x0 + next() * (x1 - x0), y0 + next() * (y1 - y0)]
            if (polygonContains(outer, candidate) && !holes.some((hole) => polygonContains(hole, candidate))) return candidate
        }
        return point
    }
}

/**
 * Dot density: dots standing for equal amounts, scattered at random within each area, in one or several categories.
 *
 * Amounts smaller than a dot are carried to the next area (in the order given) rather than rounded away, so that the
 * dots of each category add up to its total. Give the areas in a spatial order, such as by code, so that what is
 * carried over stays near.
 *
 * The dots come as features of type MultiLineString whose lines have no length: a stroke with round caps draws each as
 * a dot, so that thousands of them are a few dozen paths. Each category is split into several features, listed in turn,
 * so that no category is painted wholly over another.
 *
 * @param {object[]} features GeoJSON polygon features in planar coordinates
 * @param {(feature: object) => Object<string, number>} counts the amounts of each category in an area
 * @param {object} options
 * @param {number} options.perDot the amount one dot stands for
 * @param {number} [options.batches=8] features per category
 * @param {number} [options.seed=1] another seed gives another scatter
 * @returns {{features: object[], dots: Object<string, number>}} the features, with properties `id` and `category`,
 * and the number of dots of each category
 */
export function dotDensity(features, counts, { perDot, batches = 8, seed = 1 } = {}) {
    if (!(perDot > 0)) throw new Error('dotDensity: perDot has to be a positive number')
    const next = random(seed)
    const carried = {}
    const points = {}
    for (const feature of features) {
        const amounts = counts(feature) || {}
        let place
        for (const [category, amount] of Object.entries(amounts)) {
            if (!(amount > 0)) continue
            // each category starts part of the way to its first dot, at random
            const sum = (carried[category] ?? next() * perDot) + amount
            const n = Math.floor(sum / perDot)
            carried[category] = sum - n * perDot
            if (!n) continue
            place ||= scatter(feature, next)
            for (let i = 0; i < n; i++) {
                const point = place()
                if (point) (points[category] ||= []).push(point)
            }
        }
    }
    const result = []
    for (let batch = 0; batch < batches; batch++) {
        for (const [category, all] of Object.entries(points)) {
            const lines = []
            for (let i = batch; i < all.length; i += batches) lines.push([all[i], all[i]])
            if (!lines.length) continue
            const id = `${category}-${batch}`
            result.push({ type: 'Feature', id, properties: { id, category }, geometry: { type: 'MultiLineString', coordinates: lines } })
        }
    }
    return { features: result, dots: Object.fromEntries(Object.entries(points).map(([category, all]) => [category, all.length])) }
}
