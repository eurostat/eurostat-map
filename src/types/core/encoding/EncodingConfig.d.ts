/**
 * Configuration for mapping a named stat dataset to a visual channel.
 */
export interface EncodingConfig {
    /** Name of a dataset registered with map.stat(name, config). */
    stat?: string
    /** Names of datasets for multi-stat encodings such as bivariate color. */
    stats?: string[]
    /** Whether the encoding is based on raw values or category codes. */
    by?: 'value' | 'category'
    /** Encoding type. */
    type?: 'linear' | 'sqrt' | 'threshold' | 'quantile' | 'categorical' | 'bivariate' | 'trivariate'
    /** Scale type. */
    scale?: 'linear' | 'sqrt' | 'quantile' | 'threshold'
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
