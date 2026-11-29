// Whether a map is being panned or zoomed right now. Hover effects (tooltip, symbol ring) are put away and stay
// away meanwhile: the map moves from under them.
let moving = false

export const isMapMoving = () => moving

/** @param {boolean} value */
export const setMapMoving = (value) => (moving = value)
