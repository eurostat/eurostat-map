import type { CellCartogramRegion, CellCartogramOptions, CellCartogramResult, ContiguousCartogramOptions, DemersCartogramRegion, DemersCartogramOptions, DemersCartogramResult } from './core/CartogramGeometry'
/**
 * TypeScript definitions for eurostat-map
 */

// ==================== Core Type Imports (needed for local use in function signatures) ====================

import type { MapConfig } from './core/MapConfig'
import type { MapType } from './layers/MapType'
import type { MapInstance } from './core/MapInstance'

// Choropleth map types
import type { ChoroplethConfig } from './layers/choropleth/ChoroplethConfig'
import type { ChoroplethMap } from './layers/choropleth/ChoroplethMap'
import type { ValueByAlphaConfig } from './layers/choropleth/ValueByAlphaConfig'
import type { ValueByAlphaMap } from './layers/choropleth/ValueByAlphaMap'
import type { BivariateChoroplethConfig } from './layers/choropleth/BivariateChoroplethConfig'
import type { BivariateChoroplethMap } from './layers/choropleth/BivariateChoroplethMap'
import type { TrivariateChoroplethConfig, TrivariateTernarySettings, TrivariateVennSettings } from './layers/choropleth/TrivariateChoroplethConfig'
import type { TrivariateChoroplethLayer, TrivariateChoroplethMap } from './layers/choropleth/TrivariateChoroplethMap'

// Categorical map types
import type { CategoricalMapConfig } from './layers/CategoricalMapConfig'
import type { CategoricalMap } from './layers/CategoricalMap'

// Proportional symbol map types
import type { ProportionalSymbolConfig } from './layers/proportional-symbol/ProportionalSymbolConfig'
import type { ProportionalSymbolMap } from './layers/proportional-symbol/ProportionalSymbolMap'
import type { MushroomMapConfig } from './layers/proportional-symbol/mushroom/MushroomMapConfig'
import type { MushroomMap } from './layers/proportional-symbol/mushroom/MushroomMap'

// Composition map types
import type { CompositionStatConfig } from './layers/composition/CompositionStatConfig'
import type { CoxcombMapConfig } from './layers/composition/coxcomb/CoxcombMapConfig'
import type { CoxcombMap } from './layers/composition/coxcomb/CoxcombMap'
import type { CoxcombStatConfig } from './layers/composition/coxcomb/CoxcombStatConfig'
import type { BarMapConfig } from './layers/composition/bar/BarMapConfig'
import type { BarMap } from './layers/composition/bar/BarMap'
import type { PieMapConfig } from './layers/composition/pie/PieMapConfig'
import type { PieMap } from './layers/composition/pie/PieMap'
import type { StripeMapConfig } from './layers/composition/stripe/StripeMapConfig'
import type { StripeMap } from './layers/composition/stripe/StripeMap'
import type { WaffleMapConfig } from './layers/composition/waffle/WaffleMapConfig'
import type { WaffleMap } from './layers/composition/waffle/WaffleMap'

// Spark map types
import type { SparkMapConfig } from './layers/spark/SparkMapConfig'
import type { SparkMap } from './layers/spark/SparkMap'
import type { SparkStatConfig } from './layers/spark/SparkStatConfig'

// Flow map types
import type { FlowMapConfig } from './layers/flow/FlowMapConfig'
import type { FlowMap } from './layers/flow/FlowMap'

// ==================== Core Type Exports ====================

