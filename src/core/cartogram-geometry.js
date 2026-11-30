// Cartogram geometries computed from planar (already projected) coordinates. The results are plain GeoJSON, to be drawn
// as custom geometries with projectionFunction(d3.geoIdentity()):
//  - contiguousCartogram(): regions stretched until their areas follow a value, staying joined to their neighbours;
//  - nonContiguousCartogram(): each region keeps its shape and place, and is shrunk or grown until its area follows
//    the value;
//  - cellCartogram(): each region made of a number of equal hexagons or squares (seats, tiles...) near where it is.
//  - demersCartogram(): each region a square sized by a value, near where it is.
import { geoPath } from 'd3-geo'

const planar = geoPath()

const mapCoordinates = (coordinates, fn) => (typeof coordinates[0] === 'number' ? fn(coordinates) : coordinates.map((c) => mapCoordinates(c, fn)))

/**
 * Contiguous area cartogram (Dougenik, Chrisman and Niemeyer, 1985). Every point is pushed away from the centres of
 * regions which are too small and pulled towards those which are too large. A point shared by two regions moves the
 * same way for both, so neighbours stay joined.
 *
 * @param {object[]} features GeoJSON polygon features in planar coordinates
 * @param {(feature: object) => number} value the quantity the areas should follow (positive; others keep their area)
 * @param {object} [options]
 * @param {number} [options.iterations=8] more iterations follow the values more closely and distort shapes more
 * @returns {object[]} new features, with the same properties
 */
export function contiguousCartogram(features, value, { iterations = 8 } = {}) {
    let current = features
    const values = features.map((f) => Number(value(f)))

    for (let i = 0; i < iterations; i++) {
        const areas = current.map((f) => Math.abs(planar.area(f)))
        let totalArea = 0
        let totalValue = 0
        values.forEach((v, j) => {
            if (v > 0 && areas[j] > 0) {
                totalArea += areas[j]
                totalValue += v
            }
        })
        if (!totalValue) return features

        const forces = []
        let error = 0
        current.forEach((feature, j) => {
            if (!(values[j] > 0 && areas[j] > 0)) return
            const desired = (totalArea * values[j]) / totalValue
            const radius = Math.sqrt(areas[j] / Math.PI)
            const [x, y] = planar.centroid(feature)
            forces.push({ x, y, radius, mass: Math.sqrt(desired / Math.PI) - radius })
            error += Math.max(areas[j], desired) / Math.min(areas[j], desired)
        })
        const reduction = 1 / (1 + error / forces.length)

        const moved = new Map()
        const move = (point) => {
            const key = point[0] + ',' + point[1]
            let result = moved.get(key)
            if (!result) {
                let dx = 0
                let dy = 0
                for (const { x, y, radius, mass } of forces) {
                    const ox = point[0] - x
                    const oy = point[1] - y
                    const distance = Math.hypot(ox, oy)
                    if (!distance) continue
                    const ratio = distance / radius
                    const force = ratio > 1 ? mass / ratio : mass * ratio * ratio * (4 - 3 * ratio)
                    dx += (force * ox) / distance
                    dy += (force * oy) / distance
                }
                result = [point[0] + dx * reduction, point[1] + dy * reduction]
                moved.set(key, result)
            }
            return result
        }
        current = current.map((f) => ({ ...f, geometry: { type: f.geometry.type, coordinates: mapCoordinates(f.geometry.coordinates, move) } }))
    }
    return current
}

/**
 * Non-contiguous area cartogram (Olson, 1976): every region keeps its shape and its place, and is scaled about its
 * middle until its area follows a value. The region of the reference density keeps its size.
 *
 * @param {object[]} features GeoJSON polygon features in planar coordinates
 * @param {(feature: object) => number} value the quantity the areas should follow
 * @param {object} [options]
 * @param {number} [options.reference=1] the quantile of the densities (value per area) kept at full size: 1, the
 * densest, so that no region grows and none overlaps; lower, and the densest grow beyond their outlines
 * @returns {object[]} new features, with the same properties, the largest first (so that small ones are drawn on top).
 * Regions without a positive value are left out
 */
