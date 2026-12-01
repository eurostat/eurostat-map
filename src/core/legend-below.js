import { isCompact } from './layout-profile'

export const EDGE = 8 // px between the legend and the edge of the map
const GAP = 8 // px between the map and the first legend, and between legends
const ITEM_GAP = 12 // px between legend items written side by side
const LINE_GAP = 4 // px between lines of legend items

// the parts which list categories, one below another: only these are rewritten side by side (the swatches of a class
// scale, say, have their places)
const LIST_PARTS = '.em-legend-categorical, .em-category-shading-legend, .em-pie-color-legend, .em-mushroom-color-legend'

// the size legends of the various map types: guides to the symbols, read after the colours
const SIZE_PARTS = '.em-size-legend-container, .em-pie-size-legend, .em-mushroom-size-legend'

/** Whether the legends of the compact layout are to be a key above the map: `legendCompactPosition('above')`. */
export const legendsAboveMap = (map) => legendsBelowMap(map) && map.legendCompactPosition_ === 'above'

/**
 * Whether the legends of a map sit below it, not on it: in the compact layout a legend on the map hides much of
 * a small map. Not when the author asked to `keep` the configured placement (`legendCompactPosition('keep')`),
 * or when the legends are behind a toggle button (they float over the map when opened).
 * @param {*} map owning map
 * @returns {boolean}
 */
export const legendsBelowMap = function (map) {
    return !!map && isCompact(map) && map.legendCompactPosition_ !== 'keep' && !map.legendButton_
}

/**
 * Stack the legends of a map under it, left aligned, and return the height they need under the map (0 when none is
 * placed there). Positions are in svg coordinates, as every legend's are.
 *
 * With `legendCompactPosition('above')` the legends become a compact key above the map instead: their items are written
 * side by side, in as many lines as they need, at negative y (the layout extends the viewBox upwards by
 * `map._legendsAboveHeight_`). Size legends stay under the map, next to the symbols they explain.
 * @param {*} map owning map
 * @param {number} mapBottom svg y of the bottom edge of the map
 * @returns {number}
 */
export const placeLegendsBelow = function (map, mapBottom) {
    map._legendsAboveHeight_ = 0
    if (!legendsBelowMap(map)) return 0
    const legends = new Set()
    ;(map.layers_ || []).forEach((layer) => {
        const legend = layer.legendObj_
        // a legend drawn into a container the caller manages is theirs to position
        if (legend?.lgg && !legend.lgg.empty() && !legend._hasExternalSvgId) legends.add(legend)
    })
    if (legendsAboveMap(map)) return placeAsKey(map, [...legends], mapBottom)
    let y = mapBottom + GAP
    let placed = 0
    legends.forEach((legend) => {
        const node = legend.lgg.node()
        if (node.style.display === 'none') return
        let box
        try {
            box = node.getBBox()
        } catch (e) {
            return
        }
        if (!box.width && !box.height) return
        legend.lgg.attr('transform', `translate(${EDGE - box.x},${y - box.y})`)
        y += box.height + GAP
        placed++
    })
    map._legendsBelowMap_ = placed > 0
    return placed ? y - mapBottom : 0
}

/**
 * The titles, then the legends as a key, above the map; the size legends under it. Returns the height used under the
 * map.
 */
function placeAsKey(map, legends, mapBottom) {
    const upper = [] // [part, its box], in the order they are read
    const lower = []
    // a key held to a few lines shows no titles, and offers the rest of its items
    const short = map.legendCompactLines_ > 0 && !map._legendKeyOpen_
    legends.forEach((legend) => {
        const node = legend.lgg.node()
        if (node.style.display === 'none') return
        // the parts are placed one by one, in svg coordinates: no box goes round them
        legend.lgg.attr('transform', null)
        for (const part of node.children) {
            if (part.classList.contains('em-legend-background')) {
                part.style.display = 'none'
                continue
            }
            if (part.tagName !== 'g') continue
            const left = short && part.matches('#em-legend-titles, .em-no-data-legend')
            part.style.display = left ? 'none' : ''
            if (left) continue
            part.querySelectorAll('.em-no-data-legend').forEach((item) => (item.style.display = short ? 'none' : ''))
            // nor any words over the items, such as a title or the classes of their shades
            if (part.matches(LIST_PARTS)) {
                part.querySelectorAll(':scope > text:not(.em-legend-more)').forEach((text) => (text.style.display = short ? 'none' : ''))
            }
            if (part.matches(LIST_PARTS)) flowItems(part, map.width_ - 2 * EDGE, map)
            let box
            try {
                box = part.getBBox()
            } catch (e) {
                continue
            }
            if (!box.width && !box.height) continue
            ;(part.matches(SIZE_PARTS) ? lower : upper).push([part, box])
        }
    })
    const stack = (parts, top) => {
        let y = top
        for (const [part, box] of parts) {
            part.setAttribute('transform', `translate(${EDGE - box.x},${y - box.y})`)
            y += Math.ceil(box.height) + GAP
        }
        return y - top
    }
    const key = upper.reduce((sum, [, box]) => sum + Math.ceil(box.height) + GAP, 0)
    // the titles are read first: they go above the key
    const titles = [...(map.svg_?.node().querySelectorAll('.em-title, .em-subtitle') ?? [])]
        .map((title) => [title, title.getBBox()])
        .filter(([, box]) => box.height)
    const top = Math.min(...titles.map(([, box]) => box.y))
    const heading = titles.length ? Math.ceil(Math.max(...titles.map(([, box]) => box.y + box.height)) - top) + GAP : 0
    const above = key + heading
    if (above) {
        map._legendsAboveHeight_ = above + GAP
        titles.forEach(([title, box]) => title.setAttribute('transform', `translate(0,${-above + box.y - top - box.y})`))
        stack(upper, -key)
    }
    map._legendsBelowMap_ = upper.length + lower.length > 0
    return lower.length ? stack(lower, mapBottom + GAP) + GAP : 0
}

