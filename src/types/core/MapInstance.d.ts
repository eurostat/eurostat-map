import type { RegionFeature, GeoFeature, MapZoomEvent, RegionProperties } from './Feature'
import type { MapError } from './MapError'
import type { StatConfig } from './stat/StatConfig'
import type { StatData } from './stat/StatData'
import type { Layer } from './layer/Layer'
import type { LayerConfig } from './layer/LayerConfig'
import type { CompositionStatConfig } from '../layers/composition/CompositionStatConfig'
import type { LegendConfig } from '../legend/LegendConfig'
import type { AnyLegendConfig } from '../legend/AnyLegendConfig'
import type { SparkStatConfig } from '../layers/spark/SparkStatConfig'
import type { ChoroplethMap } from '../layers/choropleth/ChoroplethMap'
import type { ProportionalSymbolMap } from '../layers/proportional-symbol/ProportionalSymbolMap'
import type { TrivariateLegendConfig } from '../legend/choropleth/TrivariateLegendConfig'
import type { TrivariateChoroplethLayer } from '../layers/choropleth/TrivariateChoroplethMap'
import type { RankedBarChartConfig } from './decoration/RankedBarChartConfig'
import type { TooltipConfig } from './TooltipConfig'
import type { InsetConfig } from './InsetConfig'
import type { CoastalMarginSettings } from './decoration/CoastalMarginSettings'
import type { GridCartogramSettings } from './GridCartogramSettings'
import type { DorlingSettings } from './DorlingSettings'
import type { ScalebarConfig } from './decoration/ScalebarConfig'
import type { EncodingConfig } from './encoding/EncodingConfig'
import type { LocationConfig } from './locations'
import type { LabelsConfig } from './decoration/LabelsConfig'
import type { PatternFillConfig } from './decoration/PatternFillConfig'
import type { MinimapConfig } from './minimaps'
import type { StampConfig } from './decoration/StampConfig'

/**
 * A eurostat-map instance. Created by eurostatmap.map() and extended
 * by each concrete map type. All getter/setter methods follow the same
 * pattern: call with no argument to get, call with a value to set and
 * return the instance for chaining.
 */
export interface MapInstance {
    /** Container. */

    /** ID of the target SVG element. @default 'map' */
    svgId(): string
    svgId(id: string): this

    /** ID of the wrapper container element. */
    containerId(): string
    containerId(id: string): this

    /** Dimensions. */

    /** Logical map width in pixels. @default min(795, window.innerWidth) */
    width(): number
    width(w: number): this

    /** Logical map height in pixels. 0 = auto (85% of width). */
    height(): number
    height(h: number): this
    /**
     * A function asked for the height (px) of the map at every build, e.g. to fill the window on a phone:
     * `height(() => (compact ? window.innerHeight - 60 : undefined))`. A result that is not a positive
     * number leaves the height automatic.
     */
    height(h: (map: MapInstance) => number | undefined): this

    /**
     * Scale a standalone root SVG down to its container width, preserving its aspect ratio and
     * original coordinate viewBox without reprojecting. It never grows beyond its configured
     * dimensions. Nested SVG or group maps, such as IMAGE, are not altered.
     * @default true
     */
    responsive(): boolean
    responsive(enabled: boolean): this

    /**
     * How the layout adapts to the room the map has. The room is the width of the map's container, not the
     * device: a map in a small iframe is as compact as one on a phone. `'auto'` follows the container (and
     * rebuilds the map when it is resized across the breakpoint, 768 px); `'desktop'` and `'compact'` fix the
     * profile. The compact layout draws the map at its real size (readable text, bigger buttons), puts the
     * legends under the map, and lets a single finger scroll the page. See docs/responsive.md.
     * @default 'auto'
     */
    layout(): 'auto' | 'desktop' | 'compact'
    layout(profile: 'auto' | 'desktop' | 'compact'): this

    /**
     * Where the legends go in the compact layout: `'below'` the map (default), `'above'` it as a compact key, or
     * `'keep'` where `legend()` puts them.
     */
    legendCompactPosition(): 'below' | 'above' | 'keep'
    legendCompactPosition(position: 'below' | 'above' | 'keep'): this

    /** A key above the map shows only so many lines of items, with a "+n more" to show the rest. */
    legendCompactLines(): number | undefined
    legendCompactLines(lines: number): this

    /** The words of that toggle. */
    legendCompactText(): { more?: string; less?: string } | undefined
    legendCompactText(text: { more?: string; less?: string }): this