export function nonContiguousCartogram(features, value, { reference = 1 } = {}) {
    const items = features
        .map((feature) => ({ feature, value: Number(value(feature)), area: Math.abs(planar.area(feature)) }))
        .filter((d) => d.value > 0 && d.area > 0)
    if (!items.length) return []
    const densities = items.map((d) => d.value / d.area).sort((a, b) => a - b)
    const full = densities[Math.max(0, Math.min(densities.length - 1, Math.round(reference * (densities.length - 1))))]
    return items
        .map(({ feature, value, area }) => {
            const factor = Math.sqrt(value / area / full)
            // scaled about the middle of the largest part, so that a region with islands stays where its mainland is
            const { type, coordinates } = feature.geometry
            const parts = type === 'MultiPolygon' ? coordinates : [coordinates]
            const largest = parts.reduce((best, rings) => {
                const size = Math.abs(planar.area({ type: 'Polygon', coordinates: rings }))
                return !best || size > best.size ? { size, rings } : best
            }, null)
            const [x, y] = planar.centroid({ type: 'Polygon', coordinates: largest.rings })
            const scale = ([px, py]) => [x + factor * (px - x), y + factor * (py - y)]
            return { size: area * factor * factor, feature: { ...feature, geometry: { type, coordinates: mapCoordinates(coordinates, scale) } } }
        })
        .sort((a, b) => b.size - a.size)
        .map((d) => d.feature)
}

/** Cell lattices: centre of a column/row, outline, and the neighbour across each edge (edge k joins corners k, k + 1). */
const LATTICES = {
    // pointy-topped hexagons of width `size`, odd rows shifted half a cell to the right
    hexagon: {
        columnStep: (size) => size,
        rowStep: (size) => (size * Math.sqrt(3)) / 2,
        shift: (size, row) => (row & 1 ? size / 2 : 0),
        corners: (size) => {
            const r = size / Math.sqrt(3)
            return [-30, 30, 90, 150, 210, 270].map((a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)])
        },
        neighbours: (column, row) => {
            const o = row & 1
            return [
                [column + 1, row],
                [column + o, row + 1],
                [column + o - 1, row + 1],
                [column - 1, row],
                [column + o - 1, row - 1],
                [column + o, row - 1],
            ]
        },
    },
    square: {
        columnStep: (size) => size,
        rowStep: (size) => size,
        shift: () => 0,
        corners: (size) => {
            const h = size / 2
            return [
                [h, -h],
                [h, h],
                [-h, h],
                [-h, -h],
            ]
        },
        neighbours: (column, row) => [
            [column + 1, row],
            [column, row + 1],
            [column - 1, row],
            [column, row - 1],
        ],
    },
}

/**
 * Moves the corners of cells which lie on the edge of their group towards the inside of the group, so that the edge
 * runs half a gap away from where it was. Cells of one region meeting at a corner move it alike and stay joined.
 *
 * @returns {(point: number[], cell: object) => number[]}
 */
function insetCorners(cells, ringOf, centerOf, cellsPerCorner, gap) {
    const key = (point) => `${Math.round(point[0] * 100)},${Math.round(point[1] * 100)}`
    const around = new Map() // corner -> the cells which meet there
    for (const cell of cells) {
        for (const point of ringOf(cell)) {
            const k = key(point)
            if (!around.has(k)) around.set(k, [])
            around.get(k).push(cell)
        }
    }
    // the sum of the unit vectors from a corner to the centres of cells: it points into the group they form
    const inward = (point, group) =>
        group.reduce(
            ([x, y], cell) => {
                const [cx, cy] = centerOf(cell)
                const length = Math.hypot(cx - point[0], cy - point[1])
                return [x + (cx - point[0]) / length, y + (cy - point[1]) / length]
            },
            [0, 0]
        )
    return (point, cell) => {
        let group = around.get(key(point)).filter((c) => c.region === cell.region)
        if (group.length === cellsPerCorner) return point // inside the group
        let [x, y] = inward(point, group)
        if (Math.hypot(x, y) < 0.01) {
            // two cells touching at this corner only
            group = [cell]
            ;[x, y] = inward(point, group)
        }
        const angle = (group.length * 2 * Math.PI) / cellsPerCorner
        const distance = gap / 2 / Math.sin(angle / 2)
        const length = Math.hypot(x, y)
        return [point[0] + (distance * x) / length, point[1] + (distance * y) / length]
    }
}

