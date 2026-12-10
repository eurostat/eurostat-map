// Layout helpers for map labels: where a flow node label sits relative to its symbol, and which labels
// to hide when they collide. Pure functions are kept separate from the DOM pass so they can be unit tested.

/** Elements a label must not overlap: they are drawn on top of the map and always win. */
const OBSTACLE_SELECTOR = '.em-legend, .em-title, .em-subtitle, .em-scalebar, .em-footnote'

/**
 * Where to put a flow node label relative to the node's symbol. The label sits on the symbol edge
 * (`x`/`y`, in the node's coordinate system) and is pushed away from it by `dx`/`dy` in `em`. Labels are
 * rescaled to a constant screen size on zoom while the symbol grows with the map, and `em` offsets follow
 * the font size, so the gap stays the same on screen. Text is vertically centred (`dominant-baseline: central`).
 * @param {'top'|'bottom'|'left'|'right'} [position='top']
 * @param {number} [radius=0] radius of the node symbol
 * @returns {{x: number, y: number, dx: string, dy: string, anchor: 'start'|'middle'|'end'}}
 */
export function flowNodeLabelPlacement(position = 'top', radius = 0) {
    const r = radius || 0
    switch (position) {
        case 'bottom':
            return { x: 0, y: r, dx: '0', dy: '0.8em', anchor: 'middle' }
        case 'left':
            return { x: -r, y: 0, dx: '-0.4em', dy: '0', anchor: 'end' }
        case 'right':
            return { x: r, y: 0, dx: '0.4em', dy: '0', anchor: 'start' }
        default:
            return { x: 0, y: -r, dx: '0', dy: '-0.8em', anchor: 'middle' }
    }
}

const hasArea = (box) => box && box.right > box.left && box.bottom > box.top

const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

/**
 * Decides which labels stay visible. Labels are taken in priority order: a label is hidden when it lies
 * (partly) outside the frame, or overlaps an obstacle or a label that was already kept.
 * @param {Array<{left:number,right:number,top:number,bottom:number}|null>} boxes label boxes, highest priority first
 * @param {Array<{left:number,right:number,top:number,bottom:number}>} obstacles boxes that labels may not overlap
 * @param {{left:number,right:number,top:number,bottom:number}} frame area the labels have to stay inside
 * @param {number} [padding=2] extra clearance around each label
 * @returns {boolean[]} true where the label stays visible
 */
export function chooseVisibleLabels(boxes, obstacles, frame, padding = 2) {
    const taken = obstacles.filter(hasArea)
    return boxes.map((box) => {
        // nothing to draw, so nothing to hide
        if (!hasArea(box)) return true
        const inside = box.left >= frame.left && box.right <= frame.right && box.top >= frame.top && box.bottom <= frame.bottom
        if (!inside) return false
        const padded = { left: box.left - padding, right: box.right + padding, top: box.top - padding, bottom: box.bottom + padding }
        if (taken.some((other) => intersects(padded, other))) return false
        taken.push(box)
        return true
    })
}

/**
 * Hides the labels of a map that collide with each other, with the legend / title / subtitle / scale bar, or
 * that fall outside the map. Enabled with `labels({ hideOverlapping: true })`. Flow node labels have priority
 * over geographic labels (larger nodes first), then geographic labels keep their array order.
 *
 * It measures what is on screen, so it has to run after the zoom transform has been applied.
 * @param {Object} map eurostat-map instance (or a layer of it)
 */
export function hideCollidingLabels(map) {
    if (!map.labels_?.hideOverlapping || !map.svg_) return
    const svgNode = map.svg_.node()
    const zoomGroup = svgNode?.querySelector('#em-zoom-group-' + map.svgId_)
    if (!zoomGroup) return
    const frame = svgNode.getBoundingClientRect()
    if (!frame.width || !frame.height) return // not displayed

    const labels = [...zoomGroup.querySelectorAll('#em-labels .em-flow-node-label'), ...zoomGroup.querySelectorAll('#em-labels .em-geographic-label')]
    const haloById = new Map([...zoomGroup.querySelectorAll('.em-label-halos text')].map((halo) => [halo.id, halo]))
    // a legend which is a key above the map has parts on both sides of it: each is an obstacle, not the box round all,
    // which would cover the map between them
    const split = map.legendCompactPosition_ === 'above'
    const obstacles = [...svgNode.querySelectorAll(OBSTACLE_SELECTOR)]
        .flatMap((element) => (split && element.classList.contains('em-legend') ? [...element.children] : [element]))
        .map((element) => element.getBoundingClientRect())

    const visible = chooseVisibleLabels(
        labels.map((label) => label.getBoundingClientRect()),
        obstacles,
        frame
    )
    labels.forEach((label, i) => {
        const visibility = visible[i] ? '' : 'hidden'
        label.style.visibility = visibility
        // geographic label halos are drawn in a separate group
        const text = label.querySelector('text')
        const halo = text && haloById.get(text.id.replace('em-label-', 'em-label-halo-'))
        if (halo) halo.style.visibility = visibility
    })
}

