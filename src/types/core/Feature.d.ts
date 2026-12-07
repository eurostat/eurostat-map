/**
 * Shapes of the GeoJSON features and other objects which the library hands to callbacks. They name what is always there and
 * stay open to other properties.
 */

/** A GeoJSON feature, e.g. one given to a cartogram function. */
export interface GeoFeature {
    type?: string
    properties?: { [key: string]: any } | null
    geometry?: any
    [key: string]: any
}

/** What a region of the map knows about itself. */
export interface RegionProperties {
    /** The NUTS code (or country code on world maps). */
    id: string
    /** The name. */
    na?: string
    [key: string]: any
}

/** A region of the map. */
export interface RegionFeature extends GeoFeature {
    properties: RegionProperties
}

/** One flow of a flow map's `links`. */
export interface FlowLinkData {
    source: any
    target: any
    value: number
    [key: string]: any
}

/** The event of a zoom or pan: `transform` is the current one. */
export interface MapZoomEvent {
    transform: { x: number; y: number; k: number }
    sourceEvent?: Event
    [key: string]: any
}
