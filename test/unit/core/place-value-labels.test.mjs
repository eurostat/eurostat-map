import test from 'node:test'
import assert from 'node:assert/strict'
import { placeValueLabels } from '../../../src/core/decoration/label-layout.js'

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