export type { MapConfig, MapType, MapInstance }
export type EurostatMap = MapInstance
export type { TooltipConfig } from './core/TooltipConfig'
export type { MapError } from './core/MapError'
export type { LegendConfig } from './legend/LegendConfig'
export type { StatConfig } from './core/stat/StatConfig'
export type { EncodingConfig } from './core/encoding/EncodingConfig'
export type { StatData } from './core/stat/StatData'
export type { InsetConfig } from './core/InsetConfig'
export type { CoastalMarginSettings } from './core/decoration/CoastalMarginSettings'
export type { ScalebarConfig } from './core/decoration/ScalebarConfig'
export type { StampConfig } from './core/decoration/StampConfig'
export type { LabelsConfig, Label } from './core/decoration/LabelsConfig'
export type { PatternFillConfig } from './core/decoration/PatternFillConfig'
export type { RankedBarChartConfig } from './core/decoration/RankedBarChartConfig'
export type { GridCartogramSettings, GridCartogramMargins } from './core/GridCartogramSettings'
export type { DorlingSettings, DorlingStrength } from './core/DorlingSettings'
export type { CellCartogramRegion, CellCartogramOptions, CellCartogramResult, ContiguousCartogramOptions, DemersCartogramRegion, DemersCartogramOptions, DemersCartogramResult } from './core/CartogramGeometry'
export type { CategoryShading, SymbolCategoryShading } from './core/CategoryShading'
export type { MinimapConfig } from './core/minimaps'
export type { LocationConfig, LocationLabelStyle, LocationShape } from './core/locations'
export type { GeometriesClass } from './core/geo/geometries'
export type { Layer } from './core/layer/Layer'
export type { LayerConfig } from './core/layer/LayerConfig'
export type { LayerRole } from './core/layer/LayerRole'

import type { LayerRole } from './core/layer/LayerRole'

// ==================== Legend Configuration Type Exports ====================

// Main legend types
export type { CategoricalLegendConfig } from './legend/CategoricalLegendConfig'
export type { MushroomLegendConfig } from './legend/MushroomLegendConfig'
export type { MushroomSizeLegendConfig, MushroomColorLegendConfig } from './legend/MushroomLegendConfig'
export type { PatternFillLegendConfig } from './legend/PatternFillLegendConfig'
export type { AnyLegendConfig } from './legend/AnyLegendConfig'

// Choropleth legend types
export type { ChoroplethLegendConfig } from './legend/choropleth/ChoroplethLegendConfig'
export type { BivariateLegendConfig } from './legend/choropleth/BivariateLegendConfig'
export type { HistogramLegendConfig } from './legend/choropleth/HistogramLegendConfig'
export type { TrivariateLegendConfig } from './legend/choropleth/TrivariateLegendConfig'

// Composition legend types
export type { BarChartLegendConfig } from './legend/composition/BarChartLegendConfig'
export type { BarChartSizeLegendConfig, BarChartWidthLegendConfig, BarChartColorLegendConfig } from './legend/composition/BarChartLegendConfig'
export type { CoxcombLegendConfig } from './legend/composition/CoxcombLegendConfig'
export type { CoxcombSizeLegendConfig, CoxcombColorLegendConfig, CoxcombTimeLegendConfig } from './legend/composition/CoxcombLegendConfig'
export type { PieChartLegendConfig } from './legend/composition/PieChartLegendConfig'
export type { PieChartSizeLegendConfig, PieChartColorLegendConfig } from './legend/composition/PieChartLegendConfig'
export type { WaffleLegendConfig } from './legend/composition/WaffleLegendConfig'
export type { WaffleSizeLegendConfig, WaffleColorLegendConfig } from './legend/composition/WaffleLegendConfig'
export type { StripeCompositionLegendConfig, StripeCompositionColorLegendConfig } from './legend/composition/StripeCompositionLegendConfig'
export type {
    SparklineLegendConfig,
    SparklineScaleLegendConfig,
    SparklineColorLegendConfig,
    SparklineNoDataLegendConfig,
} from './legend/composition/SparklineLegendConfig'

// Flow legend types
export type { FlowMapLegendConfig } from './legend/flow/FlowMapLegendConfig'
export type { FlowWidthLegendConfig, NodeSizeLegendConfig, FlowColorLegendConfig, RegionColorLegendConfig } from './legend/flow/FlowMapLegendConfig'

// Proportional symbol legend types
export type { ProportionalSymbolsLegendConfig } from './legend/proportional-symbol/ProportionalSymbolsLegendConfig'
export type {
    ProportionalSymbolSizeLegendConfig,
    ProportionalSymbolColorLegendConfig,
} from './legend/proportional-symbol/ProportionalSymbolsLegendConfig'

