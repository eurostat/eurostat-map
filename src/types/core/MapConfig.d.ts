import type { MapInstance } from './MapInstance'
import type { GeoFeature } from './Feature'
import type { MapError } from './MapError'
import type { StatConfig } from './stat/StatConfig'
import type { CompositionStatConfig } from '../layers/composition/CompositionStatConfig'
import type { LegendConfig } from '../legend/LegendConfig'
import type { RankedBarChartConfig } from './decoration/RankedBarChartConfig'
import type { TooltipConfig } from './TooltipConfig'
import type { InsetConfig } from './InsetConfig'
import type { MapInstance as EurostatMap } from './MapInstance'
import type { CoastalMarginSettings } from './decoration/CoastalMarginSettings'
import type { GridCartogramSettings } from './GridCartogramSettings'
import type { DorlingSettings } from './DorlingSettings'
import type { ScalebarConfig } from './decoration/ScalebarConfig'
import type { EncodingConfig } from './encoding/EncodingConfig'
import type { LabelsConfig } from './decoration/LabelsConfig'
import type { PatternFillConfig } from './decoration/PatternFillConfig'
import type { MinimapConfig } from './minimaps'
import type { StampConfig } from './decoration/StampConfig'

/**
 * Base configuration for all map types. Each specific map type will extend this with its own properties, but these are the common ones that apply to all maps.
 */
export interface MapConfig {
    /** Container settings. */
    svgId?: string
    /** ID of the container element used to host the map. */
    containerId?: string

    /** Geographic settings. */
    /**
     * NUTS2json geometries projection: '3035', '3857', '4326'.
     * For custom projections, use 4326 and then set projectionFunction().
     */
    proj?: string
    /** Function to set a custom projection. See d3-geo projections for examples. */
    projectionFunction?: () => any
    /** Scale of the map, for NUTSjson geometries. */
    scale?: '60M' | '20M' | '10M' | '03M' | '01M'

    /** The same as `scale`. */
    resolution?: '60M' | '20M' | '10M' | '03M' | '01M'
    /** NUTS level (0, 1, 2, 3), or 'mixed' to let each region use its most granular level. */
    nutsLevel?: number | 'mixed'
    /** NUTS boundary year. */
    nutsYear?: number | string

    /**
     * Base URL used to fetch NUTS2JSON boundary geometries. Applies to the top-level map and
     * (unless a given inset overrides it via `InsetConfig.nuts2jsonBaseURL`) all of its insets.
     * @default 'https://raw.githubusercontent.com/eurostat/Nuts2json/master/pub/v2' (or the
     * ec.europa.eu cache when running on an ec.europa.eu host)
     */
    nuts2jsonBaseURL?: string

    /**
     * URL of the world boundaries topojson file used by `geo: 'WORLD'` maps. Not part of
     * Nuts2json (a separate, bundled eurostat-map asset), so it is independent of
     * `nuts2jsonBaseURL`. Applies to the top-level map and all of its insets.
     * @default 'https://raw.githubusercontent.com/eurostat/eurostat-map/master/src/assets/topojson/WORLD_4326.json'
     * (or the ec.europa.eu asset host when running on an ec.europa.eu host)
     */
    worldTopojsonURL?: string

    /** Geographic center as [longitude, latitude]. */
    geoCenter?: [number, number]

    /** Geometry settings. */
    /**
     * NUTS2JSON geographic focus (e.g., 'EUR', 'WORLD', 'IC', 'GF').
     * See https://github.com/eurostat/Nuts2json#overseas-territories---map-insets
     */
    geo?: string

    /** Logical map width in pixels. */
    width?: number
    /** Logical map height in pixels. */
    height?: number

    /**
     * Scale a standalone root SVG down to its container width, preserving its aspect ratio and
     * original coordinate viewBox without reprojecting. It never grows beyond its configured
     * dimensions. Nested SVG or group maps, such as IMAGE, are not altered.
     * @default true
     */
    responsive?: boolean

