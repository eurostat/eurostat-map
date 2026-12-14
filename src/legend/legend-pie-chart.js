import { legibleSwatchHeight, titleClearance } from './legend-swatch'
import { select } from 'd3-selection'
import * as Legend from './legend'
import { executeForAllInsets, roundToNiceNumber } from '../core/utils'
import { drawCircleSizeLegend } from './legend-circle-size'
import { appendPatternFillLegend } from './legend-pattern-fill'

/**
 * A legend for proportional symbol map
 *
 * @param {*} map
 */
export const legend = function (map, config) {
    //build generic legend object for the map
    const out = Legend.legend(map)

    //size legend config (legend illustrating the values of different pie sizes)
    out.sizeLegend = {
        title: null,
        titlePadding: 14, //padding between title and body
        values: null,
        labelFormatter: undefined, // user-defined format function
        noData: false, // show no data legend item
        noDataText: 'No data', //no data text label
    }

    //colour legend config (legend illustrating the values of different pie colours)
    out.colorLegend = {
        title: null,
        titlePadding: 10, //padding between title and body
        order: undefined, // category codes to list, in this order (default: all)
        marginTop: 33, // margin top (distance between color and size legend)
        labelOffsets: { x: 5, y: 5 }, //the distance between the legend box elements to the corresponding text label
        shapeWidth: 25, //the width of the legend box elements
        shapeHeight: 20, //the height of the legend box elements
        shapePadding: 1, //the distance between consecutive legend box elements
        noData: true, //show no data
        noDataText: undefined, // default: the legend's noDataText
    }

    out._sizeLegendHeight = 0

    //override attribute values with config values
    if (config)
        for (let key in config) {
            if (key == 'colorLegend' || key == 'sizeLegend') {
                if (config[key] === false) {
                    out[key] = false
                    continue
                }
                for (let p in out[key]) {
                    //override each property in size and color legend configs
                    if (config[key][p] !== undefined) {
                        out[key][p] = config[key][p]
                    }
                }
            } else {
                out[key] = config[key]
            }
        }

    //@override
    out.update = function () {
        out.updateConfig()
        out.updateContainer()

        const map = out.map
        const layer = out.layer
        const lgg = out.lgg

        //remove previous content
        lgg.selectAll('*').remove()

        //draw legend background box
        out.makeBackgroundBox()

        //titles
        if (out.title) out.addTitle()
        if (out.subtitle) out.addSubtitle()

        // initial x and y positions for the internal legend elements
        const baseY = out.getBaseY()
        const baseX = out.getBaseX()

        // headings the author left unset (null or '' leave one out)
        const given = layer.legend_ || {}
        const channel = Object.values(map.statChannels_ || {}).find((c) => c.categoryCodes?.length)
        const dataset = map.statData(layer.statCodes_?.[0])
        if (out.sizeLegend && given.sizeLegend?.title === undefined) {
            const unit = dataset?.unitText?.() || channel?.unitText
            out.sizeLegend.title = unit ? `Total (${unit})` : 'Total'
        }
        if (out.colorLegend && given.colorLegend?.title === undefined) {
            out.colorLegend.title = dataset?.metadata?.dimensionNames?.[channel?.categoryParameter] || null
        }

        out._sizeDataValues = (layer.statCodes_ || []).flatMap((code) => map.statData(code)?.getArray?.() || [])

        // Reset stale references so layout is based only on legends drawn in this update.
        out._sizeLegendContainer = null

        // legend for sizes
        if (layer.classifierSize_ && out.sizeLegend) {
            //circle size legend
            out._sizeLegendContainer = lgg.append('g').attr('class', 'em-pie-size-legend').attr('transform', `translate(${baseX}, ${baseY})`)
            drawCircleSizeLegend(
                out,
                out._sizeLegendContainer,
                out.sizeLegend.values || readableValues(layer.classifierSize_),
                layer.classifierSize_,
                out.sizeLegend.title,
                out.sizeLegend.titlePadding
            )
        }

        // legend for ps color values
        if (out.colorLegend) buildColorLegend(out, baseX, baseY)

        if (map.patternFill_) {
            const legendHeight = out.lgg.node().getBBox().height
            const patternContainer = out.lgg
                .append('g')
                .attr('class', 'pattern-fill-legend')
                .attr('transform', `translate(${baseX}, ${legendHeight + 15})`)
            appendPatternFillLegend(out, patternContainer)
        }

        //set legend box dimensions
        out.setBoxDimension()
    }

    // the largest pie and a smaller one that can still be seen, with room between their labels
    function readableValues(scale) {
        const [low, high] = scale.domain()
        const smallest = 7 // radius in pixels
        if (!scale.invert || scale(low) >= smallest || scale(high) <= smallest * 1.5) return null
        const value = roundToNiceNumber(scale.invert(Math.max(smallest, scale(high) * 0.5)), low, high)
        return [high, value]
    }

    /**
     * Builds a legend illustrating the statistical values of the pie charts' different colours
     *
     */
    function buildColorLegend(out, baseX, baseY) {
        const layer = out.layer
        const config = out.colorLegend
        if (!config) return
        config.shapeHeight = legibleSwatchHeight(config.shapeHeight, out.labelFontSize)
        //container
        out._colorLegendContainer = out.lgg.append('g').attr('class', 'em-pie-color-legend')

        //container position
        if (out._sizeLegendContainer) {
            // position it below size legend
            const sizeLegendHeight = out._sizeLegendContainer.node().getBBox().height
            out._colorLegendContainer.attr('transform', `translate(${baseX},${sizeLegendHeight + out.colorLegend.marginTop})`)
        } else {
            out._colorLegendContainer.attr('transform', `translate(${baseX},${baseY})`)
        }

        //draw title
        if (config.title) {
            out._colorLegendContainer
                .append('text')
                .attr('id', 'em-color-legend-title')
                .attr('class', 'em-color-legend-title')
                .attr('x', 0)
                .attr('y', out.titleFontSize)
                .text(config.title)
        }

        //draw legend elements for classes: rectangle + label
        let i = 0
        const scs = layer.catColors()
        const labels = layer.catLabels()
        for (const code of config.order || Object.keys(scs)) {
            //the vertical position of the legend element
            const titleSpace = config.title
                ? out.titleFontSize + titleClearance(out.colorLegend.titlePadding, out.titleFontSize)
                : out.colorLegend.titlePadding
            const y = titleSpace + i * (config.shapeHeight + config.shapePadding)
            // one group per class: its swatch and its label
            const item = out._colorLegendContainer.append('g').attr('class', 'em-legend-item')
            //rectangle
            item.append('rect')
                .attr('class', 'em-legend-rect')
                .attr('x', 0)
                .attr('y', y)
                .attr('width', config.shapeWidth)
                .attr('height', config.shapeHeight)
                .style('fill', scs[code])

                .on('mouseover', function () {
                    highlightSlices(out.map, code)
                    if (out.map.insetTemplates_) {
                        executeForAllInsets(out.map.insetTemplates_, out.map.svgId_, highlightSlices, code)
                    }
                })
                .on('mouseout', function () {
                    unhighlightSlices(out.map)
                    if (out.map.insetTemplates_) {
                        executeForAllInsets(out.map.insetTemplates_, out.map.svgId_, unhighlightSlices, code)
                    }
                })

            //label
            item.append('text')
                .attr('class', 'em-legend-label')
                .attr('x', config.shapeWidth + config.labelOffsets.x)
                .attr('y', y + config.shapeHeight * 0.5)
                .attr('dy', '0.35em') // ~vertical centering
                .text(labels?.[code] || code)

            i++
        }

        //'no data' legend box
        if (config.noData && out.noData) {
            let sizeLegendHeight = 0
            if (out._sizeLegendContainer) {
                sizeLegendHeight = out._sizeLegendContainer.node().getBBox().height
            }
            const y =
                sizeLegendHeight +
                out.colorLegend.marginTop +
                out.boxPadding +
                (config.title ? out.titleFontSize + out.boxPadding : 0) +
                i * (config.shapeHeight + config.shapePadding)

            const container = out.lgg.append('g').attr('class', 'em-no-data-legend').attr('transform', `translate(${out.boxPadding},${y})`)
            out.appendNoDataLegend(container, config.noDataText || out.noDataText, highlightSlices, unhighlightSlices)
        }
    }

    // Highlight selected segments on mouseover
    function highlightSlices(map, code) {
        const allSegments = map.svg_.selectAll('.piechart').selectAll('path[code]')

        // Set all segments to transparent
        allSegments.style('opacity', 0)

        // Highlight only the selected segments by restoring their original color
        const selectedSegments = allSegments.filter("path[code='" + code + "']")
        selectedSegments.each(function () {
            select(this).style('opacity', 1) // Restore original color for selected segments
        })
    }

    // Reset all segments to their original colors on mouseout
    function unhighlightSlices(map) {
        const allSegments = map.svg_.selectAll('.piechart').selectAll('path[code]')

        // Restore each segments's original color from the fill___ attribute
        allSegments.each(function () {
            select(this).style('opacity', 1)
        })
    }

    return out
}