    /** The wheel zooms the map only with Ctrl or ⌘ held: true, or the hint shown (`{key}` stands for the key). */
    cooperativeZoom(): boolean | string
    cooperativeZoom(v: boolean | string): this

    /** Geography. */

    /**
     * NUTS2JSON geographic focus area.
     * @example 'EUR' | 'WORLD' | 'PT' | 'MT' | 'IC'
     */
    geo(): string
    geo(g: string): this

    /**
     * EPSG projection code for NUTS2JSON geometries.
     * Use '4326' when setting a custom projectionFunction.
     * @default '3035'
     */
    proj(): string
    proj(p: string): this

    /**
     * NUTS2JSON geometry resolution.
     * @default '20M'
     */
    scale(): string
    scale(s: '60M' | '20M' | '10M' | '03M' | '01M'): this

    /** The same as `scale`. */
    resolution(): string
    resolution(r: '60M' | '20M' | '10M' | '03M' | '01M'): this

    /** NUTS level to display. @default 3 */
    nutsLevel(): number | 'mixed'
    nutsLevel(level: number | 'mixed'): this

    /** NUTS boundaries year. @default 2024 */
    nutsYear(): number
    nutsYear(year: number): this

    /**
     * Base URL used to fetch NUTS2JSON boundary geometries (and, for insets, whatever
     * base URL is set on the owning map, unless overridden per-inset). Setting this on the
     * top-level map also propagates it to all insets.
     * @default 'https://raw.githubusercontent.com/eurostat/Nuts2json/master/pub/v2' (or the
     * ec.europa.eu cache when running on an ec.europa.eu host)
     */
    nuts2jsonBaseURL(): string
    nuts2jsonBaseURL(url: string): this

    /**
     * URL of the world boundaries topojson file used by `geo('WORLD')` maps. Not part of
     * Nuts2json (a separate, bundled eurostat-map asset), so it is independent of
     * `nuts2jsonBaseURL`. Setting this on the top-level map also propagates it to all insets.
     * @default 'https://raw.githubusercontent.com/eurostat/eurostat-map/master/src/assets/topojson/WORLD_4326.json'
     * (or the ec.europa.eu asset host when running on an ec.europa.eu host)
     */
    worldTopojsonURL(): string
    worldTopojsonURL(url: string): this

    /**
     * Initial map viewport. x/y in projected coordinates, z is pixel size
     * (map units per screen pixel — smaller = more zoomed in).
     * @example map.position({ x: 4800000, y: 3400000, z: 6000 })
     */
    position(v: { x?: number; y?: number; z?: number }): this
    position(): { x: number; y: number; z: number }

    /** Zooms in (factor above 1) or out about the middle of the map, e.g. for buttons of a page's own. */
    zoomBy(factor: number): this

    /**
     * On a built map, shows other colours of the regions to the left of a divider which the reader drags or moves with
     * the arrow keys. `false` removes it.
     */
    swipeCompare(
        options:
            | false
            | {
                  fill: (id: string, feature: RegionFeature) => string
                  labels?: string[]
                  position?: number
                  label?: string
                  /** CSS selectors of drawn layers to show only left of the divider (such as the symbols of the other election). */
                  leftLayers?: string[]
                  /** CSS selectors of drawn layers to show only right of the divider. */
                  rightLayers?: string[]
                  onChange?: (position: number) => void
              }
    ): this

    /** The current zoom and pan: the map is drawn scaled by `k` and moved by `x`, `y` pixels. */
    zoomTransform(): { k: number; x: number; y: number }
    /** Sets the zoom and pan at once, e.g. to carry the view of a map over to another drawn in its place. */
    zoomTransform(value: { k: number; x: number; y: number }): this

    /** Glides back to the first view. */
    resetView(): this

    /**
     * Animate the map view to a position, using a smooth "glide" zoom. Takes the same {x, y, z}
     * as `position()`; omitted values keep their current value. Pass `null` to glide back to the
     * initial, unzoomed view. Does nothing before the map is built.
     * @example map.zoomTo({ x: 3900000, y: 3000000, z: 2500 }, { duration: 2000 })
     */
    zoomTo(
        position: { x?: number; y?: number; z?: number } | null,
        options?: {
            /** Animation length in ms. 0 jumps straight to the view. @default 1500 */
            duration?: number
            /** Easing function, t in [0, 1]. @default d3 cubic in-out */
            ease?: (t: number) => number
            /** Called once the animation has finished (not if it is interrupted by another zoom). */
            onEnd?: (map: MapInstance) => void
        }
    ): this

