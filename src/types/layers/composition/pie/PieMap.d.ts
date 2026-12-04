import type { MapInstance } from '../../../core/MapInstance'
import type { CompositionStatConfig } from '../CompositionStatConfig'
import type { PieChartLegendConfig } from '../../../legend/composition/PieChartLegendConfig'

/**
 * Pie map type.
 */
export interface PieMap extends MapInstance {
    legend(): PieChartLegendConfig | false
    legend(config: PieChartLegendConfig | false): this

    catColors(): Record<string, string> | undefined
    catColors(v: Record<string, string>): this

    catLabels(): Record<string, string> | undefined
    catLabels(v: Record<string, string>): this

    showOnlyWhenComplete(): boolean
    showOnlyWhenComplete(v: boolean): this

    noDataFillStyle(): string
    noDataFillStyle(v: string): this

    /** Pie-specific rendering settings, independent of compositionSettings. */
    pieSettings(): { innerRadius?: number }
    pieSettings(v: { innerRadius?: number }): this

    compositionSettings(): {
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
    compositionSettings(v: {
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
    }): this

    dorling(): boolean
    dorling(v: boolean): this

    compositionTotalCode(): string | undefined
    compositionTotalCode(v: string | undefined): this

    statCodes(): string[] | undefined
    statCodes(v: string[] | undefined): this

    /** @deprecated Use `stat(name, { ..., categoryParameter, categoryCodes })` with `encoding('composition', { stat: name })`. */
    statPie(config: CompositionStatConfig): this
    /** @deprecated Legacy positional signature. Prefer statPie({ categoryParameter, categoryCodes, ... }). */
    statPie(
        /** Config. */
        config: CompositionStatConfig,
        /** Category parameter. */
        categoryParameter?: string,
        /** Category codes. */
        categoryCodes?: string[],
        /** Category labels. */
        categoryLabels?: string[],
        /** Category colors. */
        categoryColors?: string[],
        /** Total code. */
        totalCode?: string
    ): this
}
