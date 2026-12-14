// The point-of-divergence line and labels of diverging discrete legends
import { getFontSizeFromClass } from '../../core/utils'

/**
 * Where a legend's classes diverge. With `divergenceValue` the legend finds it among the class limits: at a limit, the
 * line goes there (`below` classes lie under it); inside a class, that whole class is the middle (`neutral`, counted
 * from the lowest) and there is a range of divergence instead of a threshold. Without it, `pointOfDivergence` counts
 * the boundary from the top of the vertical legend.
 *
 * @returns {{index: number}|{neutral: number}|null} index: the boundary, as `pointOfDivergence` counts it
 */
export function resolveDivergence(out, config, n) {
    if (!config.pointOfDivergenceLabel) return null
    const value = config.divergenceValue
    const classifier = out.getColorClassifier?.(out)
    if (value !== undefined && value !== null && classifier?.invertExtent) {
        const close = (a) => Number.isFinite(a) && Math.abs(a - value) <= 1e-9 * Math.max(1, Math.abs(value))
        const indexOf = (below) => ({ index: out.ascending ? n - below : below })
        for (let ecl = 0; ecl < n; ecl++) {
            const [low, high] = classifier.invertExtent(ecl)
            if (close(high)) return indexOf(ecl + 1)
            if (ecl === 0 && close(low)) return indexOf(0)
            if (!(low > value) && !(high <= value)) return { neutral: ecl }
        }
        return null
    }
    return config.pointOfDivergence === undefined || config.pointOfDivergence === null ? null : { index: config.pointOfDivergence }
}

/**
 * @param {object} [range] for a middle class: no line across the legend, the arrows leave from the top (`y`) and the
 * bottom of its swatch, and a side without further classes has no arrow
 * @param {number} range.bottom
 * @param {boolean} range.up
 * @param {boolean} range.down
 */
