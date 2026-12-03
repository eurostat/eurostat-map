import { createSqrtScale, createLinearScale } from '../../core/scale.js'
import { scaleQuantile, scaleQuantize, scaleThreshold } from 'd3-scale'
import { getResponsiveSymbolSize } from '../../core/responsive.js'
import { min, max } from 'd3-array'
import { getCentroidsGroup } from '../../core/geo/centroids.js'
import { warnUnknownClassification } from '../../core/option-check.js'
import { mergeClassBreaks, reportNonNumericValues } from '../../core/class-breaks.js'
import { hasNegativeValues, sizeByMagnitude } from './ps-sign.js'
import { getNestedSizeData } from './symbols/nested-circles.js'

/**
 * @description defines classifier functions (layer.classifierColor and layer.classifierSize) for both symbol size and color
 */
export function defineClassifiers(layer) {
    defineSizeClassifier(layer)

    // colour: with category shading the colour statistic holds categories, which are not classified
    if (layer.categoryShading_) {
        layer.classifierColor(undefined)
    } else if (getColorData(layer)?.getArray()) {
        defineColorClassifier(layer)
    }
}

function getColorData(layer) {
    return layer.getEncodingStatData?.('color', undefined, 'color') || (layer.map ? layer.map.statData('color') : layer.statData('color'))
}

function getSizeData(layer) {
    // nested circles: one scale for all the statistics, from the largest value of each region
    if (layer.psNested_) return getNestedSizeData(layer)
    const sizeData = layer.map ? layer.map.statData('size') : layer.statData('size')
    const defaultData = layer.map ? layer.map.statData() : layer.statData()
    const encodedSizeData = layer.getEncodingStatData?.('size', undefined, 'size')
    const hasExplicitSizeSource = !!(layer.getEncodingStat?.('size') || (layer.map ? layer.map.stat_?.size : layer.stat_?.size))

    if (hasExplicitSizeSource) return encodedSizeData || sizeData

    if (sizeData?.getArray?.()?.length) return sizeData

    // Backward compatibility for older proportional-symbol maps using
    // map.statData().setData(...) without a dedicated size stat key.
    return defaultData
}

function defineColorClassifier(layer) {
    //simply return the array [0,1,2,3,...,nb-1]
    const getA = function (nb) {
        return [...Array(nb).keys()]
    }
    layer._classCount = undefined
    const numbers = () =>
        getColorData(layer)
            .getArray()
            .filter((v) => v !== ':' && v !== '')
            .map(Number)
            .filter(Number.isFinite)
    //use suitable classification type for colouring
    if (layer.psClassificationMethod_ === 'quantile') {
        //https://github.com/d3/d3-scale#quantile-scales
        const domain = numbers()
        const range = getA(layer.psClasses_)
        layer.classifierColor(scaleQuantile().domain(domain).range(range))
    } else if (layer.psClassificationMethod_ === 'equinter') {
        //https://github.com/d3/d3-scale#quantize-scales
        const domain = numbers()
        const range = getA(layer.psClasses_)
        layer.classifierColor(
            scaleQuantize()
                .domain([min(domain), max(domain)])
                .range(range)
        )
        if (layer.makeClassifNice_) layer.classifierColor().nice()
    } else if (layer.psClassificationMethod_ === 'threshold') {
        //https://github.com/d3/d3-scale#threshold-scales
        layer.psClasses_ = layer.psThresholds_.length + 1
        const range = getA(layer.psClasses_)
        layer.classifierColor(scaleThreshold().domain(layer.psThresholds_).range(range))
    } else {
        warnUnknownClassification(layer.psClassificationMethod_, ['quantile', 'equinter', 'threshold'])
        if (!layer.classifierColor_) layer.classifierColor(scaleQuantile().domain(numbers()).range(getA(layer.psClasses_)))
    }

    // ties, or fewer values than classes: leave out the classes no value could fall into
    const method = layer.psClassificationMethod_
    if (method === 'quantile' || method === 'equinter') {
        const current = layer.classifierColor_
        const merged = mergeClassBreaks(numbers(), (current.quantiles || current.thresholds).call(current), method, layer.psClasses_)
        if (merged) {
            layer._classCount = merged.length + 1
            layer.classifierColor(scaleThreshold().domain(merged).range(getA(layer._classCount)))
            console.warn(`[eurostat-map] The data has too few distinct values for ${layer.psClasses_} classes: ${layer._classCount} shown.`)
        }
    }
}

