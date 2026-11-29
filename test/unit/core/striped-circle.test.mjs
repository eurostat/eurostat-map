import assert from 'node:assert/strict'
import { test } from 'node:test'
import { correction, stripedCirclePaths } from '../../../src/lib/striped-circle.js'

/** Exact share of a circle's area lying before a cut at position p (fraction of the diameter). */
const areaBefore = (p) => {
    const x = 2 * p - 1
    return (Math.asin(x) + x * Math.sqrt(1 - x * x)) / Math.PI + 0.5
}

test('correction places the cut so that the area before it matches the share', () => {
    for (let share = 0.001; share < 1; share += 0.001) {
        assert.ok(Math.abs(areaBefore(correction(share)) - share) < 0.001, `share ${share}`)
    }
})

test('stripes cover the circle from left to right', () => {
    const [left, right] = stripedCirclePaths([0.5, 0.5], 10)
    assert.ok(left.startsWith('M-10,0'))
    assert.match(right, /A10,10 0 0 1 10,0L10,0/)
})

test('empty stripes are not drawn', () => {
    const paths = stripedCirclePaths([0, 1, 0], 5)
    assert.equal(paths[0], null)
    assert.equal(paths[2], null)
    assert.match(paths[1], /^M-5,/)
})

test('widths can be proportional instead of areas', () => {
    assert.match(stripedCirclePaths([0.25, 0.75], 10, false)[1], /^M-5,/)
    assert.doesNotMatch(stripedCirclePaths([0.25, 0.75], 10)[1], /^M-5,/)
})
