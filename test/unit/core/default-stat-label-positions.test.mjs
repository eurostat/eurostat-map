import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULTSTATLABELPOSITIONS } from '../../../src/core/decoration/default-labels.js'

// A value label such as "36 000" is about 260 km wide and 120 km tall at IMAGE's Europe scale (with its background).
const LABEL_WIDTH = 260000
const LABEL_HEIGHT = 120000

test('the default value labels of the western Balkans do not overlap', () => {
    const ids = ['AL', 'BA', 'BG', 'HR', 'ME', 'MK', 'RS', 'XK']
    for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
            const a = DEFAULTSTATLABELPOSITIONS[ids[i]]
            const b = DEFAULTSTATLABELPOSITIONS[ids[j]]
            const clear = Math.abs(a.x - b.x) >= LABEL_WIDTH || Math.abs(a.y - b.y) >= LABEL_HEIGHT
            assert.ok(clear, `${ids[i]} and ${ids[j]} value labels overlap`)
        }
    }
})
