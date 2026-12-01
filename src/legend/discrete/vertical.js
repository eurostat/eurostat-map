// Vertical discrete colour legend: a stack of class swatches labelled by range or by threshold
import { appendLegendSwatchRows, rangesDecorator, swatchStackLayout, thresholdsDecorator } from '../legend-swatch'
import { highlightClass, getTitlePadding } from './shared'
import { drawDivergingLine, resolveDivergence } from './divergence'
import { appendVerticalMaxMin } from './max-min'

/** Swatches as {color, hover handlers} items, in legend order (descending legends list the top class first). */
function classItems(out, numberOfClasses) {
    const map = out.map
    const highlightFunction = out.getHighlightFunction(map)
    const unhighlightFunction = out.getUnHighlightFunction(map)
    const classToFillStyle = out.getClassToFillStyle(out)
    const items = []
    for (let i = 0; i < numberOfClasses; i++) {
        const ecl = out.ascending ? numberOfClasses - i - 1 : i
        items.push({
            ecl,
            color: classToFillStyle(ecl, numberOfClasses),
            onEnter: () => highlightClass(map, highlightFunction, ecl),
            onLeave: () => highlightClass(map, unhighlightFunction, ecl),
        })
    }
    return items
}

/** Draw the point-of-divergence line once the labels exist, so it can clear the widest one. */
function appendDivergence(out, config, numberOfClasses, titlePadding, divergence) {
    if (!divergence) return
    const stack = swatchStackLayout({ count: numberOfClasses, shapeHeight: config.shapeHeight, startY: titlePadding })
    if (divergence.neutral !== undefined) {
        const row = out.ascending ? numberOfClasses - divergence.neutral - 1 : divergence.neutral
        const range = { bottom: stack.rowY(row) + config.shapeHeight, up: row > 0, down: row < numberOfClasses - 1 }
        drawDivergingLine(out, stack.rowY(row), config, stack.top, stack.bottom, range)
        return
    }
    for (let i = 0; i < numberOfClasses; i++) {
        if (i == divergence.index) drawDivergingLine(out, stack.rowY(i), config, stack.top, stack.bottom)
    }
}

/** Swatches with a label at each boundary between classes (the 'thresholds' label type). */
export function createThresholdsLegend(out, config) {
    const map = out.map
    const numberOfClasses = out.getNumberOfClasses(out)
    const titlePadding = getTitlePadding(out)
    const classifier = out.getColorClassifier(out)
    const labelFormatter = out.getLabelFormatter(out)
    const sepLineLength = config.sepLineLength ?? config.shapeWidth
    const divergence = resolveDivergence(out, config, numberOfClasses)

    appendLegendSwatchRows(out._discreteLegendContainer, classItems(out, numberOfClasses), {
        shapeWidth: config.shapeWidth,
        shapeHeight: config.shapeHeight,
        startY: titlePadding,
        decorate: thresholdsDecorator({
            count: numberOfClasses,
            sepLength: sepLineLength,
            tickLength: config.tickLength,
            labelX: Math.max(config.shapeWidth, sepLineLength + config.tickLength) + (config.labelOffsets.x || 0),
            shapeHeight: config.shapeHeight,
            labelText: (i, item) => {
                if (config.labels) return config.labels[i]
                if (classifier?.invertExtent) return labelFormatter(classifier.invertExtent(item.ecl)[out.ascending ? 0 : 1])
                return map.noDataText_ || ''
            },
            // mark the label at the divergence so drawDivergingLine can move it
            onLabel: (label, i) => {
                if (divergence && i == divergence.index - 1) label.attr('class', 'em-legend-label em-legend-label-divergence')
            },
        }),
    })

    appendVerticalMaxMin(out, config, {
        container: out._discreteLegendContainer,
        titlePadding,
        numberOfClasses,
        sepLineLength,
        classifier,
        labelFormatter,
    })
    appendDivergence(out, config, numberOfClasses, titlePadding, divergence)
}

/**
 * A first column of swatches, of the colours of a map compared with (compareColors, from the lowest class): the
 * others make room to its right.
 */
function appendComparedColumn(rows, items, config) {
    const shift = config.shapeWidth + 3
    rows.forEach(({ row, y }, i) => {
        row.selectAll('*').attr('transform', `translate(${shift}, 0)`)
        row.insert('rect', ':first-child')
            .attr('class', 'em-legend-rect em-legend-rect-compared')
            .attr('x', 0)
            .attr('y', y)
            .attr('width', config.shapeWidth)
            .attr('height', config.shapeHeight)
            .style('fill', config.compareColors[items[i].ecl])
    })
}

/** Swatches each labelled with its own range (the 'ranges' label type). */
export function createRangesLegend(out, config) {
    const numberOfClasses = out.getNumberOfClasses(out)
    const labelFormatter = out.getLabelFormatter(out)
    const colorClassifier = out.getColorClassifier(out)
    const titlePadding = getTitlePadding(out)
    const sepLineLength = config.sepLineLength ?? config.shapeWidth

    const divergence = resolveDivergence(out, config, numberOfClasses)
    const items = classItems(out, numberOfClasses).map((item, i) => ({
        ...item,
        // shift legend items down after the point of divergence if applicable
        yOffset: i >= divergence?.index ? config.pointOfDivergencePadding : 0,
        label: config.labels ? config.labels[i] : labelFormatter(colorClassifier.invertExtent(item.ecl)[out.ascending ? 0 : 1], i),
    }))
    const rows = appendLegendSwatchRows(out._discreteLegendContainer, items, {
        shapeWidth: config.shapeWidth,
        shapeHeight: config.shapeHeight,
        startY: titlePadding,
        labelX: Math.max(config.shapeWidth, sepLineLength + config.tickLength) + (config.labelOffsets.x || 0),
        decorate: rangesDecorator(sepLineLength),
    })
    if (config.compareColors) appendComparedColumn(rows, items, config)

    appendDivergence(out, config, numberOfClasses, titlePadding, divergence)
}
