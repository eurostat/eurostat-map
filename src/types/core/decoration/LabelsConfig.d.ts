import type { RegionFeature } from '../Feature'
/**
 * A single map label (country name, statistical value label, etc.)
 */
export interface Label {
    text: string
    x: number
    y: number
    class?: string
    /** Font size in pixels. @deprecated Use CSS classes instead. */
    size?: number
    rotate?: number | null
    /** Horizontal offset of the text from its point, in pixels. @default 0 */
    dx?: number
    /** Vertical offset of the text from its point, in pixels. @default -7 */
    dy?: number
    /** Which part of the text sits at that position (CSS text-anchor). */
    anchor?: 'start' | 'middle' | 'end'
    /** Draw a dot on the point. @default false */
    marker?: boolean
    /** A solid rectangle behind this label (fill: backgroundFill) in place of a halo. @default false */
    background?: boolean
    /**
     * Id of a region whose symbol the label belongs to: a Dorling cartogram, which moves symbols, moves the label
     * with it, to its top right with `anchor: 'start'` or else to its middle.
     */
    follow?: string
    /** Letter spacing in pixels; in em for a label with `path`. */
    letterSpacing?: number
    /**
     * Set the label along this line instead of on a point: points `[x, y]` in the same coordinates as `x` and `y`
     * (give those as a point on the line, e.g. its middle). The text is centred on the line, which it follows, so a
     * continent or a river can be named along its shape. The label then scales with the map when it is zoomed.
     */
    path?: [number, number][]
    /** Font size in pixels, for a label with `path`. */
    fontSize?: number
    /** Country code, when this label represents a country. */
    cc?: string
}

/**
 * Configuration for map labels (country names, statistical values, etc.)
 */
export interface LabelsConfig {
    /**
     * Array of label objects with text and coordinates.
     * Use eurostatmap.getDefaultLabels() to get predefined geographic labels.
     */
    labels?: Label[]

    /**
     * Show statistical values as labels on regions.
     * @default false
     */
    values?: boolean

    /**
     * Apply halo/shadow effect around labels for better readability.
     * @default false
     */
    halos?: boolean

    /**
     * Legacy alias for halos.
     * @deprecated Use halos instead
     */
    shadows?: boolean

    /**
     * Apply solid background rectangles behind labels.
     * Takes precedence over halos when both are set.
     * @default false
     */
    backgrounds?: boolean

    /**
     * Fill color for label background rectangles (CSS color string).
     * Only applies when backgrounds is true.
     * @default '#ffffff'
     * @example 'white'
     * @example '#B19122'
     * @example 'rgba(255, 255, 255, 0.9)'
     */
    backgroundFill?: string

    /**
     * Fill/stroke color for statistical value label text only (the labels shown when
     * `values` is enabled, and the value labels inside proportional symbols). Does not affect
     * geographic labels (country names, country codes, seas) - see countryLabelTextColor,
     * countryCodeLabelTextColor and seaLabelTextColor for those.
     * @default '#111111'
     */
    statLabelTextColor?: string

    /**
     * Fill/stroke color for country name labels (`class: 'countries'`).
     * @default '#111111'
     */
    countryLabelTextColor?: string

    /**
     * Fill/stroke color for country code labels (`class: 'cc'`).
     * @default '#000000'
     */
    countryCodeLabelTextColor?: string

    /**
     * Fill/stroke color for sea/ocean labels (`class: 'seas'`).
     * @default '#2a58b3'
     */
    seaLabelTextColor?: string

    /**
     * Padding between statistical label text and its background edge, in pixels.
     * A number applies equal padding on both axes; an object controls each axis.
     * @default { x: 5, y: 2 }
     */
    backgroundPadding?: number | { x?: number; y?: number }

    /** Background shape used for statistical value labels. @default 'rect' */
    backgroundShape?: 'rect' | 'circle'

    /** Corner radius in pixels when backgroundShape is 'rect'. @default 0 */
    backgroundBorderRadius?: number

    /**
     * Scale labels when zooming in/out.
     * @default true
     */
    scaleOnZoom?: boolean

    /**
     * Nudge geographic labels (country names/codes/seas) apart using a force-collision
     * simulation so neighbouring labels don't overlap. Does not affect statistical value
     * labels, which are positioned at region centroids.
     * @default false
     */
    preventOverlap?: boolean

    /**
     * Hide labels that collide with each other, with the legend, title, subtitle or scale bar, or that fall
     * outside the map. Applies to geographic labels and to flow node labels (`flowSettings({ nodeLabels: true })`),
     * and is re-evaluated on every zoom and pan. Flow node labels take priority over geographic labels, larger
     * nodes over smaller ones, and geographic labels keep their array order.
     * @default false
     */
    hideOverlapping?: boolean

    /**
     * Value labels (`values: true`) stay on their anchors. A label that would overlap another is moved to the
     * nearest free spot, with a leader line and a dot on its anchor. Set to false to keep every label on its anchor.
     * @default true
     */
    avoidValueOverlap?: boolean

    /**
     * Colour of the leader lines (and their dots) of moved value labels. Default: the colour of the label halo
     * (white, black in dark mode). A faint casing in the opposite tone keeps the line readable on any fill.
     * @example '#6b7280'
     */
    leaderColor?: string

    /**
     * Custom formatter function for statistical value labels.
     * @example (value) => value.toFixed(1) + '%'
     */
    valuesFormatter?: (value: number) => string

    /**
     * Filter function to show/hide statistical value labels for specific regions.
     * @param region - GeoJSON feature object
     * @param map - Map instance
     * @returns true to show label, false to hide
     */
    statLabelsFilterFunction?: (region: RegionFeature, map: any) => boolean

    /**
     * Override default centroid positions for statistical value labels. On the European map the regions you do not name
     * keep their default positions.
     * Keys are region IDs (e.g., 'DE', 'FR01'), values are {x, y} coordinates.
     */
    statLabelsPositions?: Record<string, { x: number; y: number }>

    /**
     * Function to adjust calculated centroids for value labels.
     * @param region - GeoJSON feature object
     * @param centroid - Calculated centroid [x, y]
     * @returns Adjusted centroid [x, y]
     * @example (region, centroid) => [centroid[0] + 10, centroid[1] - 10]
     */
    processValueLabelCentroids?: (region: RegionFeature, centroid: [number, number]) => [number, number]
}
