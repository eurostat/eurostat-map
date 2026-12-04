import test from 'node:test'
import assert from 'node:assert/strict'
import { arrowSettingsOf } from '../../../src/layers/proportional-symbol/symbols/arrows.js'

test('the width encoding sets the shafts and the proportions of the heads', () => {
    const layer = { encodings_: { width: { stat: 'votes', min: 1, max: 20, scale: 'linear', headRatio: 2.4, headElongation: 1.2 } } }
    const s = arrowSettingsOf(layer)
    assert.equal(s.widthStat, 'votes')
    assert.deepEqual([s.minWidth, s.maxWidth, s.widthScale, s.headRatio, s.headElongation], [1, 20, 'linear', 2.4, 1.2])
})

test('psArrowSettings still sets the geometry, and the encodings win', () => {
    const layer = { psArrowSettings_: { headRatio: 3, width: 5 }, encodings_: { width: { stat: 'votes', headRatio: 2 }, rotation: { stat: 'swing', sweep: 90 } } }
    const s = arrowSettingsOf(layer)
    assert.equal(s.width, 5)
    assert.equal(s.headRatio, 2)
    assert.equal(s.angleStat, 'swing')
    assert.equal(s.sweep, 90)
})
