import assert from 'node:assert/strict'
import { test } from 'node:test'
import { attachThematicApi } from '../../../src/core/layer.js'

const make = (extra = {}) => {
    const map = { statData_: {}, stat_: {}, statMeta_: {} }
    const layer = { ...extra }
    attachThematicApi(layer, map)
    return layer
}

test("encoding('color', { categories }) sets the category settings", () => {
    const layer = make({ categoryOnSymbols_: false })
    layer.encoding('color', { stat: 'currency', categories: { euro: { fill: '#00f', label: 'Euro area' }, other: { fill: '#f00' } } })
    assert.equal(layer.categoryStat_, 'currency')
    assert.deepEqual(layer.categoryFillStyle_, { euro: '#00f', other: '#f00' })
    assert.deepEqual(layer.categoryText_, { euro: 'Euro area', other: 'other' })
    assert.equal(layer.categoryOnSymbols_, true)
})

test('a categorical colour encoding is not a statistic to classify', () => {
    const layer = make()
    layer.encoding('color', { stat: 'currency', categories: { euro: { fill: '#00f' } } })
    assert.equal(layer.getEncodingStat('color', 'color'), undefined)
    assert.equal('categoryOnSymbols_' in layer, false)
})

test('a layer type can react to the set of encodings', () => {
    let calls = 0
    const layer = make({ onEncodingChange_: () => calls++ })
    layer.encoding('size', { stats: ['a', 'b'] })
    layer.encoding({ color: { values: ['#f00', '#00f'] } })
    assert.equal(calls, 2)
})