function defineSizeClassifier(layer) {
    // raw values (size-specific first, fallback)
    let rawData = getSizeData(layer)?.getArray() ?? []

    layer._psSigned = layer.psShape_ === 'arrow' || hasNegativeValues(getSizeData(layer))

    // Also check custom size legend values
    const legendConfig = layer.legend()
    if (legendConfig && legendConfig.sizeLegend && Array.isArray(legendConfig.sizeLegend.values)) {
        rawData = [...rawData, ...legendConfig.sizeLegend.values]
    }

    // choose scale type based on shape
    // lengths are linear, unless square roots are asked for, as for amounts which differ a thousandfold
    const isLength = layer.psShape_ === 'spike' || layer.psShape_ === 'arrow' || layer.psShape_ === 'bar' || layer.psShape_ === 'line'
    const isLinear = isLength && layer.psSizeScale_ !== 'sqrt'
    const maxSize = getResponsiveSymbolSize(layer.psMaxSize_, 2)
    const minSize = getResponsiveSymbolSize(layer.psMinSize_ || 0, 0)

    const magnitudes = rawData.map((v) => Math.abs(Number(v)))
    const map = layer.map || layer
    reportNonNumericValues(map, getSizeData(layer)?.getArray(), layer.categoryFillStyle_)
    // no number at all: no size legend, rather than one of made-up sizes
    layer._psNoSizes = !magnitudes.some((v) => v > 0)

    const classifier = isLinear ? createLinearScale(magnitudes, maxSize, minSize) : createSqrtScale(magnitudes, maxSize, minSize)

    // expose on layer instance
    layer.classifierSize(sizeByMagnitude(classifier))
}

/**
 * @description assigns a color to each symbol, based on their statistical value
 * @param {*} map
 * @param {*} layer
 */
export function applyClassificationToMap(map, layer) {
    if (!map?.svg_) return

    const activeLayer = layer || map
    const classifier = activeLayer.classifierColor_
    if (typeof classifier !== 'function') return

    const colorData = activeLayer.getEncodingStatData?.('color', undefined, 'color') || map.statData('color')
    if (!colorData) return

    // classifierColor_/getEncodingStatData above always live on the shared layer (an inset has
    // no classifier state of its own), but the DOM group to tag belongs to whichever instance is
    // actually being styled: the shared layer's own group when `map` is the real main map, or -
    // for an inset - that inset's own facade group. Always resolving via activeLayer would
    // silently re-tag the main map's centroids instead of the inset's.
    const group = getCentroidsGroup(map === activeLayer.map ? activeLayer : map)
    if (!group || group.empty()) return

    // An extra categorical value (e.g. IMAGE's "edit classification" categories) colors the
    // region's own polygon, not the symbol - see setRegionStyles() in map-proportional-symbols.js.
    // A region whose value is a category has no color-classified magnitude, so its symbol gets
    // 'nd' here same as genuinely missing data.
    group.selectAll('g.em-centroid').attr('ecl', function (rg) {
        const sv = colorData.get(rg.properties.id)
        if (!sv) return 'nd'

        const v = sv.value
        if ((v !== 0 && !v) || v === ':') return 'nd'
        if (activeLayer.categoryFillStyle_ && Object.prototype.hasOwnProperty.call(activeLayer.categoryFillStyle_, v)) return 'nd'
        if (!Number.isFinite(Number(v))) return 'nd'

        return +classifier(+v)
    })
}
