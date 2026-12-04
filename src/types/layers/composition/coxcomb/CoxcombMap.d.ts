import type { MapInstance } from '../../../core/MapInstance'
import type { CoxcombStatConfig } from './CoxcombStatConfig'
import type { CoxcombLegendConfig } from '../../../legend/composition/CoxcombLegendConfig'

/**
 * Coxcomb map type.
 */
export interface CoxcombMap extends MapInstance {
    legend(): CoxcombLegendConfig | false
    legend(config: CoxcombLegendConfig | false): this

    coxcombSettings(): {
        minRadius: number
        maxRadius: number
        strokeFill: string
        strokeWidth: number
        rings: boolean
        offsets: { x: number; y: number }
    }
    coxcombSettings(v: {
        minRadius?: number
        maxRadius?: number
        strokeFill?: string
        strokeWidth?: number
        rings?: boolean
        offsets?: { x: number; y: number }
    }): this

    catColors(): Record<string, string> | undefined
    catColors(v: Record<string, string>): this

    catLabels(): Record<string, string> | undefined
    catLabels(v: Record<string, string>): this

    noDataFillStyle(): string
    noDataFillStyle(v: string): this

    /** @deprecated Use coxcombSettings({ maxRadius }) */
    coxcombMaxRadius(): number
    /** @deprecated Use coxcombSettings({ maxRadius }) */
    coxcombMaxRadius(v: number): this

    /** @deprecated Use coxcombSettings({ minRadius }) */
    coxcombMinRadius(): number
    /** @deprecated Use coxcombSettings({ minRadius }) */
    coxcombMinRadius(v: number): this

    /** @deprecated Use coxcombSettings({ rings }) */
    coxcombRings(): boolean
    /** @deprecated Use coxcombSettings({ rings }) */
    coxcombRings(v: boolean): this

    /** @deprecated Use coxcombSettings({ strokeFill }) */
    coxcombStrokeFill(): string
    /** @deprecated Use coxcombSettings({ strokeFill }) */
    coxcombStrokeFill(v: string): this

    /** @deprecated Use coxcombSettings({ strokeWidth }) */
    coxcombStrokeWidth(): number
    /** @deprecated Use coxcombSettings({ strokeWidth }) */
    coxcombStrokeWidth(v: number): this

    hoverColor(): string
    hoverColor(v: string): this

    /** D3 radial scale mapping a stat value to a wedge radius in pixels. */
    classifierSize(): ((value: number) => number) | null
    classifierSize(v: (value: number) => number): this

    /** @deprecated Use coxcombSettings({ offsets }) */
    coxcombOffsets(): { x: number; y: number }
    /** @deprecated Use coxcombSettings({ offsets }) */
    coxcombOffsets(v: { x: number; y: number }): this

    /** @deprecated Use `stat(name, { ..., times, categoryCodes })` with `encoding('composition', { stat: name })`. */
    statCoxcomb(config: CoxcombStatConfig): this
}
