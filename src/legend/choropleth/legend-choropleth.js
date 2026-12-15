//legend-choropleth.js
import { select } from 'd3-selection'
import * as Legend from '../legend'
import { appendPatternFillLegend } from '../legend-pattern-fill'
import { appendExtraItems } from '../legend-extra-items'
import { createHistogramLegend } from './legend-histogram'
import { createContinuousLegend } from '../legend-continuous'
import { drawDiscreteLegend, buildDiscreteLabelFormatter, resolveDecimals } from '../legend-discrete'
import { createAlphaLegend } from './legend-value-by-alpha'
import { EDGE, legendsBelowMap } from '../../core/legend-below'
//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/legend/choropleth/ChoroplethLegendConfig').ChoroplethLegendConfig} ChoroplethLegendConfig */

/**
 * A legend for choropleth maps
 *
 * @param {MapInstance} map
 * @param {ChoroplethLegendConfig} [config]
 */
export const legend = function (map, config = {}) {
    //build generic legend object (inherit)
    const out = Legend.legend(map)

    out.labelType = 'thresholds' // thresholds || ranges
    //the separation line length
    out.sepLineLength = out.sepLineLength ?? out.shapeWidth
    //tick line length in pixels
    out.tickLength = 4
    //the number of decimal for the legend labels
    out.decimals = undefined
    //the distance between the legend box elements to the corresponding text label
    out.labelOffsets = { x: 3, y: 0 }

    // manually define labels
    out.labels = null
    // the colours of a second map compared with this one, such as by swipeCompare: a second set of swatches
    out.compareColors = undefined

    // value-by-alpha maps: the legend of the opacity. false to leave it out, or { title, values, labels, width, color }
    out.alphaLegend = undefined

    // Histogram config as nested object
    out.histogram = null

    //diverging line
    out.pointOfDivergenceLabel = undefined
    out.pointOfDivergence = undefined
    out.divergenceValue = undefined // the value the classes diverge from: the legend finds the limit, or the middle class
    out.pointOfDivergencePadding = 7
    out.divergingLineLength = undefined
    out.divergingArrowLength = undefined
    out.showDivergingLine = true // set to false to hide the horizontal line/tick and show only the arrows (when there are 2 labels)
    out.divergingLinePadding = 15 // extra gap after the longest legend label, when divergingLineLength isn't explicitly set
    out.pointOfDivergenceLabelsAtExtremes = false // position the 2 labels near the top/bottom of the scale instead of near the divergence point
    out.pointOfDivergenceLabelsStacked = false // position the 2 labels above/below their arrowhead instead of beside it

    //continuous legend
    out.lowLabel = 'Low' //'Low'
    out.highLabel = 'High' //'High'
    out.ticks = 0 // Number of tick marks on continuous color legend (set to 0 to disable and just show low/high labels)
    out.tickValues = undefined // Custom tick values for continuous legend (if empty, will use linear interpolation based on domain)
    out.tickLabels = undefined // Custom tick labels for continuous legend (if empty, will use tickValues)
    out.orientation = 'vertical' // or 'vertical'
    out.highlightTolerance = 10 // tolerance in pixels for highlighting nearby symbols in continuous legends

    //override attribute values with config values
    for (let key in config) {
        if (key === 'histogram' && typeof config[key] === 'object') {
            out.histogram = {
                orientation: 'horizontal',
                showCounts: false,
                showPercentages: false,
                labelRotation: 0,
                ...config.histogram,
            }
        } else {
            out[key] = config[key]
        }
    }

    // What the caller set, which the compact layout must not override. It is kept apart from out.orientation / out.width
    // because the compact layout overwrites those, and it follows every later map.legend(config).
    let configuredOrientation = out.orientation
    let configuredWidth = out.width

    //@override
    out.update = function () {
        out.orientation = configuredOrientation
        out.width = configuredWidth
        out.updateConfig() // applies the current legend config over them
        configuredOrientation = out.orientation
        configuredWidth = out.width
        const isSet = (key) => config[key] != null || out.layer.legend_?.[key] != null
        // Under the map (compact layout) a legend runs along it, as wide as the map allows; elsewhere it is as configured
        const below = legendsBelowMap(out.map) && !out.histogram
        if (below && !isSet('orientation')) out.orientation = 'horizontal'
        if (below && !isSet('width')) out.width = Math.max(120, Math.min(out.map.width() - 2 * (EDGE + out.boxPadding) - 24, 480))
        out.updateContainer()

        if (out.lgg.node()) {
            const map = out.layer

            // Draw legend background box and title if provided
            out.makeBackgroundBox()
            if (out.title) out.addTitle()
            if (out.subtitle) out.addSubtitle()

            //exit early if no classifier
            if (!map.classToFillStyle()) return

            //exit early if stat data not yet available
            if (!out.getColorStats(out)?.getArray()?.length) return

            //set default point of divergence if applicable (rounded so it lines up with an actual class index in discrete legends)
            if (out.pointOfDivergenceLabel && !out.pointOfDivergence && out.divergenceValue === undefined) out.pointOfDivergence = Math.round(out.getNumberOfClasses(out) / 2)

            // initial x and y positions for the internal legend elements
            const baseY = out.getBaseY()
            const baseX = out.getBaseX()

            if (out.histogram) {
                createHistogramLegend(out, baseX, baseY)
            } else if (map.colorSchemeType_ === 'continuous') {
                createContinuousLegend(out, baseX, baseY)
            } else {
                drawDiscreteLegend(out, baseX, baseY)
            }

            // Draw opacity legend if value-by-alpha is active
            if (map.opacityScale_) {
                const colours = out.lgg.node().getBBox()
                createAlphaLegend(out, baseX, colours.y + colours.height + 10) // below the colour legend
            }

            // Append pattern fill legend items BELOW the main legend
            if (out.map.patternFill_) {
                const legendHeight = out.lgg.node().getBBox().height
                const patternContainer = out.lgg
                    .append('g')
                    .attr('class', 'pattern-fill-legend')
                    .attr('transform', `translate(${out.getBaseX()}, ${legendHeight + out.boxPadding + 5})`)
                appendPatternFillLegend(out, patternContainer)
            }

            // Custom items (extraItems) BELOW everything else: a title and one row per item
            if (out.extraItems?.length) appendExtraItems(out)

            // Set legend box dimensions
            out.setBoxDimension()
        }
    }

    //deprecated
    out.labelDecNb = (v) => (console.warn('labelDecNb is now DEPRECATED. Please use decimals instead.'), out)

    return out
}