    /**
     * Divides the exact bbox-fit pixel size used when position().z is left unset, so the
     * default view is zoomed in tighter than an exact fit (which tends to look too zoomed
     * out). Higher = more zoomed in by default; 1 = exact fit.
     * @default 1.27
     * @example map.defaultFitZoom(1.5)
     */
    defaultFitZoom(): number
    defaultFitZoom(factor: number): this

    /**
     * Custom D3 projection function. When set, also call proj('4326').
     * @example map.projectionFunction(d3.geoAzimuthalEquidistant().rotate([-10, -52]))
     */
    projectionFunction(): any
    projectionFunction(fn: any): this

    /** Text and labels. */

    /** Map title. */
    title(): string
    title(t: string): this

    /** Map subtitle. */
    subtitle(): string
    subtitle(t: string): this

    /**
     * Footnote text shown at the bottom of the map.
     * Defaults to Credits, which reveals the boundary attribution on hover or focus.
     */
    footnote(): string | false
    footnote(text: string | false): this

    /**
     * The notice written below exported PNG and SVG images. By default the boundary copyright (not with geometries you
     * supply). A string replaces it, `false` leaves it out.
     */
    exportAttribution(): string | false | undefined
    exportAttribution(text: string | false): this

    /** Tooltip text for the footnote. The default Credits also shows boundary attribution. */
    footnoteTooltipText(): string | false
    footnoteTooltipText(text: string | false): this

    /** Wrap footnote text at this many characters. */
    footnoteWrap(): number | false
    footnoteWrap(chars: number | false): this

    /** Statistical data. */

    /**
     * Get or set statistical data configuration.
     * - `map.stat()` → returns the default stat config
     * - `map.stat(config)` → sets the default stat config
     * - `map.stat('v1')` → returns the stat config for key 'v1'
     * - `map.stat('v1', config)` → sets the stat config for key 'v1'
     * @example map.stat({ eurostatDatasetCode: 'demo_r_d3dens', filters: { TIME: '2024' } })
     */
    stat(): StatConfig | CompositionStatConfig | undefined
    stat(config: StatConfig | CompositionStatConfig | SparkStatConfig): this
    stat(key: string): StatConfig | CompositionStatConfig | undefined
    stat(key: string, config: StatConfig | CompositionStatConfig | SparkStatConfig): this
    /**
     * Legacy compatibility overload for composition channels.
     * Preferred: pass category fields directly inside config.
     */
    stat(
        key: string,
        config: StatConfig | CompositionStatConfig,
        categoryParameter: string,
        categoryCodes?: string[],
        categoryLabels?: string[],
        categoryColors?: string[],
        totalCode?: string
    ): this

    /**
     * Get or set visual encodings that map named stats to visual variables.
     * @example map.encoding('size', { stat: 'population', scale: 'sqrt', range: [4, 30] })
     * @example map.encoding('ring', { stat: 'share65Plus' }) // Percentages from 0 to 100, for proportional circles
     */
    encoding(): Record<string, EncodingConfig>
    encoding(channel: string): EncodingConfig | undefined
    encoding(channel: string, config: EncodingConfig): this
    encoding(configs: Record<string, EncodingConfig>): this

    /** Returns the stat name for an encoding channel, or fallback when unset. */
    getEncodingStat(channel: string, fallback?: string): string | undefined

    /** Returns stat names for an encoding channel (`stats` or single `stat`). */
    getEncodingStats(channel: string, fallback?: string[]): string[] | undefined

    /** Returns the concrete statData key for a channel/category combination. */
    getEncodingStatKey(channel: string, categoryCode?: string, fallbackStat?: string): string | undefined

    /** Returns the StatData source bound to a channel/category. */
    getEncodingStatData(channel: string, categoryCode?: string, fallbackStat?: string): StatData | undefined

    /** Returns a region value through encoding lookup. */
    getEncodingValue(channel: string, regionId: string, categoryCode?: string, fallbackStat?: string): number | string | undefined

    /** Returns unit text through encoding lookup. */
    getEncodingUnitText(channel: string, categoryCode?: string, fallbackStat?: string): string

    /**
     * Get or set the StatData instance for a given key.
     * Use setData() on the returned instance to supply custom data.
     * @example map.statData().setData({ DE: 120, FR: 95 })
     */
    statData(): StatData
    statData(key: string): StatData
    statData(key: string, data: StatData): this

