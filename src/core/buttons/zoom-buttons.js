import { select } from 'd3-selection'
import { BOX_CORNER_RADIUS } from './corner-radius'
import { getButtonPadding, getButtonSize, getMapDrawingExtent } from './button-utils'
import { makeButtonAccessible, prefersReducedMotion } from '../accessibility'

// The zoom buttons form one stack: only its outer corners are rounded, the + button on top and the - button below,
// with the optional button back to the first view under them.
const ZOOM_BUTTON_RADIUS = BOX_CORNER_RADIUS

const roundedButtonPath = (size, radius, { top, bottom }) => {
    const tl = top ? radius : 0
    const bl = bottom ? radius : 0
    return `M${tl},0 H${size - tl} ${tl ? `a${tl},${tl} 0 0 1 ${tl},${tl}` : ''} V${size - bl} ${bl ? `a${bl},${bl} 0 0 1 ${-bl},${bl}` : ''} H${bl} ${bl ? `a${bl},${bl} 0 0 1 ${-bl},${-bl}` : ''} V${tl} ${tl ? `a${tl},${tl} 0 0 1 ${tl},${-tl}` : ''} Z`
}

export const appendZoomButtons = (map) => {
    const svg = select('#' + map.svgId())
    const buttonSize = getButtonSize(map)

    svg.selectAll(':scope > .em-zoom-buttons').remove() // appended again by every redraw
    const buttonGroup = svg.append('g').attr('class', 'em-zoom-buttons').style('pointer-events', 'all')

    if (map.zoomButtonsPosition_) {
        const userPosition = map.zoomButtonsPosition_
        buttonGroup.attr('transform', `translate(${userPosition[0]}, ${userPosition[1]})`)
    } else {
        positionZoomButtons(map, buttonGroup, buttonSize)
    }

    const zoomInBtn = buttonGroup.append('g').attr('class', 'em-zoom-in em-button').style('cursor', 'pointer')
    zoomInBtn.append('title').text('Zoom in')
    zoomInBtn.append('path').attr('class', 'em-button-shape').attr('fill', 'white').attr('stroke', '#ccc').attr('d', roundedButtonPath(buttonSize, ZOOM_BUTTON_RADIUS, { top: true }))
    zoomInBtn
        .append('text')
        .attr('x', buttonSize / 2)
        .attr('y', buttonSize / 2 + buttonSize * 0.2)
        .text('+')

    const zoomOutBtn = buttonGroup
        .append('g')
        .attr('class', 'em-zoom-out em-button')
        .style('cursor', 'pointer')
        .attr('transform', `translate(0, ${buttonSize})`)
    zoomOutBtn.append('title').text('Zoom out')
    zoomOutBtn.append('path').attr('class', 'em-button-shape').attr('fill', 'white').attr('stroke', '#ccc').attr('d', roundedButtonPath(buttonSize, ZOOM_BUTTON_RADIUS, { bottom: !map.zoomButtonsReset_ }))
    zoomOutBtn
        .append('text')
        .attr('x', buttonSize / 2)
        .attr('y', buttonSize / 2 + buttonSize * 0.2)
        .text('-')

    onPress(zoomInBtn, () => zoomIn(map))
    onPress(zoomOutBtn, () => zoomOut(map))

    makeButtonAccessible(zoomInBtn, 'Zoom in')
    makeButtonAccessible(zoomOutBtn, 'Zoom out')

    if (map.zoomButtonsReset_) appendResetButton(map, buttonGroup, buttonSize)
}

/** Acts on a click, and on the touch itself: after a swipe a phone may not send the click which should follow. */
function onPress(button, action) {
    const act = (event) => {
        event.preventDefault()
        event.stopPropagation()
        action()
    }
    button.on('click', act).on('touchend', act)
}

// an arrow turning back anticlockwise, drawn in a 24 x 24 square
const RESET_ICON = 'M4 12a8 8 0 1 0 2.4-5.7L4 8.7 M4 4v4.7h4.7'

function appendResetButton(map, buttonGroup, buttonSize) {
    const label = typeof map.zoomButtonsReset_ === 'string' ? map.zoomButtonsReset_ : 'Reset view'
    const button = buttonGroup
        .append('g')
        .attr('class', 'em-zoom-reset em-button')
        .style('cursor', 'pointer')
        .attr('transform', `translate(0, ${buttonSize * 2})`)
    button.append('title').text(label)
    button.append('path').attr('class', 'em-button-shape').attr('fill', 'white').attr('stroke', '#ccc').attr('d', roundedButtonPath(buttonSize, ZOOM_BUTTON_RADIUS, { bottom: true }))
    const icon = buttonSize * 0.56
    button
        .append('path')
        .attr('class', 'em-button-icon')
        .attr('d', RESET_ICON)
        .attr('transform', `translate(${(buttonSize - icon) / 2}, ${(buttonSize - icon) / 2}) scale(${icon / 24})`)
        .attr('fill', 'none')
        .attr('stroke', '#333')
        .attr('stroke-width', 2.2)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
    onPress(button, () => map.resetView())
    makeButtonAccessible(button, label)
}

export function updateZoomButtonsPosition(map) {
    const svg = select('#' + map.svgId())
    if (svg.empty() || map.zoomButtonsPosition_) return

    const buttonGroup = svg.select('.em-zoom-buttons')
    if (buttonGroup.empty()) return

    positionZoomButtons(map, buttonGroup, getButtonSize(map))
}

function positionZoomButtons(map, buttonGroup, buttonSize) {
    const count = map.zoomButtonsReset_ ? 3 : 2
    const padding = getButtonPadding(map)
    const extent = getMapDrawingExtent(map)
    const ribbonOffsetY = map.showEstatRibbon_ ? 10 : 0
    buttonGroup.attr(
        'transform',
        `translate(${extent.x + extent.width - buttonSize - padding}, ${extent.y + extent.height - buttonSize * count - padding * 2 - ribbonOffsetY})`
    )
}

function zoomIn(map) {
    zoomBy(map, 2)
}

function zoomOut(map) {
    zoomBy(map, 0.5)
}

function zoomBy(map, factor) {
    const transition = map.svg_.transition()
    if (prefersReducedMotion()) transition.duration(0)
    transition.call(map.__zoomBehavior.scaleBy, factor)
}