export function drawDivergingLine(out, y, config, scaleTopY, scaleBottomY, range) {
    const container = out._discreteLegendContainer.append('g').attr('class', 'em-legend-divergence-container')
    const markerHeight = 6
    const x = 0
    if (config.labelType == 'ranges' && !range) y = y + config.pointOfDivergencePadding / 2 // move to the middle of the space between legend item
    const bottomY = range ? range.bottom : y
    const maxLabelLength = out._discreteLegendContainer
        .selectAll('.em-legend-label')
        .filter(function () {
            return !this.classList.contains('em-legend-label-max') && !this.classList.contains('em-legend-label-min')
        })
        .nodes()
        .reduce((max, node) => Math.max(max, node.getBBox().width), 0)
    const divergingLinePadding = config.divergingLinePadding ?? 15
    const lineLength =
        config.divergingLineLength || config.shapeWidth + config.labelOffsets?.x + maxLabelLength + config.labelOffsets?.x + divergingLinePadding // rect > offset > label > offset > padding > vertical line

    const showDivergingLine = !range && (config.showDivergingLine ?? true)
    if (showDivergingLine) {
        // Draw the horizontal divergence line
        container
            .append('line')
            .attr('x1', x)
            .attr('y1', y)
            .attr('x2', x + lineLength)
            .attr('y2', y)
            .attr('class', 'em-legend-diverging-line')

        // Small vertical tick at the end of the line, matching other threshold ticks
        const tickLen = config.tickLength || 5
        container
            .append('line')
            .attr('class', 'em-legend-tick')
            .attr('x1', x + lineLength)
            .attr('y1', y - tickLen / 2)
            .attr('x2', x + lineLength)
            .attr('y2', y + tickLen / 2)
    }

    const labels = config.pointOfDivergenceLabel.split('|')
    if (labels.length > 1) {
        // divergence line with up and down arrows
        const directionLineLength = config.divergingArrowLength || 30
        const directionLineX = x + lineLength
        const labelsAtExtremes = (config.pointOfDivergenceLabelsAtExtremes ?? false) && scaleTopY != null && scaleBottomY != null
        const labelsStacked = config.pointOfDivergenceLabelsStacked ?? false

        // When labels sit at the scale extremes and the caller hasn't pinned an explicit
        // arrow length, stretch each arrow to reach near its own label instead of stopping
        // at the short default length meant for a divergence-point-adjacent label.
        const extremesArrowMargin = 20
        const autoExtendArrows = labelsAtExtremes && config.divergingArrowLength == null
        const upLength = autoExtendArrows ? Math.max(y - scaleTopY - extremesArrowMargin, markerHeight) : directionLineLength
        const downLength = autoExtendArrows ? Math.max(scaleBottomY - bottomY - extremesArrowMargin, markerHeight) : directionLineLength

        // Add arrowhead marker definition
        const defs = container.append('defs')
        defs.append('marker')
            .attr('id', 'em-divergence-arrowhead')
            .attr('markerWidth', markerHeight)
            .attr('markerHeight', markerHeight)
            .attr('refX', 0)
            .attr('refY', markerHeight / 2)
            .attr('orient', 'auto')
            .append('polygon')
            .attr('points', `0 0, ${markerHeight} ${markerHeight / 2}, 0 ${markerHeight}`)
            .attr('fill', 'black')

        // Upward line with arrowhead
        container
            .append('line')
            .attr('class', 'em-legend-diverging-line')
            .attr('x1', directionLineX)
            .attr('y1', y)
            .attr('x2', directionLineX)
            .attr('y2', y - upLength)
            .attr('marker-end', 'url(#em-divergence-arrowhead)')

        // Downward line with arrowhead
        container
            .append('line')
            .attr('class', 'em-legend-diverging-line')
            .attr('x1', directionLineX)
            .attr('y1', bottomY)
            .attr('x2', directionLineX)
            .attr('y2', bottomY + downLength)
            .attr('marker-end', 'url(#em-divergence-arrowhead)')

        // Labels for the upward and downward arrows: either beside the arrow (default) or
        // above/below its head, starting at the arrow's x position ('stacked'); either near
        // the divergence point (default) or up near the top/bottom of the whole scale ('at
        // extremes').
        const upTipY = y - upLength
        const downTipY = bottomY + downLength

        if (labelsStacked) {
            // Gap in pixels between an arrow tip and its label, when not positioned at the
            // scale extremes (where the labels instead sit flush with the max/min value labels).
            const stackedLabelGap = 10

            const topLabel = container
                .append('text')
                .attr('class', 'em-legend-label')
                .attr('x', directionLineX)
                .attr('y', labelsAtExtremes ? scaleTopY : upTipY - stackedLabelGap)
                .text(labels[0])
            if (labelsAtExtremes) {
                // Sits on the same y as the max stat value label (which uses dy=0.3em to center
                // its text on that y) - match it so this label never renders further north than
                // the max label's own text does.
                topLabel.attr('dy', '0.3em')
            } else {
                // Pull the text further up, away from the tip, the same way the bottom label's
                // dy pushes it further down - otherwise the (undescended) baseline sitting only
                // stackedLabelGap above the tip reads as almost touching it.
                topLabel.attr('dy', '-0.3em')
            }

            container
                .append('text')
                .attr('class', 'em-legend-label')
                .attr('x', directionLineX)
                .attr('y', labelsAtExtremes ? scaleBottomY : downTipY + stackedLabelGap)
                .attr('dy', labelsAtExtremes ? '0.3em' : '0.9em')
                .text(labels[1])
        } else {
            container
                .append('text')
                .attr('class', 'em-legend-label')
                .attr('x', directionLineX + 10)
                .attr('y', labelsAtExtremes ? scaleTopY : upTipY + 10)
                .attr('dy', '0.3em')
                .text(labels[0])

            container
                .append('text')
                .attr('class', 'em-legend-label')
                .attr('x', directionLineX + 10)
                .attr('y', labelsAtExtremes ? scaleBottomY : downTipY - 10)
                .attr('dy', '0.3em')
                .text(labels[1])
        }
        if (range) {
            // nothing lies beyond the middle class on this side: neither arrow nor label
            const arrows = container.selectAll('line.em-legend-diverging-line').nodes()
            const texts = container.selectAll('text').nodes()
            for (const [shown, i] of [
                [range.up, 0],
                [range.down, 1],
            ]) {
                if (shown) continue
                arrows[i]?.remove()
                texts[i]?.remove()
            }
        }
    } else {
        // just the single label
        container
            .append('text')
            .attr('class', 'em-legend-diverging-label em-legend-label')
            .attr('x', x + lineLength + 5)
            .attr('y', (y + bottomY) / 2)
            .attr('dy', '0.3em')
            .text(config.pointOfDivergenceLabel)
    }

    // Move the threshold value label at the divergence point so it never overlaps the line -
    // only relevant when the line is actually drawn. With showDivergingLine false there's
    // nothing to overlap, so the stat value stays in its normal place next to its own tick.
    if (showDivergingLine) {
        if (labels.length > 1) {
            // Move it to the right of the line end and reparent into container
            out._discreteLegendContainer
                .selectAll('.em-legend-label-divergence')
                .each(function () {
                    container.node().appendChild(this)
                })
                .attr('x', x + lineLength + 10)
        } else {
            // Single pointOfDivergenceLabel — remove the threshold value label to avoid clashing
            out._discreteLegendContainer.selectAll('.em-legend-label-divergence').remove()
        }
    }
}

