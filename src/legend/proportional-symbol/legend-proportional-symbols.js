import { select } from 'd3-selection'
import * as Legend from '../legend'
import { appendPatternFillLegend } from '../legend-pattern-fill'
import { drawSizeLegend } from './legend-symbol-size'
import { drawDiscreteLegend, buildDiscreteLabelFormatter, appendCategoryLegendItems } from '../legend-discrete'
import { getTitlePadding } from '../discrete/shared'
import { getCentroidsGroup } from '../../core/geo/centroids'
import { fromCategoryEcl, categoryValueOf } from '../../core/utils'
import { appendShadingLegend } from '../legend-category-shading'
import { drawNestedVennLegend } from './legend-nested-venn'
//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */

/**
 * A legend for proportional symbol map
 *
 * @param {*} map
 */
export const legend = function (map, config) {
    //build generic legend object for the map
    const out = Legend.legend(map)

    //size legend config (legend illustrating the values of different symbol sizes)
    out.sizeLegend = {
        title: null,
        subtitle: null,
        titlePadding: 15, //padding between title and legend body
        values: undefined, //manually define raw data values
        cellNb: 3, //number of elements in the legend
        shapePadding: 15, //the y distance between consecutive legend shape elements
        shapeOffsets: { x: 0, y: 0 },
        shapeFill: 'white',
        shapeStroke: null,
        shapeStrokeWidth: null,
        labelOffsets: { x: 10, y: 0 }, //the distance between the legend box elements to the corresponding text label
        decimals: 0, //the number of decimal for the legend labels
        labelFormatter: undefined,
        labels: null, // user-defined labels for each size
        ringLabel: 'Share (%)',
        noData: false, // show no data legend item
        noDataText: 'No data', //no data text label
        signKey: true, // explain the two signs when the data has negative values
        positiveText: 'Positive',
        negativeText: 'Negative',
        // arrows whose width stands for data (psArrowSettings widthStat): the key of widths
        followZoom: false, // spikes and arrows: the key shows them as large as they are on the zoomed map
        shaftWidth: undefined, // arrows: the width of the shafts in the key of lengths, if not that of the map
        // arrows turned by data (psArrowSettings angleStat): the title and number format of the dial of directions
        angleTitle: null,
        dialFill: null,
        angleEndLabels: null,
        angleSideLabels: null,
        angleLabelFormatter: undefined,
        widthTitle: null,
        widthValues: undefined,
        widthLabelFormatter: undefined,
        _totalBarsHeight: 0,
        _totalD3SymbolsHeight: 0,
    }

    // color legend config (legend illustrating the data-driven colour classes)
    out.colorLegend = {
        title: null,
        subtitle: null,
        titlePadding: 10, //padding between title and legend body
        marginTop: 30, // margin top (distance between color and size legend)
        shapeWidth: out.shapeWidth, //the width of the legend box elements
        shapeHeight: out.shapeHeight, //the height of the legend box elements
        shapePadding: 1, //the distance between consecutive legend shape elements in the color legend
        labelOffsets: { x: 3, y: 0 }, //distance (x) between label text and its corresponding shape element
        decimals: undefined, //the number of decimal for the legend labels (undefined for auto-detect based on data)
        labelFormatter: undefined, // user-defined d3 format function
        labelType: 'thresholds', // type of labels to show: thresholds or ranges
        labels: null, // user-defined labels for each class
        noData: true, //show no data
        noDataText: 'No data', //no data text label
        sepLineLength: out.sepLineLength, // //the separation line length
        sepLineStroke: 'black', //the separation line color
        sepLineStrokeWidth: 1, //the separation line width
        tickLength: 4, // threshold ticks length in px
        // the bounds of the data, with ticks (thresholds labels): true, 'max' or 'min'
        maxMin: undefined,
        maxMinLabels: undefined, // [lower, upper] text beside the bounds, such as units
        maxMinRegionLabels: undefined, // add the name of the region of each bound
        maxMinTickLength: undefined,
        //diverging line for diverging color legends
        pointOfDivergenceLabel: undefined,
        pointOfDivergence: undefined,
        pointOfDivergencePadding: 7,
        divergingLineLength: undefined,
        divergingArrowLength: undefined,
        showDivergingLine: true, // set to false to hide the horizontal line/tick and show only the arrows (when there are 2 labels)
        divergingLinePadding: 15, // extra gap after the longest legend label, when divergingLineLength isn't explicitly set
        pointOfDivergenceLabelsAtExtremes: false, // position the 2 labels near the top/bottom of the scale instead of near the divergence point
        pointOfDivergenceLabelsStacked: false, // position the 2 labels above/below their arrowhead instead of beside it
        vennRadius: undefined, // nested circles (psSettings({ nested })): the radius of the circles of the Venn diagram, in pixels (26)
    }

    //override attribute values with config values
    if (config) {
        // Back-compat/convenience: a root-level noData/noDataText (e.g. .legend({ noData: true }))
        // applies to both the size and color legend sections, since PS maps split what used to be
        // a single flat config into nested colorLegend/sizeLegend objects. An explicit nested
        // override (e.g. sizeLegend: { noData: false }) below still takes precedence.
        if (config.noData !== undefined) {
            out.sizeLegend.noData = config.noData
            out.colorLegend.noData = config.noData
        }
        if (config.noDataText !== undefined) {
            out.sizeLegend.noDataText = config.noDataText
            out.colorLegend.noDataText = config.noDataText
        }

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
    }

    //@override
    out.update = function () {
        out.updateConfig()
        out.updateContainer()

        if (out.lgg.node()) {
            const lgg = out.lgg

            //remove previous content
            lgg.selectAll('*').remove()

            //draw legend background box
            out.makeBackgroundBox()
            if (out.title) out.addTitle()
            if (out.subtitle) out.addSubtitle()

            // reset height counters
            out.sizeLegend._totalBarsHeight = 0
            out.sizeLegend._totalD3SymbolsHeight = 0

            // initial x and y positions for the internal legend elements
            const baseY = out.getBaseY()
            const baseX = out.getBaseX()

            // legend for size
            out._sizeLegendContainer = null
            if (map.classifierSize_ && out.sizeLegend && !out.layer._psNoSizes) {
                drawSizeLegend(out, baseX, baseY)
            }
            const shading = out.layer.categoryShading_
            if (out.layer.psNested_ && out.colorLegend) {
                let y = baseY
                if (out._sizeLegendContainer) {
                    y += out._sizeLegendContainer.node().getBBox().height + out.colorLegend.marginTop
                }
                drawNestedVennLegend(out, baseX, y)
            } else if (shading && out.colorLegend) {
                let y = baseY
                if (out._sizeLegendContainer) {
                    y += out._sizeLegendContainer.node().getBBox().height + out.colorLegend.marginTop
                }
                const container = lgg.append('g').attr('class', 'em-category-shading-legend').attr('transform', `translate(${baseX},${y})`)
                const keys = shading.order || Object.keys(shading.colors || {})
                appendShadingLegend(out, container, {
                    categories: keys.map((key) => ({ key, color: shading.colors[key], label: shading.labels?.[key] ?? key })),
                    settings: shading,
                    title: out.colorLegend.title,
                    titlePadding: out.colorLegend.titlePadding,
                })
            } else if (map.classifierColor_ && out.colorLegend) {
                // default point of divergence to the middle of the classes, mirroring choropleth legend behaviour
                // (rounded so it lines up with an actual class index in the discrete legend)
                if (out.colorLegend.pointOfDivergenceLabel && !out.colorLegend.pointOfDivergence) {
                    out.colorLegend.pointOfDivergence = Math.round(out.getNumberOfClasses(out) / 2)
                }

                let x = baseX
                let y = baseY
                if (out._sizeLegendContainer) {
                    // position it below size legend ( + out.colorLegend.marginTop)
                    y += out._sizeLegendContainer.node().getBBox().height + out.colorLegend.marginTop
                }
                drawDiscreteLegend(out, x, y)
            } else if (!map.classifierColor_ && out.map.categoryFillStyle_ && out.colorLegend) {
                // Size-only map (no color classifier configured) with extra categorical values
                // mixed in (e.g. via IMAGE's "edit classification") - there's no numeric discrete
                // legend to draw, but the category swatches still need their own legend items.
                let x = baseX
                let y = baseY
                if (out._sizeLegendContainer) {
                    y += out._sizeLegendContainer.node().getBBox().height + out.colorLegend.marginTop
                }
                out._discreteLegendContainer = out.lgg
                    .append('g')
                    .attr('class', 'em-discrete-legend-container')
                    .attr('transform', `translate(${x},${y})`)
                // (under the title of the colours, if there is one)
                if (out.colorLegend.title) {
                    out._discreteLegendContainer.append('text').attr('class', 'em-color-legend-title').attr('id', 'em-color-legend-title').attr('x', 0).attr('y', 0).text(out.colorLegend.title)
                }
                appendCategoryLegendItems(out, out.colorLegend.title ? getTitlePadding(out) : 0)
            }

            // Append pattern fill legend items BELOW the main legend
            if (out.map.patternFill_) {
                const legendHeight = out.lgg.node().getBBox().height
                const patternContainer = out.lgg
                    .append('g')
                    .attr('class', 'pattern-fill-legend')
                    .attr('transform', `translate(${baseX}, ${legendHeight + out.boxPadding + 5})`)
                appendPatternFillLegend(out, patternContainer)
            }

            //set legend box dimensions
            out.setBoxDimension()
        }
    }

    return out
}

