import type { MapConfig } from '../core/MapConfig'
import type { CategoryShading } from '../core/CategoryShading'

/**
 * Configuration for categorical map
 */
export interface CategoricalMapConfig extends MapConfig {
    /** Category-to-color mapping */
    classToFillStyle?: Record<string, string>
    /** Category-to-label mapping, used for legend text and tooltips */
    classToText?: Record<string, string>
    /** Shade each category's colour by the 'shade' statistic */
    categoryShading?: CategoryShading
    /** Fill style for regions with no data */
    noDataFillStyle?: string
}