/**
 * Writes the items of a legend part side by side, in lines no wider than the map. With `legendCompactLines(n)` only
 * the items of the first n lines are shown, followed by a "+k more" which shows the rest (and then "Show less").
 * Safe to repeat: an item's own box does not include its transform, which is what is set here.
 */
function flowItems(part, width, map) {
    part.querySelectorAll(':scope > .em-legend-more').forEach((node) => node.remove())
    const items = [...part.querySelectorAll(':scope > .em-legend-item')]
    if (items.length < 2) return
    items.forEach((item) => (item.style.display = ''))
    const boxes = items.map((item) => item.getBBox())
    const top = Math.min(...boxes.map((b) => b.y))
    let x = 0
    let y = top
    let line = 0
    let lines = 1
    const places = boxes.map((box) => {
        if (x > 0 && x + box.width > width) {
            x = 0
            y += line + LINE_GAP
            line = 0
            lines++
        }
        const place = { x, y, line: lines, end: x + box.width }
        x += box.width + ITEM_GAP
        line = Math.max(line, box.height)
        return place
    })
    items.forEach((item, i) => item.setAttribute('transform', `translate(${places[i].x - boxes[i].x},${places[i].y - boxes[i].y})`))

    const most = map.legendCompactLines_
    if (!(most > 0) || lines <= most) return
    const open = !!map._legendKeyOpen_
    const texts = { more: '+{n} more', less: 'Show less', ...map.legendCompactText_ }
    const toggle = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    toggle.setAttribute('class', 'em-legend-label em-legend-more')
    toggle.setAttribute('role', 'button')
    toggle.setAttribute('tabindex', '0')
    toggle.setAttribute('aria-expanded', String(open))
    part.appendChild(toggle)
    const write = (hidden) => (toggle.textContent = open ? texts.less : texts.more.replace('{n}', hidden))
    let shown = open ? items.length : places.filter((p) => p.line <= most).length
    write(items.length - shown)
    // room for the toggle after the last item shown
    while (!open && shown > 1 && places[shown - 1].end + ITEM_GAP + toggle.getBBox().width > width) write(items.length - --shown)
    items.forEach((item, i) => (item.style.display = i < shown ? '' : 'none'))
    const last = places[shown - 1]
    const wraps = last.end + ITEM_GAP + toggle.getBBox().width > width
    toggle.setAttribute('x', wraps ? 0 : last.end + ITEM_GAP)
    const height = boxes[shown - 1].height
    toggle.setAttribute('y', last.y + (wraps ? height + LINE_GAP : 0) + height / 2)
    toggle.setAttribute('dy', '0.35em')
    const press = (event) => {
        event.preventDefault()
        event.stopPropagation()
        map._legendKeyOpen_ = !open
        map._onLegendKeyToggle_?.()
    }
    const box = toggle.getBBox()
    const target = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    target.setAttribute('class', 'em-legend-more em-legend-more-target')
    for (const [name, value] of Object.entries({ x: box.x - 8, y: box.y + box.height / 2 - 20, width: box.width + 16, height: 40, fill: 'transparent' })) target.setAttribute(name, value)
    part.insertBefore(target, toggle)
    target.addEventListener('click', press)
    toggle.addEventListener('click', press)
    toggle.addEventListener('keydown', (event) => (event.key === 'Enter' || event.key === ' ') && press(event))
}
