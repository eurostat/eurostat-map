import type { MapConfig } from '../../core/MapConfig'
import type { SymbolCategoryShading } from '../../core/CategoryShading'

export interface ProportionalSymbolSettings {
    /** Symbol shape. Accepted values: 'circle', 'bar', 'square', 'star', 'diamond', 'wye', 'cross', 'triangle', 'spike'. */
    shape?: string
    /** Custom d3-shape symbol type, used when shape is not one of the built-in shapes. */
    customShape?: { size(area: number): () => string | null }
    /** Custom SVG symbol markup/selector to use instead of a built-in shape. */
    customSVG?: string
    spikeWidth?: number
    offset?: { x: number; y: number }
    barWidth?: number
    minValue?: number | undefined
    maxValue?: number | undefined
    /** Symbol colour. `null` goes back to the default. */
    fill?: string | null
    /** Fill of positive values when the data has negative ones. @default '#2c7bb6', or `fill` when that is set */
    positiveFill?: string | null
    /** Fill of negative values. @default '#d7191c', or an outline in `fill` (or in the colour class) when that is used */
    negativeFill?: string | null
    fillOpacity?: number
    stroke?: string
    strokeWidth?: number
    strokeOpacity?: number
    /** Uniform outer-ring thickness in pixels for the 'ring' encoding. Set to 0 to hide it. @default 3 */
    ringWidth?: number
    /** Color of the filled portion of the outer ring. @default '#d95f02' */
    ringColor?: string
    /** Color of the full ring track. Use 'none' to hide the track. @default '#00000026' */
    ringTrackColor?: string
    /** Circle the symbol under the pointer, instead of changing its colour. @default false */
    hoverRing?: boolean
    sizeScale?: 'sqrt' | 'linear'
    minSize?: number
    maxSize?: number
    classes?: number
    colors?: string[] | null
    /** d3-scale-chromatic interpolator used to auto-generate colors when not set explicitly. */
    colorFun?: (t: number) => string
    /** Function mapping a class index and the number of classes to a fill color. */
    classToFillStyle?: (ecl: number, numberOfClasses: number) => string
    thresholds?: number[]
    classificationMethod?: 'quantile' | 'equinter' | 'threshold'
    brightenFactor?: number
    codeLabels?: boolean
    /**
     * Nested circles: one circle per statistic at each region, on one area scale and blended so that the overlaps have
     * the colours of a Venn diagram. Shows which of two or three things a region has, and how much of each. The legend
     * gets a Venn diagram of the colours. `false` or `null` goes back to one symbol per region.
     */
    nested?: NestedCirclesSettings | false | null
}

export interface NestedCirclesSettings {
    /** Two or three statistic names (as registered with `stat(name, ...)`), one circle each. */
    stats: string[]
    /** One colour per statistic. @default ['#00ffff', '#f5d200', '#ff1493'] */
    colors?: string[]
    /** Names in the legend and tooltip. @default the label of each statistic */
    labels?: string[]
    /** CSS mix-blend-mode of the circles. @default 'multiply' */
    blendMode?: string
    /** Opacity of the circles. @default 0.85 */
    opacity?: number
}

/**
 * Configuration for proportional symbol maps
 */
export interface ProportionalSymbolConfig extends MapConfig {
    /**
     * Fill styles for categorical exceptions, keyed by raw value - colors the matching region's
     * own polygon, independently of its symbol (which represents a separate, numeric value and
     * doesn't render at all for a region whose value is a category with no magnitude).
     * @deprecated Use `encoding('fill', { stat, categories: { code: { fill, label } } })`.
     */
    categoryFillStyle?: { [rawValue: string]: string }
    /**
     * Legend and tooltip labels for categorical exceptions, keyed by raw value.
     * @deprecated Use `encoding('fill', { stat, categories: { code: { fill, label } } })`.
     */
    categoryText?: { [rawValue: string]: string }
    /**
     * Name of the statistic whose values pick the category of each region, instead of the map's main one: a region keeps its number and also gets the category's colour and legend entry.
     * @deprecated Use `encoding('fill', { stat, categories })` (on a choropleth, `overrides` of the numeric `fill`).
     */
    categoryStat?: string
    /**
     * With `categoryFillStyle`: colour the symbols of the regions of a category, instead of the regions themselves.
     * @deprecated Use `encoding('fill', { stat, categories })`: symbols take the colour.
     */
    categoryOnSymbols?: boolean

