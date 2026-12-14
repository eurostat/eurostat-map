// A swipe comparison: a second set of colours for the regions, shown to the left of a vertical divider which the
// reader drags (or moves with the arrow keys) across the map. Enabled on a built map with map.swipeCompare(options).
import { pointer, select } from 'd3-selection'
import { zoomIdentity } from 'd3-zoom'

const FAR = 100000 // beyond any map, in its own coordinates
const KNOB = 22 // radius of the handle, in pixels: large enough for a finger
const STEP = 0.05 // of the width, for each press of an arrow key

/**
 * @param {object} map eurostat-map instance, built
 * @param {object|false} options false removes the comparison
 * @param {(id: string, feature: object) => string} options.fill the other colour of a region
 * @param {string[]} [options.labels] what is shown on the left and on the right, e.g. two years
 * @param {number} [options.position] where the divider starts, from 0 (left) to 1. @default 0.5
 * @param {string} [options.label] what the handle is called, for screen readers
 * @param {string[]} [options.leftLayers] CSS selectors of drawn layers (inside the map) to show only left of the divider, such as symbols of the other election
 * @param {string[]} [options.rightLayers] CSS selectors of drawn layers to show only right of the divider
 * @param {(position: number) => void} [options.onChange]
 */
export function swipeCompare(map, options) {
    const svg = map.svg_
    if (!svg) return
    removeSwipeCompare(map)
    if (!options) return
    const id = map.svgId_
    const drawing = svg.select('#em-drawing-' + id)
    const zoomGroup = svg.select('#em-zoom-group-' + id)
    const regions = zoomGroup.node()?.querySelector('#em-user-regions, #em-nutsrg')
    if (!regions) return

    // the same shapes again, over the first, in their other colours; they leave the pointer to those beneath
    const copy = regions.cloneNode(true)
    copy.removeAttribute('id')
    copy.setAttribute('class', `${regions.getAttribute('class') || ''} em-swipe-regions`.trim())
    const originals = regions.querySelectorAll('path')
    copy.querySelectorAll('path').forEach((path, i) => {
        const feature = originals[i].__data__
        path.removeAttribute('id')
        path.style.fill = options.fill(feature?.properties?.id, feature)
    })
    copy.style.pointerEvents = 'none'
    // a region hovered shows its highlight on the other colours too, where they lie over the first
    const copies = [...copy.querySelectorAll('path')]
    const listeners = new AbortController() // taken off again with the comparison
    originals.forEach((path, i) => {
        const other = copies[i]
        if (!other) return
        other.style.pointerEvents = 'none'
        const rest = other.style.fill
        const { signal } = listeners
        path.addEventListener('mouseover', () => map.tooltip_?.omitRegions?.includes(path.__data__?.properties?.id) || (other.style.fill = map.hoverColor_), { signal })
        path.addEventListener('mouseout', () => (other.style.fill = rest), { signal })
    })
    const clipId = `${id}-swipe-clip`
    const clip = select(copy.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'clipPath')).attr('id', clipId).attr('class', 'em-swipe-clip')
    const rect = clip.append('rect').attr('x', -FAR).attr('y', -FAR).attr('height', 2 * FAR)
    zoomGroup.node().appendChild(clip.node())
    // layers of symbols which also change with the divider: one set left of it, the other right of it
    const rightClipId = `${id}-swipe-clip-right`
    const rightClip = select(copy.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'clipPath')).attr('id', rightClipId).attr('class', 'em-swipe-clip')
    const rightRect = rightClip.append('rect').attr('y', -FAR).attr('height', 2 * FAR).attr('width', 2 * FAR)
    zoomGroup.node().appendChild(rightClip.node())
    for (const [selectors, clipOf] of [
        [options.leftLayers, clipId],
        [options.rightLayers, rightClipId],
    ]) {
        for (const selector of selectors || []) {
            zoomGroup.node().querySelectorAll(selector).forEach((layer) => {
                layer.setAttribute('clip-path', `url(#${clipOf})`)
                layer.setAttribute('data-swiped', '')
            })
        }
    }
    const holder = copy.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g')
    holder.setAttribute('class', 'em-swipe-holder')
    holder.setAttribute('clip-path', `url(#${clipId})`)
    holder.appendChild(copy)
    regions.after(holder)

    const width = map.width_
    const height = map.height_
    const divider = drawing.append('g').attr('class', 'em-swipe')
    divider.append('line').attr('class', 'em-swipe-line').attr('y1', 0).attr('y2', height)
    const [leftText, rightText] = options.labels || []
    for (const [text, side] of [
        [leftText, -1],
        [rightText, 1],
    ]) {
        if (!text) continue
        const label = divider.append('text').attr('class', 'em-swipe-label').attr('x', side * 10).attr('y', height * 0.62 - KNOB - 12)
        label.attr('text-anchor', side < 0 ? 'end' : 'start').text(text)
    }
    // (the handle is a control: left out of exported images, which keep the divider and its labels)
    const knob = divider
        .append('g')
        .attr('class', 'em-swipe-handle em-button')
        .attr('role', 'slider')
        .attr('tabindex', 0)
        .attr('aria-label', options.label || 'Comparison divider')
        .attr('aria-orientation', 'horizontal')
        .attr('aria-valuemin', 0)
        .attr('aria-valuemax', 100)
        .attr('transform', `translate(0, ${height * 0.62})`)
    knob.append('circle').attr('r', KNOB)
    knob.append('path').attr('class', 'em-swipe-arrows').attr('d', 'M-5,-8 L-13,0 L-5,8 M5,-8 L13,0 L5,8')

    const state = { position: options.position ?? 0.5, rect, rightRect, divider, knob, copy, listeners }
    map.__swipe = state
    const move = (position) => {
        state.position = Math.max(0, Math.min(1, position))
        updateSwipeCompare(map)
        options.onChange?.(state.position)
    }
    const drag = (event) => move(pointer(event, drawing.node())[0] / width)
    divider
        .on('pointerdown', (event) => {
            event.preventDefault()
            event.stopPropagation()
            divider.node().setPointerCapture?.(event.pointerId)
            state.dragging = true
        })
        .on('pointermove', (event) => state.dragging && drag(event))
        .on('pointerup pointercancel', () => (state.dragging = false))
        // a finger on the handle moves it, and neither the map nor the page
        .on('touchstart touchmove', (event) => {
            event.preventDefault()
            event.stopPropagation()
        })
    knob.on('keydown', (event) => {
        const to = { ArrowLeft: state.position - STEP, ArrowRight: state.position + STEP, Home: 0, End: 1 }[event.key]
        if (to === undefined) return
        event.preventDefault()
        event.stopPropagation()
        move(to)
    })
    updateSwipeCompare(map)
}

/** Keeps the divider and the clip of the other colours in step with each other and with the zoom. */
export function updateSwipeCompare(map) {
    const state = map.__swipe
    if (!state) return
    const x = state.position * map.width_
    const t = map.__lastTransform || zoomIdentity
    state.divider.attr('transform', `translate(${x}, 0)`)
    state.rect.attr('width', Math.max(0, (x - t.x) / t.k + FAR))
    state.rightRect.attr('x', (x - t.x) / t.k)
    state.knob.attr('aria-valuenow', Math.round(state.position * 100))
}

export function removeSwipeCompare(map) {
    map.__swipe?.listeners.abort()
    delete map.__swipe
    const svg = map.svg_?.node?.()
    svg?.querySelectorAll('[data-swiped]').forEach((node) => {
        node.removeAttribute('clip-path')
        node.removeAttribute('data-swiped')
    })
    svg?.querySelectorAll('.em-swipe, .em-swipe-holder, .em-swipe-clip').forEach((node) => node.remove())
}