// ==================== Map Type Exports ====================

// Choropleth map types
export type {
    ChoroplethConfig,
    ChoroplethMap,
    ValueByAlphaConfig,
    ValueByAlphaMap,
    BivariateChoroplethConfig,
    BivariateChoroplethMap,
    TrivariateChoroplethConfig,
    TrivariateTernarySettings,
    TrivariateVennSettings,
    TrivariateChoroplethMap,
    TrivariateChoroplethLayer,
}

// Categorical map types
export type { CategoricalMapConfig, CategoricalMap }

// Proportional symbol map types
export type { ProportionalSymbolConfig, ProportionalSymbolMap, MushroomMapConfig, MushroomMap }

// Composition map types
export type {
    CompositionStatConfig,
    CoxcombMapConfig,
    CoxcombMap,
    CoxcombStatConfig,
    BarMapConfig,
    BarMap,
    PieMapConfig,
    PieMap,
    StripeMapConfig,
    StripeMap,
    WaffleMapConfig,
    WaffleMap,
}

// Spark map types
export type { SparkMapConfig, SparkMap, SparkStatConfig }

// Flow map types
export type { FlowMapConfig, FlowMap }
export type { FlowNode, FlowLink, FlowGraph, FlowCurvatureSettings, FlowWidthGradientSettings, FlowBundleSettings } from './layers/flow/FlowMapConfig'

// ==================== Pattern Fill Options ====================

/**
 * Options for fill pattern definitions
 */
export interface FillPatternOptions {
    /** Shape. */
    shape?: 'circle' | 'square'
    /** Pattern size. */
    patternSize?: number
    /** Min size. */
    minSize?: number
    /** Max size. */
    maxSize?: number
    /** Bck color. */
    bckColor?: string
    /** Symb color. */
    symbColor?: string
}

// ==================== Main Factory Function ====================

/**
 * Main factory function to create maps
 *
 * @param type - The type of map to create
 * @param config - Configuration object
 * @returns A map object with builder pattern methods
 *
 * @example
 * ```typescript
 * import eurostatmap from 'eurostatmap';
 *
 * const map = eurostatmap.map('choropleth', {
 *   title: 'Population Density',
 *   stat: { eurostatDatasetCode: 'demo_r_d3dens' }
 * });
 * map.build();
 * ```
 */
export function map(): MapInstance
export function map(type: 'choropleth' | 'ch', config?: ChoroplethConfig): ChoroplethMap
export function map(type: 'proportionalSymbol' | 'proportionalSymbols' | 'ps', config?: ProportionalSymbolConfig): ProportionalSymbolMap
export function map(type: 'categorical' | 'ct', config?: CategoricalMapConfig): CategoricalMap
export function map(type: 'bivariateChoropleth' | 'chbi', config?: BivariateChoroplethConfig): BivariateChoroplethMap
export function map(type: 'trivariateChoropleth' | 'ternary' | 'chtri', config?: TrivariateChoroplethConfig): TrivariateChoroplethMap
export function map(type: 'alpha' | 'valueByAlpha', config?: ValueByAlphaConfig): ValueByAlphaMap
export function map(type: 'coxcomb' | 'polar', config?: CoxcombMapConfig): CoxcombMap
export function map(type: 'bar' | 'barComposition', config?: BarMapConfig): BarMap
export function map(type: 'stripeComposition' | 'scomp' | 'stripe', config?: StripeMapConfig): StripeMap
export function map(type: 'waffle', config?: WaffleMapConfig): WaffleMap
export function map(type: 'mushroom', config?: MushroomMapConfig): MushroomMap
export function map(type: 'pieChart' | 'pie' | 'composition', config?: PieMapConfig): PieMap
export function map(type: 'sparkline' | 'spark' | 'sparklines', config?: SparkMapConfig): SparkMap
export function map(type: 'flow' | 'flowmap', config?: FlowMapConfig): FlowMap
export function map(type: MapType, config?: MapConfig): MapInstance

/**
 * Enable or disable strict API guard for map chaining.
 * When enabled, unknown method calls throw descriptive errors.
 *
 * @param enabled - True to enable strict API checks
 * @returns Current strict API state
 */
