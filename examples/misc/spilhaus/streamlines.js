// Streamlines of a vector field on a lon/lat grid, as tapered arrow-shaped polygons (lon/lat rings) for a map.
// Evenly spaced: lines are grown from the strongest vectors first and stop where they come too close to another line
// (Jobard & Lefer, 1997), so the flow reads as continuous currents instead of one arrow per grid point.
// Defines `oceanStreamlines(data, options)` on window. Needs the global `d3` with d3-geo (d3.geoArea).
;(function (root) {
    const rad = Math.PI / 180

    /**
     * @param {object} data `currents`: rows [lat, lon, u, v, sst] on a regular grid (u east, v north, m/s; sst in degC)
     * @param {object} [o]
     * @param {number} [o.step] grid step in degrees (4)
     * @param {number} [o.minSpeed] slower water is neither a seed nor part of a line, m/s (0.1)
     * @param {number} [o.separation] distance between lines in degrees (1.5)
     * @param {number} [o.ds] integration step in degrees (0.6)
     * @returns {object[]} polygon Features with `properties` { id, speed, sst, lat, lon }
     */
    function oceanStreamlines(data, o = {}) {
        const step = o.step ?? 4
        const minSpeed = o.minSpeed ?? 0.1
        const sep = o.separation ?? 1.5
        const ds = o.ds ?? 0.6
        const cols = Math.round(360 / step)

        // the grid: lat -80..80, lon -180..176 (180 repeats -180)
        const grid = new Map()
        data.currents.forEach((c) => {
            const [lat, lon] = c
            const j = Math.round((lon + 180) / step) % cols
            grid.set(`${Math.round((lat + 80) / step)}/${j}`, c)
        })
        const at = (i, j) => grid.get(`${i}/${((j % cols) + cols) % cols}`)

        // bilinear field value at lon/lat, from the cells that have data (null where fewer than 3 of 4 do)
        function field(lon, lat) {
            const fi = (lat + 80) / step
            const fj = (lon + 180) / step
            const i0 = Math.floor(fi)
            const j0 = Math.floor(fj)
            const ti = fi - i0
            const tj = fj - j0
            let u = 0, v = 0, w = 0, n = 0
            for (const [di, dj] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
                const c = at(i0 + di, j0 + dj)
                if (!c) continue
                const wt = (di ? ti : 1 - ti) * (dj ? tj : 1 - tj)
                u += c[2] * wt
                v += c[3] * wt
                w += wt
                n++
            }
            return n >= 3 && w > 0 ? [u / w, v / w] : null
        }
        const nearest = (lon, lat) => at(Math.round((lat + 80) / step), Math.round((lon + 180) / step))
        const cosLat = (lat) => Math.max(0.2, Math.cos(lat * rad))

        // which cells of the separation grid a line occupies (key -> line id and step)
        const occupied = new Map()
        const key = (lon, lat) => `${Math.round((lon * cosLat(lat)) / sep)}/${Math.round(lat / sep)}`
        const free = (lon, lat, id) => {
            const o = occupied.get(key(lon, lat))
            return !o || o.id === id
        }

        // one direction of a line from a seed: returns the points added
        function trace(lon0, lat0, sign, id) {
            const pts = []
            let lon = lon0
            let lat = lat0
            for (let k = 1; k <= 90; k++) {
                const f = field(lon, lat)
                if (!f) break
                const s = Math.hypot(f[0], f[1])
                if (s < minSpeed * 0.7) break
                // midpoint step, in degrees of arc: east = lon * cos(lat)
                const cl = cosLat(lat)
                const mlon = lon + ((sign * (f[0] / s) * ds) / 2) / cl
                const mlat = lat + (sign * (f[1] / s) * ds) / 2
                const g = field(mlon, mlat)
                if (!g) break
                const gs = Math.hypot(g[0], g[1])
                if (gs < 1e-6) break
                lon += (sign * (g[0] / gs) * ds) / cosLat(mlat)
                lat += sign * (g[1] / gs) * ds
                if (Math.abs(lat) > 79) break
                if (!free(lon, lat, id)) break
                occupied.set(key(lon, lat), { id, step: k * sign })
                pts.push([lon, lat])
            }
            return pts
        }

        const seeds = data.currents.map((c) => ({ c, s: Math.hypot(c[2], c[3]) })).filter((d) => d.s >= minSpeed).sort((a, b) => b.s - a.s)
        const lines = []
        seeds.forEach(({ c }) => {
            const [lat, lon] = c
            const id = lines.length
            if (occupied.has(key(lon, lat))) return
            occupied.set(key(lon, lat), { id, step: 0 })
            const back = trace(lon, lat, -1, id).reverse()
            const fwd = trace(lon, lat, 1, id)
            const pts = [...back, [lon, lat], ...fwd]
            if (pts.length < 6) {
                // too short to be worth drawing: free its cells again
                for (const [k, v] of [...occupied]) if (v.id === id) occupied.delete(k)
                return
            }
            lines.push(pts)
        })

        // polygons: a ribbon that grows towards the head, which ends in an arrow tip
        return lines.map((pts, id) => {
            const speeds = pts.map(([lon, lat]) => {
                const f = field(lon, lat)
                return f ? Math.hypot(f[0], f[1]) : 0
            })
            const speed = speeds.reduce((a, b) => a + b, 0) / speeds.length
            const hw = halfWidth(speed) // half width at the head, degrees
            const toLonLat = ([lon, lat], e, n) => [lon + e / cosLat(lat), lat + n]
            const tangent = (i) => {
                const a = pts[Math.max(0, i - 1)]
                const b = pts[Math.min(pts.length - 1, i + 1)]
                const e = (b[0] - a[0]) * cosLat(pts[i][1])
                const n = b[1] - a[1]
                const len = Math.hypot(e, n) || 1
                return [e / len, n / len]
            }
            const left = []
            const right = []
            pts.forEach((p, i) => {
                const t = tangent(i)
                const w = hw * (0.3 + 0.7 * (i / (pts.length - 1)))
                left.push(toLonLat(p, -t[1] * w, t[0] * w))
                right.push(toLonLat(p, t[1] * w, -t[0] * w))
            })
            const last = pts[pts.length - 1]
            const t = tangent(pts.length - 1)
            const headW = hw * 2.4
            const headL = hw * 3.2
            const ring = [
                ...left,
                toLonLat(last, -t[1] * headW, t[0] * headW),
                toLonLat(last, t[0] * headL, t[1] * headL),
                toLonLat(last, t[1] * headW, -t[0] * headW),
                ...right.reverse(),
            ]
            ring.push(ring[0])
            const mid = pts[Math.floor(pts.length / 2)]
            const near = nearest(mid[0], mid[1])
            const feature = {
                type: 'Feature',
                properties: { id: String(id), speed, sst: near ? near[4] : null, lat: Math.round(mid[1]), lon: Math.round(mid[0]) },
                geometry: { type: 'Polygon', coordinates: [ring] },
            }
            if (root.d3.geoArea(feature) > 2 * Math.PI) ring.reverse() // d3 wants clockwise rings
            return feature
        }).filter((f) => f.properties.sst !== null)
    }

    /** Half width in degrees of the head of a streamline of this mean speed (m/s): also used by the legend key. */
    const halfWidth = (speed) => 0.4 + 0.9 * Math.min(speed, 1.1)

    oceanStreamlines.halfWidth = halfWidth
    root.oceanStreamlines = oceanStreamlines
})(window)