    /**
     * Returns the time dimension value from the loaded Eurostat dataset.
     * Useful for displaying the data period in the map title.
     * @example map.onBuild(() => map.title('Population ' + map.getTime()))
     */
    getTime(): string | undefined

    /** Text shown for regions with no data. @default 'No data available' */
    noDataText(): string
    noDataText(text: string): this

    /** BCP 47 language tag for Eurostat API labels. @default 'en' */
    language(): string
    language(lang: string): this

    /** Legend. */

    /**
     * Get or set legend configuration. Pass false to remove the legend.
     * @example map.legend({ x: 10, y: 90, title: 'Density, people/km²' })
     */
    legend(): LegendConfig | false
    legend(config: AnyLegendConfig | false): this

    /**
     * Glides to a region (or several, shown together) and points it out. Resolves to false if there is none.
     * @example map.zoomToRegion('ES300', { duration: 800 })
     */
    zoomToRegion(ids: string | string[], options?: { duration?: number; fill?: number; tooltip?: boolean }): Promise<boolean>

    /** Force-update the legend after data or style changes. */
    updateLegend(): this

    /**
     * Applies colour and style settings changed after build() (e.g. a changed encoding, psSettings fills and strokes)
     * without resizing, recreating or rearranging symbols.
     * @example map.encoding('fill', { stat: 'winner', categories, shade: { stat: 'share', thresholds: [30, 40, 50] } }).restyle()
     */
    restyle(): this

    /** Ranked bar chart. */

    /**
     * Get or set ranked bar chart configuration (choropleth-classified map types only). Pass
     * false to remove it. Independent of the legend - has its own positioning and can render
     * into an entirely different container/SVG to the legend's.
     * @example map.rankedBarChart({ svgId: 'my-bar-chart-container' })
     */
    rankedBarChart(): RankedBarChartConfig | false
    rankedBarChart(config: RankedBarChartConfig | false): this

    /** Force-update the ranked bar chart after data or style changes. */
    updateRankedBarChart(): this

    /** Tooltip. */

    /** Get or set tooltip configuration. */
    tooltip(): TooltipConfig
    tooltip(config: TooltipConfig): this

    /** Zoom and pan. */

    /**
     * D3 zoom scale extent [min, max].
     * @example map.zoomExtent([1, 10])
     */
    zoomExtent(): [number, number]
    zoomExtent(extent: [number, number]): this

    /** Show zoom +/- buttons. @default true */
    zoomButtons(): boolean
    zoomButtons(show: boolean): this

    /** D3 zoom translate extent (pan boundaries), as [[x0, y0], [x1, y1]]. */
    translateExtent(): [[number, number], [number, number]] | undefined
    translateExtent(extent: [[number, number], [number, number]]): this

    /** If true, panning is disabled until the user has zoomed at least once. @default true */
    lockPanUntilZoom(): boolean
    lockPanUntilZoom(lock: boolean): this

    /** Grid cartogram settings (shape, margins, cell padding, layout positions). */
    gridCartogramSettings(): GridCartogramSettings
    gridCartogramSettings(settings: Partial<GridCartogramSettings>): this

    /** Insets. */

    /**
     * Inset map configurations. Pass a named preset string, or a custom array, or false to
     * disable. Passing true is an alias for 'default'.
     * - 'default': simple grid layout of overseas territories.
     * - 'image': Malta, Liechtenstein and EU/EFTA overseas/remote territories, hand-tuned
     *   layout with connecting decoration (background box, separator lines, blur gradients).
     * - 'eu': simple grid layout of EU overseas/outermost territories, no decoration.
     * - 'euEfta': like 'eu', plus Liechtenstein and Svalbard, no decoration.
     * @example map.insets('default')
     * @example map.insets('image')
     * @example map.insets(true)
     * @example map.insets([{ geo: 'MT' }, { geo: 'LI' }])
     */
    insets(): InsetConfig[] | 'default' | 'image' | 'eu' | 'euEfta' | false
    insets(config: InsetConfig[] | 'default' | 'image' | 'eu' | 'euEfta' | true | false): this
    insets(...configs: InsetConfig[]): this

    /** Position [x, y] of the box containing the default/named-preset insets layout. */
    insetBoxPosition(): [number, number] | undefined
    insetBoxPosition(pos: [number, number]): this

    /** Padding in pixels around/between insets in the default insets box layout. @default 5 */
    insetBoxPadding(): number
    insetBoxPadding(px: number): this

    /** Width in pixels of each inset in the default insets box layout. @default 210 */
    insetBoxWidth(): number
    insetBoxWidth(px: number): this