    /**
     * How the layout adapts to the room the map has. The room is the width of the map's container, not the
     * device: a map in a small iframe is as compact as one on a phone. `'auto'` follows the container (and
     * rebuilds the map when it is resized across the breakpoint, 768 px); `'desktop'` and `'compact'` fix the
     * profile. The compact layout draws the map at its real size (readable text, bigger buttons), puts the
     * legends under the map, and lets a single finger scroll the page. See docs/responsive.md.
     * @default 'auto'
     */
    layout?: 'auto' | 'desktop' | 'compact'

    /**
     * Where the legends go in the compact layout: `'below'` the map; `'above'` it, as a compact key with the items side
     * by side (size legends stay below); or `'keep'` where `legend()` puts them.
     * @default 'below'
     */
    legendCompactPosition?: 'below' | 'above' | 'keep'

    /** A key above the map shows only so many lines of items, with a "+n more" to show the rest. */
    legendCompactLines?: number

    /** The words of that toggle. @default { more: '+{n} more', less: 'Show less' } */
    legendCompactText?: { more?: string; less?: string }

    /**
     * The wheel scrolls the page, and zooms the map only with Ctrl or ⌘ held (as a pinch on a trackpad does): true, or
     * the hint shown over the map, in which `{key}` stands for the key. @default false
     */
    cooperativeZoom?: boolean | string

    /** Map texts. */
    /** Map title. */
    title?: string
    /** Map subtitle. */
    subtitle?: string
    /** Footnote text shown below the map. Defaults to Credits. */
    footnote?: string

    /** Notice written below exported images: the boundary copyright by default, your own text, or `false`. */
    exportAttribution?: string | false

    /** Tooltip text for the footnote. The default Credits also shows boundary attribution. */
    footnoteTooltipText?: string | false

    /** Wrap footnote text at this many characters. */
    footnoteWrap?: number | false

    /** Text shown in the tooltip and legend for regions with no data. @default 'No data available' */
    noDataText?: string

    /** BCP 47 language tag used when fetching labels from the Eurostat API. @default 'en' */
    language?: string

    /** Duration in milliseconds for D3 transitions when the map updates. Set to 0 to disable. @default 500 */
    transitionDuration?: number
    /** Called when boundary data or statistics cannot be loaded, or drawing fails. */
    onError?: (error: MapError, map: MapInstance) => void
    /** Accessible name of the map's svg. Unset: the title and subtitle. */
    ariaLabel?: string
    /** A longer description for screen readers, written as the svg's `<desc>`. */
    ariaDescription?: string
    /** Move between regions with the arrow keys. @default true */
    keyboardNavigation?: boolean

    /**
     * Statistical data configuration.
     *
     * Preferred for multi-dataset maps:
     *  - set named datasets via `stat` dictionary
     *  - bind channels via `encoding`
     */
    stat?: StatConfig | CompositionStatConfig | Record<string, StatConfig | CompositionStatConfig>

    /** Optional visual encoding configuration by channel (size, color, fill, composition, etc.). */
    encoding?: Record<string, EncodingConfig>

    /** Legend configuration. */
    legend?: LegendConfig | false

    /**
     * Ranked bar chart configuration (choropleth-classified map types only). Independent of the
     * legend - has its own positioning and can render into an entirely different container/SVG
     * to the legend's, rather than being a sub-feature of it.
     */
    rankedBarChart?: RankedBarChartConfig | false

    /** Tooltip configuration. */
    tooltip?: TooltipConfig

    /**
     * Inset map configurations. Pass a named preset string, or a custom array, or false to
     * disable. Passing true is an alias for 'default'.
     * - 'default': simple grid layout of overseas territories.
     * - 'image': Malta, Liechtenstein and EU/EFTA overseas/remote territories, hand-tuned
     *   layout with connecting decoration (background box, separator lines, blur gradients).
     * - 'eu': simple grid layout of EU overseas/outermost territories, no decoration.
     * - 'euEfta': like 'eu', plus Liechtenstein and Svalbard, no decoration.
     */
    insets?: InsetConfig[] | 'default' | 'image' | 'eu' | 'euEfta' | true | false

