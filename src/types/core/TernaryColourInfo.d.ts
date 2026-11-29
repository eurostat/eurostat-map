/** The regions sharing one colour of the triangle. */
export interface TernaryColourInfo {
    color: string
    /** Ids of the regions of that colour. */
    ids: string[]
    count: number
    /** Their average composition (shares of the three together), or null without regions. */
    shares: [number, number, number] | null
    /** The composition at the centre of the colour scheme. */
    average: [number, number, number]
    labels: string[]
}
