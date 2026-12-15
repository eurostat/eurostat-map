/** One row of the `extraItems` of a legend: a swatch the caller draws, and its label. */
export interface ExtraLegendItem {
    label: string
    /** Draws the swatch: `swatch` is a d3 selection of a `<g>` one swatch big. */
    draw?: (swatch: any, size: { width: number; height: number }) => void
}