export function getThresholds(out) {
    const layer = out.layer
    const classifier = out.getColorClassifier(out)
    // layer.thresholds_ is a choropleth-only field (undefined for other map/layer types e.g.
    // proportional symbols) - fall back to deriving thresholds from the classifier itself, via
    // the already map-type-generic getColorClassifier/getNumberOfClasses.
    if (layer.thresholds_?.length > 1) return layer.thresholds_
    if (!classifier) return []
    return Array.from({ length: out.getNumberOfClasses(out) })
        .map((_, index) => classifier.invertExtent(index)[out.ascending ? 0 : 1])
        .slice(1) // Remove the first entry and return the rest as an array
}

export function getChoroplethLabelFormatter(out) {
    const stat = out.getColorStats(out)

    // If stat data isn't ready yet, return a no-op formatter — legend will re-render when data arrives
    if (!stat?.getArray?.()?.length) return () => ''

    const decimals = resolveDecimals(out, stat)
    out._resolvedDecimals = decimals

    return buildDiscreteLabelFormatter(out, () => getThresholds(out), stat, out.labelType, out.labelFormatter)
}

/**
 * Threshold ticks + dataset min/max at the ends.
 * Example: thresholds [10, 20, 30], data in [3, 42]
 *  -> [3, 10, 20, 30, 42]  (or reversed if !ascending)
 */
export function getThresholdTicksWithExtents(out) {
    const thresholds = getThresholds(out)
    const statData = out.getColorStats(out)
    const maxVal = statData.getMax()
    const minVal = statData.getMin()

    if (!maxVal && !minVal) return thresholds

    // Build [min, ...thresholds, max] and dedupe
    const vals = [minVal, ...thresholds, maxVal]
    const uniq = Array.from(new Set(vals)) // preserve order, avoid dupes

    // Sort according to legend direction
    uniq.sort((a, b) => (out.ascending ? a - b : b - a))

    return uniq
}