function getPsColorThresholds(out) {
    const layer = out.layer || out.map
    if (layer.psThresholds_.length > 1) return layer.psThresholds_
    const classifier = out.getColorClassifier(out)
    return Array.from({ length: out.getNumberOfClasses(out) })
        .map((_, index) => classifier.invertExtent(index)[out.ascending ? 0 : 1])
        .slice(1) // Remove the first entry and return the rest as an array
}

export function getPropSymbolColorLabelFormatter(out) {
    const stat = out.getColorStats(out)
    const labelType = out.colorLegend?.labelType || 'thresholds'
    const userFormatter = out.colorLegend?.labelFormatter

    return buildDiscreteLabelFormatter(out, () => getPsColorThresholds(out), stat, labelType, userFormatter)
}

// whether the colours of the regions were dimmed by hovering an extra category
let regionsDimmed = false

// Highlight selected regions on mouseover
export function highlightPsSymbols(map, ecl) {
    const layer = map.activeLayer ? map.activeLayer() : map
    const allSymbols = getCentroidsGroup(layer).selectAll('[ecl]')

    // An extra category (categoryFillStyle) colours the region, not its symbol: only the symbols of the regions of that
    // category stay, and the colours of the other regions are dimmed.
    const category = fromCategoryEcl(ecl)
    if (category !== undefined) {
        const size = layer.statData('size')?.getArray?.()?.length ? layer.statData('size') : layer.statData()
        allSymbols.each(function (d) {
            const own = categoryValueOf(layer, (name) => layer.statData(name), size, d?.properties?.id)
            select(this).style('opacity', String(own) === category ? null : 0)
        })
        if (!layer.categoryOnSymbols_) {
            Legend.highlightRegions(layer.map || layer, ecl)
            regionsDimmed = true
        }
        return
    }

    // Set all symbols to visible
    allSymbols.each(function (d, i) {
        let symbol = select(this)
        symbol.style('opacity', '0')
    })

    // Highlight only the selected regions by restoring their original opacity
    const selectedSymbols = allSymbols.filter("[ecl='" + ecl + "']")
    selectedSymbols.each(function (d, i) {
        let symbol = select(this)
        symbol.style('opacity', null) // Restore original opacity for selected regions
    })
}

// Reset all regions to their original opacitys on mouseout
export function unhighlightPsSymbols(map) {
    const layer = map.activeLayer ? map.activeLayer() : map
    if (regionsDimmed) Legend.unhighlightRegions(layer.map || layer)
    regionsDimmed = false
    const allSymbols = getCentroidsGroup(layer).selectAll('[ecl]')

    // Restore each region's original opacity from the fill___ attribute
    allSymbols.each(function (d, i) {
        let symbol = select(this)
        symbol.style('opacity', null) // Restore original opacity for selected regions
    })
}
