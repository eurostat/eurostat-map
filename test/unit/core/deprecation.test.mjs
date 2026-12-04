import test from 'node:test'
import assert from 'node:assert/strict'
import { warnDeprecated } from '../../../src/core/errors.js'

test('warnDeprecated names the replacement and warns once per map', () => {
    const seen = []
    const original = console.warn
    console.warn = (m) => seen.push(m)
    try {
        const map = {}
        warnDeprecated(map, 'flowGraph()', 'stat(name, { nodes, links })')
        warnDeprecated(map, 'flowGraph()', 'stat(name, { nodes, links })')
        warnDeprecated({}, 'flowGraph()', 'stat(name, { nodes, links })')
    } finally {
        console.warn = original
    }
    assert.equal(seen.length, 2)
    assert.match(seen[0], /flowGraph\(\) is deprecated: use stat\(name, \{ nodes, links \}\)/)
})
