import { LegendConfig } from '../LegendConfig'

/**
 * Configuration for size legend in proportional symbol maps.
 */
export interface ProportionalSymbolSizeLegendConfig {
    /** Title for the size legend. */
    title?: string | null

    /** Subtitle displayed below the title. */
    subtitle?: string | null

    /** Padding between title and legend content in pixels. @default 15 */
    titlePadding?: number

    /** Manually defined raw data values for the size legend. */
    values?: number[]

    /** Number of elements to display in the legend. @default 3 */
    cellNb?: number

    /** Vertical distance between consecutive legend shape elements in pixels. @default 15 */
    shapePadding?: number

    /** Offset adjustments for shapes. @default { x: 0, y: 0 } */
    shapeOffsets?: { x: number; y: number }

    /** Fill color for shapes in the legend. @default 'white' */
    shapeFill?: string

    /** Stroke color for shapes in the legend. */
    shapeStroke?: string | null

    /** Stroke width for shapes in the legend in pixels. */
    shapeStrokeWidth?: number | null

    /** Offset adjustments for labels. @default { x: 10, y: 0 } */
    labelOffsets?: { x: number; y: number }

    /** Number of decimal places for legend labels. @default 0 */
    decimals?: number

    /** Custom formatter function for legend labels. */
    labelFormatter?: ((value: number) => string) | undefined

    /** User-defined labels for each size. */
    labels?: string[] | null

    /** Callout label for the half-filled percentage ring on the largest circle. Set to false to hide the sample. @default 'Share (%)' */
    ringLabel?: string | false

    /** Whether to explain the two signs when the data has negative values. @default true */
    signKey?: boolean

    /** Label of positive values in that key. @default 'Positive' */
    positiveText?: string

    /** Label of negative values in that key. @default 'Negative' */
    negativeText?: string
    /** Spikes and arrows: the key shows them as large as they are on the zoomed map, with the values which now look so. */
    followZoom?: boolean
    /** Arrows: the width of the shafts in the key of lengths, where those of the map are too thin to read. */
    shaftWidth?: number
    /** Arrows with `psArrowSettings({ angleStat })`: the title of the dial of directions. */
    angleTitle?: string
    /** One colour for the dial of directions (default: the colours of positive and negative values). */
    dialFill?: string
    /** Under the two ends of the dial, who the arrows turn towards: [lowest, highest]. */
    angleEndLabels?: [string, string]
    /** Above the two ends of the dial, in muted text, which way the arrows swing: [lowest, highest]. */
    angleSideLabels?: [string | string[], string | string[]]
    /** Formats the values around that dial. */
    angleLabelFormatter?: (value: number) => string
    /** Arrows with `psArrowSettings({ widthStat })`: the title of the key of widths. */
    widthTitle?: string
    /** The values shown in the key of widths. Default: the largest, and a tenth of it. */
    widthValues?: number[]
    /** Formats the values of the key of widths. */
    widthLabelFormatter?: (value: number) => string

    /** Whether to show a "no data" item. @default false */
    noData?: boolean

    /** Text label for "no data" item. @default 'No data' */
    noDataText?: string
}

/**
 * Configuration for color legend in proportional symbol maps.
 */
export interface ProportionalSymbolColorLegendConfig {
    /** Title for the color legend. */
    title?: string | null

    /** Subtitle displayed below the title. */
    subtitle?: string | null

    /** Padding between title and legend content in pixels. @default 10 */
    titlePadding?: number

    /** Top margin (distance from size legend) in pixels. @default 30 */
    marginTop?: number

    /** Nested circles (`psSettings({ nested })`): radius of the circles of the Venn diagram of the colours, in pixels. @default 26 */
    vennRadius?: number

    /** Width of color swatches in pixels. @default 25 */
    shapeWidth?: number

    /** Height of color swatches in pixels. @default 20 */
    shapeHeight?: number

    /** Padding between swatches in pixels. @default 1 */
    shapePadding?: number

    /** Offset adjustments for labels. @default { x: 5, y: 0 } */
    labelOffsets?: { x: number; y: number }

    /** Number of decimal places for legend labels. @default 0 */
    decimals?: number

    /** Custom formatter function for legend labels. */
    labelFormatter?: ((value: number) => string) | undefined

    /** Type of labels to show. @default 'thresholds' */
    labelType?: 'thresholds' | 'ranges'
    /** With `labelType: 'thresholds'`: show the highest and lowest values with a tick; `'max'` or `'min'` shows only that bound. */
    maxMin?: boolean | 'max' | 'min'
    /** Text beside the bounds, `[lower, upper]`, such as a unit. */
    maxMinLabels?: [string, string]
    /** Add the name of the region each bound belongs to. */
    maxMinRegionLabels?: boolean
    /** Length in pixels of the ticks of the bounds. */
    maxMinTickLength?: number

    /** User-defined labels for each class. */
    labels?: string[] | null

    /** Whether to show a "no data" item. @default true */
    noData?: boolean

    /** Text label for "no data" item. @default 'No data' */
    noDataText?: string

    /** Length of separation line in pixels. @default 24 */
    sepLineLength?: number

    /** Color of separation line. @default 'black' */
    sepLineStroke?: string

    /** Width of separation line in pixels. @default 1 */
    sepLineStrokeWidth?: number

    /** Length of threshold ticks in pixels. @default 5 */
    tickLength?: number

    /** Label for the point of divergence in diverging legends. */
    pointOfDivergenceLabel?: string

    /** Value at the point of divergence in diverging legends. */
    pointOfDivergence?: number
    /** The value the classes diverge from, used instead of pointOfDivergence: at a class limit, or the whole middle class */
    divergenceValue?: number

    /** Padding around divergence point in pixels. @default 7 */
    pointOfDivergencePadding?: number

    /** Length of diverging line in pixels. */
    divergingLineLength?: number

    /** Length of diverging arrows in pixels. */
    divergingArrowLength?: number

    /** Whether to draw the horizontal divergence line/tick. Set to false to show only the
     * arrows (when pointOfDivergenceLabel has 2 parts separated by '|'). @default true */
    showDivergingLine?: boolean

    /** Extra gap in pixels added after the longest legend label when computing the diverging
     * line's length, if divergingLineLength isn't explicitly set. @default 15 */
    divergingLinePadding?: number

    /** Position the 2 diverging labels near the top/bottom of the whole scale instead of near
     * the divergence point. Unless divergingArrowLength is explicitly set, the arrows also
     * stretch to reach near their own label. @default false */
    pointOfDivergenceLabelsAtExtremes?: boolean

    /** Position the 2 diverging labels above/below their arrowhead, starting at the arrow's x
     * position, instead of beside it. Shorten divergingArrowLength to leave room for the
     * label text. @default false */
    pointOfDivergenceLabelsStacked?: boolean
}

/**
 * Configuration for proportional symbol map legends.
 * Shows both symbol size and color classifications.
 */
export interface ProportionalSymbolsLegendConfig extends LegendConfig {
    /** Configuration for the symbol size legend. */
    sizeLegend?: Partial<ProportionalSymbolSizeLegendConfig> | false

    /** Configuration for the color classification legend. Set to false to hide. */
    colorLegend?: Partial<ProportionalSymbolColorLegendConfig> | false
}
