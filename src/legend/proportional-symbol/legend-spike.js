import { select } from 'd3-selection'
import { arc } from 'd3-shape'
import { formatLegendValues } from '../legend-utils'
import { getSizeLegendFill } from './legend-size-fill'
import { arrowPath, arrowAngleScale, arrowWidthScale, weightedArrow, arrowSettingsOf } from '../../layers/proportional-symbol/symbols/arrows'
import { getFontSizeFromClass, spaceAsThousandSeparator } from '../../core/utils'

/** The arrows of the key of lengths: as on the map, or with thicker shafts, where those of the map are too thin to read. */
function keySettings(settings, shaftWidth) {
    if (!shaftWidth) return settings
    return {
        ...settings,
        width: shaftWidth,
        headWidth: Math.max(settings.headWidth, shaftWidth * 2.6),
        headLength: Math.max(settings.headLength, shaftWidth * 2),
    }
}

/** The zoom the key has to show its symbols at: 1, unless it follows the zoom (sizeLegend followZoom). */
export const keyZoom = (legend) => (legend.sizeLegend?.followZoom ? (legend.map.map || legend.map).__lastTransform?.k || 1 : 1)

/** A value rounded down to its first figure: 18 / 7 gives 2, and 0.72 gives 0.7. */
function roundDown(value) {
    const magnitude = 10 ** Math.floor(Math.log10(value))
    return Number((Math.floor(value / magnitude + 1e-9) * magnitude).toPrecision(1))
}

/** The settings of arrows as they appear on a map zoomed k times. */
const zoomed = (settings, k) =>
    k === 1 ? settings : { ...settings, width: settings.width * k, headWidth: settings.headWidth * k, headLength: settings.headLength * k }

export function buildSpikeLegend(out) {
    const map = out.layer // the settings are the layer's own

    // SVG path for a spike
    // arrow symbols share this legend: a row of upward symbols, each with its value below
    const arrowSettings = arrowSettingsOf(out.layer)
    // on a zoomed map the symbols are k times as large: the key keeps its size and shows the smaller values which now
    // look that large
    const k = keyZoom(out)
    const widths = map.psShape_ === 'arrow' && arrowWidthScale(out.layer, arrowSettings)
    const angles = map.psShape_ === 'arrow' && arrowAngleScale(out.layer, arrowSettings)
    // arrows whose width comes from the very statistic which sets their length (as the votes of a swingometer): each
    // arrow of the key is as wide as the arrow of that value on the map
    const widthFollowsSize = !!widths && widths.statData === out.layer.statData('size')
    const spike =
        map.psShape_ === 'arrow'
            ? // (a key given its own shafts keeps them: only its lengths follow the zoom)
              (length, value) =>
                  arrowPath(
                      length,
                      widthFollowsSize
                          ? weightedArrow(arrowSettings, widths.width(value) * k, length)
                          : out.sizeLegend.shaftWidth
                            ? keySettings(arrowSettings, out.sizeLegend.shaftWidth)
                            : zoomed(arrowSettings, k)
                  )
            : (length) => `M${(-map.psSpikeWidth_ * k) / 2},0L0,${-length}L${(map.psSpikeWidth_ * k) / 2},0` // (not given the value as a width)

    const sizeDomain = map.classifierSize_.domain()
    const maxStat = sizeDomain[1]
    const minStat = sizeDomain[0]
    const maxSize = map.classifierSize_(maxStat)

    // Legend values (max → min by default)
    const fullValues = out.sizeLegend.values || [maxStat, minStat]
    // lengths which follow the square root of the values (psSettings sizeScale): a length k times as long stands for a
    // value k squared times larger
    const byRoot = (out.layer.psSizeScale_ ?? map.psSizeScale_) === 'sqrt'
    const legendValues = k > 1 ? [...new Set(fullValues.filter((v) => v > 0).map((v) => roundDown(v / (byRoot ? k * k : k))))] : fullValues
    // the length on screen of a value (when zoomed, in proportion to it, whatever the smallest size of the symbols)
    const lengthOf = (value) => (k > 1 ? (byRoot ? maxSize * k * Math.sqrt(value / maxStat) : (maxSize * k * value) / maxStat) : map.classifierSize_(value))
    const labelFormatter = out.sizeLegend?.labelFormatter || formatLegendValues(legendValues, out._sizeDataValues)

    // Typography
    const labelFontSize = getFontSizeFromClass('em-legend-label')
    const titleFontSize = out.sizeLegend.title ? getFontSizeFromClass('em-size-legend-title') : 0

    const labelOffset = labelFontSize + 2

    // the room above the arrows is that of the longest one the key shows (not of the largest on the map)
    const tallest = Math.max(...legendValues.map(lengthOf))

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
        .attr('transform', `translate(${out.boxPadding + labelFontSize},${currentY + tallest})`)
        .attr('text-anchor', 'middle')
        .style('font-size', `${labelFontSize}px`)
        .selectAll('g')
        .data(legendValues)
        .join('g')

    // Spikes
    items
        .append('path')
        .attr('d', (d) => spike(lengthOf(d), d))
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
    // (arrows of a zoomed map may be wider than their labels)
    let maxLabelWidth = 0
    items.selectAll('text, path').each(function () {
        const w = this.getBBox().width
        if (w > maxLabelWidth) maxLabelWidth = w
    })
    const spikeSpacing = maxLabelWidth + 16

    items.attr('transform', (d, i) => `translate(${i * spikeSpacing},0)`)

    if (widths && !angles && !widthFollowsSize) buildWidthKey(out, container, widths, arrowSettings, { k, labelFontSize, labelOffset })
    if (angles) {
        // the arrows of a swingometer hang down
        items.selectAll('path').attr('transform', (d) => `translate(0, ${-lengthOf(d)}) rotate(180)`)
        buildAngleDial(out, container, angles, arrowSettings, { labelFontSize })
    }
}

