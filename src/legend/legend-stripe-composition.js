import { titleClearance } from './legend-swatch'
import { select } from 'd3-selection'
import * as Legend from './legend'
import { executeForAllInsets } from '../core/utils'

/**
 * A legend for choropleth maps
 *
 * @param {*} map
 */
export const legend = function (map, config) {
    //build generic legend object for the map
    const out = Legend.legend(map)

    //colour legend config (aligned with pie chart color legend)
    out.colorLegend = {
        order: undefined, // category codes to list, in this order (default: all)
        title: null,
        titlePadding: 10,
        marginTop: 33,
        labelOffsets: { x: 5, y: 5 },
        shapeWidth: 25,
        shapeHeight: 20,
        shapePadding: 1,
        noData: true,
        noDataText: map.noDataText() || 'Data unavailable',
    }

    //override attribute values with config values
    if (config)
        for (let key in config) {
            if (key == 'colorLegend') {
                if (config.colorLegend === false) {
                    out.colorLegend = false
                    continue
                }
                for (let p in out.colorLegend) {
                    if (config.colorLegend[p] !== undefined) {
                        out.colorLegend[p] = config.colorLegend[p]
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

        const lgg = out.lgg

        //remove previous content
        lgg.selectAll('*').remove()

        //draw legend background box
        out.makeBackgroundBox()

        //titles
        if (out.title) out.addTitle()
        if (out.subtitle) out.addSubtitle()

        const baseY = out.getBaseY()
        const baseX = out.getBaseX()

        if (out.colorLegend) buildColorLegend(out, baseX, baseY)

        //set legend box dimensions
        out.setBoxDimension()
    }

    function buildColorLegend(out, baseX, baseY) {
        const map = out.map
        const config = out.colorLegend
        const layerLegendConfig = out.layer?.legend_ || {}
        const hasExplicitColorTitlePadding =
            !!layerLegendConfig.colorLegend && Object.prototype.hasOwnProperty.call(layerLegendConfig.colorLegend, 'titlePadding')
        const hasExplicitRootTitlePadding = Object.prototype.hasOwnProperty.call(layerLegendConfig, 'titlePadding')
        const legendTitlePadding = hasExplicitColorTitlePadding
            ? config.titlePadding
            : hasExplicitRootTitlePadding
              ? out.titlePadding
              : config.titlePadding

        out._colorLegendContainer = out.lgg.append('g').attr('class', 'em-pie-color-legend').attr('transform', `translate(${baseX},${baseY})`)

        if (config.title) {
            out._colorLegendContainer
                .append('text')
                .attr('id', 'em-color-legend-title')
                .attr('class', 'em-color-legend-title')
                .attr('x', 0)
                .attr('y', out.titleFontSize)
                .text(config.title)
        }

        let i = 0
        const scs = map.catColors()
        for (const code of config.order || Object.keys(scs)) {
            const titleSpace = config.title ? out.titleFontSize + titleClearance(legendTitlePadding, out.titleFontSize) : legendTitlePadding
            const y = titleSpace + i * (config.shapeHeight + config.shapePadding)

            // one group per class: its swatch and its label
            const item = out._colorLegendContainer.append('g').attr('class', 'em-legend-item')
            item.append('rect')
                .attr('class', 'em-legend-rect')
                .attr('x', 0)
                .attr('y', y)
                .attr('width', config.shapeWidth)
                .attr('height', config.shapeHeight)
                .style('fill', scs[code])
                .on('mouseover', function () {
                    highlightRegions(out.map, code)
                    if (out.map.insetTemplates_) {
                        executeForAllInsets(out.map.insetTemplates_, out.map.svgId_, highlightRegions, code)
                    }
                })
                .on('mouseout', function () {
                    unhighlightRegions(out.map)
                    if (out.map.insetTemplates_) {
                        executeForAllInsets(out.map.insetTemplates_, out.map.svgId_, unhighlightRegions)
                    }
                })

            item.append('text')
                .attr('class', 'em-legend-label')
                .attr('x', config.shapeWidth + config.labelOffsets.x)
                .attr('y', y + config.shapeHeight * 0.5)
                .attr('dy', '0.35em')
                .text(map.catLabels()[code] || code)

            i++
        }

        if (config.noData && out.noData) {
            const y = legendTitlePadding + (config.title ? out.titleFontSize : 0) + i * (config.shapeHeight + config.shapePadding) + out.boxPadding

            const container = out._colorLegendContainer.append('g').attr('class', 'em-no-data-legend').attr('transform', `translate(0,${y})`)
            out.appendNoDataLegend(container, config.noDataText || out.noDataText, highlightRegions, unhighlightRegions)
        }
    }

    // the stripes of the regions: the rectangles of their patterns, or the stops of their gradients
    const stripesOf = (map, code) => {
        const of = code === undefined ? '' : `[code='${code}']`
        return map.svg_.selectAll(`pattern rect${of}, .em-stripe-gradient stop${of}`)
    }
    const colourStyle = (element) => (element.tagName === 'stop' ? 'stop-color' : 'fill')

    function highlightRegions(map, code) {
        // Save original colors if not already stored, and set all stripes to white
        stripesOf(map).each(function () {
            const el = select(this)
            if (!el.attr('data-original-fill')) {
                el.attr('data-original-fill', el.style(colourStyle(this)))
            }
            el.style(colourStyle(this), 'white')
        })

        // Highlight only the selected category by restoring its original color
        stripesOf(map, code).each(function () {
            const el = select(this)
            el.style(colourStyle(this), el.attr('data-original-fill'))
        })
    }

    function unhighlightRegions(map) {
        // Restore each stripe's original color from the stored attribute
        stripesOf(map).each(function () {
            const el = select(this)
            const originalFill = el.attr('data-original-fill')
            if (originalFill) {
                el.style(colourStyle(this), originalFill)
            }
        })
    }

    return out
}