/**
 * Cell cartogram: every region becomes a group of equal cells, as many as its count, grown around its position without
 * overlapping the others. Regions with the most cells are placed first.
 *
 * @param {{id: string, x: number, y: number, count: number}[]} regions planar position and number of cells of each
 * @param {object} options
 * @param {number} options.size width of a cell
 * @param {'hexagon'|'square'} [options.shape='hexagon']
 * @param {[[number, number], [number, number]]} [options.extent] area the cells have to stay in
 * @param {number} [options.gap=0] width of the empty strip left between the cells of different regions, so that
 * neighbouring regions stay easy to tell apart
 * @returns {{cells: object[], outlines: object, centers: Map<string, [number, number]>}} cells: polygon features with
 * properties { id: `${region id}-${n}`, region, index }; outlines: the borders between regions; centers: the middle of
 * each region's cells
 */
export function cellCartogram(regions, { size, shape = 'hexagon', extent, gap = 0 } = {}) {
    const lattice = LATTICES[shape]
    if (!lattice || !(size > 0)) throw new Error("cellCartogram needs a positive size and a shape of 'hexagon' or 'square'")
    const center = (column, row) => [column * lattice.columnStep(size) + lattice.shift(size, row), row * lattice.rowStep(size)]
    const inside = ([x, y]) => !extent || (x >= extent[0][0] && x <= extent[1][0] && y >= extent[0][1] && y <= extent[1][1])
    const taken = new Map() // "column,row" -> region id
    const distance2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2

    /** The free cell closest to a position, searched in growing squares around it. */
    const nearestFree = (target) => {
        const row0 = Math.round(target[1] / lattice.rowStep(size))
        const column0 = Math.round(target[0] / lattice.columnStep(size))
        let best
        for (let ring = 0; ring < 500; ring++) {
            for (let row = row0 - ring; row <= row0 + ring; row++) {
                for (let column = column0 - ring; column <= column0 + ring; column++) {
                    if (Math.max(Math.abs(row - row0), Math.abs(column - column0)) !== ring || taken.has(column + ',' + row)) continue
                    const c = center(column, row)
                    if (!inside(c)) continue
                    const d = distance2(c, target)
                    if (!best || d < best.d) best = { column, row, d }
                }
            }
            // a cell further out cannot be closer than the rings already searched
            if (best && Math.sqrt(best.d) <= (ring - 1) * Math.min(lattice.columnStep(size), lattice.rowStep(size))) break
        }
        return best
    }

    const placed = []
    const centers = new Map()
    const order = [...regions].sort((a, b) => b.count - a.count || String(a.id).localeCompare(String(b.id)))
    for (const region of order) {
        const target = [region.x, region.y]
        const own = []
        for (let index = 0; index < region.count; index++) {
            let best
            for (const cell of own) {
                for (const [column, row] of lattice.neighbours(cell.column, cell.row)) {
                    if (taken.has(column + ',' + row)) continue
                    const c = center(column, row)
                    if (!inside(c)) continue
                    const d = distance2(c, target)
                    if (!best || d < best.d) best = { column, row, d }
                }
            }
            best = best || nearestFree(target)
            if (!best) throw new Error('cellCartogram: not enough room for all the cells, use a smaller size or a larger extent')
            taken.set(best.column + ',' + best.row, region.id)
            const cell = { column: best.column, row: best.row, region: region.id, index }
            own.push(cell)
            placed.push(cell)
        }
        if (own.length) {
            const points = own.map((c) => center(c.column, c.row))
            centers.set(region.id, [points.reduce((s, p) => s + p[0], 0) / points.length, points.reduce((s, p) => s + p[1], 0) / points.length])
        }
    }

    const corners = lattice.corners(size)
    const ringOf = ({ column, row }) => {
        const [x, y] = center(column, row)
        return corners.map(([dx, dy]) => [x + dx, y + dy])
    }
    const inset = gap > 0 ? insetCorners(placed, ringOf, (c) => center(c.column, c.row), corners.length === 6 ? 3 : 4, gap) : (point) => point
    const borders = []
    const cells = placed.map((cell) => {
        const { column, row, region, index } = cell
        const ring = ringOf(cell).map((point) => inset(point, cell))
        lattice.neighbours(column, row).forEach(([c, r], k) => {
            if (taken.get(c + ',' + r) !== region) borders.push([ring[k], ring[(k + 1) % ring.length]])
        })
        return {
            type: 'Feature',
            properties: { id: `${region}-${index}`, region, index },
            geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
        }
    })
    return { cells, outlines: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: borders } }, centers }
}

