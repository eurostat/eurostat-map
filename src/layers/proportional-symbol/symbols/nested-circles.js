import { select } from 'd3-selection'
import { statData } from '../../../core/stat-data'
import { getCentroidsGroup } from '../../../core/geo/centroids'

/**
 * Nested circles: one circle per statistic at each region, all with the same area scale, blended by multiplication so
 * that their overlaps have the colours of a Venn diagram. They show which of up to three things a region has (fruit
 * trees, olive groves, vineyards) and how much of each.
 */

export const NESTED_DEFAULTS = {
    colors: ['#00ffff', '#f5d200', '#ff1493'],
    blendMode: 'multiply',
    opacity: 0.85,
}

/**
 * Checks and completes the `nested` setting of psSettings().
 * @param {{stats: string[], colors?: string[], labels?: string[], blendMode?: string, opacity?: number}|false|null} nested
 * @returns {object|null} the setting with its defaults, or null when nested circles are off
 */
export function normaliseNested(nested) {
    if (!nested) return null
    const stats = Array.isArray(nested.stats) ? nested.stats : []
    if (stats.length < 2 || stats.length > 3) {
        throw new Error('psSettings({ nested }) needs two or three statistics: nested.stats = [code, code, code]')
    }
    return {
        ...NESTED_DEFAULTS,
        ...nested,
        stats,
        colors: (nested.colors || NESTED_DEFAULTS.colors).slice(0, stats.length),
    }
}

/** A value as a number, or undefined for missing data (':', empty, text). */
export function nestedValue(value) {
    if (value === undefined || value === null || value === ':' || value === '') return undefined
    const n = Number(value)
    return Number.isFinite(n) ? n : undefined
}

/**
 * Which of the statistics a region has: bit i is set when the i-th one is above zero. 0 means none.
 * @param {(number|undefined)[]} values
 */
export function nestedMask(values) {
    return values.reduce((mask, v, i) => (v > 0 ? mask | (1 << i) : mask), 0)
}

/**
 * The size dataset of a map of nested circles: the largest of a region's values, so that everything which relies on one
 * size per region (draw order, size scale, dorling, regions without data) works as for other proportional symbols.
 * Cached while the datasets stay the same.
 */
export function getNestedSizeData(layer) {
    const nested = layer.psNested_
    const datasets = nested.stats.map((code) => layer.statData(code))
    const key = datasets.map((d) => d?._data_)
    const cached = layer._nestedSizeData_
    if (cached && cached.key.length === key.length && cached.key.every((k, i) => k === key[i])) return cached.data

    const ids = new Set()
    datasets.forEach((d) => Object.keys(d?._data_ || {}).forEach((id) => ids.add(id)))
    const largest = {}
    ids.forEach((id) => {
        const numbers = datasets.map((d) => nestedValue(d?.get(id)?.value)).filter((v) => v !== undefined)
        largest[id] = numbers.length ? Math.max(...numbers) : ':'
    })
    const data = statData({})
    data.setData(largest)
    const first = datasets[0]
    if (first?.unitText) data.unitText = first.unitText
    data.label_ = nested.labels?.join(' / ') || datasets.map((d) => d?.label_).filter(Boolean).join(' / ')
    layer._nestedSizeData_ = { key, data }
    return data
}

/**
 * @description Appends the nested circles to the symbol containers of the map.
 * @param {*} out rendering target (layer or inset map object)
 * @param {*} layer the proportional symbol layer, which holds the size classifier and the settings
 * @return {d3.selection} the circles
 */
export function appendNestedCirclesToMap(out, layer) {
    const nested = layer.psNested_
    const datasets = nested.stats.map((code) => layer.statData(code))
    const containers = getCentroidsGroup(out).selectAll('g.em-centroid')

    containers.each(function (d) {
        const id = d?.properties?.id
        const values = datasets.map((data) => nestedValue(data?.get(id)?.value))
        const container = select(this).attr('data-nested-mask', nestedMask(values))
        const group = container.append('g').attr('class', 'em-nested-circles').style('isolation', 'isolate')
        // the biggest first, so that the smaller ones are not hidden under it when the blend mode is not a multiplication
        values
            .map((value, index) => ({ value, index }))
            .filter((item) => item.value > 0)
            .sort((a, b) => b.value - a.value)
            .forEach(({ value, index }) => {
                group
                    .append('circle')
                    .attr('class', 'em-nested-circle')
                    .attr('data-nested', index)
                    .attr('r', layer.classifierSize_(value))
                    .attr('fill', nested.colors[index])
                    .attr('fill-opacity', nested.opacity)
                    .style('mix-blend-mode', nested.blendMode)
            })
    })
    return containers.selectAll('circle')
}
