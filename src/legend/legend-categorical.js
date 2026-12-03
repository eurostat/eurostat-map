import { select } from 'd3-selection'
import * as Legend from './legend'
import { executeForAllInsets, getLegendRegionsSelector } from '../core/utils'
import { appendPatternFillLegend } from './legend-pattern-fill'
import { highlightRegions, unhighlightRegions } from './legend'
import { appendLegendSwatchRows, swatchStackStart, legibleSwatchHeight } from './legend-swatch'
import { appendShadingLegend } from './legend-category-shading'
//types
/** @typedef {import('../types/core/MapInstance').MapInstance} MapInstance */

/**
 * A legend for categorical maps
 *
 * @param {*} map
 */
export const legend = function (map, config) {
    //build generic legend object for the map
    const out = Legend.legend(map)
    // allow the user to define the order of the legend elements manually as an array
    out.order = undefined

    //override attribute values with config values
    if (config) for (let key in config) out[key] = config[key]

    //@override
    out.update = function () {
        out.updateConfig()
        out.updateContainer()

        if (out.lgg.node() && out.map.classifier_) {
            // Draw legend background box and title if provided
            out.makeBackgroundBox()
            if (out.title) out.addTitle()
            if (out.subtitle) out.addSubtitle()

            const baseY = out.getBaseY()
            const baseX = out.getBaseX()

            out._categoricalContainer = out.lgg.append('g').attr('class', 'em-legend-categorical').attr('transform', `translate(${baseX}, ${baseY})`)
            createCategoricalLegend(out)

            // Append pattern fill legend items BELOW the main legend
            if (out.map.patternFill_) {
                const legendHeight = out.lgg.node().getBBox().height
                const patternContainer = out.lgg
                    .append('g')
                    .attr('class', 'pattern-fill-legend')
                    .attr('transform', `translate(${baseX}, ${legendHeight + 15})`)
                appendPatternFillLegend(out, patternContainer)
            }

            // Optionally add no-data
            if (out.noData) {
                // close under the classes: a lesser item should not stand apart from the legend it belongs to
                const legendHeight = out.lgg.node().getBBox().height
                const x = baseX
                const container = out.lgg
                    .append('g')
                    .attr('class', 'em-no-data-legend')
                    .attr('transform', `translate(${x},${legendHeight + 2})`)
                out.appendNoDataLegend(container, out.noDataText, highlightRegions, unhighlightRegions)
            }

            //set legend box dimensions
            out.setBoxDimension()
        }
    }

    function createCategoricalLegend(out) {
        const container = out._categoricalContainer
        const map = out.map

        //get category codes
        const domain = map.classToFillStyle() ? Object.keys(map.classToFillStyle()) : map.classifier_.domain()
        const ecls = out.order ? out.order : domain

        const shading = out.layer?.categoryShading_ || map.categoryShading_
        if (shading) {
            // the legend title is already drawn above
            const categories = ecls.map((key) => ({ key, color: map.classToFillStyle_[key], label: map.classToText()?.[key] ?? key }))
            appendShadingLegend(out, container, { categories, settings: shading })
            return
        }

        //draw legend elements for classes: rectangle + label
        const items = ecls.map((ecl_) => {
            const ecl = map.classifier_(ecl_)
            return {
                color: map.classToFillStyle_[ecl_],
                label: map.classToText() ? map.classToText()[ecl_] : ecl_,
                onEnter: () => {
                    highlightRegions(out.map, ecl)
                    if (out.map.insetTemplates_) {
                        executeForAllInsets(out.map.insetTemplates_, out.svgId_, highlightRegions, ecl)
                    }
                },
                onLeave: () => {
                    unhighlightRegions(out.map, ecl)
                    if (out.map.insetTemplates_) {
                        executeForAllInsets(out.map.insetTemplates_, out.svgId_, unhighlightRegions, ecl)
                    }
                },
            }
        })
        appendLegendSwatchRows(container, items, {
            shapeWidth: out.shapeWidth,
            shapeHeight: legibleSwatchHeight(out.shapeHeight + out.shapePadding, out.labelFontSize) - out.shapePadding,
            startY: swatchStackStart({ titlePadding: out.titlePadding }),
            gap: out.shapePadding,
            labelX: out.shapeWidth + out.labelOffsets.x,
            labelDy: '0.35em',
        })
    }

    return out
}
