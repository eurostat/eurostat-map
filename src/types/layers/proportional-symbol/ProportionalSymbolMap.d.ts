import type { SymbolCategoryShading } from '../../core/CategoryShading'
import { MapInstance } from '../../core/MapInstance'
import type { ProportionalSymbolSettings } from './ProportionalSymbolConfig'

/**
 * Proportional symbol map object
 */
export interface ProportionalSymbolMap extends MapInstance {
    /** @deprecated Use `encoding('fill', { stat, categories: { code: { fill, label } } })`. */
    categoryFillStyle(): { [rawValue: string]: string } | undefined
    categoryFillStyle(v: { [rawValue: string]: string }): this

    /** @deprecated Use `encoding('fill', { stat, categories: { code: { fill, label } } })`. */
    categoryText(): { [rawValue: string]: string } | undefined
    categoryText(v: { [rawValue: string]: string }): this

    /** @deprecated Use `encoding('fill', { stat, categories })` (on a choropleth, `overrides` of the numeric `fill`). */
    categoryStat(): string | undefined
    categoryStat(v: string): this

    /** @deprecated Use `encoding('fill', { stat, categories })`: symbols take the colour. */
    categoryOnSymbols(): boolean
    categoryOnSymbols(v: boolean): this

    /** Direction and proportions of `psShape('arrow')` symbols. Angles are degrees clockwise from pointing up. */
    psArrowSettings(): { positiveAngle?: number; negativeAngle?: number; width?: number; headWidth?: number; headLength?: number; headRatio?: number; headElongation?: number } | undefined
    psArrowSettings(v: { positiveAngle?: number; negativeAngle?: number; width?: number; headWidth?: number; headLength?: number; headRatio?: number; headElongation?: number }): this

    /** Colour symbols by the category of the 'color' statistic, shaded by the 'shade' statistic. */

    psSettings(): ProportionalSymbolSettings
    psSettings(v: ProportionalSymbolSettings): this

    /** @deprecated Use psSettings({ maxSize }) */
    psMaxSize(): number
    /** @deprecated Use psSettings({ maxSize }) */
    psMaxSize(v: number): this

    /** @deprecated Use psSettings({ minSize }) */
    psMinSize(): number
    /** @deprecated Use psSettings({ minSize }) */
    psMinSize(v: number): this

    /** @deprecated Use psSettings({ maxValue }) */
    psMaxValue(): number | undefined
    /** @deprecated Use psSettings({ maxValue }) */
    psMaxValue(v: number | undefined): this

    /** @deprecated Use psSettings({ minValue }) */
    psMinValue(): number | undefined
    /** @deprecated Use psSettings({ minValue }) */
    psMinValue(v: number | undefined): this

    /** @deprecated Use psSettings({ fill }) */
    psFill(): string
    /** @deprecated Use psSettings({ fill }) */
    psFill(v: string): this

    /** @deprecated Use psSettings({ fillOpacity }) */
    psFillOpacity(): number
    /** @deprecated Use psSettings({ fillOpacity }) */
    psFillOpacity(v: number): this

    /** @deprecated Use psSettings({ strokeOpacity }) */
    psStrokeOpacity(): number
    /** @deprecated Use psSettings({ strokeOpacity }) */
    psStrokeOpacity(v: number): this

    /** @deprecated Use psSettings({ stroke }) */
    psStroke(): string
    /** @deprecated Use psSettings({ stroke }) */
    psStroke(v: string): this

    /** @deprecated Use psSettings({ strokeWidth }) */
    psStrokeWidth(): number
    /** @deprecated Use psSettings({ strokeWidth }) */
    psStrokeWidth(v: number): this

    /** D3 scale mapping a stat value to a symbol size in pixels. */
    classifierSize(): ((value: number) => number) & { domain: (d?: number[]) => any }
    classifierSize(v: ((value: number) => number) & { domain?: (d?: number[]) => any }): this

    /** D3 scale mapping a stat value to a color class index. */
    classifierColor(): ((value: number) => number) | undefined
    classifierColor(v: (value: number) => number): this

    /** @deprecated Use psSettings({ shape }) */
    psShape(): string
    /** @deprecated Use psSettings({ shape }) */
    psShape(v: string): this

    /** @deprecated Use psSettings({ customShape }) */
    psCustomShape(): { size(area: number): () => string | null } | undefined
    /** @deprecated Use psSettings({ customShape }) */
    psCustomShape(v: { size(area: number): () => string | null }): this

    /** @deprecated Use psSettings({ barWidth }) */
    psBarWidth(): number
    /** @deprecated Use psSettings({ barWidth }) */
    psBarWidth(v: number): this

    /**
     * Function mapping a class index and the number of classes to a fill color.
     * @deprecated Use psSettings({ classToFillStyle })
     */
    psClassToFillStyle(): (ecl: number, numberOfClasses: number) => string
    /** @deprecated Use psSettings({ classToFillStyle }) */
    psClassToFillStyle(v: (ecl: number, numberOfClasses: number) => string): this

    /**
     * d3-scale-chromatic interpolator used to auto-generate psColors when not set explicitly.
     * @deprecated Use psSettings({ colorFun })
     */
    psColorFun(): (t: number) => string
    /** @deprecated Use psSettings({ colorFun }) */
    psColorFun(v: (t: number) => string): this

    /** @deprecated Use psSettings({ sizeScale }) */
    psSizeScale(): 'sqrt' | 'linear' | undefined
    /** @deprecated Use psSettings({ sizeScale }) */
    psSizeScale(v: 'sqrt' | 'linear'): this

    noDataFillStyle(): string
    noDataFillStyle(v: string): this

    /** @deprecated Use psSettings({ thresholds }) */
    psThresholds(): number[]
    /** @deprecated Use psSettings({ thresholds }) */
    psThresholds(v: number[]): this

    /** @deprecated Use psSettings({ colors }) */
    psColors(): string[] | null
    /** @deprecated Use psSettings({ colors }) */
    psColors(v: string[] | null): this

    /** @deprecated Use psSettings({ customSVG }) */
    psCustomSVG(): string | undefined
    /** @deprecated Use psSettings({ customSVG }) */
    psCustomSVG(v: string): this

    /** @deprecated Use psSettings({ offset }) */
    psOffset(): { x: number; y: number }
    /** @deprecated Use psSettings({ offset }) */
    psOffset(v: { x: number; y: number }): this

    /** @deprecated Use psSettings({ classificationMethod }) */
    psClassificationMethod(): string
    /** @deprecated Use psSettings({ classificationMethod }) */
    psClassificationMethod(v: string): this

    /** @deprecated Use psSettings({ classes }) */
    psClasses(): number
    /** @deprecated Use psSettings({ classes }) */
    psClasses(v: number): this

    dorling(): boolean
    dorling(v: boolean): this

    /** @deprecated Use psSettings({ spikeWidth }) */
    psSpikeWidth(): number
    /** @deprecated Use psSettings({ spikeWidth }) */
    psSpikeWidth(v: number): this

    /** @deprecated Use psSettings({ codeLabels }) */
    psCodeLabels(): boolean
    /** @deprecated Use psSettings({ codeLabels }) */
    psCodeLabels(v: boolean): this

    /** @deprecated Use psSettings({ brightenFactor }) */
    psBrightenFactor(): number
    /** @deprecated Use psSettings({ brightenFactor }) */
    psBrightenFactor(v: number): this
}
