import { isCompact } from './layout-profile'

export const EDGE = 8 // px between the legend and the edge of the map
const GAP = 8 // px between the map and the first legend, and between legends
const ITEM_GAP = 12 // px between legend items written side by side
const LINE_GAP = 4 // px between lines of legend items

// the parts which list categories, one below another: only these are rewritten side by side (the swatches of a class
// scale, say, have their places)
const LIST_PARTS = '.em-legend-categorical, .em-category-shading-legend, .em-pie-color-legend'

// the size legends of the various map types: guides to the symbols, read after the colours
const SIZE_PARTS = '.em-size-legend-container, .em-pie-size-legend'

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

/** The legends as a key above the map, their size legends under it. Returns the height used under the map. */
function placeAsKey(map, legends, mapBottom) {
    const upper = [] // [part, its box], in the order they are read
    const lower = []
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
            if (part.matches(LIST_PARTS)) flowItems(part, map.width_ - 2 * EDGE)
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
    const above = upper.reduce((sum, [, box]) => sum + Math.ceil(box.height) + GAP, 0)
    if (above) {
        map._legendsAboveHeight_ = above + GAP
        stack(upper, -above)
    }
    map._legendsBelowMap_ = upper.length + lower.length > 0
    return lower.length ? stack(lower, mapBottom + GAP) + GAP : 0
}

/**
 * Writes the items of a legend part side by side, in lines no wider than the map. Safe to repeat: an item's own box
 * does not include its transform, which is what is set here.
 */
function flowItems(part, width) {
    const items = [...part.querySelectorAll(':scope > .em-legend-item')]
    if (items.length < 2) return
    const boxes = items.map((item) => item.getBBox())
    const top = Math.min(...boxes.map((b) => b.y))
    let x = 0
    let y = top
    let line = 0
    items.forEach((item, i) => {
        const box = boxes[i]
        if (x > 0 && x + box.width > width) {
            x = 0
            y += line + LINE_GAP
            line = 0
        }
        item.setAttribute('transform', `translate(${x - box.x},${y - box.y})`)
        x += box.width + ITEM_GAP
        line = Math.max(line, box.height)
    })
}