/**
 * Keeps value labels on their anchors, and moves only the ones that collide. A label that overlaps one already kept
 * (document order wins) is moved to the nearest free spot around its anchor; the caller then draws a leader line and a dot on the anchor.
 * A label that covers its whole region (`region`, the region's bounds in map pixels: Luxembourg, Liechtenstein, Malta) is moved
 * as well, to a spot that leaves the region visible.
 * @param {Array<{x:number,y:number,box:{x:number,y:number,width:number,height:number},region?:{left:number,right:number,top:number,bottom:number}}>} items anchor (x, y) and the label's box relative to the anchor, in map pixels
 * @param {number} [padding=0] clearance around each label that counts as touching (a label that merely comes close stays where it is)
 * @param {{left:number,right:number,top:number,bottom:number}} [frame] area a moved label has to stay inside (the map)
 * @returns {Array<{x:number,y:number,moved:boolean}>} where each label goes (the anchor when it did not move)
 */
const coversRegion = (item, box) => {
    const r = item.region
    return (
        !!r &&
        [r.left, r.right, r.top, r.bottom].every(Number.isFinite) &&
        box.left <= r.left &&
        box.right >= r.right &&
        box.top <= r.top &&
        box.bottom >= r.bottom
    )
}

/** The point of the box (left, right, top, bottom) closest to (x, y): where a leader line from (x, y) meets the label. */
export const nearestPointOnBox = (x, y, box) => ({
    x: Math.min(Math.max(x, box.left), box.right),
    y: Math.min(Math.max(y, box.top), box.bottom),
})

const containsPoint = (box, x, y, margin = 0) =>
    x >= box.left - margin && x <= box.right + margin && y >= box.top - margin && y <= box.bottom + margin

/** Whether segment a-b crosses the box (Liang-Barsky clipping). */
const segmentHitsBox = (a, b, box) => {
    let t0 = 0
    let t1 = 1
    const dx = b.x - a.x
    const dy = b.y - a.y
    for (const [p, q] of [
        [-dx, a.x - box.left],
        [dx, box.right - a.x],
        [-dy, a.y - box.top],
        [dy, box.bottom - a.y],
    ]) {
        if (p === 0) {
            if (q < 0) return false
        } else {
            const r = q / p
            if (p < 0) {
                if (r > t1) return false
                if (r > t0) t0 = r
            } else {
                if (r < t0) return false
                if (r < t1) t1 = r
            }
        }
    }
    return true
}

/** Whether two segments properly cross each other (sharing an end point does not count). */
const segmentsCross = (a, b) => {
    const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
    const d1 = side(a.from, a.to, b.from)
    const d2 = side(a.from, a.to, b.to)
    const d3 = side(b.from, b.to, a.from)
    const d4 = side(b.from, b.to, a.to)
    return d1 * d2 < 0 && d3 * d4 < 0
}

