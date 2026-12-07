import { scaleLinear } from 'd3-scale'
import { min, max } from 'd3-array'
import * as Choropleth from './map-choropleth'
import { executeForAllInsets, getRegionsSelector, spaceAsThousandSeparator } from '../../core/utils'
import * as ChoroplethLegend from '../../legend/choropleth/legend-choropleth'
import { select } from 'd3-selection'
import { buildSingleLayerMap } from '../../core/stat-map'
import { registerLayerType } from '../../core/layer-registry'
//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/layers/choropleth/ValueByAlphaConfig').ValueByAlphaConfig} ValueByAlphaConfig */
/** @typedef {import('../../types/layers/choropleth/ValueByAlphaMap').ValueByAlphaMap} ValueByAlphaMap */

/**
 * @param {ValueByAlphaConfig} [config]
 * @returns {ValueByAlphaMap}
 */
export const map = function (config) {
    return buildSingleLayerMap('valueByAlpha', config)
}

export const decorateValueByAlphaLayer = function (out, config) {
    Choropleth.decorateChoroplethLayer(out, config)

    out.alphaData_ = null
    out.opacityScale_ = null

    out.opacityScale = function (v) {
        if (!arguments.length) return out.opacityScale_
        out.opacityScale_ = v
        out._opacityScaleAuto_ = false
        return out
    }

    const originalUpdateStatValues = out.updateStatValues
    out.updateStatValues = function () {
        //add extra alpha logic to choropleth-map.js code
        const alpha = out.getEncodingStatData?.('opacity', undefined, 'alpha') || out.statData('alpha')
        if (!alpha || !alpha.isReady()) {
            out.alphaData_ = null
            return out
        }

        out.alphaData_ = alpha
        const values = alpha.getArray().filter((v) => v != null && v !== ':' && !isNaN(+v))

        // the default scale follows the data, so new statistics get a new one; the caller's own scale is kept
        if (!out.opacityScale_ || out._opacityScaleAuto_) {
            out.opacityScale_ = values.length > 0 ? scaleLinear().domain([min(values), max(values)]).range([0.1, 1]) : null
            out._opacityScaleAuto_ = true
        }

        //continue with map-choropleth.js code
        originalUpdateStatValues.call(out)

        return out.updateStyle()
    }

    const originalUpdateStyle = out.updateStyle
    out.updateStyle = function () {
        // the colours first, then the opacity on top of them
        originalUpdateStyle.call(out)
        if (!out.svg_ || !out.opacityScale_) return out

        const stats = out.getEncodingStatData?.('fill', undefined, 'default') || out.statData()
        const alphaData = out.getEncodingStatData?.('opacity', undefined, 'alpha') || out.statData('alpha')
        if (!stats?.isReady() || !alphaData?.isReady()) return out

        // on the main map and on every inset
        const apply = (target) => {
            target.svg().classed('em--alpha', true)
            target
                .svg()
                .selectAll(getRegionsSelector(target))
                .each(function (rg) {
                    const sel = select(this)
                    const statVal = stats.get(rg.properties.id)?.value
                    if (statVal === undefined || statVal === null || statVal === ':') return // no colour to fade

                    const alphaVal = alphaData.get(rg.properties.id)?.value
                    if (alphaVal === 'nd' || alphaVal === ':' || alphaVal == null) {
                        const grey = out.noDataFillStyle_ || 'gray'
                        sel.attr('ecl', 'nd')
                            .attr('force-grey', '1')
                            .style('fill', grey)
                            .attr('fill', grey)
                            .attr('fill___', grey) // so hover-out reverts to grey
                            .style('opacity', 1)
                        return
                    }

                    sel.style('opacity', out.opacityScale_(+alphaVal))
                })
        }
        const map = out.map
        if (map.insetTemplates_) executeForAllInsets(map.insetTemplates_, map.svgId_, apply)
        apply(map)

        return out
    }

    out.getLegendConstructor = function () {
        return ChoroplethLegend.legend
    }

    out.tooltip_.textFunction = function (region, map) {
        const buf = []
        const regionName = region.properties.na || region.properties.name
        const regionId = region.properties.id
        buf.push(`<div class="em-tooltip-bar"><b>${regionName}</b>${regionId ? ` (${regionId})` : ''}</div>`)

        const statData = map.getEncodingStatData?.('fill', undefined, 'default') || map.statData()
        const alphaData = map.alphaData_ || map.getEncodingStatData?.('opacity', undefined, 'alpha') || map.statData('alpha')

        const sv = statData.get(regionId)
        const av = alphaData?.get(regionId)

        const unit = statData.unitText?.() || ''
        const alphaUnit = alphaData?.unitText?.() || ''

        const datasetLabel = statData.label_ ? statData.label_ + ': ' : ''
        const alphaDatasetLabel = alphaData?.label_ ? alphaData?.label_ + ': ' : ''

        if (!sv || (sv.value !== 0 && !sv.value) || sv.value === ':') {
            buf.push(`
        <div class="em-tooltip-text no-data">
            <table class="em-tooltip-table">
                <tbody>
                    <tr><td>${map.noDataText_}</td></tr>
                </tbody>
            </table>
        </div>
    `)
            return buf.join('')
        }

        // Build a single table for both dataset and alpha values
        buf.push(`
    <div class="em-tooltip-text">
        <table class="em-tooltip-table">
            <tbody>
                <tr>
                    <td>${datasetLabel}${spaceAsThousandSeparator(sv.value)} ${unit}</td>
                </tr>
                <tr>
                    <td>${
                        !av || av.value === ':' || av.value == null
                            ? `${alphaDatasetLabel}${map.noDataText_}`
                            : `${alphaDatasetLabel}${spaceAsThousandSeparator(av.value)} ${alphaUnit}`
                    }</td>
                </tr>
            </tbody>
        </table>
    </div>
`)

        return buf.join('')
    }

    return out
}

registerLayerType('alpha', 'base', decorateValueByAlphaLayer)
registerLayerType('valueByAlpha', 'base', decorateValueByAlphaLayer)
