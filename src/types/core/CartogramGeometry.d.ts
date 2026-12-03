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

/** A region to be made a square: its planar position and the value its area follows. */
export interface DemersCartogramRegion {
    id: string
    x: number
    y: number
    value: number
}

export interface DemersCartogramOptions {
    /** Side of the square of the largest value. */
    largest: number
    /** Gap kept between squares. @default 1 */
    padding?: number
    /** Area the squares have to stay in: [[minX, minY], [maxX, maxY]]. */
    extent?: [[number, number], [number, number]]
    /** @default 300 */
    iterations?: number
}

export interface DemersCartogramResult {
    /** One polygon feature per region with a positive value, with properties { id }. */
    squares: any[]
    /** The middle of each square. */
    centers: Map<string, [number, number]>
    /** The side of each square. */
    sides: Map<string, number>
}

export interface ContiguousCartogramOptions {
    /** More iterations follow the values more closely and distort shapes more. @default 8 */
    iterations?: number
}

export interface NonContiguousCartogramOptions {
    /**
     * The quantile (0 to 1) of the densities (value per area) whose regions keep their real size.
     * 1: the densest region keeps its size, so nothing grows or overlaps. Lower (e.g. 0.8): the densest regions
     * grow beyond their outlines, giving a larger map with some overlap.
     * @default 1
     */
    reference?: number
}
