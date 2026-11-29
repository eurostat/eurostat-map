/**
 * Striped circle geometry: a circle cut into parallel stripes whose areas are proportional to a set of shares.
 *
 * `frec`, `halfCircleWidth` and `correction` are copied from StripedCircle by Julien Gaffuri
 * (https://github.com/jgaffuri/StripedCircle, EUPL-1.2), which is no longer maintained. The original draws the
 * stripes with SVG patterns; here each stripe is its own path, so symbols need no `<defs>` ids (which would
 * collide between maps and insets) and survive SVG export as plain shapes.
 */

/**
 * A fair approximation of the inverse function of x -> x-sin(x)
 * See: https://math.stackexchange.com/a/3653155/1009
 *
 * @param {number} v
 * @returns {number}
 */
const frec = (v) => {
    const t = Math.pow(6 * v, 1 / 3)
    const t2 = t * t
    const t4 = t2 * t2
    const t6 = t4 * t2
    return (t * (1 - (1267 / 9428) * t2 + (31 / 6507) * t4 - (1 / 32473) * t6)) / (1 - (2251 / 14902) * t2 + (63 / 9593) * t4 - (1 / 13890) * t6)
}

/**
 * @param {number} share within [0, 0.5]
 * @returns {number} position, as a fraction of the diameter, of the chord cutting off that share of the area
 */
const halfCircleWidth = (share) => {
    const theta = frec(share * 2 * Math.PI)
    return 0.5 * (1 - Math.cos(theta / 2))
}

/**
 * Where to cut a circle so that the area before the cut is a given share of the circle.
 *
 * @param {number} share within [0, 1]
 * @returns {number} the cut position as a fraction of the diameter, within [0, 1]
 */
export const correction = (share) => (share > 0.5 ? 1 - halfCircleWidth(1 - share) : halfCircleWidth(share))

/**
 * SVG paths of the stripes of a circle centred on (0,0), from left to right.
 *
 * @param {number[]} shares  share of each stripe, within [0, 1]. A total below 1 leaves the right side empty.
 * @param {number} r         circle radius
 * @param {boolean} [proportionalArea=true] true: stripe areas are proportional to the shares. false: stripe widths are.
 * @returns {(string|null)[]} one path per share, null for empty stripes
 */
export const stripedCirclePaths = (shares, r, proportionalArea = true) => {
    const position = (cumulated) => {
        const c = Math.min(1, Math.max(0, cumulated))
        // the approximation is only close to 0 and 1 at the ends: pin them, so that no sliver is left
        if (c < 1e-9) return -r
        if (c > 1 - 1e-9) return r
        return r * (2 * (proportionalArea ? correction(c) : c) - 1)
    }
    let cumulated = 0
    return shares.map((share) => {
        if (!(share > 0)) return null
        const x0 = position(cumulated)
        cumulated += share
        const x1 = position(cumulated)
        if (!(x1 > x0)) return null
        const y0 = Math.sqrt(Math.max(0, r * r - x0 * x0))
        const y1 = Math.sqrt(Math.max(0, r * r - x1 * x1))
        return `M${x0},${-y0}A${r},${r} 0 0 1 ${x1},${-y1}L${x1},${y1}A${r},${r} 0 0 1 ${x0},${y0}Z`
    })
}
