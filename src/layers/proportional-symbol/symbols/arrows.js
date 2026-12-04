import { max } from 'd3-array'
import { getCentroidsGroup } from '../../../core/geo/centroids'

export const DEFAULT_ARROW_SETTINGS = {
    positiveAngle: 0, // degrees clockwise from pointing up, for values above zero
    negativeAngle: 180, // the same, for values below zero
    width: 3, // of the shaft
    headWidth: 9,
    headLength: 7,
    widthStat: undefined, // a statistic which sets the width of each shaft, such as a population
    minWidth: 0.5, // with widthStat, the narrowest shaft
    maxWidth: 12, // with widthStat, the widest shaft, of the largest value
    widthScale: 'sqrt', // or 'linear'
    headElongation: 0.8, // with widthStat, the length of the head as a multiple of its width
    headRatio: 1.6, // with widthStat, how many times as wide as its shaft the head is (plus 2 px)
    angleStat: undefined, // a statistic which turns each arrow from straight down, as the needle of a swingometer
    angleMax: undefined, // the value turned furthest: by default the largest, either side of zero
    sweep: 75, // degrees turned from straight down by angleMax: to the right above zero, to the left below
}

/**
 * The settings of the arrows of a layer: the defaults, `psArrowSettings` (the fixed geometry of the arrows) and what the
 * `rotation` and `width` encodings say (the datasets which turn the arrows and set the width of their shafts).
 * `encoding('rotation', { stat, max, sweep })`, `encoding('width', { stat, scale, min, max, headRatio, headElongation })`.
 */
export function arrowSettingsOf(layer) {
    const settings = { ...DEFAULT_ARROW_SETTINGS, ...layer.psArrowSettings_ }
    const rotation = layer.encodings_?.rotation
    if (rotation?.stat) {
        settings.angleStat = rotation.stat
        if (rotation.max !== undefined) settings.angleMax = rotation.max
        if (rotation.sweep !== undefined) settings.sweep = rotation.sweep
    }
    const width = layer.encodings_?.width
    if (width?.stat) {
        settings.widthStat = width.stat
        if (width.min !== undefined) settings.minWidth = width.min
        if (width.max !== undefined) settings.maxWidth = width.max
        if (width.scale !== undefined) settings.widthScale = width.scale
        if (width.headRatio !== undefined) settings.headRatio = width.headRatio
        if (width.headElongation !== undefined) settings.headElongation = width.headElongation
    }
    return settings
}

const numberIn = (statData, id) => {
    const value = statData?.get(id)?.value
    return value === undefined || value === null || value === '' || value === ':' || Number.isNaN(+value) ? undefined : +value
}

/**
 * How the widthStat statistic sets the width of the shafts, if there is one.
 *
 * @returns {{ statData: object, max: number, width: function(number): number } | undefined}
 */
export function arrowWidthScale(layer, settings) {
    if (!settings.widthStat) return undefined
    const statData = layer.statData(settings.widthStat)
    const values = (statData?.getArray() ?? []).map(Number).filter((v) => Number.isFinite(v) && v > 0)
    if (!values.length) return undefined
    const largest = max(values)
    const share = settings.widthScale === 'linear' ? (v) => v / largest : (v) => Math.sqrt(v / largest)
    const width = (v) => Math.max(settings.minWidth, settings.maxWidth * share(Math.min(largest, Math.max(0, v || 0))))
    return { statData, max: largest, width }
}

/**
 * How the angleStat statistic turns the arrows, if there is one: straight down at zero, towards the right above it and
 * towards the left below.
 *
 * @returns {{ statData: object, max: number, angle: function(number): number } | undefined} angles in degrees clockwise
 *   from pointing up
 */
export function arrowAngleScale(layer, settings) {
    if (!settings.angleStat) return undefined
    const statData = layer.statData(settings.angleStat)
    const values = (statData?.getArray() ?? []).map(Number).filter(Number.isFinite)
    const largest = settings.angleMax || max(values, Math.abs) || 1
    const angle = (v) => 180 - settings.sweep * Math.max(-1, Math.min(1, (v || 0) / largest))
    return { statData, max: largest, angle }
}

/** The proportions of an arrow whose shaft has a width given by data: the head grows with it. */
export function weightedArrow(settings, width, length) {
    const headWidth = width * (settings.headRatio ?? 1.6) + 2
    return { ...settings, width, headWidth, headLength: Math.min(headWidth * (settings.headElongation ?? 0.8), length * 0.5), fixedWidth: true }
}

/**
 * Outline of an arrow starting at (0,0) and pointing up. A head longer than most of the arrow shrinks with it.
 *
 * @param {number} length
 * @param {object} settings
 * @returns {string} an SVG path
 */
export function arrowPath(length, settings) {
    const { width, headWidth, headLength } = settings
    const head = Math.min(headLength, length * 0.6)
    const scale = headLength ? head / headLength : 0
    // a width which stands for data stays as it is, however short the arrow
    const w = (width / 2) * (settings.fixedWidth ? 1 : Math.max(scale, 0.5))
    const hw = (headWidth / 2) * (settings.fixedWidth ? 1 : Math.max(scale, 0.5))
    const neck = -(length - head)
    return `M${-w},0L${-w},${neck}L${-hw},${neck}L0,${-length}L${hw},${neck}L${w},${neck}L${w},0Z`
}

/**
 * Appends an arrow to each symbol anchor: its length shows the amount of the value, its direction the sign.
 *
 * @param {*} map map instance
 * @param {*} sizeData statistical data
 * @param {*} out rendering target (layer or inset map object)
 * @param {*} layer the proportional symbol layer
 * @returns {object} d3 selection of the arrows
 */
export function appendArrowsToMap(map, sizeData, out, layer) {
    const settings = arrowSettingsOf(layer)
    const valueOf = (d) => numberIn(sizeData, d?.properties?.id)
    const widths = arrowWidthScale(layer, settings)
    const angles = arrowAngleScale(layer, settings)
    return getCentroidsGroup(out)
        .selectAll('g.em-centroid')
        .append('path')
        .attr('class', 'em-arrow')
        .attr('d', (d) => {
            const value = valueOf(d)
            const length = value === undefined ? 0 : layer.classifierSize_(value)
            if (!(length > 0)) return null
            if (!widths) return arrowPath(length, settings)
            return arrowPath(length, weightedArrow(settings, widths.width(numberIn(widths.statData, d.properties.id)), length))
        })
        .attr('transform', (d) => {
            if (angles) return `rotate(${angles.angle(numberIn(angles.statData, d?.properties?.id))})`
            return `rotate(${valueOf(d) < 0 ? settings.negativeAngle : settings.positiveAngle})`
        })
}