    /** Default NUTS2JSON scale used for insets that don't specify their own. @default '03M' */
    insetScale(): string
    insetScale(scale: string): this

    /** Default D3 zoom scale extent for insets. `null` disables zoom on insets. */
    insetZoomExtent(): [number, number] | null
    insetZoomExtent(extent: [number, number] | null): this

    /** The same as `insetBoxPosition`. */
    insetsBoxPosition(): [number, number] | undefined
    insetsBoxPosition(pos: [number, number]): this
    /** The same as `insetBoxPadding`. */
    insetsBoxPadding(): number
    insetsBoxPadding(px: number): this
    /** The same as `insetBoxWidth`. */
    insetsBoxWidth(): number
    insetsBoxWidth(px: number): this
    /** The same as `insetScale`. */
    insetsScale(): string
    insetsScale(scale: string): this
    /** The same as `insetZoomExtent`. */
    insetsZoomExtent(): [number, number] | null
    insetsZoomExtent(extent: [number, number] | null): this

    /** Decoration. */

    /** Show/hide the graticule (coordinate grid lines). */
    drawGraticule(): boolean
    drawGraticule(show: boolean): this

    /** Show/hide the coastal margin shadow effect. */
    drawCoastalMargin(): boolean
    drawCoastalMargin(show: boolean): this

    /** The same as `drawGraticule`. */
    showGraticule(): boolean
    showGraticule(show: boolean): this
    /** The same as `drawCoastalMargin`. */
    showCoastalMargin(): boolean
    showCoastalMargin(show: boolean): this

    /**
     * Light (white) borders: national, Kosovo, regional and disputed borders are drawn white, and
     * national borders lose their halo. Adds the `em--borders-light` class to the map svg and every
     * inset's; can be switched on an already-built map. Default `false` (dark borders).
     * @example map.lightBorders(true)
     */
    lightBorders(): boolean
    lightBorders(light: boolean): this

    /**
     * Dark mode: dark sea and land fills, with region borders, coastlines and the Kosovo border
     * adjusted so they keep their hierarchy on the dark land. Titles, legends, labels and tooltips
     * are not restyled. Adds the `em--dark` class to the map svg and every inset's; can be switched
     * on an already-built map. Combines with `lightBorders()`. Default `false`.
     * @example map.darkMode(true)
     */
    darkMode(): boolean
    darkMode(dark: boolean): this

    /** Coastal margin appearance settings. */
    coastalMarginSettings(): CoastalMarginSettings
    coastalMarginSettings(settings: Partial<CoastalMarginSettings>): this

    /** Show/hide placename labels loaded from the placenames layer. */
    placenames(): boolean
    placenames(show: boolean): this

    /** URL of a CSV of place names (name, lon, lat, rs, r1). @default Eurostat's euronym */
    placenamesSource(): string | undefined
    placenamesSource(url: string): this

    /** From [longitude, latitude] to the map, for custom geometries which the page projected itself. */
    placenamesProjection(): ((point: [number, number]) => [number, number]) | undefined
    placenamesProjection(fn: (point: [number, number]) => [number, number]): this

    /** Place names appear from this zoom factor on. */
    placenamesMinZoom(): number | undefined
    placenamesMinZoom(k: number): this

    /** Font size of the place names, in pixels. @default 13 */
    placenamesFontSize(): number | undefined
    placenamesFontSize(px: number): this

    /** A dot on each place, its name to the top right. */
    placenamesMarker(): boolean
    placenamesMarker(show: boolean): this

    /**
     * Get or set label configuration for country names, statistical values, etc.
     * @example map.labels({ values: true, backgrounds: true, backgroundFill: '#B19122', statLabelTextColor: '#fff', backgroundPadding: { x: 6, y: 3 }, backgroundBorderRadius: 4 })
     */
    labels(): LabelsConfig | undefined
    labels(config: LabelsConfig | false): this

    /**
     * Annotation configuration, rendered via the d3-svg-annotation library.
     * `annotations` is an array of d3-svg-annotation annotation objects; each object's `type`
     * may be one of 'annotationLabel' (default), 'annotationCallout', 'annotationCalloutRect',
     * 'annotationCalloutCircle', 'annotationXYThreshold', resolved to the matching d3-svg-annotation
     * function internally. A note may also set `textAlign: 'left' | 'middle' | 'right'` to align the lines of its title and
     * label inside the note box (d3-svg-annotation's `align` only places the box). @default 'left'
     */
    annotations(): { annotations: any[]; editMode?: boolean } | undefined
    annotations(config: { annotations: any[]; editMode?: boolean } | false): this

