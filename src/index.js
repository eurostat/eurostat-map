import './css/index.css'
import * as Choropleth from './layers/choropleth/map-choropleth'
import * as ProportionalSymbol from './layers/proportional-symbol/map-proportional-symbols'
import * as Categorical from './layers/map-categorical'
import * as BivariateChoropleth from './layers/choropleth/map-choropleth-bivariate'
import * as TrivariateChoropleth from './layers/choropleth/map-choropleth-trivariate'
import * as FlowMap from './layers/flow/map-flow'
import * as ValueByAlpha from './layers/choropleth/map-value-by-alpha'
import * as Mushroom from './layers/proportional-symbol/mushrooms/map-mushroom.js'

//composition maps
import * as PieCharts from './layers/composition/map-pie'
import * as Sparklines from './layers/map-spark'
import * as Bar from './layers/composition/map-bar.js'
import * as Waffle from './layers/composition/map-waffle.js'
import * as Coxcomb from './layers/composition/map-coxcomb.js'
import * as StripeComposition from './layers/composition/map-stripe.js'

import { DEFAULTLABELS } from './core/decoration/labels'
import { createStatMap } from './core/stat-map'
import { resolveAliases } from './core/aliases'
export { contiguousCartogram, nonContiguousCartogram, cellCartogram, demersCartogram } from './core/cartogram-geometry'
export { shadeClass, shadeColor, shadePalette } from './core/category-shading'
export { dotDensity } from './core/dot-density'

// set default d3 locale
import { formatDefaultLocale } from 'd3-format'
formatDefaultLocale({
    decimal: '.',
    thousands: ' ',
    grouping: [3],
    currency: ['', '€'],
})

// init proj4 with common projections and aliases
import { initProj4 } from './core/geo/proj4.js'
initProj4()

//types
/** @typedef {import('./types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('./types/core/MapConfig').MapConfig} MapConfig */
/** @typedef {import('./types/layers/MapType').MapType} MapType */

/**
 * Creates and returns a eurostat-map instance of the specified type.
 *
 * @param {MapType} type - The map type ('choropleth', 'ch', 'ps', 'flow', etc.)
 * @param {MapConfig} [config] - Optional initial configuration object.
 * @returns {MapInstance}
 *
 * @example
 * eurostatmap.map('choropleth')
 *   .width(800)
 *   .stat({ eurostatDatasetCode: 'demo_r_d3dens', filters: { TIME: '2024' } })
 *   .build()
 */
export const map = function (type, config) {
    try {
        config = resolveAliases(config)
        if (!type) {
            return createStatMap(config || {}, true, undefined)
        }
        //choropleth map
        if (type == 'choropleth' || type == 'ch') return Choropleth.map(config)
        //categorical map
        if (type == 'categorical' || type == 'ct') return Categorical.map(config)
        //proportionnal symbols map
        if (type == 'proportionalSymbol' || type == 'proportionalSymbols' || type == 'ps') return ProportionalSymbol.map(config)
        //bivariate choropleth
        if (type == 'bivariateChoropleth' || type == 'chbi') return BivariateChoropleth.map(config)
        //trivariate choropleth
        if (type == 'trivariateChoropleth' || type == 'ternary' || type == 'chtri') return TrivariateChoropleth.map(config)
        //stripes composition
        if (type == 'stripeComposition' || type == 'scomp' || type == 'stripe') return StripeComposition.map(config)
        //composition (e.g. pie) charts
        if (type == 'pieChart' || type == 'pie' || type == 'composition') return PieCharts.map(config)
        //sparkline maps
        if (type == 'sparkline' || type == 'spark' || type == 'sparklines') return Sparklines.map(config)
        //flow maps
        if (type == 'flow' || type == 'flowmap') return FlowMap.map(config)
        //coxcomb maps
        if (type == 'coxcomb' || type == 'polar') return Coxcomb.map(config)
        //value by alpha maps
        if (type == 'alpha' || type == 'valueByAlpha') return ValueByAlpha.map(config)
        //mushroom (Cheysson )
        if (type == 'mushroom') return Mushroom.map(config)
        //waffle (Cheysson )
        if (type == 'waffle') return Waffle.map(config)
        //bar composition
        if (type == 'bar' || type == 'barComposition') return Bar.map(config)

        //add new map types here
        //if(type == "XX") return mapXX.map(config);

        console.warn(`[eurostat-map] Unknown map type: "${type}". See documentation for supported types.`)
        return createStatMap(config, true, type)
    } catch (e) {
        console.error('Error in eurostat-map.map: ' + e.message)
        console.error(e)
    }
}

/** @typedef {import('./types/utils/FillPatternOptions').FillPatternOptions} FillPatternOptions */

/**
 * Returns a function that defines SVG fill patterns for use in map legends.
 * The returned function accepts (svg, numberOfClasses) as arguments.
 *
 * @param {FillPatternOptions} [opts]
 * @returns {function(svg: any, numberOfClasses: number): void}
 */
export const getFillPatternDefinitionFunction = function (opts) {
    opts = opts || {}
    opts.shape = opts.shape || 'circle'
    const ps = opts.patternSize || 5
    const smin = opts.minSize || 1
    const smax = opts.maxSize || 5.5
    opts.bckColor = opts.bckColor || 'white'
    opts.symbColor = opts.symbColor || 'black'
    return function (svg, numberOfClasses) {
        //clear previous
        svg.selectAll('.em-fill-pattern').remove()
        for (let i = 0; i < numberOfClasses; i++) {
            const si = smin + ((smax - smin) * i) / (numberOfClasses - 1)
            const patt = svg
                .append('pattern')
                .attr('class', 'em-fill-pattern')
                .attr('id', 'pattern_' + i)
                .attr('x', '0')
                .attr('y', '0')
                .attr('width', ps)
                .attr('height', ps)
                .attr('patternUnits', 'userSpaceOnUse')
            patt.append('rect').attr('x', 0).attr('y', 0).attr('width', ps).attr('height', ps).style('stroke', 'none').style('fill', opts.bckColor)
            if (opts.shape == 'square')
                patt.append('rect')
                    .attr('x', 0)
                    .attr('y', 0)
                    .attr('width', si)
                    .attr('height', si)
                    .style('stroke', 'none')
                    .style('fill', opts.symbColor)
            else
                patt.append('circle')
                    .attr('cx', ps * 0.5)
                    .attr('cy', ps * 0.5)
                    .attr('r', si * 0.5)
                    .style('stroke', 'none')
                    .style('fill', opts.symbColor)
        }
    }
}

//support deprecated name
export const getFillPatternDefinitionFun = getFillPatternDefinitionFunction

export const getDefaultLabels = function () {
    return DEFAULTLABELS
}

// the Eurostat palettes, for legends, colour pickers and charts outside a map
export {
    EUROSTAT_SINGLE_HUES,
    EUROSTAT_DIVERGING_SCHEMES,
    isSingleHueName,
    isDivergingName,
    singleHuePalette,
    divergingPalette,
    divergingClassColors,
    divergingInterpolator,
} from './core/color-palettes'
export { projectFromMap, projectToMap } from './core/geo/proj4.js'
export { exportSvgToPNG } from './core/export.js'
export { registerLayerType, isLayerTypeRegistered } from './core/layer-registry.js'

import pkg from '../package.json'

export const version = pkg.version
