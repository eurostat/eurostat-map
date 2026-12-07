import { MapInstance } from '../../core/MapInstance'
import type { EurostatSingleHue, EurostatDivergingScheme } from '../../core/color-palettes'

/**
 * Choropleth map object
 */
export interface ChoroplethMap extends MapInstance {
    numberOfClasses(): number
    numberOfClasses(n: number): this

    classificationMethod(): string
    classificationMethod(method: 'quantile' | 'ckmeans' | 'jenks' | 'equinter' | 'threshold'): this

    thresholds(): number[]
    thresholds(t: number[]): this

    colors(): string[] | null
    /** Explicit class colours, or a Eurostat palette name: single hue ('teal') or diverging ('plum-cobalt', centred on pointOfDivergence, default 0). Generated for the number of classes. */
    colors(c: string[] | EurostatSingleHue | EurostatDivergingScheme): this

    colorFunction(): (t: number) => string
    colorFunction(fn: (t: number) => string): this

    makeClassifNice(): boolean
    makeClassifNice(v: boolean): this

    /** Function mapping a class index (or category ecl code) and the number of classes to a fill color. */
    classToFillStyle(): (ecl: number | string, numberOfClasses: number) => string
    classToFillStyle(v: (ecl: number | string, numberOfClasses: number) => string): this
    /** The same as `classToFillStyle`. */
    classFills(): (ecl: number | string, numberOfClasses: number) => string
    classFills(v: (ecl: number | string, numberOfClasses: number) => string): this

    /** The classifier function/scale mapping a stat value to a class number. */
    classifier(): (value: number) => number
    classifier(v: (value: number) => number): this

    colorSchemeType(): string
    colorSchemeType(type: 'discrete' | 'continuous'): this

    valueTransform(): (x: number) => number
    valueTransform(v: (x: number) => number): this

    valueUntransform(): (x: number) => number
    valueUntransform(v: (x: number) => number): this

    /** Named stretching of the colour distribution of a continuous scheme (it sets valueTransform and valueUntransform). @default null */
    colorStretch(): 'linear' | 'sqrt' | 'cbrt' | 'log' | null
    colorStretch(stretch: 'linear' | 'sqrt' | 'cbrt' | 'log' | null): this

    pointOfDivergence(): number | null
    pointOfDivergence(v: number | null): this
    /** Whether the class boundary nearest to pointOfDivergence is moved onto it. @default false */
    divergingBreak(): boolean
    divergingBreak(v: boolean): this

    skipNormalization(): boolean
    skipNormalization(v: boolean): this

    noDataFillStyle(): string
    noDataFillStyle(style: string): this

    /** @deprecated Use `encoding('fill', { stat, categories: { code: { fill, label } } })`. */
    categoryFillStyle(): { [rawValue: string]: string } | undefined
    categoryFillStyle(v: { [rawValue: string]: string }): this

    /** @deprecated Use `encoding('fill', { stat, categories: { code: { fill, label } } })`. */
    categoryText(): { [rawValue: string]: string } | undefined
    categoryText(v: { [rawValue: string]: string }): this

    /** @deprecated Use `encoding('fill', { stat, categories })` (on a choropleth, `overrides` of the numeric `fill`). */
    categoryStat(): string | undefined
    categoryStat(v: string): this

    /** SVG filter/pattern definition function used for fill patterns (e.g. dot density). */
    filtersDefinitionFunction(): ((svg: any, numberOfClasses: number) => void) | undefined
    filtersDefinitionFunction(fn: (svg: any, numberOfClasses: number) => void): this

    /** Manually highlight a region by ID, simulating a mouseover (fill + tooltip). */
    highlightRegion(regionId: string): this

    /** Clear any region highlighted via highlightRegion(), simulating a mouseout. */
    clearHighlight(): this
}
