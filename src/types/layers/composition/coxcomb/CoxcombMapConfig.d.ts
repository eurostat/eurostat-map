import type { MapConfig } from '../../../core/MapConfig'
import type { CoxcombLegendConfig } from '../../../legend/composition/CoxcombLegendConfig'

/**
 * Configuration for coxcomb (polar area) chart maps.
 */
export interface CoxcombMapConfig extends MapConfig {
    /** Grouped coxcomb settings. */
    coxcombSettings?: {
        minRadius?: number
        maxRadius?: number
        strokeFill?: string
        strokeWidth?: number
        rings?: boolean
        offsets?: { x: number; y: number }
    }
    /** @deprecated Use coxcombSettings.minRadius */
    /** Coxcomb min radius. */
    coxcombMinRadius?: number
    /** @deprecated Use coxcombSettings.maxRadius */
    /** Coxcomb max radius. */
    coxcombMaxRadius?: number
    /** @deprecated Use coxcombSettings.strokeFill */
    /** Coxcomb stroke fill. */
    coxcombStrokeFill?: string
    /** @deprecated Use coxcombSettings.strokeWidth */
    /** Coxcomb stroke width. */
    coxcombStrokeWidth?: number
    /** @deprecated Use coxcombSettings.rings */
    /** Coxcomb rings. */
    coxcombRings?: boolean
    /** @deprecated Use coxcombSettings.offsets */
    /** Coxcomb offsets. */
    coxcombOffsets?: { x: number; y: number }
    /** Hover color. */
    hoverColor?: string
    /** Cat colors. */
    catColors?: Record<string, string>
    /** Cat labels. */
    catLabels?: Record<string, string>
    /**
     * Fill styles for categorical exceptions, keyed by raw value - colors the matching region's
     * own polygon, independently of its coxcomb symbol.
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
    /** No data fill style. */
    noDataFillStyle?: string
    /** D3 radial scale mapping a stat value to a wedge radius in pixels. */
    classifierSize?: (value: number) => number
    /** Legend. */
    legend?: CoxcombLegendConfig | false
}
