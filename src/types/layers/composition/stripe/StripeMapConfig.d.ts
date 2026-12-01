import type { MapConfig } from '../../../core/MapConfig'
import type { StripeCompositionLegendConfig } from '../../../legend/composition/StripeCompositionLegendConfig'

/**
 * Configuration for stripe composition maps.
 */
export interface StripeMapConfig extends MapConfig {
    /** Grouped stripe settings. */
    stripeSettings?: {
        width?: number
        orientation?: number
        /** keeps the stripes as wide on screen at every zoom */
        fixedWidth?: boolean
        /** draws the stripes with repeating gradients instead of patterns: much faster to pan and zoom on large maps */
        gradient?: boolean
        otherColor?: string
        otherText?: string
    }
    /** @deprecated Use stripeSettings.width */
    /** Stripe width. */
    stripeWidth?: number
    /** @deprecated Use stripeSettings.orientation */
    /** Stripe orientation. */
    stripeOrientation?: number
    /** Cat colors. */
    catColors?: Record<string, string>
    /** Cat labels. */
    catLabels?: Record<string, string>
    /** @deprecated Use stripeSettings.otherColor */
    /** Stripe other color. */
    stripeOtherColor?: string
    /** @deprecated Use stripeSettings.otherText */
    /** Stripe other text. */
    stripeOtherText?: string
    /** Show only when complete. */
    showOnlyWhenComplete?: boolean
    /** No data fill style. */
    noDataFillStyle?: string
    /** Pie chart radius. */
    pieChartRadius?: number
    /** Pie chart inner radius. */
    pieChartInnerRadius?: number
    /** Stripe total code. */
    stripeTotalCode?: string
    /** Stat codes. */
    statCodes?: string[]
    /** Legend. */
    legend?: StripeCompositionLegendConfig | false
}
