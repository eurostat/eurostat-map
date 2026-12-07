import type { MapInstance } from './MapInstance'
/**
 * Strength settings for Dorling force simulation.
 */
export interface DorlingStrength {
    /** X-axis attraction strength. */
    x: number
    /** Y-axis attraction strength. */
    y: number
}

/**
 * Settings for Dorling cartogram simulation behavior.
 */
export interface DorlingSettings {
    /** Animate simulation ticks in real time. */
    animate: boolean
    /** Gravity strength toward original centroids. */
    strength: DorlingStrength
    /** Collision force iterations per tick. */
    iterations: number
    /** Extra collision padding between symbols. */
    padding: number
    /** Wording of the progress indicator shown while a worker computes the cartogram, given the percentage done. */
    progressText?: (percent: number) => string
    /** Progress callback used by worker-based simulation. */
    onProgress?: (progress: number, map: MapInstance) => void
    /**
     * Run the non-animated simulation in a Web Worker (embedded in the bundle, started from a Blob URL), so it
     * doesn't block the page. Falls back to the main thread where workers can't run (e.g. a CSP without
     * `worker-src blob:`). The symbols move once, when the simulation ends.
     */
    worker: boolean
    /** URL of the D3 bundle used by Dorling worker mode. */
    workerD3URL?: string
}
