import { getNestedSizeData } from './symbols/nested-circles.js'

/** The layer which holds the thematic state, and the map which owns the datasets, of a layer or of a map. */
export const getLayerAndMap = function (layerOrMap) {
    if (layerOrMap.map) {
        return { layer: layerOrMap, map: layerOrMap.map }
    }
    return { layer: layerOrMap, map: layerOrMap }
}

/** The dataset which sets the colour of the symbols: the one bound with `encoding('fill' | 'color', ...)`, or the one named 'color'. */
export function getColorStatData(layerOrMap) {
    const { layer, map } = getLayerAndMap(layerOrMap)
    return layer.getEncodingStatData?.('color', undefined, 'color') || map.statData('color')
}

/**
 * The dataset which sets the size of the symbols: the one bound with `encoding('size', ...)`; for older maps the dataset named
 * 'size', or the unnamed default one (`map.statData().setData(...)`). The one place where those old ways are resolved.
 */
export function getSizeStatData(layerOrMap) {
    const { layer, map } = getLayerAndMap(layerOrMap)
    if (layer.psNested_) return getNestedSizeData(layer)
    const encodedSizeData = layer.getEncodingStatData?.('size', undefined, 'size')
    const hasExplicitSizeSource = !!(layer.getEncodingStat?.('size') || map.stat_?.size || layer.stat_?.size)

    if (hasExplicitSizeSource) return encodedSizeData || map.statData('size')

    const legacySizeData = map.statData('size')
    if (legacySizeData?.getArray?.()?.length) return legacySizeData

    return map.statData()
}
