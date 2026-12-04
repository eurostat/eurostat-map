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

test("on proportional symbol layers 'fill' is the 'color' channel", () => {
    const layer = make({ psNested_: null, categoryOnSymbols_: false })
    layer.encoding('fill', { stat: 'currency', categories: { euro: { fill: '#00f' } } })
    assert.equal(layer.encoding('color').stat, 'currency')
    assert.equal(layer.encoding('fill').stat, 'currency')
    assert.equal(layer.categoryStat_, 'currency')
})

test('overrides add category colours without taking the number off the fill channel', () => {
    const layer = make({ categoryStat_: undefined })
    layer.encoding('fill', { stat: 'density', overrides: { stat: 'currency', categories: { euro: { fill: '#00f', label: 'Euro' } } } })
    assert.equal(layer.getEncodingStat('fill'), 'density')
    assert.equal(layer.categoryStat_, 'currency')
    assert.deepEqual(layer.categoryFillStyle_, { euro: '#00f' })
})

test('overrides without a stat are categories among the values of the fill dataset itself', () => {
    const layer = make({ categoryStat_: undefined })
    layer.encoding('fill', { stat: 'density', overrides: { categories: { '-': { fill: '#f0f', label: 'None' } } } })
    assert.equal(layer.getEncodingStat('fill'), 'density')
    assert.equal(layer.categoryStat_, 'density')
    assert.deepEqual(layer.categoryFillStyle_, { '-': '#f0f' })
})

test('a shade binds a second dataset to category colours', () => {
    const layer = make({ classToText_: undefined, classToFillStyle_: undefined, categoryShading_: undefined })
    layer.encoding('fill', { stat: 'winner', categories: { a: { fill: '#f00', label: 'A' } }, shade: { stat: 'share', thresholds: [30, 40] } })
    assert.deepEqual(layer.classToFillStyle_, { a: '#f00' })
    assert.equal(layer.encoding('shade').stat, 'share')
    assert.deepEqual(layer.categoryShading_, { thresholds: [30, 40] })
})

test("encoding('composition', { stats }) names the parts with their colours and labels", () => {
    const layer = make()
    layer.encoding('composition', { stats: ['a', 'b'], fill: ['#f00', '#00f'], labels: ['A', 'B'] })
    assert.deepEqual(layer.statCodes_, ['a', 'b'])
    assert.deepEqual(layer.catColors_, { a: '#f00', b: '#00f' })
    assert.deepEqual(layer.catLabels_, { a: 'A', b: 'B' })
})

test("encoding('fill', { stats }) feeds bivariate x and y, and the trivariate colour", () => {
    const biv = make({ breaks2_: undefined })
    biv.encoding('fill', { stats: ['a', 'b'] })
    assert.equal(biv.encoding('x').stat, 'a')
    assert.equal(biv.encoding('y').stat, 'b')
    assert.equal(biv.encoding('fill'), undefined)

    const tri = make({ ternaryCodes_: ['v1', 'v2', 'v3'] })
    tri.encoding('fill', { stats: ['a', 'b', 'c'] })
    assert.deepEqual(tri.getEncodingStats('color'), ['a', 'b', 'c'])
})

test("encoding('x') and encoding('y') on a bivariate layer point to fill stats, once", () => {
    const seen = []
    const original = console.warn
    console.warn = (m) => seen.push(m)
    try {
        const layer = make({ breaks2_: [] })
        layer.encoding('x', { stat: 'a' })
        layer.encoding('y', { stat: 'b' })
        layer.encoding('x') // reading is not a use
        const fresh = make({ breaks2_: [] })
        fresh.encoding('fill', { stats: ['a', 'b'] })
        assert.deepEqual([fresh.encoding('x').stat, fresh.encoding('y').stat], ['a', 'b'])
    } finally {
        console.warn = original
    }
    assert.equal(seen.length, 1)
    assert.match(seen[0], /encoding\('fill', \{ stats: \[x, y\] \}\)/)
})

test('categoryFillOf gives the fill of a category value, and nothing for other values', async () => {
    const { categoryFillOf } = await import('../../../src/core/utils.js')
    const layer = { categoryFillStyle_: { '-': '#f0f' } }
    assert.equal(categoryFillOf(layer, '-'), '#f0f')
    assert.equal(categoryFillOf(layer, 12), undefined)
    assert.equal(categoryFillOf(layer, undefined), undefined)
    assert.equal(categoryFillOf({}, '-'), undefined)
})

test('classes, scale, thresholds and range on a fill encoding set how a choropleth classifies', () => {
    const layer = make({ numberOfClasses_: 7, classificationMethod_: 'quantile', thresholds_: [0], colors_: null, colors(v) { this.colors_ = v } })
    layer.encoding('fill', { stat: 'density', scale: 'jenks', classes: 4, range: ['#eee', '#ccc', '#999', '#444'] })
    assert.deepEqual([layer.numberOfClasses_, layer.classificationMethod_, layer.colors_.length], [4, 'jenks', 4])
    layer.encoding('fill', { stat: 'density', thresholds: [10, 20] })
    assert.deepEqual([layer.classificationMethod_, layer.thresholds_], ['threshold', [10, 20]])
})

test('size and colour options of a proportional symbol layer', () => {
    const layer = make({ psClasses_: 5, psClassificationMethod_: 'quantile', psSizeScale_: undefined, psMinSize_: 5, psMaxSize_: 30 })
    layer.encoding('size', { stat: 'population', scale: 'sqrt', range: [2, 40] })
    layer.encoding('color', { stat: 'gdp', scale: 'equinter', classes: 3 })
    assert.deepEqual([layer.psSizeScale_, layer.psMinSize_, layer.psMaxSize_], ['sqrt', 2, 40])
    assert.deepEqual([layer.psClassificationMethod_, layer.psClasses_], ['equinter', 3])
})