    /** Stamp/watermark annotation. @example { x: 10, y: 10, text: 'DRAFT', size: 40 } */
    stamp(): StampConfig | undefined
    stamp(config: StampConfig | false): this

    /** Scalebar configuration. */
    scalebar(): ScalebarConfig | null
    scalebar(config: ScalebarConfig | boolean): this

    /** Scalebar visibility. */
    showScalebar(): boolean
    showScalebar(show: boolean): this

    /** Scalebar position [x, y] in pixels. */
    scalebarPosition(): [number, number]
    scalebarPosition(pos: [number, number]): this

    /** Show the Eurostat logo. */
    showEstatLogo(): boolean
    showEstatLogo(show: boolean): this

    /** Width in pixels of the Eurostat logo. @default 200 */
    logoWidth(): number | undefined
    logoWidth(px: number): this

    /** Height in pixels of the Eurostat logo. @default 40 */
    logoHeight(): number | undefined
    logoHeight(px: number): this

    /** Show the Eurostat ribbon banner. */
    showEstatRibbon(): boolean
    showEstatRibbon(show: boolean): this

    /** Width in pixels of the Eurostat ribbon banner. @default 200 */
    ribbonWidth(): number | undefined
    ribbonWidth(px: number): this

    /** Height in pixels of the Eurostat ribbon banner. @default 40 */
    ribbonHeight(): number | undefined
    ribbonHeight(px: number): this

    /** Returns the D3 selection of the SVG element. */
    svg(): any
    svg(s: any): this

    /** Add or replace a custom point location marker. */
    addLocation(config: LocationConfig): this

    /** Remove a custom point location marker by id. */
    removeLocation(id: string): this

    /** Remove all custom point location markers. */
    clearLocations(): this

    /** Get or replace all custom point location markers. */
    locations(): LocationConfig[]
    locations(configs: LocationConfig[] | null | undefined): this

    /** Redraw custom point location markers. */
    updateLocations(): this

    /** Custom geometry filtering function. */
    filterGeometriesFunction(): ((geometry: GeoFeature) => boolean) | undefined
    filterGeometriesFunction(fn: (geometry: GeoFeature) => boolean): this

    /** Grid cartogram enabled or disabled. */
    gridCartogram(): boolean
    gridCartogram(enable: boolean): this

    /** Toggle background map rendering (sea, country boundaries, etc.). */
    backgroundMap(): boolean
    backgroundMap(show: boolean): this

    /**
     * Shows or hides the background map on an already-built instance to match the current
     * backgroundMap() value, without a full rebuild - draws it on demand if it wasn't already
     * built. No-op for grid cartograms.
     */
    updateBackgroundMap(): this

    /** Minimap (globe inset showing current viewport) configuration. */
    minimap(): MinimapConfig | undefined
    minimap(config: MinimapConfig): this

    /**
     * Show/hide inset map toggle button.
     * When enabled and no insets are configured, the map automatically uses insets('default').
     */
    insetsButton(): boolean
    insetsButton(show: boolean): this

    /** Show/hide legend toggle button. */
    legendButton(): boolean
    legendButton(show: boolean): this

    /** Filter function for placename labels. */
    placenamesFilter(): ((name: GeoFeature) => boolean) | undefined
    placenamesFilter(fn: (name: GeoFeature) => boolean): this

    /** Use a separate header section for titles. */
    header(): boolean
    header(show: boolean): this

    /** Use a separate footer section for footnotes. */
    footer(): boolean
    footer(show: boolean): this

    /** Padding between the map and footer in pixels. */
    footerPadding(): number | undefined
    footerPadding(padding: number): this

    /** Padding between the header and map in pixels. */
    headerPadding(): number | undefined
    headerPadding(padding: number): this

    /** Position adjustment for map title: [x, y] */
    titlePosition(): [number, number] | undefined
    titlePosition(pos: [number, number]): this

    /** Position adjustment for map subtitle: [x, y] */
    subtitlePosition(): [number, number] | undefined
    subtitlePosition(pos: [number, number]): this

    /** Space in pixels between the title and an automatically placed subtitle. Less is closer; may be negative. @default 5 */
    subtitleGap(): number | undefined
    subtitleGap(gap: number): this

    /** Position adjustment for footnote text: [x, y] */
    footnotePosition(): [number, number] | undefined
    footnotePosition(pos: [number, number]): this

