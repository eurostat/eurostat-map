import { getVariableName, wrapName } from '../../core/variable-names.js'
import { separateStackedParts } from '../legend-swatch'
import { select } from 'd3-selection'
import * as Legend from '../legend'
import { line } from 'd3-shape'
import { executeForAllInsets, getFontSizeFromClass, getLegendRegionsSelector } from '../../core/utils'
import { addCornerAnnotations, splitMultilineText, appendMultilineText } from './bivariate-annotations'
import { highlightBivariateRegions, unhighlightBivariateRegions } from './bivariate-highlight'
//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */

/**
 * A legend for choropleth-bivariate maps
 *
 * @param {MapInstance} map
 */
export const legend = function (map, config) {
    //build generic legend object for the map
    const out = Legend.legend(map)

    const defaultAnnotationOffsetsByRotation = {
        0: {
            topLeft: { x: 5, y: -13 },
            topRight: { x: 4, y: -7 },
            bottomLeft: { x: -15, y: 10 },
            bottomRight: { x: 25, y: -10 },
        },
        '-45': {
            topLeft: { x: 25, y: -13 },
            topRight: { x: -20, y: -35 },
            bottomLeft: { x: -15, y: 18 },
            bottomRight: { x: 25, y: -10 },
        },
    }
    const defaultNoDataYOffsetByRotation = { 0: 15, '-45': 45 }
    const hasConfiguredValue = (key) => {
        const currentConfig = out.layer?.legend_ || config
        return currentConfig?.[key] != null
    }

    const defaultAnnotationLineEndOffsetsByRotation = {
        0: { bottomRight: { x: -5, y: 10 } },
        '-45': { bottomRight: { x: -2, y: 6 }, topRight: { x: 18, y: 25 } },
    }

    const cloneAnnotationOffsets = (offsets) => ({
        topLeft: { ...offsets.topLeft },
        topRight: { ...offsets.topRight },
        bottomLeft: { ...offsets.bottomLeft },
        bottomRight: { ...offsets.bottomRight },
    })

    const cloneAnnotationLineEndOffsets = (offsets) => {
        if (!offsets || typeof offsets !== 'object') return undefined
        const outOffsets = {}
        Object.entries(offsets).forEach(([key, value]) => {
            if (value && typeof value === 'object') outOffsets[key] = { ...value }
        })
        return outOffsets
    }

    const applyRotationDependentDefaults = () => {
        const rotationKey = out.rotation === -45 ? '-45' : 0
        if (!hasConfiguredValue('annotationOffsets')) {
            out.annotationOffsets = cloneAnnotationOffsets(defaultAnnotationOffsetsByRotation[rotationKey])
        }
        if (!hasConfiguredValue('annotationLineEndOffsets')) {
            out.annotationLineEndOffsets = cloneAnnotationLineEndOffsets(defaultAnnotationLineEndOffsetsByRotation[rotationKey])
        }
        if (!hasConfiguredValue('noDataYOffset')) {
            out.noDataYOffset = defaultNoDataYOffsetByRotation[rotationKey]
        }
    }

    //size
    out.squareSize = 80

    //orientation
    out.rotation = 0

    //labels
    out.label1 = 'Variable 1'
    out.label2 = 'Variable 2'
    out.axisExtremes = {
        x: { low: 'Low', high: 'High' },
        y: { low: 'Low', high: 'High' },
    }
    out.showAxisExtremes = true

    //corner annotations
    out.annotations = {
        topLeft: undefined,
        topRight: undefined,
        bottomLeft: undefined,
        bottomRight: undefined,
    }
    out.annotationLineLength = {
        topLeft: 35,
        topRight: 18,
        bottomLeft: 32,
        bottomRight: 18,
    }
    out.annotationOffsets = cloneAnnotationOffsets(defaultAnnotationOffsetsByRotation[0])
    out.annotationLineEndOffsets = cloneAnnotationLineEndOffsets(defaultAnnotationLineEndOffsetsByRotation[0])
    //add extra distance between legend and no data item
    out.noDataYOffset = defaultNoDataYOffsetByRotation[0]

    //get the font size of the texts
    out.axisTitleFontSize = getFontSizeFromClass('em-bivariate-axis-title')

    //breaks
    out.breaks1 = undefined
    out.breaks2 = undefined
    out.tickLength = 5 // length of the ticks

    //axis
    out.yAxisLabelsOffset = { x: 0, y: 0 }
    out.xAxisLabelsOffset = { x: 0, y: 0 }

    //axis titles
    out.yAxisTitleOffset = { x: 0, y: 0 }
    out.xAxisTitleOffset = { x: 0, y: 0 }

    //override padding
    out.boxPadding = 5

    //arrows
    out.axisArrows = true // if set to true, arrows are drawn at the end of the axes
    out.axisArrowsBidirectional = false // if set to true, arrows are drawn at both ends of the axes
    out.arrowHeight = 5
    out.arrowWidth = 5
    out.arrowPadding = 12 // padding between arrow and axis label

    //override attribute values with config values
    if (config) for (let key in config) out[key] = config[key]

    if (config?.axisExtremes === false) {
        out.showAxisExtremes = false
    } else if (config?.axisExtremes) {
        out.axisExtremes = {
            x: { ...(out.axisExtremes?.x || {}), ...(config.axisExtremes.x || {}) },
            y: { ...(out.axisExtremes?.y || {}), ...(config.axisExtremes.y || {}) },
        }
    }

    if (config?.annotations) {
        out.annotations = { ...out.annotations, ...config.annotations }
    }

    const isAxisOptionEnabled = (option, axis) => {
        if (option && typeof option === 'object') return option[axis] !== false
        return option !== false
    }

    const hasAxisArrow = (axis) => isAxisOptionEnabled(out.axisArrows, axis)
    const hasAxisExtremes = (axis) => isAxisOptionEnabled(out.showAxisExtremes, axis)

    // Opt-in flag: unlike axisArrows/showAxisExtremes, a missing axis key here means "not enabled"
    // (not "enabled"), so { x: true } does not implicitly turn on the y axis too.
    const isBidirectionalOptionEnabled = (option, axis) => {
        if (option && typeof option === 'object') return option[axis] === true
        return option === true
    }
    const hasBidirectionalArrow = (axis) => hasAxisArrow(axis) && isBidirectionalOptionEnabled(out.axisArrowsBidirectional, axis)

    //@override
    out.update = function () {
        out.updateConfig()
        out.updateContainer()
        applyRotationDependentDefaults()

        // Horizontal shift to move everything right (adjust this value as needed)
        out._horizontalOffset = out.axisTitleFontSize + out.arrowPadding // Adjust this value to move the whole legend to the right

        // Remove previous content
        out.lgg.selectAll('*').remove()

        // Draw background box
        out.makeBackgroundBox()

        //titles
        if (out.title) out.addTitle()
        if (out.subtitle) out.addSubtitle()

        // The vertical position of the legend element
        out._y = out.boxPadding + (out.title ? out.titleFontSize + out.boxPadding : 0)

        // Square group with horizontal offset
        addSquares()

        // Break labels are opt-in: each axis is drawn only when its breaks array is supplied.
        addBreakLabels()

        out._xAxisArrowY = 0
        out._yAxisArrowX = 0
        if (hasAxisArrow('x') || hasAxisArrow('y')) {
            computeAxisArrowAnchors()
        }

        if (hasAxisExtremes('x') || hasAxisExtremes('y')) {
            addAxisEndpointLabels()
        }

        // Titles are positioned from final arrow geometry, so endpoint labels must exist first.
        addAxisTitles()

        if (hasAxisArrow('x') || hasAxisArrow('y')) {
            addAxisArrows()
        }
        addCornerAnnotations(out)

        // Arrow defs
        const arrowDefs = out.lgg.append('defs')
        arrowDefs
            .append('marker')
            .attr('viewBox', `0 0 ${out.arrowWidth} ${out.arrowHeight}`)
            .attr('id', 'em-bivariate-arrowhead')
            .attr('class', 'em-bivariate-arrowhead')
            .attr('refX', 0)
            .attr('refY', out.arrowHeight / 2)
            .attr('markerWidth', out.arrowWidth)
            .attr('markerHeight', out.arrowHeight)
            .attr('orient', 'auto')
            .append('path')
            .attr('d', `M 0 0 L ${out.arrowWidth} ${out.arrowHeight / 2} L 0 ${out.arrowHeight}`)
            .attr('markerUnits', 'userSpaceOnUse')

        // Reverse-facing arrowhead, used at the start of an axis when that axis is bidirectional.
        arrowDefs
            .append('marker')
            .attr('viewBox', `0 0 ${out.arrowWidth} ${out.arrowHeight}`)
            .attr('id', 'em-bivariate-arrowhead-start')
            .attr('class', 'em-bivariate-arrowhead')
            .attr('refX', out.arrowWidth)
            .attr('refY', out.arrowHeight / 2)
            .attr('markerWidth', out.arrowWidth)
            .attr('markerHeight', out.arrowHeight)
            .attr('orient', 'auto')
            .append('path')
            .attr('d', `M ${out.arrowWidth} 0 L 0 ${out.arrowHeight / 2} L ${out.arrowWidth} ${out.arrowHeight}`)
            .attr('markerUnits', 'userSpaceOnUse')

        // The square with its labels and arrows is one part of the legend: group it, so that the titles above it and
        // the 'no data' box below it can be kept clear of it
        const graphic = out.lgg.append('g').attr('class', 'em-bivariate-graphic').node()
        for (const child of [...out.lgg.node().children]) {
            if (child.tagName === 'g' && child !== graphic && child.id !== 'em-legend-titles') graphic.appendChild(child)
        }

        // 'No data' legend box
        if (out.noData) {
            addNoDataElement()
        }
        separateStackedParts(out.lgg.node())

        // Set legend box dimensions
        setBivariateLegendBoxDimension()
    }

    function setBivariateLegendBoxDimension() {
        if (!out.lgg.node()) return

        const fullBBox = out.lgg.node().getBBox({ stroke: true })
        let x = fullBBox.x
        let y = fullBBox.y
        let width = fullBBox.width
        let height = fullBBox.height

        // With rotation -45, the transformed corner-annotation group can create oversized
        // empty bbox corners. Build an accurate bbox from transformed child geometry.
        if (out.rotation === -45) {
            const annotationsGroup = out.lgg.select('.bivariate-corner-annotations')
            if (!annotationsGroup.empty()) {
                const previousDisplay = annotationsGroup.style('display')
                annotationsGroup.style('display', 'none')
                const baseBBox = out.lgg.node().getBBox({ stroke: true })
                annotationsGroup.style('display', previousDisplay || null)

                const annotationBBox = getAccurateTransformedChildrenBBox(annotationsGroup.node(), out.lgg.node())
                const mergedBBox = annotationBBox ? unionBBox(baseBBox, annotationBBox) : baseBBox

                // Keep horizontal extent from full bbox (avoids left/right clipping),
                // but use trimmed vertical bounds to remove oversized top/bottom whitespace.
                x = fullBBox.x
                y = mergedBBox.y
                width = fullBBox.width
                height = mergedBBox.height

                // Fine-tune: trim a bit more top padding for the rotated (-45) layout.
                const topTrim = 60
                const hasBottomLeftAnnotation = typeof out.annotations?.bottomLeft === 'string' && out.annotations.bottomLeft.trim().length > 0
                const bottomExtraBase = out.noData ? 8 : -8
                const bottomExtra = bottomExtraBase - (hasBottomLeftAnnotation ? 30 : 0)
                const baseSideTrim = 10
                const leftTrim = baseSideTrim + (hasBottomLeftAnnotation ? 20 : 0)
                const rightTrim = baseSideTrim

                // Reduce left/right whitespace while keeping annotation content visible.
                x += leftTrim
                width = Math.max(0, width - leftTrim - rightTrim)

                y += topTrim
                height = Math.max(0, height - topTrim + bottomExtra)
            }
        }

        const p = out.boxPadding
        out.svg
            .select('#em-legend-background')
            .attr('x', x - p)
            .attr('y', y - p)
            .attr('width', width + 2 * p)
            .attr('height', height + 2 * p)

        out.applyPosition()
    }

    function unionBBox(a, b) {
        const minX = Math.min(a.x, b.x)
        const minY = Math.min(a.y, b.y)
        const maxX = Math.max(a.x + a.width, b.x + b.width)
        const maxY = Math.max(a.y + a.height, b.y + b.height)
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
    }

    function getAccurateTransformedChildrenBBox(groupNode, containerNode) {
        if (!groupNode || !containerNode || !groupNode.getScreenCTM || !containerNode.getScreenCTM) return null

        const groupScreenCTM = groupNode.getScreenCTM()
        const containerScreenCTM = containerNode.getScreenCTM()
        if (!groupScreenCTM || !containerScreenCTM) return null

        // Convert points from annotation-group local coordinates to legend-group local coordinates.
        const matrix = containerScreenCTM.inverse().multiply(groupScreenCTM)

        const children = Array.from(groupNode.children || [])
        let minX = Infinity
        let minY = Infinity
        let maxX = -Infinity
        let maxY = -Infinity

        children.forEach((child) => {
            if (!child.getBBox) return
            let bb
            try {
                bb = child.getBBox()
            } catch {
                return
            }

            const corners = [
                transformPoint(matrix, bb.x, bb.y, containerNode),
                transformPoint(matrix, bb.x + bb.width, bb.y, containerNode),
                transformPoint(matrix, bb.x, bb.y + bb.height, containerNode),
                transformPoint(matrix, bb.x + bb.width, bb.y + bb.height, containerNode),
            ]

            corners.forEach((p) => {
                minX = Math.min(minX, p.x)
                minY = Math.min(minY, p.y)
                maxX = Math.max(maxX, p.x)
                maxY = Math.max(maxY, p.y)
            })
        })

        if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
            return null
        }

        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
    }

    function transformPoint(matrix, x, y, node) {
        const svg = node.ownerSVGElement
        if (svg && svg.createSVGPoint) {
            const p = svg.createSVGPoint()
            p.x = x
            p.y = y
            const tp = p.matrixTransform(matrix)
            return { x: tp.x, y: tp.y }
        }
        const tp = new DOMPoint(x, y).matrixTransform(matrix)
        return { x: tp.x, y: tp.y }
    }

    function addNoDataElement() {
        const noDataYOffset =
            out.rotation === 0 ? out.noDataYOffset + out.squareSize / out.map.numberOfClasses_ + out.arrowHeight / 2 : out.noDataYOffset

        const noDataY =
            out.rotation === 0 ? out._y + out.squareSize + noDataYOffset : out._y + 1.4142 * out.squareSize + out.boxPadding * 2 + noDataYOffset

        const container = out.lgg
            .append('g')
            .attr('class', 'em-no-data-legend')
            .attr('transform', `translate(${out.boxPadding}, ${noDataY + (out.rotation == 0 ? 0 : -10)})`)

        const highlightNd = (map) => {
            const selector = getLegendRegionsSelector(map)
            const dimmedFill = Legend.getDimmedFill(map)
            const allRegions = map.svg_.selectAll(selector).selectAll('[ecl1]')
            allRegions.each(function () {
                const sel = select(this)
                if (!sel.attr('data-fill')) sel.attr('data-fill', sel.style('fill'))
            })
            allRegions.style('fill', dimmedFill)
            allRegions.filter("[nd='nd']").each(function () {
                select(this).style('fill', select(this).attr('data-fill'))
            })
        }

        const unhighlightNd = (map) => {
            const selector = getLegendRegionsSelector(map)
            map.svg_
                .selectAll(selector)
                .selectAll('[ecl1]')
                .each(function () {
                    const sel = select(this)
                    const original = sel.attr('data-fill')
                    if (original) sel.style('fill', original)
                })
        }

        out.appendNoDataLegend(container, out.noDataText, highlightNd, unhighlightNd)
    }

    function addSquares() {
        const lgg = out.lgg
        const numberOfClasses = out.map.numberOfClasses_ || 3
        const sz = out.squareSize / numberOfClasses
        const xc = out.rotation === 0 ? 0 : 0.7071 * out.squareSize + out.boxPadding
        const initialX = 0

        const square = lgg
            .append('g')
            .attr('class', 'bivariate-squares-chart')
            .attr(
                'transform',
                `translate(${out.boxPadding + out._horizontalOffset},${xc + out._y}) rotate(${out.rotation}) translate(${out.boxPadding},0)`
            )

        // Draw rectangles
        for (let i = 0; i < numberOfClasses; i++) {
            for (let j = 0; j < numberOfClasses; j++) {
                const ecl1 = numberOfClasses - i - 1
                const ecl2 = numberOfClasses - j - 1
                const fill = out.map.classToFillStyle_(ecl1, ecl2)

                square
                    .append('rect')
                    .attr('class', 'em-bivariate-square')
                    .attr('x', initialX + (numberOfClasses - 1 - i) * sz)
                    .attr('y', j * sz)
                    .attr('width', sz)
                    .attr('height', sz)
                    .style('fill', fill)
                    .property('__emName', `${out.label1 || 'First variable'}: class ${ecl1 + 1} of ${numberOfClasses}. ${out.label2 || 'Second variable'}: class ${ecl2 + 1} of ${numberOfClasses}.`)
                    .on('mouseover', function () {
                        highlightBivariateRegions(out.map, ecl1, ecl2)
                        if (out.map.insetTemplates_) {
                            executeForAllInsets(out.map.insetTemplates_, out.map.svgId, highlightBivariateRegions, ecl1, ecl2)
                        }
                        select(this).raise() // raise legend square to avoid stroke issue
                    })
                    .on('mouseout', function () {
                        unhighlightBivariateRegions(out.map)
                        if (out.map.insetTemplates_) {
                            executeForAllInsets(out.map.insetTemplates_, out.map.svgId, unhighlightBivariateRegions, ecl1, ecl2)
                        }
                    })
            }
        }

        // Frame
        square
            .append('rect')
            .attr('class', 'em-bivariate-frame')
            .attr('x', initialX)
            .attr('y', 0)
            .attr('width', out.squareSize)
            .attr('height', out.squareSize)
            .attr('stroke-width', 0.7)
    }

    function addBreakLabels() {
        const xc = out.rotation === 0 ? 0 : 0.7071 * out.squareSize + out.boxPadding
        const initialX = 0
        const numberOfClasses = out.map.numberOfClasses()
        const sz = out.squareSize / numberOfClasses

        // group with horizontal offset
        const breakLabels = out.lgg
            .append('g')
            .attr('class', 'bivariate-break-labels')
            .attr(
                'transform',
                `translate(${out.boxPadding + out._horizontalOffset},${xc + out._y}) rotate(${out.rotation}) translate(${out.boxPadding},0)`
            )
        if (out.breaks1) {
            for (let i = 0; i < out.breaks1.length; i++) {
                const x = initialX + sz * (i + 1)
                const y = out.squareSize + out.tickLength + getFontSizeFromClass('em-bivariate-tick-label')

                breakLabels
                    .append('text')
                    .attr('class', 'em-bivariate-tick-label')
                    .attr('x', x + out.xAxisLabelsOffset.x)
                    .attr('y', y + out.xAxisLabelsOffset.y)
                    .text(out.breaks1[i])

                breakLabels
                    .append('line')
                    .attr('class', 'em-bivariate-tick')
                    .attr('x1', x)
                    .attr('x2', x)
                    .attr('y1', out.squareSize)
                    .attr('y2', out.squareSize + out.tickLength)
            }
        }

        // Draw breaks labels 2 (Y axis)
        if (out.breaks2) {
            for (let i = 0; i < out.breaks2.length; i++) {
                const x = initialX
                const y = sz * (i + 2) - sz

                breakLabels
                    .append('text')
                    .attr('class', 'em-bivariate-tick-label')
                    .attr('x', x + out.yAxisLabelsOffset.x)
                    .attr('y', y - out.yAxisLabelsOffset.y - (out.tickLength + 2))
                    .text([...out.breaks2].reverse()[i])
                    .attr('text-anchor', 'middle')
                    .attr('transform', `rotate(-90, ${x}, ${y})`)

                breakLabels
                    .append('line')
                    .attr('class', 'em-bivariate-tick')
                    .attr('x1', x)
                    .attr('x2', x - out.tickLength)
                    .attr('y1', y)
                    .attr('y2', y)
            }
        }
    }

    // a label of the author's as it is written; otherwise a name found for the variable, wrapped
    function axisTitleLines(index) {
        const key = index ? 'label2' : 'label1'
        if ((out.layer || out.map).legend_?.[key] !== undefined || config?.[key] !== undefined) return splitMultilineText(out[key])
        const layer = out.layer || out.map
        const keys = [
            layer.getEncodingStat?.('x', layer.getEncodingStat?.('v1', 'v1')) || 'v1',
            layer.getEncodingStat?.('y', layer.getEncodingStat?.('v2', 'v2')) || 'v2',
        ]
        const name = getVariableName(out.map, keys[index], keys)
        return name ? wrapName(name, 26, 2) : splitMultilineText(out[key])
    }

    function addAxisTitles() {
        const xc = out.rotation === 0 ? 0 : 0.7071 * out.squareSize + out.boxPadding

        const axisTitles = out.lgg
            .append('g')
            .attr('class', 'bivariate-axis-titles')
            .attr(
                'transform',
                `translate(${out.boxPadding + out._horizontalOffset},${xc + out._y}) rotate(${out.rotation}) translate(${out.boxPadding},0)`
            )

        const spans = computeAxisArrowSpans()

        // X axis title centered on the X arrow segment and placed below arrow + endpoint labels.
        const xAxisTitlePadding = 7
        let xAxisTitleX = (spans.xStart + spans.xEnd) / 2
        let xAxisTitleY = hasAxisArrow('x') ? out._xAxisArrowY + out.arrowHeight + xAxisTitlePadding : out.squareSize + 8 + xAxisTitlePadding

        const xLowNode = out.lgg.select('.em-bivariate-axis-end-label-x-low').node()
        const xHighNode = out.lgg.select('.em-bivariate-axis-end-label-x-high').node()
        const xLowBBox = xLowNode && typeof xLowNode.getBBox === 'function' ? xLowNode.getBBox() : null
        const xHighBBox = xHighNode && typeof xHighNode.getBBox === 'function' ? xHighNode.getBBox() : null
        const xLabelsBottom = Math.max(xLowBBox ? xLowBBox.y + xLowBBox.height : -Infinity, xHighBBox ? xHighBBox.y + xHighBBox.height : -Infinity)
        if (Number.isFinite(xLabelsBottom)) {
            xAxisTitleY = Math.max(xAxisTitleY, xLabelsBottom + xAxisTitlePadding)
        }

        if (out.xAxisTitleOffset) xAxisTitleX += out.xAxisTitleOffset.x
        if (out.xAxisTitleOffset) xAxisTitleY += out.xAxisTitleOffset.y
        const xAxisTitle = axisTitles
            .append('text')
            .attr('class', 'em-bivariate-axis-title em-bivariate-axis-title-x')
            .attr('x', xAxisTitleX)
            .attr('y', xAxisTitleY)
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'hanging')
            .attr('alignment-baseline', 'hanging')
        appendMultilineText(xAxisTitle, axisTitleLines(0), xAxisTitleX, false)

        // Y axis title centered on the Y arrow segment and placed outside arrow + endpoint labels.
        const yAxisTitlePadding = 12
        const yAxisTitleLines = axisTitleLines(1)
        let yAxisTitleX = out._yAxisArrowX - (hasAxisArrow('y') ? out.arrowHeight + yAxisTitlePadding : 8 + yAxisTitlePadding)
        let yAxisTitleY = (spans.yStart + spans.yEnd) / 2

        const yLowNode = out.lgg.select('.em-bivariate-axis-end-label-y-low').node()
        const yHighNode = out.lgg.select('.em-bivariate-axis-end-label-y-high').node()
        const yLowBBox = yLowNode && typeof yLowNode.getBBox === 'function' ? yLowNode.getBBox() : null
        const yHighBBox = yHighNode && typeof yHighNode.getBBox === 'function' ? yHighNode.getBBox() : null
        const yLabelsLeft = Math.min(yLowBBox ? yLowBBox.x : Infinity, yHighBBox ? yHighBBox.x : Infinity)
        if (Number.isFinite(yLabelsLeft)) {
            yAxisTitleX = Math.min(yAxisTitleX, yLabelsLeft - yAxisTitlePadding)
        }
        if (yAxisTitleLines.length > 1) {
            const multilineHalfDepth = ((yAxisTitleLines.length - 1) * out.axisTitleFontSize * 1.15) / 2
            yAxisTitleX -= multilineHalfDepth + 3
        }

        if (out.yAxisTitleOffset) yAxisTitleX += out.yAxisTitleOffset.x
        if (out.yAxisTitleOffset) yAxisTitleY += out.yAxisTitleOffset.y
        const yAxisTitle = axisTitles
            .append('text')
            .attr('class', 'em-bivariate-axis-title em-bivariate-axis-title-y')
            .attr('x', yAxisTitleX)
            .attr('y', yAxisTitleY)
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'middle')
        appendMultilineText(yAxisTitle, yAxisTitleLines, yAxisTitleX)

        const yAxisTitleRotation = out.rotation === -45 ? 90 : -90
        yAxisTitle.attr('transform', `rotate(${yAxisTitleRotation} ${yAxisTitleX} ${yAxisTitleY})`)
    }

    function addAxisEndpointLabels() {
        const xc = out.rotation === 0 ? 0 : 0.7071 * out.squareSize + out.boxPadding
        const initialX = 0

        const axisLabels = out.lgg
            .append('g')
            .attr('class', 'bivariate-axis-endpoint-labels')
            .attr(
                'transform',
                `translate(${out.boxPadding + out._horizontalOffset},${xc + out._y}) rotate(${out.rotation}) translate(${out.boxPadding},0)`
            )

        let xAxisLineY = out.squareSize + out.tickLength
        if (Array.isArray(out.breaks1) && out.breaks1.length) {
            xAxisLineY += getFontSizeFromClass('em-bivariate-tick-label') / 1.5
        }

        let yAxisLineX = -out.tickLength
        if (Array.isArray(out.breaks2) && out.breaks2.length) {
            yAxisLineX -= getFontSizeFromClass('em-bivariate-tick-label') / 1.5
        }

        const xLabelY = hasAxisArrow('x') ? out._xAxisArrowY : xAxisLineY + 8
        // Keep Y-axis endpoint labels clear of left-side annotation callout lines.
        const yLabelX = hasAxisArrow('y') ? out._yAxisArrowX : yAxisLineX - 8 - 4

        if (hasAxisExtremes('x')) {
            axisLabels
                .append('text')
                .attr('class', 'em-bivariate-axis-end-label em-bivariate-axis-end-label-x-low')
                .attr('x', initialX)
                .attr('y', xLabelY)
                .text(out.axisExtremes?.x?.low || 'Low')
                .attr('text-anchor', 'middle')
                .attr('dominant-baseline', hasAxisArrow('x') ? 'middle' : 'hanging')

            axisLabels
                .append('text')
                .attr('class', 'em-bivariate-axis-end-label em-bivariate-axis-end-label-x-high')
                .attr('x', initialX + out.squareSize)
                .attr('y', xLabelY)
                .text(out.axisExtremes?.x?.high || 'High')
                .attr('text-anchor', 'middle')
                .attr('dominant-baseline', hasAxisArrow('x') ? 'middle' : 'hanging')
        }

        if (hasAxisExtremes('y')) {
            axisLabels
                .append('text')
                .attr('class', 'em-bivariate-axis-end-label em-bivariate-axis-end-label-y-low')
                .attr('x', yLabelX)
                .attr('y', out.squareSize)
                .text(out.axisExtremes?.y?.low || 'Low')
                .attr('text-anchor', 'middle')
                .attr('dominant-baseline', 'middle')

            axisLabels
                .append('text')
                .attr('class', 'em-bivariate-axis-end-label em-bivariate-axis-end-label-y-high')
                .attr('x', yLabelX)
                .attr('y', 0)
                .text(out.axisExtremes?.y?.high || 'High')
                .attr('text-anchor', 'middle')
                .attr('dominant-baseline', 'middle')
        }
    }

    function addAxisArrows() {
        const xc = out.rotation === 0 ? 0 : 0.7071 * out.squareSize + out.boxPadding

        // group with horizontal offset
        const axisArrows = out.lgg
            .append('g')
            .attr('class', 'bivariate-axis-arrows')
            .attr(
                'transform',
                `translate(${out.boxPadding + out._horizontalOffset},${xc + out._y}) rotate(${out.rotation}) translate(${out.boxPadding},0)`
            )

        const spans = computeAxisArrowSpans()
        // X axis arrow
        if (hasAxisArrow('x')) {
            axisArrows
                .append('path')
                .attr('class', 'em-bivariate-axis-arrow em-bivariate-axis-arrow-x')
                .attr(
                    'd',
                    line()([
                        [spans.xStart, out._xAxisArrowY],
                        [spans.xEnd, out._xAxisArrowY],
                    ])
                )
                .attr('marker-start', hasBidirectionalArrow('x') ? 'url(#em-bivariate-arrowhead-start)' : null)
                .attr('marker-end', 'url(#em-bivariate-arrowhead)')
        }

        // Y axis arrow
        if (hasAxisArrow('y')) {
            axisArrows
                .append('path')
                .attr('class', 'em-bivariate-axis-arrow em-bivariate-axis-arrow-y')
                .attr(
                    'd',
                    line()([
                        [out._yAxisArrowX, spans.yStart],
                        [out._yAxisArrowX, spans.yEnd],
                    ])
                )
                .attr('marker-start', hasBidirectionalArrow('y') ? 'url(#em-bivariate-arrowhead-start)' : null)
                .attr('marker-end', 'url(#em-bivariate-arrowhead)')
        }
    }

    function computeAxisArrowSpans() {
        const initialX = 0
        const labelGap = 6
        const arrowTipClearance = Math.max(0, out.arrowWidth || 0)

        const xLowNode = out.lgg.select('.em-bivariate-axis-end-label-x-low').node()
        const xHighNode = out.lgg.select('.em-bivariate-axis-end-label-x-high').node()
        const xLowBBox = xLowNode && typeof xLowNode.getBBox === 'function' ? xLowNode.getBBox() : null
        const xHighBBox = xHighNode && typeof xHighNode.getBBox === 'function' ? xHighNode.getBBox() : null

        const bidirX = hasBidirectionalArrow('x')
        let xStart = initialX
        let xEnd = initialX + out.squareSize
        if (hasAxisExtremes('x') && xLowBBox && xHighBBox) {
            xStart = Math.max(initialX, xLowBBox.x + xLowBBox.width + labelGap + (bidirX ? arrowTipClearance : 0))
            xEnd = Math.min(initialX + out.squareSize, xHighBBox.x - labelGap - arrowTipClearance)
        } else if (!hasAxisExtremes('x')) {
            // Keep arrowhead inside axis extent when endpoint labels are hidden.
            xStart = bidirX ? initialX + arrowTipClearance : initialX
            xEnd = Math.max(xStart, initialX + out.squareSize - arrowTipClearance)
        }
        if (xEnd <= xStart) {
            xStart = initialX
            xEnd = initialX + out.squareSize
        }

        const yLowNode = out.lgg.select('.em-bivariate-axis-end-label-y-low').node()
        const yHighNode = out.lgg.select('.em-bivariate-axis-end-label-y-high').node()
        const yLowBBox = yLowNode && typeof yLowNode.getBBox === 'function' ? yLowNode.getBBox() : null
        const yHighBBox = yHighNode && typeof yHighNode.getBBox === 'function' ? yHighNode.getBBox() : null

        const bidirY = hasBidirectionalArrow('y')
        let yStart = out.squareSize
        let yEnd = 0
        if (hasAxisExtremes('y') && yLowBBox && yHighBBox) {
            yStart = Math.min(out.squareSize, yLowBBox.y - labelGap - (bidirY ? arrowTipClearance : 0))
            yEnd = Math.max(0, yHighBBox.y + yHighBBox.height + labelGap + arrowTipClearance)
        } else if (!hasAxisExtremes('y')) {
            // Keep arrowhead inside axis extent when endpoint labels are hidden.
            yStart = bidirY ? Math.max(0, out.squareSize - arrowTipClearance) : out.squareSize
            yEnd = Math.min(yStart, arrowTipClearance)
        }
        if (yStart <= yEnd) {
            yStart = out.squareSize
            yEnd = 0
        }

        return { xStart, xEnd, yStart, yEnd }
    }

    function computeAxisArrowAnchors() {
        out._xAxisArrowY = out.squareSize + out.tickLength + out.arrowPadding
        if (Array.isArray(out.breaks1) && out.breaks1.length) {
            out._xAxisArrowY += getFontSizeFromClass('em-bivariate-tick-label')
        }
        if (out.rotation === -45) {
            out._xAxisArrowY -= 6
        }

        out._yAxisArrowX = -out.tickLength - out.arrowPadding
        if (Array.isArray(out.breaks2) && out.breaks2.length) {
            out._yAxisArrowX -= getFontSizeFromClass('em-bivariate-tick-label')
        }
    }

    return out
}
