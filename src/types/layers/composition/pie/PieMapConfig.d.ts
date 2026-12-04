import type { MapConfig } from '../../../core/MapConfig'
import type { PieChartLegendConfig } from '../../../legend/composition/PieChartLegendConfig'

/**
 * Configuration for pie chart composition maps.
 */
export interface PieMapConfig extends MapConfig {
    /** Pie-specific rendering settings. */
    pieSettings?: {
        innerRadius?: number
    }
    /** Consolidated composition symbol settings. */
    compositionSettings?: {
        type?: 'flag' | 'pie' | 'ring' | 'segment' | 'radar' | 'agepyramid' | 'halftone' | 'stripedCircle'
        /** Radar wedge radius mode: share within symbol (default) or absolute values across map. */
        radarValueMode?: 'share' | 'absolute'
        minSize?: number
        maxSize?: number
        strokeFill?: string
        strokeWidth?: number
        /** Outline the symbol under the pointer. Turn off on maps with thousands of symbols, where redrawing is slow. @default true */
        hoverOutline?: boolean
        /** Circle the symbol under the pointer. @default false */
        hoverRing?: boolean
        /** Striped circles smaller than this radius (px) are drawn as one disc in the colour of the largest share. @default 0 */
        stripedCircleMinRadius?: number
        reverseOrder?: boolean
        /** Category code order for composition rendering. */
        order?: string[]
        stripesOrientation?: number
        /** `stripedCircle` only: whether stripe areas (default) or widths are proportional to the shares. */
        stripedCircleProportion?: 'area' | 'width'
        offsetAngle?: number
        agePyramidHeightFactor?: number
        otherColor?: string
        otherText?: string
    }
    /** Cat colors. */
    catColors?: Record<string, string>
    /** Cat labels. */
    catLabels?: Record<string, string>
    /** Show only when complete. */
    showOnlyWhenComplete?: boolean
    /** No data fill style. */
    noDataFillStyle?: string
    /** Dorling. */
    dorling?: boolean
    /** Total code used to compute optional 'other' composition share. */
    compositionTotalCode?: string
    /** Stat codes. */
    statCodes?: string[]
    /**
     * Fill styles for categorical exceptions, keyed by raw value - colors the matching region's
     * own polygon, independently of its pie symbol.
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
    /** Legend. */
    legend?: PieChartLegendConfig | false
}
