import test from 'node:test'
import assert from 'node:assert/strict'
import { normaliseNested, nestedMask, nestedValue, NESTED_DEFAULTS } from '../../../src/layers/proportional-symbol/symbols/nested-circles.js'

test('nested circles: off values give null, two or three stats are completed with the defaults', () => {
    assert.equal(normaliseNested(false), null)
    assert.equal(normaliseNested(null), null)
    const two = normaliseNested({ stats: ['a', 'b'] })
    assert.deepEqual(two.colors, NESTED_DEFAULTS.colors.slice(0, 2))
    assert.equal(two.blendMode, 'multiply')
    assert.deepEqual(normaliseNested({ stats: ['a', 'b', 'c'], colors: ['#111', '#222', '#333'], opacity: 1 }).colors, ['#111', '#222', '#333'])
})

test('nested circles: one or four statistics are refused', () => {
    assert.throws(() => normaliseNested({ stats: ['a'] }), /two or three/)
    assert.throws(() => normaliseNested({ stats: ['a', 'b', 'c', 'd'] }), /two or three/)
    assert.throws(() => normaliseNested({}), /two or three/)
})

test('nested circles: missing data is not zero, and the mask has a bit for each statistic above zero', () => {
    assert.equal(nestedValue(':'), undefined)
    assert.equal(nestedValue(''), undefined)
    assert.equal(nestedValue(undefined), undefined)
    assert.equal(nestedValue('12.5'), 12.5)
    assert.equal(nestedValue(0), 0)
    assert.equal(nestedMask([5, 0, 3]), 0b101)
    assert.equal(nestedMask([undefined, undefined, undefined]), 0)
    assert.equal(nestedMask([1, 1, 1]), 0b111)
})