    /** Direction and proportions of `psShape: 'arrow'` symbols. Angles are degrees clockwise from pointing up. */
    psArrowSettings?: { positiveAngle?: number; negativeAngle?: number; width?: number; headWidth?: number; headLength?: number; headRatio?: number; headElongation?: number }

    /** Dorling cartogram. */
    dorling?: boolean

    /** Dorling simulation settings for this layer. Defaults to the map's dorlingSettings. */
    dorlingSettings?: import('../../core/DorlingSettings').DorlingSettings

    /** Grouped proportional symbol style settings. Preferred over the individual `ps*` fields below. */
    psSettings?: ProportionalSymbolSettings

    /** Symbol shape. Accepted values: 'circle', 'bar', 'square', 'star', 'diamond', 'wye', 'cross', 'triangle', 'spike'. @default 'circle' */
    psShape?: string
    /** Custom d3-shape symbol type, used when psShape is not one of the built-in shapes. */
    psCustomShape?: { size(area: number): () => string | null }
    /** Custom SVG symbol markup/selector to use instead of a built-in shape. */
    psCustomSVG?: string
    /** Width in pixels of spike symbols (psShape: 'spike'). @default 7 */
    psSpikeWidth?: number
    /** Pixel offset {x, y} applied to each symbol, scaled with symbol size. */
    psOffset?: { x: number; y: number }
    /** Width in pixels of vertical bar symbols (psShape: 'bar'). @default 10 */
    psBarWidth?: number
    /** Max symbol size in pixels. @default 30 */
    psMaxSize?: number
    /** Min symbol size in pixels. @default 5 */
    psMinSize?: number
    /** Value mapped to psMaxSize. Auto-detected from the data when omitted. */
    psMaxValue?: number
    /** Value mapped to psMinSize. Auto-detected from the data when omitted. */
    psMinValue?: number
    /** Size scale type. @default 'sqrt' */
    psSizeScale?: 'sqrt' | 'linear'
    /** Fill color, used when the symbols are not colored by a classified stat. @default '#009569' */
    psFill?: string
    /** Fill opacity. @default 1 */
    psFillOpacity?: number
    /** Stroke color. @default '#ffffff' */
    psStroke?: string
    /** Stroke width. @default 0.2 */
    psStrokeWidth?: number
    /** Stroke opacity. @default 1 */
    psStrokeOpacity?: number
    /** Number of color classes. @default 5 */
    psClasses?: number
    /** Colors used for the color classes. */
    psColors?: string[] | null
    /** d3-scale-chromatic interpolator used to auto-generate psColors when not set explicitly. */
    psColorFun?: (t: number) => string
    /** Function mapping a class index to a fill color. Auto-derived from psColors/psColorFun when unset. */
    psClassToFillStyle?: Record<string, string> | ((classNumber: number) => string)
    /** Thresholds, used when psClassificationMethod is 'threshold'. */
    psThresholds?: number[]
    /** Color classification method. @default 'quantile' */
    psClassificationMethod?: 'quantile' | 'equinter' | 'threshold'
    /** Brighten factor applied to generated color classes. @default 0.9 */
    psBrightenFactor?: number
    /** Show region code labels next to symbols. @default false */
    psCodeLabels?: boolean
    /** The classifier function used for sizing symbols. */
    classifierSize?: any
    /** The classifier function used for coloring symbols. */
    classifierColor?: any
}
