/**
 * Configuration for a statistical data source.
 * Pass this to map.stat() or as the config argument to statData().
 *
 * Preferred for multi-channel maps: register named datasets with
 * `map.stat('datasetName', config)` and map them with `map.encoding(...)`.
 */
export interface StatConfig {
    /** Custom data keyed by region ID. Use instead of a remote data source. */
    customData?: Record<string, number | string | { value: number | string; status?: string }>
    /** A network dataset (flow maps): the nodes, which are regions or have their own x and y. Bind it with `encoding('width' | 'size', { stat })`. */
    nodes?: Array<{ id: string; name?: string; x?: number; y?: number; [key: string]: any }>
    /** A network dataset (flow maps): the links between the nodes, with the value which sets their width. */
    links?: Array<{ source: string; target: string; value: number; [key: string]: any }>
    /** Eurostat dataset code. e.g. 'demo_r_d3dens' */
    eurostatDatasetCode?: string
    /**
     * Filters for the Eurostat API query.
     * @example { TIME: '2024', UNIT: 'EUR_HAB' }
     */
    filters?: Record<string, string>
    /** Number of decimal places for Eurostat API data. @default 2 */
    precision?: number
    /** URL of a CSV file to use as the data source. */
    csvURL?: string
    /** CSV column containing NUTS region IDs. @default 'geo' */
    geoCol?: string
    /** CSV column containing statistical values. @default 'value' */
    valueCol?: string
    /** Unit of measure label shown in tooltips. e.g. 'people/km²' */
    unitText?: string
    /** Optional preprocessing hook called with (regionId, value) before transform. Return null/undefined/false to filter out the region. */
    preprocess?: (regionId: string, value: any) => any
    /** Optional transform function applied to raw values after data loads. e.g. v => v * 1000 */
    transform?: (value: number) => number
    /** Dataset label/name from the Eurostat API response. */
    label?: string
}