/**
 * Below the key of lengths, a swingometer: a dial hanging from its middle, which shows the value of the angleStat
 * statistic that each direction of an arrow stands for.
 */
function buildAngleDial(out, container, angles, settings, { labelFontSize }) {
    const { angleTitle, angleLabelFormatter } = out.sizeLegend
    const format = angleLabelFormatter || ((v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Number(v.toPrecision(2)))}`)
    const radius = 58
    const dial = container.append('g').attr('class', 'em-angle-dial')
    let y = container.node().getBBox().y + container.node().getBBox().height + 16

    if (angleTitle) {
        const titleFontSize = getFontSizeFromClass('em-size-legend-title')
        y += titleFontSize
        dial.append('text').attr('class', 'em-size-legend-title').attr('x', 0).attr('y', y).text(angleTitle)
        y += 8
    }

    // room above the ends of the dial for the lines of the texts which say which way the arrows swing
    const sideLines = Math.max(0, ...(out.sizeLegend.angleSideLabels || []).map((l) => (Array.isArray(l) ? l.length : l ? 1 : 0)))
    y += sideLines * (labelFontSize - 1) * 1.2 + (sideLines ? 10 : 4)
    // the needle's pivot, with room to its left for the label of the lowest value
    const x = out.boxPadding + radius * Math.sin((settings.sweep * Math.PI) / 180) + labelFontSize * 2.5
    const face = dial.append('g').attr('transform', `translate(${x},${y + 6})`)
    const radians = (value) => (angles.angle(value) * Math.PI) / 180
    const point = (value, r) => [r * Math.sin(radians(value)), -r * Math.cos(radians(value))]
    // (a dial of one colour, where the colours of the arrows mean something other than the direction)
    const { dialFill, angleEndLabels, angleSideLabels } = out.sizeLegend
    const fills = dialFill
        ? { positive: dialFill, negative: dialFill }
        : { positive: out.layer.psPositiveFill_ || '#2c7bb6', negative: out.layer.psNegativeFill_ || '#d7191c' }
    for (const [fill, end] of [
        [fills.positive, angles.max],
        [fills.negative, -angles.max],
    ]) {
        const [from, to] = [radians(0), radians(end)].sort((a, b) => a - b)
        face.append('path')
            .attr('d', arc().innerRadius(radius - 8).outerRadius(radius).startAngle(from).endAngle(to)())
            .style('fill', fill)
    }
    for (const value of [-angles.max, -angles.max / 2, 0, angles.max / 2, angles.max]) {
        const [x1, y1] = point(value, radius - 11)
        const [x2, y2] = point(value, radius + 3)
        face.append('line').attr('class', 'em-legend-tick').attr('x1', x1).attr('y1', y1).attr('x2', x2).attr('y2', y2).style('stroke', '#333333')
        const [tx, ty] = point(value, radius + 8)
        face.append('text')
            .attr('class', 'em-legend-label')
            .attr('x', tx)
            .attr('y', ty)
            .attr('dy', '0.7em')
            .attr('text-anchor', Math.abs(tx) < 4 ? 'middle' : tx > 0 ? 'start' : 'end')
            .text(format(value))
        // under the labels of the two ends, who the arrows turn towards
        const end = value === -angles.max ? angleEndLabels?.[0] : value === angles.max ? angleEndLabels?.[1] : undefined
        if (end && angles.max) {
            face.append('text')
                .attr('class', 'em-legend-label em-angle-end-label')
                .attr('x', tx)
                .attr('y', radius + 8)
                .attr('dy', '2.6em')
                .attr('text-anchor', 'middle')
                .style('font-weight', 600)
                .text(end)
        }
    }
    // above the two ends, which way the arrows swing (in muted text)
    for (const [text, sign] of [
        [angleSideLabels?.[0], -1],
        [angleSideLabels?.[1], 1],
    ]) {
        if (!text || !angles.max) continue
        const [tx, ty] = point(sign * angles.max, radius + 8)
        // (an array of texts is as many lines, the last of which is the nearest the dial)
        const lines = Array.isArray(text) ? text : [text]
        const label = face
            .append('text')
            .attr('class', 'em-legend-label em-angle-side-label')
            .attr('text-anchor', 'middle')
            .style('fill', '#8a8a8a')
            .style('font-size', `${labelFontSize - 1}px`)
        lines.forEach((line, i) =>
            label
                .append('tspan')
                .attr('x', tx)
                .attr('y', ty)
                .attr('dy', `${-1.1 - (lines.length - 1 - i) * 1.15}em`)
                .text(line)
        )
    }
    // one needle, as an example
    const example = angles.max / 2
    face.append('path')
        .attr('d', arrowPath(radius - 14, { ...settings, width: 3, headWidth: 10, headLength: 9 }))
        .attr('transform', `rotate(${angles.angle(example)})`)
        .style('fill', dialFill || fills.positive)
    // the pin the needle hangs from
    face.append('circle')
        .attr('class', 'em-angle-pin')
        .attr('r', 4.5)
        .style('fill', dialFill || fills.positive)
        .style('stroke', '#ffffff')
        .style('stroke-width', '1.2px')
}

/** Below the key of lengths, one of widths: arrows of the same length, as wide as a few values of the widthStat statistic. */
function buildWidthKey(out, container, widths, settings, { k, labelFontSize, labelOffset }) {
    const { widthTitle, widthValues, widthLabelFormatter } = out.sizeLegend
    const fullValues = widthValues || [widths.max, widths.max / 10]
    // zoomed k times, a width on screen stands for a value k times smaller, or with square roots k squared times
    const reduction = settings.widthScale === 'linear' ? k : k * k
    const values = k > 1 ? [...new Set(fullValues.map((v) => roundDown(v / reduction)))] : fullValues
    const widthOf = (value) => widths.width(value) * k
    const format = widthLabelFormatter || formatLegendValues(values, values)
    // long enough for the widest to still look like an arrow
    const length = Math.max(30, 1.8 * Math.max(...values.map(widthOf)))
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
        .attr('d', (d) => arrowPath(length, weightedArrow(settings, widthOf(d), length)))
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
