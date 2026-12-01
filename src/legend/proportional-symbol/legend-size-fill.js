/**
 * The fill of the symbols in a size legend. They show size only, so they are neutral when the map's symbols have
 * several colours: classes of a second variable, or the two signs of data with negative values.
 */
export function getSizeLegendFill(out) {
    const layer = out.layer || out.map
    if (layer.classifierColor_) return out.sizeLegend.shapeFill
    if (!layer._psSigned) return layer.psFill_
    // (a shapeFill of the author's choosing, rather than the default white)
    const { shapeFill } = out.sizeLegend
    return shapeFill && shapeFill !== 'white' ? shapeFill : '#b0b0b0'
}
