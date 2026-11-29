import { getCentroidsGroup } from '../../../core/geo/centroids'

export const DEFAULT_ARROW_SETTINGS = {
    positiveAngle: 0, // degrees clockwise from pointing up, for values above zero
    negativeAngle: 180, // the same, for values below zero
    width: 3, // of the shaft
    headWidth: 9,
    headLength: 7,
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
    const w = (width / 2) * Math.max(scale, 0.5)
    const hw = (headWidth / 2) * Math.max(scale, 0.5)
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
    const settings = { ...DEFAULT_ARROW_SETTINGS, ...layer.psArrowSettings_ }
    const valueOf = (d) => {
        const value = sizeData.get(d?.properties?.id)?.value
        return value === undefined || value === null || value === '' || value === ':' || Number.isNaN(+value) ? undefined : +value
    }
    return getCentroidsGroup(out)
        .selectAll('g.em-centroid')
        .append('path')
        .attr('class', 'em-arrow')
        .attr('d', (d) => {
            const value = valueOf(d)
            const length = value === undefined ? 0 : layer.classifierSize_(value)
            return length > 0 ? arrowPath(length, settings) : null
        })
        .attr('transform', (d) => `rotate(${valueOf(d) < 0 ? settings.negativeAngle : settings.positiveAngle})`)
}
