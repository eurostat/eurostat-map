import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkMapSetup, compareRegionIds, regionIds } from '../../../src/core/setup-check.js'
import { parsePixelSize } from '../../../src/core/option-check.js'

test('the regions of every level of a mixed NUTS map are on the map', () => {
    const region = (id) => ({ type: 'Feature', properties: { id } })
    const geoJSONs = {
        cntrg: [region('CH')],
        nutsrg: [region('BE')],
        mixed: { rg0: [region('BE')], rg1: [region('BE1')], rg2: [region('BE10')], rg3: undefined },
        worldrg: undefined,
    }
    assert.deepEqual([...regionIds({ Geometries: { geoJSONs } })].sort(), ['BE', 'BE1', 'BE10', 'CH'])
})

test('a place which only has a centroid, such as a port, is on the map', () => {
    const Geometries = { geoJSONs: {}, _allCentroidsFeatures: [{ properties: { id: 'NL00NLRTM' } }] }
    assert.ok(regionIds({ Geometries }).has('NL00NLRTM'))
})

test('region ids that match are counted, and ISO spellings get the NUTS one as a suggestion', () => {
    const onMap = new Set(['EL', 'EL30', 'UK', 'FR'])
    assert.deepEqual(compareRegionIds(['FR', 'GR', 'GR30', 'gb', 'XX'], onMap), {
        matches: 1,
        suggestions: ["'EL' instead of 'GR'", "'EL30' instead of 'GR30'", "'UK' instead of 'gb'"],
    })
})

test('sizes are read from numbers and pixel text only', () => {
    const warn = console.warn
    console.warn = () => {}
    try {
        assert.equal(parsePixelSize(800, 'width'), 800)
        assert.equal(parsePixelSize(' 800px ', 'width'), 800)
        assert.equal(parsePixelSize('640', 'height'), 640)
        for (const bad of ['50%', '', 'wide', -3, 0, NaN, {}]) assert.equal(parsePixelSize(bad, 'width'), undefined)
    } finally {
        console.warn = warn
    }
})

test('a dataset named after a channel which no encoding binds is reported, once', () => {
    const seen = []
    const warn = console.warn
    console.warn = (m) => seen.push(m)
    try {
        const map = { stat_: { size: {}, population: {}, color: {} }, encodings_: { color: { stat: 'color' } } }
        checkMapSetup(map)
        checkMapSetup(map)
    } finally {
        console.warn = warn
    }
    assert.equal(seen.length, 1)
    assert.match(seen[0], /stat\('size', \.\.\.\) is read by convention/)
})