/**
 * Demers cartogram (Bortins, Demers and Clarke, 2002): every region becomes a square whose area follows a value,
 * placed as near to where it is as it can be without overlapping the others.
 *
 * Squares start on their positions. At each step they are pulled back towards them and any two which overlap are
 * pushed apart along the direction in which they overlap least, the smaller one giving way more. The pull fades out,
 * and the last steps only separate. Meant for tens or hundreds of regions: every pair is compared.
 *
 * @param {{id: string, x: number, y: number, value: number}[]} regions planar position and value of each
 * @param {object} options
 * @param {number} options.largest side of the square of the largest value
 * @param {number} [options.padding=1] gap kept between squares
 * @param {[[number, number], [number, number]]} [options.extent] area the squares have to stay in
 * @param {number} [options.iterations=300]
 * @returns {{squares: object[], centers: Map<string, [number, number]>, sides: Map<string, number>}} squares: polygon
 * features with properties { id }; regions without a positive value are left out
 */
export function demersCartogram(regions, { largest, padding = 1, extent, iterations = 300 } = {}) {
    if (!(largest > 0)) throw new Error('demersCartogram needs the side of the largest square')
    const used = regions.filter((r) => r.value > 0)
    const most = Math.max(...used.map((r) => r.value))
    const nodes = used.map((r) => ({ id: r.id, ax: r.x, ay: r.y, x: r.x, y: r.y, side: largest * Math.sqrt(r.value / most) }))
    const keepInside = (node) => {
        if (!extent) return
        const half = node.side / 2
        node.x = Math.max(extent[0][0] + half, Math.min(extent[1][0] - half, node.x))
        node.y = Math.max(extent[0][1] + half, Math.min(extent[1][1] - half, node.y))
    }
    /** Separates every overlapping pair once, and says whether there was any. */
    const separate = () => {
        let overlapped = false
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const a = nodes[i]
                const b = nodes[j]
                const reach = (a.side + b.side) / 2 + padding
                const dx = b.x - a.x
                const dy = b.y - a.y
                const ox = reach - Math.abs(dx)
                const oy = reach - Math.abs(dy)
                if (ox <= 0.001 || oy <= 0.001) continue
                overlapped = true
                // each gives way in proportion to the other's area
                const share = b.side ** 2 / (a.side ** 2 + b.side ** 2)
                // the direction of their positions, not only of where they are now, keeps neighbours on their sides
                const axis = ox < oy ? 'x' : 'y'
                const overlap = Math.min(ox, oy)
                const sign = Math.sign(b[axis] - a[axis]) || Math.sign(b['a' + axis] - a['a' + axis]) || 1
                a[axis] -= sign * overlap * share
                b[axis] += sign * overlap * (1 - share)
                keepInside(a)
                keepInside(b)
            }
        }
        return overlapped
    }
    nodes.forEach(keepInside)
    for (let i = 0; i < iterations; i++) {
        const pull = 0.1 * (1 - i / iterations)
        for (const node of nodes) {
            node.x += (node.ax - node.x) * pull
            node.y += (node.ay - node.y) * pull
            keepInside(node)
        }
        separate()
    }
    for (let i = 0; i < 2000 && separate(); i++);

    const squares = nodes.map(({ id, x, y, side }) => {
        const h = side / 2
        // clockwise on screen, as the rings of cellCartogram
        const ring = [
            [x + h, y - h],
            [x + h, y + h],
            [x - h, y + h],
            [x - h, y - h],
            [x + h, y - h],
        ]
        return { type: 'Feature', properties: { id }, geometry: { type: 'Polygon', coordinates: [ring] } }
    })
    return { squares, centers: new Map(nodes.map((n) => [n.id, [n.x, n.y]])), sides: new Map(nodes.map((n) => [n.id, n.side])) }
}
