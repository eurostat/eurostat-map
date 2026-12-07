import type { MapInstance } from '../../core/MapInstance'
import type { SparkStatConfig } from './SparkStatConfig'
import type { SparklineLegendConfig } from '../../legend/composition/SparklineLegendConfig'
import type { SparkSettings } from './SparkMapConfig'

/**
 * Spark map type.
 */
export interface SparkMap extends MapInstance {
    sparkSettings(): SparkSettings
    sparkSettings(v: SparkSettings): this

    legend(): SparklineLegendConfig | false
    legend(config: SparklineLegendConfig | false): this

    /** @deprecated Use sparkSettings({ lineColor }) */
    sparkLineColor(): string | ((value: number, index: number, data: any[]) => string)
    /** @deprecated Use sparkSettings({ lineColor }) */
    sparkLineColor(v: string | ((value: number, index: number, data: any[]) => string)): this

    showOnlyWhenComplete(): boolean
    showOnlyWhenComplete(v: boolean): this

    /** @deprecated Use sparkSettings({ type }) */
    sparkType(): 'line' | 'area' | 'bar'
    /** @deprecated Use sparkSettings({ type }) */
    sparkType(v: 'line' | 'area' | 'bar'): this

    /** @deprecated Use sparkSettings({ lineWidth }) */
    sparkLineWidth(): number
    /** @deprecated Use sparkSettings({ lineWidth }) */
    sparkLineWidth(v: number): this

    /** @deprecated Use sparkSettings({ lineHeight }) */
    sparkLineHeight(): number
    /** @deprecated Use sparkSettings({ lineHeight }) */
    sparkLineHeight(v: number): this

    /** @deprecated Use sparkSettings({ lineStrokeWidth }) */
    sparkLineStrokeWidth(): number
    /** @deprecated Use sparkSettings({ lineStrokeWidth }) */
    sparkLineStrokeWidth(v: number): this

    /** @deprecated Use sparkSettings({ lineOpacity }) */
    sparkLineOpacity(): number
    /** @deprecated Use sparkSettings({ lineOpacity }) */
    sparkLineOpacity(v: number): this

    /** @deprecated Use sparkSettings({ lineCircleRadius }) */
    sparkLineCircleRadius(): number
    /** @deprecated Use sparkSettings({ lineCircleRadius }) */
    sparkLineCircleRadius(v: number): this

    /**
     * Alias for the areaColor setting (backward-compatible name).
     * @deprecated Use sparkSettings({ areaColor })
     */
    sparkLineAreaColor(): string | ((value: number, index: number, data: any[]) => string)
    /** @deprecated Use sparkSettings({ areaColor }) */
    sparkLineAreaColor(v: string | ((value: number, index: number, data: any[]) => string)): this

    /** @deprecated Use sparkSettings({ tooltipChart }) */
    sparkTooltipChart(): { width: number; height: number; margin: { left: number; right: number; top: number; bottom: number }; circleRadius: number }
    /** @deprecated Use sparkSettings({ tooltipChart }) */
    sparkTooltipChart(v: {
        width: number
        height: number
        margin: { left: number; right: number; top: number; bottom: number }
        circleRadius: number
    }): this

    /** @deprecated Use sparkSettings({ lineChartFunction }) */
    sparkLineChartFunction(): ((node: any, data: any[], width: number, height: number, isForTooltip?: boolean) => void) | undefined
    /** @deprecated Use sparkSettings({ lineChartFunction }) */
    sparkLineChartFunction(v: (node: any, data: any[], width: number, height: number, isForTooltip?: boolean) => void): this

    /** @deprecated Use sparkSettings({ lineOffsets }) */
    sparkLineOffsets(): { x: number; y: number }
    /** @deprecated Use sparkSettings({ lineOffsets }) */
    sparkLineOffsets(v: { x: number; y: number }): this

    /** Manually set sparkline data instead of fetching it from Eurostat. */
    sparklineData(dataObject: Record<string, Record<string, number>>): this
    /**
     * Configure fetching data from Eurostat and generating spark lines.
     * @deprecated Use `stat(name, { ..., dates })` with `encoding('series', { stat: name })`.
     */
    statSpark(config: SparkStatConfig): this
}
