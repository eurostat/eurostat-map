/**
 * Configuration for mapping a named stat dataset to a visual channel.
 */
import type { CategoryShading } from '../CategoryShading'

export interface EncodingConfig {
    /** Name of a dataset registered with map.stat(name, config). */
    stat?: string
    /** Names of datasets for multi-stat encodings such as bivariate color, nested circles or the parts of a composition. */
    stats?: string[]
    /** Whether the encoding is based on raw values or category codes. */
    by?: 'value' | 'category' | 'total' | 'internal'
    /** Encoding type. */
    type?: 'linear' | 'sqrt' | 'threshold' | 'quantile' | 'categorical' | 'bivariate' | 'trivariate'
    /** Scale type (on flow maps, `size` takes a function from the total of a node to its radius). */
    scale?: 'linear' | 'sqrt' | 'quantile' | 'threshold' | ((value: number) => number)
    /** Numeric or color output range. */
    range?: [number, number] | string[]
    /** Explicit encoded values, for example category colors. */
    values?: Record<string, string | number> | Array<string | number>
    /** Labels keyed by category code or value. */
    labels?: Record<string, string> | string[]
    /**
     * Colour by a categorical dataset (`encoding('color', { stat, categories })`): each category code maps to its fill and legend label.
     * Proportional symbol maps colour the symbols; choropleths colour the regions of a category over their number.
     */
    categories?: Record<string, { fill: string; label?: string }>
    /**
     * With `categories` on `fill`: shade each category colour by a second, numeric dataset (light for low values, dark for
     * high ones), as for the winner of an election shaded by its share of the vote.
     */
    shade?: CategoryShading & { stat: string }
    /**
     * With a numeric `stat` on `fill`: regions of some categories take the colour of their category on top of their number
     * (one binding for the channel, so nothing conflicts). Without `stat`, the categories are values of the encoding's own dataset
     * (a placeholder such as `'-'` among the numbers).
     */
    overrides?: { stat?: string; categories: Record<string, { fill: string; label?: string }> }
    /** `rotation`: the value turned furthest from the start direction, by default the largest (either side of zero). */
    max?: number
    /** `rotation`: degrees turned from straight down by `max`. @default 75 */
    sweep?: number
    /** `stroke`: the colour of lines (flow maps): a CSS colour or a function of the link. */
    color?: string | ((link: any) => string)
    /** `width`: the narrowest line or shaft. */
    min?: number
    /** `width` on arrow symbols: how many times as wide as its shaft the head is (plus 2 px). @default 1.6 */
    headRatio?: number
    /** `width` on arrow symbols: the length of the head as a multiple of its width. @default 0.8 */
    headElongation?: number
    /** `composition` with several datasets as parts: the colour of each part, in the order of `stats`. */
    fill?: string[]
    /** Category codes when using array-based values or labels. */
    categoryCodes?: string[]
    /** Number of classes for classified encodings. */
    classes?: number
    /** Threshold values for threshold encodings. */
    thresholds?: number[]
    /** Color scheme name or function. */
    scheme?: string | Function
    /** Optional unit override for this encoding. */
    unitText?: string
}
