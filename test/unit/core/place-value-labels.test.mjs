import test from 'node:test'
import assert from 'node:assert/strict'
import { nearestPointOnBox, placeValueLabels } from '../../../src/core/decoration/label-layout.js'

const label = (x, y) => ({ x, y, box: { x: -14, y: -5, width: 28, height: 10 } })
const overlap = (a, b) => Math.abs(a.x - b.x) < 28 + 4 && Math.abs(a.y - b.y) < 10 + 4

test('labels that do not collide stay on their anchors', () => {
    const placed = placeValueLabels([label(0, 0), label(100, 0), label(0, 50)])
    assert.deepEqual(placed, [
        { x: 0, y: 0, moved: false },
        { x: 100, y: 0, moved: false },
        { x: 0, y: 50, moved: false },
    ])
})

test('only the colliding label moves, to a spot that is free', () => {
    const items = [label(0, 0), label(10, 3), label(200, 0)]
    const placed = placeValueLabels(items)
    assert.equal(placed[0].moved, false)
    assert.equal(placed[2].moved, false)
    assert.equal(placed[1].moved, true)
    assert.ok(!overlap(placed[0], placed[1]))
    assert.ok(Math.hypot(placed[1].x - 10, placed[1].y - 3) < 60, 'it stays near its anchor')
})

test('a cluster of labels ends with none overlapping', () => {
    const items = [label(0, 0), label(8, 2), label(16, 4), label(4, 10), label(12, 12)]
    const placed = placeValueLabels(items)
    for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) assert.ok(!overlap(placed[i], placed[j]), `${i} and ${j} overlap`)
    }
})

test('labels without a box are left alone', () => {
    const placed = placeValueLabels([{ x: 1, y: 2, box: { x: 0, y: 0, width: 0, height: 0 } }, label(1, 2)])
    assert.deepEqual(
        placed.map((p) => p.moved),
        [false, false]
    )
})

test('a label that covers its whole region moves off it, even with nothing around', () => {
    const tiny = { ...label(50, 50), region: { left: 45, right: 55, top: 46, bottom: 54 } }
    const [placed] = placeValueLabels([tiny])
    assert.equal(placed.moved, true)
    const box = { left: placed.x - 14, right: placed.x + 14, top: placed.y - 5, bottom: placed.y + 5 }
    assert.ok(box.right < 45 || box.left > 55 || box.bottom < 46 || box.top > 54, 'the region is left uncovered')
})

test('a label bigger than nothing but smaller than its region stays', () => {
    const big = { ...label(50, 50), region: { left: 0, right: 100, top: 0, bottom: 100 } }
    assert.equal(placeValueLabels([big])[0].moved, false)
})

test('a moved label stays inside the frame', () => {
    const tiny = { ...label(50, 95), region: { left: 45, right: 55, top: 91, bottom: 99 } }
    const [placed] = placeValueLabels([tiny], 2, { left: 0, top: 0, right: 100, bottom: 100 })
    assert.equal(placed.moved, true)
    assert.ok(placed.y + 5 <= 100 && placed.y - 5 >= 0 && placed.x - 14 >= 0 && placed.x + 14 <= 100)
})

test('a leader line never runs over another label', () => {
    // three labels on top of each other plus a kept one right below the anchor of the first
    const items = [label(0, 0), label(0, 2), label(0, 4), label(0, 20)]
    const placed = placeValueLabels(items)
    const box = (p) => ({ left: p.x - 14, right: p.x + 14, top: p.y - 5, bottom: p.y + 5 })
    placed.forEach((p, i) => {
        if (!p.moved) return
        const end = nearestPointOnBox(items[i].x, items[i].y, box(p))
        // sample the leader and make sure no sample falls inside another label
        for (let t = 0.1; t < 1; t += 0.1) {
            const x = items[i].x + (end.x - items[i].x) * t
            const y = items[i].y + (end.y - items[i].y) * t
            placed.forEach((q, j) => {
                if (j === i) return
                const b = box(q)
                const inside = x > b.left && x < b.right && y > b.top && y < b.bottom
                // the anchor itself may sit inside a label that was kept in place; only the rest of the line is checked
                const anchorInside = items[i].x > b.left && items[i].x < b.right && items[i].y > b.top && items[i].y < b.bottom
                assert.ok(!inside || anchorInside, 'leader of ' + i + ' runs over label ' + j)
            })
        }
    })
})

test('the nearest point of a box is the anchor clamped to it', () => {
    const box = { left: 0, right: 10, top: 0, bottom: 4 }
    assert.deepEqual(nearestPointOnBox(20, 2, box), { x: 10, y: 2 })
    assert.deepEqual(nearestPointOnBox(5, -9, box), { x: 5, y: 0 })
})
test('a moved label does not land on the anchor dot of another moved label', () => {
    const items = [label(0, 0), label(0, 0), label(0, 0), label(0, 0)]
    const placed = placeValueLabels(items)
    placed.forEach((q, j) => {
        if (!q.moved) return
        items.forEach((item, i) => {
            if (i === j || !placed[i].moved) return
            const covers = item.x > q.x - 14 - 4 && item.x < q.x + 14 + 4 && item.y > q.y - 5 - 4 && item.y < q.y + 5 + 4
            assert.ok(!covers, 'label ' + j + ' covers the dot of label ' + i)
        })
    })
})

test('a label that asks for the right side lands beside its place', () => {
    const island = { ...label(100, 100), region: { left: 96, right: 104, top: 97, bottom: 103 }, side: 'right' }
    const [placed] = placeValueLabels([island])
    assert.equal(placed.moved, true)
    assert.equal(placed.adjacent, true)
    // the label's left edge is just right of the island, and it is level with it
    assert.ok(placed.x - 14 >= 104 && placed.x - 14 <= 104 + 12, 'left edge ' + (placed.x - 14))
    assert.equal(placed.y, 100)
})

test('a label that asks for the right side falls back to the leader when the right side is taken', () => {
    const island = { ...label(100, 100), region: { left: 96, right: 104, top: 97, bottom: 103 }, side: 'right' }
    const wall = { x: 125, y: 100, box: { x: -14, y: -400, width: 28, height: 800 } }
    const placed = placeValueLabels([wall, island])
    assert.equal(placed[1].moved, true)
    assert.ok(!placed[1].adjacent)
})

test('a pinned label stays on its anchor and the other label moves instead', () => {
    const other = label(100, 100)
    const pinned = { ...label(108, 100), pinned: true }
    // the pinned one comes second in the list, but the first one yields to it
    const placed = placeValueLabels([other, pinned])
    assert.equal(placed[1].moved, false)
    assert.equal(placed[0].moved, true)
})

test('a label that has to move goes to its preferred side first', () => {
    const wall = label(100, 100)
    const left = { ...label(106, 100), prefer: Math.PI }
    const [, placed] = placeValueLabels([wall, left])
    assert.equal(placed.moved, true)
    assert.ok(placed.x < 100, 'moved left of its anchor, x = ' + placed.x)
})