export function placeValueLabels(items, padding = 0, frame) {
    // A label only moves when it touches another (within `padding`); the spot it moves to keeps a wider gap, so that it is not read as part of its neighbour
    const GAP = 5
    const boxAround = (item, x, y, pad) => ({
        left: x + item.box.x - pad,
        right: x + item.box.x + item.box.width + pad,
        top: y + item.box.y - pad,
        bottom: y + item.box.y + item.box.height + pad,
    })
    const boxAt = (item, x, y) => boxAround(item, x, y, padding)
    const roomyBoxAt = (item, x, y) => boxAround(item, x, y, padding + GAP)
    const result = items.map((item) => ({ x: item.x, y: item.y, moved: false }))
    const kept = []
    const leaders = []
    const pending = []
    // a pinned label (Kosovo: a sensitive one) never moves for another label: it is placed first, and the others yield to it
    const order = [...items.keys()].sort((a, b) => Number(!!items[b].pinned) - Number(!!items[a].pinned))
    for (const i of order) {
        const item = items[i]
        if (!(item.box.width > 0 && item.box.height > 0)) continue
        const box = boxAt(item, item.x, item.y)
        if (coversRegion(item, boxAround(item, item.x, item.y, padding + 2)) || (!item.pinned && kept.some((other) => intersects(box, other))))
            pending.push(i)
        else kept.push(box)
    }
    pending.sort((a, b) => a - b)
    const STEP = 4
    const DIRECTIONS = 16
    const DOT = 4 // clearance kept around an anchor dot, in map pixels
    // a leader line must not run over another label or cross another leader: it would suggest a link that is not there.
    // When no such spot exists within reach, the second pass accepts one that only avoids the labels' boxes.
    const leaderOf = (item, box) => ({ from: { x: item.x, y: item.y }, to: nearestPointOnBox(item.x, item.y, box) })
    const leaderIsClear = (item, leader, strict) => {
        const others = kept.filter((other) => !containsPoint(other, item.x, item.y))
        if (others.some((other) => segmentHitsBox(leader.from, leader.to, other))) return false
        return !strict || !leaders.some((other) => segmentsCross(leader, other))
    }
    for (const i of pending) {
        const item = items[i]
        const reach = Math.max(item.box.width, item.box.height) * 3
        // a place that is surrounded by sea (Malta) asks for its label right beside it (the leader line and dot still mark the place)
        if (item.side === 'right' && item.region) {
            const x = item.region.right + 9 + padding - item.box.x
            const middle = (item.region.top + item.region.bottom) / 2
            let beside = null
            for (let shift = 0; shift <= reach && !beside; shift += STEP) {
                for (const sign of shift ? [-1, 1] : [1]) {
                    const y = middle + sign * shift
                    const box = roomyBoxAt(item, x, y)
                    if (kept.some((other) => intersects(box, other))) continue
                    if (pending.some((j) => j !== i && containsPoint(box, items[j].x, items[j].y, DOT))) continue
                    if (leaders.some((other) => segmentHitsBox(other.from, other.to, box))) continue
                    if (frame && (box.left < frame.left || box.right > frame.right || box.top < frame.top || box.bottom > frame.bottom)) continue
                    beside = { x, y, box }
                    break
                }
            }
            if (beside) {
                result[i] = { x: beside.x, y: beside.y, moved: true, adjacent: true }
                kept.push(beside.box)
                continue
            }
        }
        let best = null
        // the roomy gap first, then (crowded places such as the Levant) a tight one; for each, no crossing leaders first, then crossings allowed
        // a label with a preferred side looks in that direction (a 90 degree cone) at every distance before it looks anywhere else
        for (const cone of item.prefer === undefined ? [DIRECTIONS] : [5, DIRECTIONS]) {
            for (const [strict, gap] of [
                [true, GAP],
                [false, GAP],
                [true, 0],
                [false, 0],
            ]) {
                search: for (let distance = STEP * 2; distance <= reach; distance += STEP) {
                    for (let n = 0; n < cone; n++) {
                        // start below the anchor, or on the preferred side (then alternating either side of it, so the label stays close to it)
                        const k = item.prefer === undefined ? n : n % 2 ? (n + 1) / 2 : -n / 2
                        const start = item.prefer === undefined ? Math.PI / 2 : item.prefer
                        const angle = start + (k * 2 * Math.PI) / DIRECTIONS
                        const x = item.x + Math.cos(angle) * distance
                        const y = item.y + Math.sin(angle) * distance
                        const box = boxAround(item, x, y, padding + gap)
                        if (kept.some((other) => intersects(box, other))) continue
                        // never hide the dot of another label that has to move: it marks the place that label belongs to
                        if (pending.some((j) => j !== i && containsPoint(box, items[j].x, items[j].y, DOT))) continue
                        if (item.region && intersects(box, item.region)) continue
                        if (frame && (box.left < frame.left || box.right > frame.right || box.top < frame.top || box.bottom > frame.bottom)) continue
                        const leader = leaderOf(item, box)
                        if (!leaderIsClear(item, leader, strict)) continue
                        if (strict && leaders.some((other) => segmentHitsBox(other.from, other.to, box))) continue
                        best = { x, y, box, leader }
                        break search
                    }
                }
                if (best) break
            }
            if (best) break
        }
        if (best) {
            result[i] = { x: best.x, y: best.y, moved: true }
            kept.push(best.box)
            leaders.push(best.leader)
        } else kept.push(boxAt(item, item.x, item.y))
    }
    return result
}
