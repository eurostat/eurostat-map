// Shading of categories by a second, numeric statistic: each category keeps its colour, light for low values and dark
// for high ones. E.g. the winner of an election, shaded by its share of the vote. Used by categorical maps (regions)
// and proportional symbol maps (symbols); the settings are documented in types/core/CategoryShading.d.ts.
import { interpolateLab, piecewise } from 'd3-interpolate'
import { hcl, rgb } from 'd3-color'

/**
 * @param {*} value
 * @param {number[]} thresholds ascending
 * @returns {number|undefined} the class of a value, from 0 (below the first threshold) to thresholds.length, or
 * undefined when the value is missing or not a number. A value equal to a threshold is in the class above it.
 */
export const shadeClass = (value, thresholds) => {
    if (value === null || value === undefined || value === '' || value === ':' || Number.isNaN(+value)) return undefined
    return thresholds.filter((t) => +value >= t).length
}

/**
 * @param {string} color the colour of a category
 * @param {number} count number of shades
 * @returns {string[]} shades of the colour from light to dark, the colour itself in the middle
 */
export const shadePalette = (color, count) => {
    const base = hcl(color)
    // a tint (towards white) and a shade (towards black) which keep the hue recognisable
    const light = hcl(base.h, base.c * 0.3, base.l + (96 - base.l) * 0.75)
    const dark = hcl(base.h, base.c * 0.8, base.l * 0.5)
    const ramp = piecewise(interpolateLab, [light, base, dark])
    return Array.from({ length: count }, (_, i) => rgb(ramp(count > 1 ? i / (count - 1) : 0.5)).formatHex())
}

/**
 * @param {object} settings category shading settings
 * @param {string} color the colour of a category
 * @param {number} index shade class
 * @returns {string} the colour of that category and class
 */
export const shadeColor = (settings, color, index) => (settings.shades || shadePalette)(color, settings.thresholds.length + 1)[index]
