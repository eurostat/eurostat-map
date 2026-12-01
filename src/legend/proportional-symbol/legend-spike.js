import { select } from 'd3-selection'
import { formatLegendValues } from '../legend-utils'
import { getSizeLegendFill } from './legend-size-fill'
import { arrowPath, arrowWidthScale, weightedArrow, DEFAULT_ARROW_SETTINGS } from '../../layers/proportional-symbol/symbols/arrows'
import { getFontSizeFromClass, spaceAsThousandSeparator } from '../../core/utils'

export function buildSpikeLegend(out) {
    const map = out.map

    // SVG path for a spike
    // arrow symbols share this legend: a row of upward symbols, each with its value below
    const arrowSettings = { ...DEFAULT_ARROW_SETTINGS, ...map.psArrowSettings_ }
    const spike =
        map.psShape_ === 'arrow'
            ? (length) => arrowPath(length, arrowSettings)
            : (length, width = map.psSpikeWidth_) => `M${-width / 2},0L0,${-length}L${width / 2},0`


    const sizeDomain = map.classifierSize_.domain()
    const maxStat = sizeDomain[1]
    const minStat = sizeDomain[0]
    const maxSize = map.classifierSize_(maxStat)

    // Legend values (max → min by default)
    const legendValues = out.sizeLegend.values || [maxStat, minStat]
    const labelFormatter = out.sizeLegend?.labelFormatter || formatLegendValues(legendValues, out._sizeDataValues)

    // Typography
    const labelFontSize = getFontSizeFromClass('em-legend-label')
    const titleFontSize = out.sizeLegend.title ? getFontSizeFromClass('em-size-legend-title') : 0

    const labelOffset = labelFontSize + 2

    // Root container
    const container = out._sizeLegendContainer.append('g').attr('id', 'em-spike-legend')

    // Title
    let currentY = 0

    if (out.sizeLegend.title) {
        container
            .append('text')
            .attr('class', 'em-spike-legend-title em-size-legend-title')
            .attr('id', 'em-size-legend-title')
            .attr('x', 0)
            .attr('y', titleFontSize)
            .text(out.sizeLegend.title)

        currentY += titleFontSize + 8
    }

    // subtitle
    if (out.sizeLegend.subtitle) {
        const subtitleFontSize = getFontSizeFromClass('em-legend-subtitle')
        container
            .append('text')
            .attr('class', 'em-legend-subtitle')
            .attr('x', 0)
            .attr('y', titleFontSize + subtitleFontSize + (out.sizeLegend.title ? 2 : 0))
            .html(out.sizeLegend.subtitle)
        currentY += subtitleFontSize + 2
    }

    // Items container (centered under title). Positioned with a placeholder spacing first - the
    // real spacing is only known once each label's actual rendered width has been measured below.
    const items = container
        .append('g')
        .attr('id', 'em-spike-legend-items')
        .attr('transform', `translate(${out.boxPadding + labelFontSize},${currentY + maxSize})`)
        .attr('text-anchor', 'middle')
        .style('font-size', `${labelFontSize}px`)
        .selectAll('g')
        .data(legendValues)
        .join('g')

    // Spikes
    items
        .append('path')
        .attr('d', (d) => spike(map.classifierSize_(d)))
        .attr('fill', getSizeLegendFill(out))
        .attr('fill-opacity', map.psFillOpacity_)
        .attr('stroke', map.psStroke_)
        .attr('stroke-width', map.psStrokeWidth_)

    // Labels
    const labels = items
        .append('text')
        .attr('class', 'em-legend-label em-spike-legend-label')
        .attr('dy', labelOffset)
        .text((d) => labelFormatter(d))

    // Horizontal spacing based on each label's actual rendered width (text-anchor is 'middle', so
    // a label extends roughly half its width either side of its item's x position) - a character-
    // count estimate here previously underestimated real glyph widths for some fonts/labels,
    // letting adjacent labels overlap. Measured after the labels are in the DOM so getBBox() is
    // accurate.
    let maxLabelWidth = 0
    labels.each(function () {
        const w = this.getBBox().width
        if (w > maxLabelWidth) maxLabelWidth = w
    })
    const spikeSpacing = maxLabelWidth + 16

    items.attr('transform', (d, i) => `translate(${i * spikeSpacing},0)`)

    const widths = map.psShape_ === 'arrow' && arrowWidthScale(out.layer, arrowSettings)
    if (widths) buildWidthKey(out, container, widths, arrowSettings, { labelFontSize, labelOffset })
}

/** Below the key of lengths, one of widths: arrows of the same length, as wide as a few values of the widthStat statistic. */
function buildWidthKey(out, container, widths, settings, { labelFontSize, labelOffset }) {
    const { widthTitle, widthValues, widthLabelFormatter } = out.sizeLegend
    const values = widthValues || [widths.max, widths.max / 10]
    const format = widthLabelFormatter || formatLegendValues(values, values)
    // long enough for the widest to still look like an arrow
    const length = Math.max(30, 1.8 * Math.max(...values.map(widths.width)))
    const key = container.append('g').attr('class', 'em-arrow-width-legend')
    let y = container.node().getBBox().y + container.node().getBBox().height + 14

    if (widthTitle) {
        const titleFontSize = getFontSizeFromClass('em-size-legend-title')
        y += titleFontSize
        key.append('text').attr('class', 'em-size-legend-title').attr('x', 0).attr('y', y).text(widthTitle)
        y += 8
    }

    const items = key.append('g').attr('text-anchor', 'middle').style('font-size', `${labelFontSize}px`).selectAll('g').data(values).join('g')
    const arrows = items
        .append('path')
        .attr('d', (d) => arrowPath(length, weightedArrow(settings, widths.width(d), length)))
        .attr('fill', getSizeLegendFill(out))
    const labels = items
        .append('text')
        .attr('class', 'em-legend-label')
        .attr('dy', labelOffset)
        .text((d) => format(d))

    // each column as wide as its arrow or its label
    let x = out.boxPadding
    items.each(function (d, i) {
        const room = Math.max(labels.nodes()[i].getBBox().width, arrows.nodes()[i].getBBox().width)
        select(this).attr('transform', `translate(${x + room / 2},${y + length})`)
        x += room + 16
    })
}
