import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateNodeTotals } from '../../../src/layers/flow/node-totals.js'

test('node totals are the same when the links hold node objects (a redraw)', () => {
    const nodes = [{ id: 'FR' }, { id: 'DE' }, { id: 'IT' }]
    const links = [
        { source: 'FR', target: 'DE', value: 10 },
        { source: 'FR', target: 'IT', value: 5 },
    ]
    calculateNodeTotals({ nodes, links })
    assert.deepEqual(nodes.map((n) => n.value), [15, 10, 5])

    // as prepareFlowGraph leaves them
    const byId = new Map(nodes.map((n) => [n.id, n]))
    links.forEach((l) => {
        l.source = byId.get(l.source)
        l.target = byId.get(l.target)
    })
    nodes.forEach((n) => (n.value = undefined))
    calculateNodeTotals({ nodes, links })
    assert.deepEqual(nodes.map((n) => n.value), [15, 10, 5])
})