    /** Position [x, y] of the box containing the default/named-preset insets layout. */
    insetBoxPosition?: [number, number]

    /** Padding in pixels around/between insets in the default insets box layout. @default 5 */
    insetBoxPadding?: number

    /** Width in pixels of each inset in the default insets box layout. @default 210 */
    insetBoxWidth?: number

    /** Default NUTS2JSON scale used for insets that don't specify their own. @default '03M' */
    insetScale?: string

    /** Default D3 zoom scale extent for insets. `null` disables zoom on insets. */
    insetZoomExtent?: [number, number] | null

    /** The same as `insetBoxPosition`, `insetBoxPadding`, `insetBoxWidth`, `insetScale` and `insetZoomExtent`. */
    insetsBoxPosition?: [number, number]
    insetsBoxPadding?: number
    insetsBoxWidth?: number
    insetsScale?: string
    insetsZoomExtent?: [number, number] | null

    /** Zoom and pan settings. */
    zoomExtent?: [number, number]

    /**
     * Divides the exact bbox-fit pixel size used when position().z is left unset, so the
     * default view is zoomed in tighter than an exact fit (which tends to look too zoomed
     * out). Higher = more zoomed in by default; 1 = exact fit.
     * @default 1.27
     */
    defaultFitZoom?: number

    /** D3 zoom translate extent (pan boundaries), as [[x0, y0], [x1, y1]]. */
    translateExtent?: [[number, number], [number, number]]

    /** If true, panning is disabled until the user has zoomed at least once. @default true */
    lockPanUntilZoom?: boolean

    /** Grid cartogram layout settings. */
    gridCartogramSettings?: Partial<GridCartogramSettings>

    /** Dorling simulation settings. */
    dorlingSettings?: Partial<DorlingSettings>

    /** Show or hide the coastal margin effect. */
    drawCoastalMargin?: boolean
    /** Coastal margin settings to override defaults. */
    coastalMarginSettings?: Partial<CoastalMarginSettings>

    /** Graticule. */
    drawGraticule?: boolean

    /** The same as `drawGraticule` and `drawCoastalMargin`. */
    showGraticule?: boolean
    showCoastalMargin?: boolean

    /** Light (white) borders, without national border halo (`em--borders-light`). Default `false`. */
    lightBorders?: boolean

    /** Dark sea and land, with borders adjusted to them (`em--dark`). Default `false`. */
    darkMode?: boolean

    /**
     * Get or set label configuration for country names, statistical values, etc.
     * @example map.labels({ values: true, backgrounds: true, backgroundFill: '#B19122' })
     */
    labels?: LabelsConfig | false

    /** Fires once the map is built. */
    onBuild?: (map: EurostatMap) => void

    /** Scalebar configuration. Can be boolean or configuration object. */
    scalebar?: ScalebarConfig | boolean

    /**
     * Annotation configuration, rendered via the d3-svg-annotation library.
     * `annotations` is an array of d3-svg-annotation annotation objects; each object's `type`
     * may be one of 'annotationLabel' (default), 'annotationCallout', 'annotationCalloutRect',
     * 'annotationCalloutCircle', 'annotationXYThreshold', resolved to the matching d3-svg-annotation
     * function internally. A note may also set `textAlign: 'left' | 'middle' | 'right'` to align the lines of its title and
     * label inside the note box (d3-svg-annotation's `align` only places the box). @default 'left'
     */
    annotations?: { annotations: any[]; editMode?: boolean }

    /** Grid cartogram enabled or disabled. */
    gridCartogram?: boolean

    /** Custom geometry filtering function. */
    filterGeometriesFunction?: (geometry: GeoFeature) => boolean

    /** Toggle background map rendering (sea, country boundaries, etc.). */
    backgroundMap?: boolean

    /** Minimap (globe inset showing current viewport) configuration. */
    minimap?: MinimapConfig

    /** Stamp/watermark annotation. @example { x: 10, y: 10, text: 'DRAFT', size: 40 } */
    stamp?: StampConfig | false

