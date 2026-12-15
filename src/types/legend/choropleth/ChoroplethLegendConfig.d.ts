import type { LegendConfig } from '../LegendConfig'
import type { HistogramLegendConfig } from './HistogramLegendConfig'
import type { ExtraLegendItem } from '../../core/ExtraLegendItem'

/**
 * Configuration for choropleth map legends.
 * Supports discrete, continuous, diverging, and histogram legend variants.
 */
export interface ChoroplethLegendConfig extends LegendConfig {
    /**
     * Extra rows below the legend, for marks the colour legend does not explain (such as the width of custom geometry).
     * `draw` receives a d3 selection of a `<g>` one swatch big and draws the swatch into it.
     */
    extraItems?: ExtraLegendItem[]

    /** Title above the `extraItems`. */
    extraTitle?: string

    /** Padding between the legend title and the legend body in pixels. @default 5 */
    titlePadding?: number

    /** Label style for discrete legends. @default 'thresholds' */
    labelType?: 'thresholds' | 'ranges'

    /** Length of the separator line in pixels for discrete legends. @default shapeWidth */
    sepLineLength?: number

    /** Length of threshold tick marks in pixels. @default 4 */
    tickLength?: number

    /** Number of decimal places for auto-formatted labels. Auto-detected when undefined. */
    decimals?: number

    /** Offset adjustments for labels. @default { x: 3, y: 0 } */
    labelOffsets?: { x: number; y: number }

    /** Custom formatter for legend labels. */
    labelFormatter?: ((value: number, classIndex?: number) => string) | null

    /** User-defined labels for classes in discrete legends. */
    labels?: string[] | null
    /** The colours of a second map compared with this one (e.g. by swipeCompare), from the lowest class: a second set of swatches. */
    compareColors?: string[]

    /** Value-by-alpha maps: the legend of the opacity channel, or `false` to leave it out. */
    alphaLegend?:
        | false
        | {
              /** Title above the bar. Default: the unit of the opacity dataset. */
              title?: string
              /** The values at the faint and the strong end. Default: the domain of the opacity scale, else of the data. */
              values?: number[]
              /** The texts at the two ends, e.g. `['0', '300+']`. */
              labels?: string[]
              /** Width of the bar in pixels. */
              width?: number
              /** Colour of the bar. */
              color?: string
          }

    /** Histogram legend configuration. Set to null/undefined to disable histogram mode. */
    histogram?: Partial<HistogramLegendConfig> | null

    /** Label shown at the divergence point for diverging legends. */
    pointOfDivergenceLabel?: string

    /** Class index/value position used for diverging legends. */
    pointOfDivergence?: number
    /** The value the classes diverge from, used instead of pointOfDivergence: at a class limit, or the whole middle class */
    divergenceValue?: number

    /** Extra padding around the divergence marker in pixels. @default 7 */
    pointOfDivergencePadding?: number

    /** Explicit diverging guide line length in pixels. */
    divergingLineLength?: number

    /** Explicit diverging arrow length in pixels. */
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

    /** Label shown at the low end of continuous legends. @default 'Low' */
    lowLabel?: string

    /** Label shown at the high end of continuous legends. @default 'High' */
    highLabel?: string

    /** Number of ticks to show on continuous legends. Use 0 to disable. @default 0 */
    ticks?: number

    /** Explicit tick values for continuous legends. */
    tickValues?: number[]

    /** Explicit tick labels for continuous legends. */
    tickLabels?: Array<string | number>

    /** Total data-value span highlighted when hovering continuous legends. @default 10 */
    highlightTolerance?: number

    /** Whether to show dataset min/max labels where supported. @default true */
    maxMin?: boolean | 'max' | 'min'

    /** Text affixes for min/max labels as [minSuffix, maxSuffix]. @default ['', ''] */
    maxMinLabels?: [string, string]

    /** Length of min/max tick marks in pixels. Defaults to tickLength when omitted. */
    maxMinTickLength?: number

    /** Whether to append region names to min/max labels. */
    maxMinRegionLabels?: boolean
}
