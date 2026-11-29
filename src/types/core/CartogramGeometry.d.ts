/** A region to be made of cells: its planar position and how many cells it gets. */
export interface CellCartogramRegion {
    id: string
    x: number
    y: number
    count: number
}

export interface CellCartogramOptions {
    /** Width of a cell. */
    size: number
    /** @default 'hexagon' */
    shape?: 'hexagon' | 'square'
    /** Area the cells have to stay in: [[minX, minY], [maxX, maxY]]. */
    extent?: [[number, number], [number, number]]
    /** Width of the empty strip between the cells of different regions. @default 0 */
    gap?: number
}

export interface CellCartogramResult {
    /** One polygon feature per cell, with properties { id: `${region}-${index}`, region, index }. */
    cells: any[]
    /** A MultiLineString feature: the borders between regions. */
    outlines: any
    /** The middle of each region's cells. */
    centers: Map<string, [number, number]>
}

export interface ContiguousCartogramOptions {
    /** More iterations follow the values more closely and distort shapes more. @default 8 */
    iterations?: number
}