    /** Show/hide zoom +/- buttons. */
    zoomButtons?: boolean

    /**
     * Show/hide inset map toggle button.
     * When true and no insets are configured, the map automatically uses insets('default').
     */
    insetsButton?: boolean

    /** Show/hide legend toggle button. */
    legendButton?: boolean

    /** Show/hide placename labels. */
    placenames?: boolean

    /** URL of a CSV of place names (columns name, lon, lat, rs, r1, as Eurostat's euronym, the default). */
    placenamesSource?: string

    /** From [longitude, latitude] to the map, for custom geometries which the page projected itself. */
    placenamesProjection?: (point: [number, number]) => [number, number]

    /** Place names appear from this zoom factor on. */
    placenamesMinZoom?: number

    /** Font size of the place names, in pixels. @default 13 */
    placenamesFontSize?: number

    /** A dot on each place, its name to the top right. @default false */
    placenamesMarker?: boolean

    /** Filter function for placename labels. */
    placenamesFilter?: (name: GeoFeature) => boolean

    /** Use a separate header section for titles. */
    header?: boolean

    /** Use a separate footer section for footnotes. */
    footer?: boolean

    /** Padding between the map and footer in pixels. */
    footerPadding?: number

    /** Padding between the header and map in pixels. */
    headerPadding?: number

    /** Position adjustment for map title: [x, y] */
    titlePosition?: [number, number]

    /** Position adjustment for map subtitle: [x, y] */
    subtitlePosition?: [number, number]

    /** Space in pixels between the title and the subtitle, when the subtitle is placed automatically. Less is closer; may be negative. @default 5 */
    subtitleGap?: number

    /** Position adjustment for footnote text: [x, y] */
    footnotePosition?: [number, number]

    /** Show the Eurostat logo. */
    showEstatLogo?: boolean

    /** Position adjustment for Eurostat logo: [x, y] */
    logoPosition?: [number, number]

    /** Width in pixels of the Eurostat logo. @default 200 */
    logoWidth?: number

    /** Height in pixels of the Eurostat logo. @default 40 */
    logoHeight?: number

    /** Show the Eurostat ribbon banner. */
    showEstatRibbon?: boolean

    /** Position adjustment for ribbon banner: [x, y] */
    ribbonPosition?: [number, number]

    /** Width in pixels of the Eurostat ribbon banner. @default 200 */
    ribbonWidth?: number

    /** Height in pixels of the Eurostat ribbon banner. @default 40 */
    ribbonHeight?: number

    /** Position adjustment for zoom buttons: [x, y] */
    zoomButtonsPosition?: [number, number]

    /** A button back to the first view, shown while the map is zoomed: true, or its text. @default false */
    resetViewButton?: boolean | string

    /** A third button under the zoom buttons, back to the first view: true, or its label. @default false */
    zoomButtonsReset?: boolean | string

    /** Position adjustment for insets button: [x, y] */
    insetsButtonPosition?: [number, number]

    /**
     * Container width (px) at/below which insets start hidden (behind the insets button) unless
     * insetsButton was set explicitly. @default 480
     */
    insetsVisibilityBreakpoint?: number

    /** Position adjustment for legend button: [x, y] */
    legendButtonPosition?: [number, number]

    /**
     * Container width (px) at/below which the legend starts hidden (behind the legend button)
     * when legendButton is enabled. @default 480
     */
    legendVisibilityBreakpoint?: number

    /** Pointer hover color for NUTS regions. */
    hoverColor?: string

    /** Base fill color for regions with no statistical data. */
    noDataFillStyle?: string

    /** The same as `noDataFillStyle`. */
    noDataFill?: string

    /** Show the link to the remote Eurostat statistical dataset. */
    showSourceLink?: boolean

    /** Pattern fill (hatching/dots/crosshatch) overlays for specific regions. */
    patternFill?: PatternFillConfig | PatternFillConfig[]

    /** Allow additional properties for extensibility. */
    [key: string]: any
}