    /** Position adjustment for Eurostat logo: [x, y] */
    logoPosition(): [number, number] | undefined
    logoPosition(pos: [number, number]): this

    /** Position adjustment for ribbon banner: [x, y] */
    ribbonPosition(): [number, number] | undefined
    ribbonPosition(pos: [number, number]): this

    /** Position adjustment for zoom buttons: [x, y] */
    zoomButtonsPosition(): [number, number] | undefined
    zoomButtonsPosition(pos: [number, number]): this

    /** A button back to the first view, shown while the map is zoomed: true, or its text. @default false */
    resetViewButton(): boolean | string
    resetViewButton(v: boolean | string): this

    /** A third button under the zoom buttons, back to the first view: true, or its label. @default false */
    zoomButtonsReset(): boolean | string
    zoomButtonsReset(v: boolean | string): this

    /** Position adjustment for insets button: [x, y] */
    insetsButtonPosition(): [number, number] | undefined
    insetsButtonPosition(pos: [number, number]): this

    /**
     * Viewport width (px) at/below which insets start hidden (behind the insets button) unless
     * insetsButton was set explicitly. @default 768
     */
    insetsVisibilityBreakpoint(): number
    insetsVisibilityBreakpoint(px: number): this

    /** Position adjustment for legend button: [x, y] */
    legendButtonPosition(): [number, number] | undefined
    legendButtonPosition(pos: [number, number]): this

    /**
     * Viewport width (px) at/below which the legend starts hidden (behind the legend button)
     * when legendButton is enabled. @default 768
     */
    legendVisibilityBreakpoint(): number
    legendVisibilityBreakpoint(px: number): this

    /** Pointer hover color for NUTS regions. */
    hoverColor(): string
    hoverColor(color: string): this

    /** Base fill color for regions with no statistical data. */
    noDataFillStyle(): string
    noDataFillStyle(style: string): this

    /** The same as `noDataFillStyle`. */
    noDataFill(): string
    noDataFill(fill: string): this

    /** Show the link to the remote Eurostat statistical dataset. */
    showSourceLink(): boolean
    /** The link is left out beside a footnote that contains "Source:", unless this is set to `true`. */
    showSourceLink(show: boolean): this

    /** Pattern fill (hatching/dots/crosshatch) overlays for specific regions. */
    patternFill(): PatternFillConfig | PatternFillConfig[] | undefined
    patternFill(config: PatternFillConfig | PatternFillConfig[]): this

    /** Dorling. */

    /** Enable Dorling cartogram layout for proportional symbol maps. */
    dorling(): boolean
    dorling(enable: boolean): this

    /** Dorling simulation settings. */
    dorlingSettings(): DorlingSettings
    dorlingSettings(settings: Partial<DorlingSettings>): this

    /** Events. */

    /** Called when the user finishes a zoom gesture. */
    onZoomEnd(): ((event: MapZoomEvent) => void) | undefined
    onZoomEnd(fn: (event: MapZoomEvent) => void): this

    /** Called continuously while the user is zooming. */
    onZoom(): ((event: MapZoomEvent) => void) | undefined
    onZoom(fn: (event: MapZoomEvent) => void): this

    /** Called when the pointer enters a NUTS region. */
    onRegionMouseOver(): ((event: MouseEvent, regionId: string, props: RegionProperties) => void) | undefined
    onRegionMouseOver(fn: (event: MouseEvent, regionId: string, props: RegionProperties) => void): this

    /** Called when the pointer moves over a NUTS region. */
    onRegionMouseMove(): ((event: MouseEvent, regionId: string, props: RegionProperties) => void) | undefined
    onRegionMouseMove(fn: (event: MouseEvent, regionId: string, props: RegionProperties) => void): this

    /** Called when the pointer leaves a NUTS region. */
    onRegionMouseOut(): ((event: MouseEvent, regionId: string, props: RegionProperties) => void) | undefined
    onRegionMouseOut(fn: (event: MouseEvent, regionId: string, props: RegionProperties) => void): this

    /** Called when a NUTS region is clicked. */
    onRegionClick(): ((event: MouseEvent, regionId: string, props: RegionProperties) => void) | undefined
    onRegionClick(fn: (event: MouseEvent, regionId: string, props: RegionProperties) => void): this

    /**
     * Callback fired when the map has fully built (geo + stat data loaded): after build(), and again after the rebuild
     * which follows a change of the container's width.
     * Receives the map instance as its only argument.
     * @example map.onBuild(m => console.log('Map ready', m))
     */
    onBuild(): ((map: MapInstance) => void) | undefined
    onBuild(callback: (map: MapInstance) => void): this