// ==================== Utility Functions ====================

/**
 * Get a function that defines fill patterns for legends
 *
 * @param opts - Pattern options
 * @returns Function that creates pattern definitions
 */
export function getFillPatternDefinitionFunction(opts?: FillPatternOptions): (svg: any, numberOfClasses: number) => void

/**
 * @deprecated Use getFillPatternDefinitionFunction instead. Kept as an alias for backwards
 * compatibility.
 */
export function getFillPatternDefinitionFun(opts?: FillPatternOptions): (svg: any, numberOfClasses: number) => void

/**
 * Get default labels for the map
 */
export function getDefaultLabels(): { [key: string]: any }

/**
 * Registers a custom layer type so it can be used with map.addLayer() and, once the type
 * itself is recognized elsewhere in the build chain, with eurostatmap.map(type).
 *
 * @param type - Unique layer type identifier
 * @param role - 'base' (paints shared region geometry, at most one per map) or 'overlay'
 * @param decorate - Function that attaches the layer's fluent API/behavior onto a created Layer
 */
export function registerLayerType(type: string, role: LayerRole, decorate: (layer: any, config: any) => void): void

/**
 * Returns true if the given layer type has been registered via registerLayerType (or is a
 * built-in type available through the multi-layer API).
 */
export function isLayerTypeRegistered(type: string): boolean

/**
 * Project coordinates from map pixel space to geographic coordinates
 *
 * @param map - The map object
 * @param x - X pixel coordinate
 * @param y - Y pixel coordinate
 * @returns [longitude, latitude], or null if projection fails
 */
export function projectFromMap(map: MapInstance, x: number, y: number): [number, number] | null

/** Options of {@link exportSvgToPNG}. */
export interface ExportSvgToPNGOptions {
    /** Output width in pixels. Defaults to the SVG's width times `scale`, or in proportion to `height`. */
    width?: number
    /** Output height in pixels. Defaults to the SVG's height times `scale`, or in proportion to `width`. */
    height?: number
    /** Pixel density multiplier when width/height are not given. By default the PNG is HD: twice the SVG's size, and at least 1920 px wide. */
    scale?: number
    /** File name, without extension. @default 'eurostat-map' */
    filename?: string
    /** Background colour behind the SVG. @default '#ffffff' */
    background?: string
    /** Download the image. False only returns it, e.g. to share it. @default true */
    download?: boolean
}

/**
 * Render any SVG element, with its computed CSS styles inlined, to a PNG and download it. Unlike `map.exportMapToPNG()`
 * it works for a composite SVG made of several maps (nested `<svg>` elements, captions, a legend).
 * The SVG has to be in the document so that its styles resolve.
 *
 * @param svg - The SVG element to render
 * @param options - Size, pixel density, file name and background
 * @returns The PNG, once the download has started
 */
export function exportSvgToPNG(svg: SVGSVGElement, options?: ExportSvgToPNGOptions): Promise<Blob>

/**
 * Project geographic coordinates to map pixel space
 *
 * @param map - The map object
 * @param lon - Longitude
 * @param lat - Latitude
 * @returns [x, y] pixel coordinates, or null if projection fails
 */
export function projectToMap(map: MapInstance, lon: number, lat: number): [number, number] | null

/**
 * Library version
 */
export const version: string

// ==================== Eurostat colour palettes ====================

export {
    EUROSTAT_SINGLE_HUES,
    EUROSTAT_DIVERGING_SCHEMES,
    isSingleHueName,
    singleHuePalette,
    isDivergingName,
    divergingInterpolator,
    divergingClassColors,
    divergingPalette,
} from './core/color-palettes'
export type { EurostatSingleHue, EurostatDivergingScheme } from './core/color-palettes'

// ==================== Default Export ====================

