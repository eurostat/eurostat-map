import test from 'node:test'
import assert from 'node:assert/strict'
import { attachAliases, resolveAliases } from '../../../src/core/aliases.js'

test('a new name calls the old method on the same object, whenever that was set', () => {
    const map = attachAliases({})
    map.scale = function (v) {
        if (v === undefined) return this.scale_
        this.scale_ = v
        return this
    }
    assert.equal(map.resolution('10M'), map)
    assert.equal(map.resolution(), '10M')
    const layer = Object.create(map)
    layer.resolution('60M')
    assert.equal(layer.resolution(), '60M')
    assert.equal(map.resolution(), '10M')
})

test('config names are turned into the old ones without touching the caller config', () => {
    const config = { resolution: '10M', noDataFill: 'red', noDataFillStyle: 'blue', width: 5 }
    assert.deepEqual(resolveAliases(config), { scale: '10M', noDataFillStyle: 'blue', width: 5 })
    assert.equal(config.resolution, '10M')
    const plain = { width: 5 }
    assert.equal(resolveAliases(plain), plain)
    assert.equal(resolveAliases(undefined), undefined)
})