    /**
     * Called when part of the map fails: boundary data or statistics that cannot be loaded, or an error while drawing.
     * `onBuild` is not called for a map whose data failed.
     * @example map.onError((error) => showMessage(error.message))
     */
    onError(): ((error: MapError, map: MapInstance) => void) | undefined
    onError(callback: (error: MapError, map: MapInstance) => void): this

    /**
     * Resolves with the map when the build has finished (like `onBuild`), and rejects when its boundaries or statistics
     * cannot be loaded (like `onError`).
     * @example await map.build().ready()
     */
    ready(): Promise<this>

    /** Accessible name of the map's svg. Unset: the title and subtitle. */
    ariaLabel(): string | undefined
    ariaLabel(label: string): this

    /** A longer description for screen readers, written as the svg's `<desc>`. */
    ariaDescription(): string | undefined
    ariaDescription(description: string): this

    /** One tab stop on the map, then the arrow keys move between regions and announce their tooltips. @default true */
    keyboardNavigation(): boolean
    keyboardNavigation(enabled: boolean): this

    /** Build and update. */

    /**
     * Builds the map from scratch. Call once after initial configuration.
     * @example
     * eurostatmap.map('choropleth')
     *   .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
     *   .build()
     */
    build(): this

    /** Re-fetches geo data and rebuilds map geometry. */
    updateGeoData(): this

    /** Re-fetches all stat datasets and refreshes the map. */
    updateStatData(): this

    /** Re-applies classification and styling from currently loaded data. */
    updateStatValues(): this

    /** Updates data classification (class breaks, thresholds). */
    updateClassification(): this

    /** Re-applies visual styling (colors, symbol sizes). */
    updateStyle(): this

    /** Recalculates header/footer layout and resizes the SVG. */
    recalculateLayout(): void

    /** Export. */

    /**
     * Exports the map as an SVG file and triggers a browser download.
     * Computed CSS styles are inlined before export.
     * @param filename - Download filename without extension. @default 'eurostatmap'
     */
    exportMapToSVG(filename?: string): this

    /**
     * Exports the map as a PNG file and triggers a browser download.
     * @param width - Output width in pixels. By default the PNG is HD: twice the SVG's width, and at least 1920 px.
     * @param height - Output height in pixels. Defaults to the width's proportional height.
     * @param filename - Download filename without extension. @default 'eurostatmap'
     * @param options - `background`: colour behind the map. @default '#ffffff'
     */
    exportMapToPNG(width?: number, height?: number, filename?: string, options?: { background?: string }): Promise<this>

    /** Misc. */

    /**
     * Sets map attributes from URL parameters.
     * Supported params: w, h, x, y, z, s, lvl, time, proj, geo, ny, language, numberOfClasses
     */
    setFromURL(): this

    /** D3 transition duration in milliseconds for map updates. @default 500 */
    transitionDuration(): number
    transitionDuration(ms: number): this

    /** SVG filter/pattern definition function for fill patterns. */
    filtersDefinitionFunction(): ((svg: any, numberOfClasses: number) => void) | undefined
    filtersDefinitionFunction(fn: (svg: any, numberOfClasses: number) => void): this

    /** Returns a Map of region id -> projected [x, y] centroid coordinate pair. */
    regionCentroids(): Map<string, [number, number]>

    /** Ordered thematic layer stack (bottom → top). */
    layers_: Layer[]
    activeLayerIndex_: number

    activeLayer(): Layer
    layer(ref?: number | string): Layer | undefined
    layers(): Layer[]
    layers(configs: LayerConfig[]): this
    addLayer(type: 'trivariateChoropleth' | 'ternary' | 'chtri', config?: Omit<LayerConfig, 'type' | 'legend'> & { legend?: TrivariateLegendConfig | false }): TrivariateChoroplethLayer
    addLayer(type: 'choropleth' | 'ch', config?: LayerConfig): Layer & Omit<ChoroplethMap, keyof Layer>
    addLayer(type: 'proportionalSymbol' | 'proportionalSymbols' | 'ps', config?: LayerConfig): Layer & Omit<ProportionalSymbolMap, keyof Layer>
    addLayer(type: string, config?: LayerConfig): Layer
    addLayer(config: LayerConfig): Layer
    removeLayer(ref: number | string): this
    activeLayerIndex(): number
    activeLayerIndex(i: number): this
    updateAllLayers(): this

    /** Allow additional map-type-specific properties and methods. */
    [key: string]: any
}
