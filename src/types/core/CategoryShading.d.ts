/**
 * Shades each category's colour by a second, numeric statistic named 'shade' (or bound with
 * `encoding('shade', ...)`): light for low values, dark for high ones. The legend shows one row per category.
 */
export interface CategoryShading {
    /** Ascending class boundaries of the 'shade' statistic: n thresholds give n + 1 shades. None: the plain colours. */
    thresholds: number[]
    /** What the shades measure, written above the legend swatches, e.g. 'Share of vote (%)'. */
    title?: string
    /** Own shades of a category colour, from light to dark. */
    shades?: (color: string, count: number) => string[]
    /** Formats the thresholds in the legend. */
    labelFormatter?: (threshold: number) => string
    /** Legend swatch width in pixels. */
    swatchWidth?: number
    /**
     * A narrow legend: each category is one short strip of adjoining shades (swatches 9 px wide unless `swatchWidth`
     * says otherwise), with only the first and last thresholds written above. Hardly wider than a plain legend.
     * @default false
     */
    compact?: boolean
    /** Legend swatch height in pixels. */
    swatchHeight?: number
}

/** Category shading of a proportional symbol map, whose categories are the values of the 'color' statistic. */
export interface SymbolCategoryShading extends CategoryShading {
    /** Colour of each category. */
    colors: Record<string, string>
    /** Legend and tooltip text of each category. */
    labels?: Record<string, string>
    /** Categories shown in the legend, in order. Defaults to all those of `colors`. */
    order?: string[]
}