declare const eurostatmap: {
    /** Map. */
    map: typeof map
    /** Get fill pattern definition function. */
    getFillPatternDefinitionFunction: typeof getFillPatternDefinitionFunction
    /** @deprecated Use getFillPatternDefinitionFunction instead. */
    getFillPatternDefinitionFun: typeof getFillPatternDefinitionFun
    /** Get default labels. */
    getDefaultLabels: typeof getDefaultLabels
    /** Project from map. */
    projectFromMap: typeof projectFromMap
    /** Project to map. */
    projectToMap: typeof projectToMap
    /** Render any SVG element (for example several maps) to a PNG and download it. */
    exportSvgToPNG: typeof exportSvgToPNG
    /** Register a custom layer type. */
    registerLayerType: typeof registerLayerType
    /** Check whether a layer type is registered. */
    isLayerTypeRegistered: typeof isLayerTypeRegistered
    /** Eurostat colour palettes. */
    EUROSTAT_SINGLE_HUES: typeof import('./core/color-palettes').EUROSTAT_SINGLE_HUES
    /** Eurostat colour palettes. */
    EUROSTAT_DIVERGING_SCHEMES: typeof import('./core/color-palettes').EUROSTAT_DIVERGING_SCHEMES
    /** Eurostat colour palettes. */
    isSingleHueName: typeof import('./core/color-palettes').isSingleHueName
    /** Eurostat colour palettes. */
    singleHuePalette: typeof import('./core/color-palettes').singleHuePalette
    /** Eurostat colour palettes. */
    isDivergingName: typeof import('./core/color-palettes').isDivergingName
    /** Eurostat colour palettes. */
    divergingInterpolator: typeof import('./core/color-palettes').divergingInterpolator
    /** Eurostat colour palettes. */
    divergingClassColors: typeof import('./core/color-palettes').divergingClassColors
    /** Eurostat colour palettes. */
    divergingPalette: typeof import('./core/color-palettes').divergingPalette
    /** Version. */
    version: typeof version
}

export default eurostatmap

/** Contiguous area cartogram of polygon features in planar (projected) coordinates. */
export function contiguousCartogram(features: any[], value: (feature: any) => number, options?: ContiguousCartogramOptions): any[]

/** Cell cartogram: each region made of `count` equal hexagons or squares near its planar position. */
export function cellCartogram(regions: CellCartogramRegion[], options: CellCartogramOptions): CellCartogramResult

/**
 * Dot density: dots standing for equal amounts, scattered at random within planar (projected) polygon features, in one
 * or several categories. The features returned are MultiLineStrings of no length, drawn as dots by round stroke caps.
 */
export function dotDensity(
    features: any[],
    counts: (feature: any) => Record<string, number>,
    options: {
        perDot: number
        batches?: number
        seed?: number
        /** where within an area its amounts are, such as the cells of a population grid */
        places?: (feature: any) => { x: number; y: number; weight: number; size?: number }[] | undefined
    }
): { features: any[]; dots: Record<string, number> }

/**
 * Non-contiguous area cartogram: each region keeps its shape and place and is scaled until its area follows a value.
 * Features must be in planar (projected) coordinates. Returns new features, the largest first; regions without a
 * positive value are left out.
 */
export function nonContiguousCartogram(
    features: any[],
    value: (feature: any) => number,
    options?: {
        /**
         * The quantile (0 to 1, default 1) of the densities (value per area) whose regions keep their real size.
         * 1: the densest region keeps its size, so nothing grows or overlaps. Lower (e.g. 0.8): the densest regions
         * grow beyond their outlines, giving a larger map with some overlap.
         */
        reference?: number
    }
): any[]

/** Which class of thresholds a value falls in (0 below the first), or undefined without a number. */
export function shadeClass(value: unknown, thresholds: number[]): number | undefined

/** Shades of a category's colour, from light to dark, as maps with categoryShading draw them. */
export function shadePalette(color: string, count: number): string[]

/** The colour of a category in a shade class. */
export function shadeColor(settings: { thresholds: number[]; shades?: (color: string, count: number) => string[] }, color: string, index: number): string

/** A Demers cartogram: each region a square whose area follows a value, near where it is. */
export function demersCartogram(regions: DemersCartogramRegion[], options: DemersCartogramOptions): DemersCartogramResult
