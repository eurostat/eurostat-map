import { select } from 'd3-selection'
import { scaleLinear } from 'd3-scale'
import { axisLeft, axisBottom } from 'd3-axis'
import { line } from 'd3-shape'
import * as Legend from './legend'
import { getRegionById } from '../core/utils'
import { formatLegendValues } from './legend-utils'
import { getCentroidsGroup } from '../core/geo/centroids'
//types
/** @typedef {import('../types/legend/composition/SparklineLegendConfig').SparklineScaleLegendConfig} SparklineScaleLegendConfig */

/**
 * A legend for sparkline maps.
 * Shows the Y-axis scale used across all sparkline charts,
 * with an example cell that matches the grid cartogram cells exactly.
 *
 * @param {*} map
 * @param {*} config
 */
export const legend = function (map, config) {
    // Build generic legend object for the map
    const out = Legend.legend(map)

    // Scale legend configuration
    out.scaleLegend = {
        title: null, // Title for the scale legend section
        titlePadding: 5, // Padding between title and chart
        showAllSeries: false, // plot every region's series instead of a key with one example line
        showExampleChart: false, // Whether to show an example sparkline (averaged data)
        showMaxRegion: true, // Whether to show the region with maximum value
        exampleData: null, // Custom example data, or null to use averaged data
        tickCount: 5, // Number of ticks on Y axis
        tickFormat: null, // Custom tick format function
        showXAxis: true, // Show X axis with date labels
        xAxisRotation: -45, // Rotation angle for X axis labels
        xAxisTickStep: 1, // show every tick by default
        margin: map.sparkTooltipChart_.margin, // Margins around the cell
        lineOpacity: 0.5,
        lineStrokeWidth: 1,
    }

    // Optional categorical color legend for spark line/bar color rules
    out.colorLegend = {
        show: false,
        title: null,
        titlePadding: 10,
        marginTop: 8,
        itemGap: 2,
        swatchWidth: undefined,
        swatchHeight: undefined,
        labelOffsetX: undefined,
        items: [], // [{ color: '#hex', label: '>= 12%' }, ...]
    }

    // No data legend configuration
    out.noDataLegend = {
        show: true,
        text: 'No data',
    }

    out._scaleLegendHeight = 0
    out._maxRegionId = null

    // Override attribute values with config values
    if (config) {
        for (let key in config) {
            if (key === 'scaleLegend') {
                if (config.scaleLegend === false) {
                    out.scaleLegend.show = false
                    continue
                }
                for (let p in out.scaleLegend) {
                    if (config.scaleLegend[p] !== undefined) {
                        out.scaleLegend[p] = config.scaleLegend[p]
                    }
                }
            } else if (key === 'colorLegend') {
                if (config.colorLegend === false) {
                    out.colorLegend.show = false
                } else if (typeof config.colorLegend === 'object') {
                    for (let p in out.colorLegend) {
                        if (config.colorLegend[p] !== undefined) {
                            out.colorLegend[p] = config.colorLegend[p]
                        }
                    }
                    if (!Array.isArray(config.colorLegend.items)) {
                        out.colorLegend.items = out.colorLegend.items || []
                    }
                    out.colorLegend.show = config.colorLegend.show !== undefined ? config.colorLegend.show : true
                }
            } else if (key === 'noDataLegend') {
                if (config.noDataLegend === false) {
                    out.noDataLegend.show = false
                } else if (typeof config.noDataLegend === 'object') {
                    for (let p in out.noDataLegend) {
                        if (config.noDataLegend[p] !== undefined) {
                            out.noDataLegend[p] = config.noDataLegend[p]
                        }
                    }
                }
            } else if (key === 'noData') {
                // Map parent's noData property to noDataLegend.show
                out.noDataLegend.show = config.noData
            } else if (key === 'width') {
                // Map parent's width to the legend width
                out.width = config.width
            } else {
                out[key] = config[key]
            }
        }
    }

    //@override
    out.update = function () {
        out.updateConfig()
        out.updateContainer()

        const map = out.map
        const layer = out.layer || map
        const lgg = out.lgg

        // Remove previous content
        lgg.selectAll('*').remove()

        // Draw legend background box
        out.makeBackgroundBox()

        // Titles
        if (out.title) out.addTitle()
        if (out.subtitle) out.addSubtitle()

        // Initial x and y positions for the internal legend elements
        const baseY = out.getBaseY()
        const baseX = out.getBaseX()

        // Draw the scale legend
        if (layer.sparkYScale_) {
            out._scaleLegendContainer = lgg
                .append('g')
                .attr('class', 'em-spark-scale-legend em-grid-cell')
                .attr('transform', `translate(${baseX}, ${baseY})`)

            out._scaleLegendHeight = 0
            if (out.scaleLegend.show !== false) drawScaleLegend(out, out._scaleLegendContainer)

            if ((out.colorLegend.show || out.colorLegend.items?.length) && out.colorLegend.items?.length) {
                drawColorLegend(out, out._scaleLegendContainer, out._scaleLegendHeight + out.colorLegend.marginTop)
            }
        }

        // Set legend box dimensions
        out.setBoxDimension()
    }

    function drawScaleLegend(legend, container) {
        const map = legend.map
        const layer = legend.layer || map
        /** @type {SparklineScaleLegendConfig} */
        const config = legend.scaleLegend
        const margin = config.margin

        const dates = layer._statDates || []
        if (!dates.length) return

        // -----------------------------------
        // Aspect ratio (MATCH MAP SPARKS)
        // -----------------------------------
        const sparkWidth = layer.sparkLineWidth_ || 30
        const sparkHeight = layer.sparkLineHeight_ || 20
        const aspectRatio = sparkHeight / sparkWidth

        // -----------------------------------
        // Legend chart size
        // -----------------------------------
        const width = legend.width - margin.left - margin.right
        const height = width * aspectRatio

        // -----------------------------------
        // Collect ALL region series (WITH ID)
        // -----------------------------------
        const regionIds = getRegionIds(map, layer)

        const allSeries = regionIds
            .map((id) => {
                const series = []

                for (let i = 0; i < dates.length; i++) {
                    const statData = map.statData(dates[i])
                    if (!statData) continue

                    const s = statData.get(id)
                    if (s && s.value != null && !isNaN(s.value)) {
                        series.push({
                            x: i,
                            y: s.value,
                        })
                    }
                }

                return series.length ? { id, series } : null
            })
            .filter(Boolean)

        // -----------------------------------
        // Scales
        // -----------------------------------
        const xScale = scaleLinear()
            .domain([0, dates.length - 1])
            .range([0, width])

        //const yScale = scaleLinear().domain(map.sparkYScale_.domain()).range([height, 0])
        // -----------------------------------
        // Y scale (LEGEND-SPECIFIC DOMAIN)
        // -----------------------------------
        const [yMin, yMax] = getLegendYDomain(allSeries)
        const yScale = scaleLinear().domain([yMin, yMax]).range([height, 0])

        if (!config.showAllSeries) {
            drawKey(legend, container, layer, allSeries, dates, margin)
            return
        }

        // -----------------------------------
        // Root group
        // -----------------------------------
        const g = container.append('g').attr('transform', `translate(${margin.left}, ${margin.top})`)

        // -----------------------------------
        // Axes
        // -----------------------------------
        // Y AXIS
        g.append('g').attr('class', 'em-spark-legend-y-axis').call(axisLeft(yScale).ticks(config.tickCount))

        // X AXIS
        const step = Math.max(1, config.xAxisTickStep || 1)
        const xTickValues = dates.map((_, i) => i).filter((i) => i % step === 0)
        g.append('g')
            .attr('class', 'em-spark-legend-x-axis')
            .attr('transform', `translate(0, ${height})`)
            .call(
                axisBottom(xScale)
                    .tickValues(xTickValues)
                    .tickFormat((i) => {
                        const d = dates[i]
                        return layer.catLabels_?.[d] || d
                    })
            )
            .selectAll('text')
            .style('text-anchor', 'end')
            .attr('dx', '-.8em')
            .attr('dy', '.15em')
            .attr('transform', `rotate(${config.xAxisRotation || -45})`)

        // -----------------------------------
        // Line generator
        // -----------------------------------
        const lineGen = line()
            .x((d) => xScale(d.x))
            .y((d) => yScale(d.y))

        // -----------------------------------
        // Draw ALL lines
        // -----------------------------------
        const seriesGroup = g.append('g').attr('class', 'em-spark-legend-series')

        const paths = seriesGroup
            .selectAll('path')
            .data(allSeries)
            .enter()
            .append('path')
            .attr('d', (d) => lineGen(d.series))
            .attr('fill', 'none')
            .attr('stroke', layer.sparkLineColor_ || '#000')
            .attr('stroke-width', config.lineStrokeWidth || 1)
            .attr('opacity', config.lineOpacity)
            .style('cursor', 'pointer')

        // -----------------------------------
        // TOOLTIP + HOVER LOGIC
        // -----------------------------------
        paths
            .on('mouseover', function (e, d) {
                // fade others
                paths.attr('opacity', 0.1).attr('stroke-width', 0.6)

                // highlight hovered
                select(this).attr('opacity', 1).attr('stroke-width', 1.4).raise()

                // tooltip
                const region = getRegionById(map, d.id)
                const regionName = region?.properties?.na || region?.properties?.name || d.id
                if (map._tooltip) {
                    map._tooltip.mouseover(`
                <div class="em-tooltip-bar">
                    <b>${regionName}</b> (${d.id})
                </div>
            `)
                    map._tooltip.mousemove(e)
                }
            })
            .on('mousemove', function (e) {
                if (map._tooltip) {
                    map._tooltip.mousemove(e)
                }
            })
            .on('mouseout', function () {
                // reset styles
                paths.attr('opacity', config.lineOpacity).attr('stroke-width', config.lineStrokeWidth)

                if (map._tooltip) {
                    map._tooltip.mouseout()
                }
            })

        // -----------------------------------
        // Height bookkeeping
        // -----------------------------------
        legend._scaleLegendHeight = margin.top + height + margin.bottom
    }

    /**
     * How to read the sparklines: one example line between the lowest and highest values of the data, with the first and
     * last date. The line's shape is an example (or scaleLegend.exampleData), not a region's series.
     */
    function drawKey(legend, container, layer, allSeries, dates, margin) {
        const config = legend.scaleLegend
        const values = allSeries.flatMap(({ series }) => series.map((d) => +d.y))
        if (!values.length) return
        const low = Math.min(...values)
        const high = Math.max(...values)
        const format = config.tickFormat || formatLegendValues([low, high], values)
        const g = container.append('g').attr('class', 'em-spark-legend-key').attr('transform', `translate(0, ${margin.top})`)

        const highLabel = g.append('text').attr('class', 'em-legend-label').attr('y', 0).attr('dy', '0.8em').text(format(high))
        const lowLabel = g.append('text').attr('class', 'em-legend-label').attr('x', 0).text(format(low))
        const x = Math.max(highLabel.node().getBBox().width, lowLabel.node().getBBox().width) + 8
        const width = Math.max(60, legend.width - x - 10)
        const height = 40
        lowLabel.attr('y', height)

        const example = config.exampleData?.length > 1 ? config.exampleData : [0, 0.7, 0.35, 1]
        const [from, to] = [Math.min(...example), Math.max(...example)]
        const lineGen = line()
            .x((d, i) => x + (i * width) / (example.length - 1))
            .y((d) => height - 4 - ((d - from) / (to - from || 1)) * (height - 8))
        g.append('path')
            .attr('class', 'em-spark-legend-example')
            .attr('d', lineGen(example))
            .attr('fill', 'none')
            .attr('stroke', typeof layer.sparkLineColor_ === 'string' ? layer.sparkLineColor_ : '#000')
            .attr('stroke-width', 1.5)

        const label = (date) => layer.catLabels_?.[date] || date
        const dateY = height + 18
        g.append('text').attr('class', 'em-legend-label').attr('x', x).attr('y', dateY).text(label(dates[0]))
        g.append('text')
            .attr('class', 'em-legend-label')
            .attr('x', x + width)
            .attr('y', dateY)
            .attr('text-anchor', 'end')
            .text(label(dates[dates.length - 1]))

        legend._scaleLegendHeight = margin.top + dateY + 8
    }

    function drawColorLegend(legend, container, offsetY) {
        const config = legend.colorLegend
        const items = config.items || []
        if (!items.length) return

        const g = container.append('g').attr('class', 'em-spark-color-legend').attr('transform', `translate(0, ${offsetY})`)

        const shapeWidth = config.swatchWidth ?? legend.shapeWidth ?? 18
        const shapeHeight = config.swatchHeight ?? legend.shapeHeight ?? 18
        const labelOffsetX = config.labelOffsetX ?? legend.labelOffsets?.x ?? 5
        const rowGap = config.itemGap ?? legend.shapePadding ?? 2

        let y = 0
        if (config.title) {
            g.append('text').attr('class', 'em-color-legend-title').attr('x', 0).attr('y', 0).attr('dy', '0.8em').text(config.title)
            const titleHeight = g.select('.em-color-legend-title').node()?.getBBox()?.height || 0
            y += titleHeight + config.titlePadding
        }

        items.forEach((item, i) => {
            const rowY = y + i * (shapeHeight + rowGap)
            const row = g
                .append('g')
                .attr('class', 'em-color-legend-item em-legend-item')
                .attr('transform', `translate(0, ${rowY})`)
                .style('cursor', 'pointer')
                .on('mouseover', function () {
                    highlightSparkByColor(item.color)
                    select(this).select('text').style('font-weight', 'bold')
                    select(this).select('rect').attr('stroke', 'black').attr('stroke-width', 2)
                })
                .on('mouseout', function () {
                    unhighlightSparkColors()
                    select(this).select('text').style('font-weight', 'normal')
                    select(this).select('rect').attr('stroke', 'none')
                })

            row.append('rect')
                .attr('class', 'em-legend-rect')
                .attr('x', 0)
                .attr('y', 0)
                .attr('width', shapeWidth)
                .attr('height', shapeHeight)
                .attr('fill', item.color || '#999')

            row.append('text')
                .attr('class', 'em-legend-label')
                .attr('x', shapeWidth + labelOffsetX)
                .attr('y', shapeHeight * 0.5)
                .attr('dy', '0.35em')
                .text(item.label || '')
        })
    }

    function highlightSparkByColor(color) {
        if (!color) return
        out.map.svg().selectAll('.spark-line-segment, .spark-bar').style('opacity', function () {
            const c = this.getAttribute('data-spark-color')
            return c === color ? 1 : 0.15
        })
    }

    function unhighlightSparkColors() {
        out.map.svg().selectAll('.spark-line-segment, .spark-bar').style('opacity', null)
    }

    /**
     * Compute a tight Y-domain for the sparkline legend,
     * based only on the data actually drawn in the legend.
     *
     * @param {Array} allSeries - [{ id, series: [{ x, y }] }]
     * @param {number} [paddingRatio=0.05] - Extra padding as ratio of range
     * @returns {[number, number]}
     */
    function getLegendYDomain(allSeries, paddingRatio = 0.05) {
        let min = +Infinity
        let max = -Infinity

        allSeries.forEach(({ series }) => {
            series.forEach((d) => {
                if (d.y == null || isNaN(d.y)) return
                min = Math.min(min, d.y)
                max = Math.max(max, d.y)
            })
        })

        // Safety fallback
        if (!isFinite(min) || !isFinite(max)) {
            return [0, 1]
        }

        // Zero-span protection
        if (min === max) {
            const eps = min === 0 ? 1 : Math.abs(min) * 0.1
            return [min - eps, max + eps]
        }

        const padding = (max - min) * paddingRatio
        return [min - padding, max + padding]
    }

    /**
     * Get region IDs from the map
     */
    function getRegionIds(map, layer) {
        const ids = []

        const svg = map.svg_ || map.svg()
        if (!svg) return ids

        if (map.gridCartogram_) {
            svg.selectAll('#em-grid-container .em-grid-cell').each(function (d) {
                if (d && d.properties && d.properties.id) {
                    ids.push(d.properties.id)
                }
            })
        } else {
            const centroidsGroup = getCentroidsGroup ? getCentroidsGroup(layer) : null
            if (centroidsGroup) {
                centroidsGroup.selectAll('g.em-centroid').each(function (d) {
                    if (d && d.properties && d.properties.id) {
                        ids.push(d.properties.id)
                    }
                })
            }
        }

        return ids
    }

    return out
}
