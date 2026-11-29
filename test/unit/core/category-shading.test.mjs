import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lab } from 'd3-color'
import { shadeClass, shadeColor, shadePalette } from '../../../src/core/category-shading.js'

test('a value on a threshold belongs to the class above it', () => {
    const thresholds = [30, 40, 50]
    assert.deepEqual([0, 29.9, 30, 45, 50, 100, '41.5'].map((v) => shadeClass(v, thresholds)), [0, 0, 1, 2, 3, 3, 2])
})

test('missing values have no class', () => {
    for (const value of [undefined, null, '', ':', 'n/a']) assert.equal(shadeClass(value, [50]), undefined)
})

test('shades run from light to dark with the category colour in the middle', () => {
    for (const color of ['#e30613', '#1d84ce', '#ffd700', '#444444']) {
        const shades = shadePalette(color, 5)
        const lightness = shades.map((c) => lab(c).l)
        lightness.slice(1).forEach((l, i) => assert.ok(l < lightness[i], `${color}: ${shades}`))
        assert.equal(shades[2], color)
    }
})

test('own shades replace the default ones', () => {
    const settings = { thresholds: [50], shades: (color, count) => Array.from({ length: count }, (_, i) => color + i) }
    assert.equal(shadeColor(settings, 'red', 1), 'red1')
})