export function drawHorizontalDivergence(out, config, c) {
    // a middle class: the arrows leave from the two sides of its swatch (from..to) and no line crosses the bar
    const { xSeam, range, barWidth, titlePadding, tickLength, labelFontSize } = c
    const from = range ? range.from : xSeam
    const to = range ? range.to : xSeam
    const container = out._discreteLegendContainer.append('g').attr('class', 'em-legend-divergence-container')
    const markerHeight = 6
    const labels = config.pointOfDivergenceLabel.split('|')

    // the line runs down from the top of the bar, past the labels
    const lineLength = config.divergingLineLength || config.shapeHeight + tickLength + 2 + labelFontSize + (config.divergingLinePadding ?? 15)
    let yEnd = titlePadding + lineLength
    if (range) {
        // below every label of the bar: a narrow one writes its end values on a further row
        const labels = out._discreteLegendContainer.selectAll('.em-legend-label').nodes()
        const lowest = Math.max(0, ...labels.map((node) => (node.getBBox ? node.getBBox().y + node.getBBox().height : 0)))
        yEnd = Math.max(yEnd, lowest + 8)
    }
    const showDivergingLine = !range && (config.showDivergingLine ?? true)
    if (showDivergingLine) {
        container
            .append('line')
            .attr('class', 'em-legend-diverging-line')
            .attr('x1', xSeam)
            .attr('y1', titlePadding)
            .attr('x2', xSeam)
            .attr('y2', yEnd)
        const tickLen = config.tickLength || 5
        container
            .append('line')
            .attr('class', 'em-legend-tick')
            .attr('x1', xSeam - tickLen / 2)
            .attr('y1', yEnd)
            .attr('x2', xSeam + tickLen / 2)
            .attr('y2', yEnd)
    }

    if (labels.length > 1) {
        // arrows pointing left (lower values) and right (higher values). labels[0] is the "top" label of the
        // vertical legend, i.e. the high end when ascending, so it goes on the right in that case.
        const rightText = out.ascending ? labels[0] : labels[1]
        const leftText = out.ascending ? labels[1] : labels[0]
        const arrowLength = config.divergingArrowLength || 30
        const atExtremes = config.pointOfDivergenceLabelsAtExtremes ?? false
        const stacked = config.pointOfDivergenceLabelsStacked ?? false

        const defs = container.append('defs')
        defs.append('marker')
            .attr('id', 'em-divergence-arrowhead')
            .attr('markerWidth', markerHeight)
            .attr('markerHeight', markerHeight)
            .attr('refX', 0)
            .attr('refY', markerHeight / 2)
            .attr('orient', 'auto')
            .append('polygon')
            .attr('points', `0 0, ${markerHeight} ${markerHeight / 2}, 0 ${markerHeight}`)
            .attr('fill', 'black')

        const makeLabel = (text, x, y, anchor, dy) =>
            container.append('text').attr('class', 'em-legend-label').attr('x', x).attr('y', y).attr('dy', dy).attr('text-anchor', anchor).text(text)

        // when the labels sit at the extremes, draw them first so the arrows can stretch up to them
        let leftLen = arrowLength
        let rightLen = arrowLength
        if (atExtremes) {
            const leftLabel = makeLabel(leftText, 0, yEnd, 'start', '0.3em')
            const rightLabel = makeLabel(rightText, barWidth, yEnd, 'end', '0.3em')
            if (config.divergingArrowLength == null) {
                leftLen = Math.max(from - leftLabel.node().getBBox().width - 10, markerHeight)
                rightLen = Math.max(barWidth - to - rightLabel.node().getBBox().width - 10, markerHeight)
            }
        }
        container
            .append('line')
            .attr('class', 'em-legend-diverging-line')
            .attr('x1', from)
            .attr('y1', yEnd)
            .attr('x2', from - leftLen)
            .attr('y2', yEnd)
            .attr('marker-end', 'url(#em-divergence-arrowhead)')
        container
            .append('line')
            .attr('class', 'em-legend-diverging-line')
            .attr('x1', to)
            .attr('y1', yEnd)
            .attr('x2', to + rightLen)
            .attr('y2', yEnd)
            .attr('marker-end', 'url(#em-divergence-arrowhead)')

        if (!atExtremes) {
            if (stacked) {
                // above each arrow, running outwards from the line
                makeLabel(leftText, from - 6, yEnd - 4, 'end', '0')
                makeLabel(rightText, to + 6, yEnd - 4, 'start', '0')
            } else {
                // beyond each arrow tip
                makeLabel(leftText, from - leftLen - 8, yEnd, 'end', '0.3em')
                makeLabel(rightText, to + rightLen + 8, yEnd, 'start', '0.3em')
            }
        }

        // the threshold value at the divergence seam would sit under the line: move it below the arrows' junction
        if (showDivergingLine) {
            out._discreteLegendContainer.selectAll('.em-legend-label-divergence').each(function () {
                container.node().appendChild(this)
            })
            container
                .selectAll('.em-legend-label-divergence')
                .attr('x', xSeam)
                .attr('y', yEnd + 4)
                .attr('dy', '0.9em')
        }
        if (range) {
            const arrows = container.selectAll('line.em-legend-diverging-line').nodes()
            for (const [shown, i, text] of [
                [range.left, 0, leftText],
                [range.right, 1, rightText],
            ]) {
                if (shown) continue
                arrows[i]?.remove()
                container
                    .selectAll('text')
                    .filter(function () {
                        return this.textContent === text
                    })
                    .remove()
            }
        }
    } else {
        // single label under the end of the line; it replaces the threshold value at that seam
        container
            .append('text')
            .attr('class', 'em-legend-diverging-label em-legend-label')
            .attr('x', xSeam)
            .attr('y', yEnd + 4)
            .attr('dy', '0.9em')
            .attr('text-anchor', 'middle')
            .text(config.pointOfDivergenceLabel)
        if (showDivergingLine) out._discreteLegendContainer.selectAll('.em-legend-label-divergence').remove()
    }
}
