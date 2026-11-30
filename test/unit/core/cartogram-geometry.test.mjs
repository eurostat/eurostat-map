import assert from 'node:assert/strict'
import { test } from 'node:test'
import { geoPath } from 'd3-geo'
import { cellCartogram, contiguousCartogram, demersCartogram } from '../../../src/core/cartogram-geometry.js'

const planar = geoPath()
const square = (id, x) => {
    // densified, so that edges can bend
    const ring = []
    for (let i = 0; i < 10; i++) ring.push([x + i, 0])
    for (let i = 0; i < 10; i++) ring.push([x + 10, i])
    for (let i = 0; i < 10; i++) ring.push([x + 10 - i, 10])
    for (let i = 0; i < 10; i++) ring.push([x, 10 - i])
    ring.push(ring[0])
    return { type: 'Feature', properties: { id }, geometry: { type: 'Polygon', coordinates: [ring] } }
}

test('areas move towards the values and neighbours stay joined', () => {
    const values = { a: 3, b: 1 }
    const [a, b] = contiguousCartogram([square('a', 0), square('b', 10)], (f) => values[f.properties.id])
    const ratio = Math.abs(planar.area(a)) / Math.abs(planar.area(b))
    assert.ok(ratio > 2, `area ratio ${ratio}`)
    const key = (p) => p.join()
    const shared = b.geometry.coordinates[0].filter((p) => a.geometry.coordinates[0].some((q) => key(p) === key(q)))
    assert.ok(shared.length >= 10, `${shared.length} shared points`)
})

test('regions without any value are left as they are', () => {
    const features = [square('a', 0)]
    assert.equal(contiguousCartogram(features, () => 0), features)
})

for (const shape of ['hexagon', 'square']) {
    test(`${shape} cells: the right number per region, none on top of another`, () => {
        const regions = [
            { id: 'a', x: 0, y: 0, count: 20 },
            { id: 'b', x: 5, y: 0, count: 7 },
            { id: 'c', x: 0, y: 5, count: 1 },
        ]
        const { cells, outlines, centers } = cellCartogram(regions, { size: 10, shape })
        for (const { id, count } of regions) assert.equal(cells.filter((c) => c.properties.region === id).length, count)
        const middles = cells.map((c) => planar.centroid(c).map((v) => v.toFixed(3)).join())
        assert.equal(new Set(middles).size, 28)
        assert.equal(new Set(cells.map((c) => c.properties.id)).size, 28)
        assert.ok(outlines.geometry.coordinates.length > 0)
        assert.equal(centers.size, 3)
    })
}

test('cells stay within the extent, and a full extent is reported', () => {
    const extent = [[0, 0], [30, 30]]
    const { cells } = cellCartogram([{ id: 'a', x: 100, y: 100, count: 5 }], { size: 10, shape: 'square', extent })
    for (const cell of cells) {
        const [x, y] = planar.centroid(cell)
        assert.ok(x >= 0 && x <= 30 && y >= 0 && y <= 30)
    }
    assert.throws(() => cellCartogram([{ id: 'a', x: 0, y: 0, count: 99 }], { size: 10, shape: 'square', extent }), /not enough room/)
})

for (const shape of ['hexagon', 'square']) {
    test(`a gap separates the ${shape} cells of different regions, and keeps those of one region joined`, () => {
        const regions = [
            { id: 'a', x: 0, y: 0, count: 12 },
            { id: 'b', x: 20, y: 0, count: 9 },
            { id: 'c', x: 0, y: 20, count: 1 },
        ]
        const corners = (cell) => cell.geometry.coordinates[0].slice(0, -1)
        const distinct = (cells) => new Set(cells.flatMap((c) => corners(c).map((p) => p.map((v) => v.toFixed(3)).join()))).size
        const plain = cellCartogram(regions, { size: 10, shape })
        const spaced = cellCartogram(regions, { size: 10, shape, gap: 2 })
        for (const { id } of regions) {
            const own = (result) => result.cells.filter((c) => c.properties.region === id)
            assert.equal(distinct(own(spaced)), distinct(own(plain)))
        }
        for (const one of spaced.cells) {
            for (const other of spaced.cells) {
                if (one.properties.region === other.properties.region) continue
                for (const [x, y] of corners(one)) {
                    for (const [u, v] of corners(other)) assert.ok(Math.hypot(x - u, y - v) > 1.99)
                }
            }
        }
    })
}

test('Demers squares follow their values, stay near their places and never overlap', () => {
    // a crowd of neighbours around one large region
    const regions = [{ id: 'big', x: 100, y: 100, value: 100 }]
    for (let i = 0; i < 12; i++) regions.push({ id: `n${i}`, x: 100 + 10 * Math.cos(i), y: 100 + 10 * Math.sin(i), value: 4 + i })
    regions.push({ id: 'same-place', x: 100, y: 100, value: 25 }, { id: 'nothing', x: 0, y: 0, value: 0 })
    const extent = [[0, 0], [200, 200]]
    const { squares, centers, sides } = demersCartogram(regions, { largest: 40, padding: 1, extent })
    assert.equal(squares.length, 14)
    assert.equal(sides.get('big'), 40)
    assert.equal(sides.get('same-place'), 20)
    const ids = [...centers.keys()]
    for (const a of ids) {
        const [x, y] = centers.get(a)
        const h = sides.get(a) / 2
        assert.ok(x - h >= -1e-6 && x + h <= 200 + 1e-6 && y - h >= -1e-6 && y + h <= 200 + 1e-6)
        assert.ok(Math.hypot(x - 100, y - 100) < 70)
        for (const b of ids) {
            if (a === b) continue
            const [u, v] = centers.get(b)
            const gap = Math.max(Math.abs(x - u), Math.abs(y - v)) - (sides.get(a) + sides.get(b)) / 2
            assert.ok(gap > 0.99, `${a} and ${b} overlap`)
        }
    }
    assert.ok(Math.abs(planar.area(squares[0]) - 1600) < 1e-6)
})
