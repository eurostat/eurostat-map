import { select } from 'd3-selection'
import { interpolateOrRd } from 'd3-scale-chromatic'
import { piecewise, interpolateLab } from 'd3-interpolate'
import * as StatMap from '../../core/stat-map.js'
import * as ProportionalSymbolLegend from '../../legend/proportional-symbol/legend-proportional-symbols.js'
import * as RankedBarChart from '../../core/decoration/ranked-bar-chart.js'
import { spaceAsThousandSeparator, executeForAllInsets, toCategoryEcl, categoryValueOf, getRegionsSelector, getTextColorForBackground } from '../../core/utils.js'
import { applyPatternFill } from '../../core/decoration/pattern-fill.js'
import { shadeClass, shadeColor } from '../../core/category-shading.js'
import { runDorlingSimulation, stopDorlingSimulation } from '../../core/dorling/dorling.js'
import { applyClassificationToMap, defineClassifiers } from './ps-classification.js'
import { updateBackgroundColor } from './ps-background.js'
import { addMouseEvents } from './ps-interactions.js'
import { getSignStyle, hasNegativeValues, usesNeutralBackground, OUTLINE_STROKE_WIDTH } from './ps-sign.js'
import { appendSpikesToMap } from './symbols/spikes.js'
import { appendArrowsToMap } from './symbols/arrows.js'
import { appendCirclesToMap } from './symbols/circles.js'
import { arrowSettingsOf } from './symbols/arrows.js'
import { appendNestedCirclesToMap, getNestedSizeData, normaliseNested } from './symbols/nested-circles.js'
import { getCircleRingStatData, parseCircleRingValue } from './symbols/circle-ring.js'
import { appendBarsToMap } from './symbols/bars.js'
import { appendD3SymbolsToMap } from './symbols/d3-symbols.js'
import { appendCustomSymbolsToMap } from './symbols/custom.js'
import { appendLabelsToSymbols } from '../../core/decoration/labels.js'
import { addCentroidsToMap, getCentroidsGroup } from '../../core/geo/centroids.js'
import { registerLayerType } from '../../core/layer-registry.js'

//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/layers/proportional-symbol/ProportionalSymbolConfig').ProportionalSymbolConfig} ProportionalSymbolConfig */
/** @typedef {import('../../types/layers/proportional-symbol/ProportionalSymbolMap').ProportionalSymbolMap} ProportionalSymbolMap */

/**
 * Returns a proportional symbol map.
 *
 * @param {ProportionalSymbolConfig} [config]
 * @returns {ProportionalSymbolMap}
 */
export const map = function (config) {
    return StatMap.buildSingleLayerMap('proportionalSymbol', config)
}

const getLayerAndMap = function (layerOrMap) {
    if (layerOrMap.map) {
        return { layer: layerOrMap, map: layerOrMap.map }
    }
    return { layer: layerOrMap, map: layerOrMap }
}

export const decorateProportionalSymbolLayer = function (layer, config) {
    //shape
    // nested circles, one per statistic: { stats, colors, labels, blendMode, opacity }, or null
    layer.psNested_ = null
    // encoding('size', { stats: [a, b, c] }) draws nested circles; encoding('color', { values, labels, blendMode, opacity }) styles them
    layer.onEncodingChange_ = function () {
        const size = layer.encodings_?.size
        if (!(size?.stats?.length > 1)) return
        const color = layer.encodings_.color || {}
        const nested = { stats: size.stats, colors: color.values, labels: color.labels, blendMode: color.blendMode, opacity: color.opacity }
        Object.keys(nested).forEach((k) => nested[k] === undefined && delete nested[k])
        layer.psNested_ = normaliseNested(nested)
        layer._nestedSizeData_ = undefined
        layer.psShape_ = 'circle'
    }
    layer.psShape_ = 'circle' // accepted values: circle, bar, square, star, diamond, wye, cross, triangle, spike, arrow
    layer.psCustomShape_ = undefined
    layer.psCustomSVG_ = undefined
    layer.psSpikeWidth_ = 7
    /** Arrow symbols: { positiveAngle, negativeAngle, width, headWidth, headLength, widthStat, minWidth, maxWidth, widthScale } */
    layer.psArrowSettings_ = undefined
    layer.psOffset_ = { x: 0, y: 0 }

    //size
    layer.psMaxSize_ = 30 // max symbol size
    layer.psMinSize_ = 5 // min symbol size
    layer.psBarWidth_ = 10 //for vertical bars
    layer.psMaxValue_ = undefined
    layer.psMinValue_ = undefined
    layer.psSizeScale_ = undefined // 'sqrt' or 'linear'

    //colour
    // an accessor, so that a colour set by any route (setter, config, inset copy) counts as the author's choice
    const defaultFill = '#009569'
    let psFill = defaultFill
    layer._psFillChosen = false
    Object.defineProperty(layer, 'psFill_', {
        enumerable: true,
        configurable: true,
        get: () => psFill,
        // null gives the choice back: the default colour, and the default sign colours again
        set: (v) => {
            layer._psFillChosen = v !== undefined && v !== null
            psFill = v === null ? defaultFill : v
        },
    })
    // colours used when the size values include negative ones (see ps-sign.js)
    layer.psPositiveFill_ = undefined
    layer.psNegativeFill_ = undefined
    layer.psFillOpacity_ = 1
    layer.psStroke_ = '#ffffff'
    layer.psStrokeWidth_ = 0.2
    layer.psStrokeOpacity_ = 1
    layer.psRingWidth_ = 3
    layer.psRingColor_ = '#d95f02'
    layer.psRingTrackColor_ = '#00000026'
    layer.psHoverRing_ = false
    layer.psClasses_ = 5
    layer.psColors_ = ['#b7b9fc', '#898fec', '#5d68ce', '#3145a7', '#00237d']
    layer.psColorFun_ = interpolateOrRd
    layer.psClassToFillStyle_ = undefined
    layer.psBrightenFactor_ = 0.9
    layer.categoryFillStyle_ = undefined
    layer.categoryText_ = undefined
    layer.categoryStat_ = undefined
    layer.categoryOnSymbols_ = false
    /** Colours symbols by category (the 'color' statistic), shaded by the 'shade' statistic: { thresholds, colors, ... } */
    layer.categoryShading_ = undefined

    //the threshold, when the classification method is 'threshold'
    layer.psThresholds_ = [0]
    //the classification method
    layer.psClassificationMethod_ = 'quantile' // or: equinter, threshold
    //when computed automatically, ensure the threshold are nice rounded values
    layer.makeClassifNice_ = true
    //the classifier
    layer.classifierSize_ = undefined
    layer.classifierColor_ = undefined

    //specific tooltip text function
    layer.tooltip_ = layer.tooltip_ || {}
    layer.tooltip_.textFunction = tooltipTextFunPs

    layer.psCodeLabels_ = false

    layer.dorling_ = config?.dorling || false
    layer.dorlingSettings_ = Object.assign({}, layer.map?.dorlingSettings_ || {}, config?.dorlingSettings || {})

    const getPsSettingsSnapshot = function () {
        return {
            shape: layer.psShape_,
            customShape: layer.psCustomShape_,
            customSVG: layer.psCustomSVG_,
            spikeWidth: layer.psSpikeWidth_,
            offset: layer.psOffset_,
            barWidth: layer.psBarWidth_,
            minValue: layer.psMinValue_,
            maxValue: layer.psMaxValue_,
            fill: layer.psFill_,
            positiveFill: layer.psPositiveFill_,
            negativeFill: layer.psNegativeFill_,
            fillOpacity: layer.psFillOpacity_,
            stroke: layer.psStroke_,
            strokeWidth: layer.psStrokeWidth_,
            strokeOpacity: layer.psStrokeOpacity_,
            ringWidth: layer.psRingWidth_,
            ringColor: layer.psRingColor_,
            ringTrackColor: layer.psRingTrackColor_,
            sizeScale: layer.psSizeScale_,
            hoverRing: layer.psHoverRing_,
            minSize: layer.psMinSize_,
            maxSize: layer.psMaxSize_,
            classes: layer.psClasses_,
            colors: layer.psColors_,
            colorFun: layer.psColorFun_,
            classToFillStyle: layer.psClassToFillStyle_,
            thresholds: layer.psThresholds_,
            classificationMethod: layer.psClassificationMethod_,
            brightenFactor: layer.psBrightenFactor_,
            codeLabels: layer.psCodeLabels_,
            nested: layer.psNested_,
        }
    }

    layer.psSettings = function (v) {
        if (!arguments.length) return getPsSettingsSnapshot()
        if (!v || typeof v !== 'object' || Array.isArray(v)) return layer

        if (v.shape !== undefined) layer.psShape_ = v.shape
        if (v.customShape !== undefined) layer.psCustomShape_ = v.customShape
        if (v.customSVG !== undefined) layer.psCustomSVG_ = v.customSVG
        if (v.spikeWidth !== undefined) layer.psSpikeWidth_ = v.spikeWidth
        if (v.offset !== undefined) layer.psOffset_ = v.offset
        if (v.barWidth !== undefined) layer.psBarWidth_ = v.barWidth
        if (v.minValue !== undefined) layer.psMinValue_ = v.minValue
        if (v.maxValue !== undefined) layer.psMaxValue_ = v.maxValue
        if (v.fill !== undefined) layer.psFill_ = v.fill
        // null unsets a colour chosen earlier
        if (v.positiveFill !== undefined) layer.psPositiveFill_ = v.positiveFill ?? undefined
        if (v.negativeFill !== undefined) layer.psNegativeFill_ = v.negativeFill ?? undefined
        if (v.fillOpacity !== undefined) layer.psFillOpacity_ = v.fillOpacity
        if (v.stroke !== undefined) layer.psStroke_ = v.stroke
        if (v.strokeWidth !== undefined) layer.psStrokeWidth_ = v.strokeWidth
        if (v.strokeOpacity !== undefined) layer.psStrokeOpacity_ = v.strokeOpacity
        if (v.ringWidth !== undefined) layer.psRingWidth_ = v.ringWidth
        if (v.ringColor !== undefined) layer.psRingColor_ = v.ringColor
        if (v.ringTrackColor !== undefined) layer.psRingTrackColor_ = v.ringTrackColor
        if (v.sizeScale !== undefined) layer.psSizeScale_ = v.sizeScale
        if (v.hoverRing !== undefined) layer.psHoverRing_ = v.hoverRing
        if (v.minSize !== undefined) layer.psMinSize_ = v.minSize
        if (v.maxSize !== undefined) layer.psMaxSize_ = v.maxSize
        if (v.classes !== undefined) layer.psClasses_ = v.classes
        if (v.colors !== undefined) layer.psColors_ = v.colors
        if (v.colorFun !== undefined) layer.psColorFun_ = v.colorFun
        if (v.classToFillStyle !== undefined) layer.psClassToFillStyle_ = v.classToFillStyle
        if (v.classificationMethod !== undefined) layer.psClassificationMethod_ = v.classificationMethod
        if (v.thresholds !== undefined) {
            layer.psThresholds_ = v.thresholds
            layer.psClassificationMethod_ = 'threshold'
            layer.psClasses_ = v.thresholds.length + 1
        }
        if (v.brightenFactor !== undefined) layer.psBrightenFactor_ = v.brightenFactor
        if (v.codeLabels !== undefined) layer.psCodeLabels_ = v.codeLabels
        // false or null goes back to one symbol per region
        if (v.nested !== undefined) {
            layer.psNested_ = normaliseNested(v.nested)
            layer._nestedSizeData_ = undefined
            if (layer.psNested_) layer.psShape_ = 'circle'
        }

        if (v.colorFun !== undefined || v.colors !== undefined) {
            layer.psClassToFillStyle_ = getColorLegend(layer.psColorFun_, layer.psColors_)
        }

        return layer
    }

    const paramNames = [
        'psMaxSize_',
        'psMinSize_',
        'psMaxValue_',
        'psMinValue_',
        'psFill_',
        'psFillOpacity_',
        'psStrokeOpacity_',
        'psStroke_',
        'psStrokeWidth_',
        'classifierSize_',
        'classifierColor_',
        'psShape_',
        'psCustomShape_',
        'psBarWidth_',
        'psClassToFillStyle_',
        'psColorFun_',
        'psSizeScale_',
        'noDataFillStyle_',
        'psThresholds_',
        'psColors_',
        'psCustomSVG_',
        'psOffset_',
        'psClassificationMethod_',
        'psClasses_',
        'dorling_',
        'psSpikeWidth_',
        'psArrowSettings_',
        'psHoverRing_',
        'psCodeLabels_',
        'psBrightenFactor_',
        'categoryFillStyle_',
        'categoryText_',
        'categoryStat_',
        'categoryOnSymbols_',
        'dorlingSettings_',
    ]
    paramNames.forEach(function (att) {
        layer[att.substring(0, att.length - 1)] = function (v) {
            if (!arguments.length) return layer[att]
            layer[att] = v
            return layer
        }
    })

    //override attribute values with config values
    if (config) {
        if (config.psSettings !== undefined) layer.psSettings(config.psSettings)

        paramNames.forEach(function (key) {
            let k = key.slice(0, -1) // remove trailing underscore
            if (config[k] != undefined) layer[k](config[k])
        })
    }

    const deprecatedPsSettingsWrappers = [
        ['psShape', 'shape'],
        ['psCustomShape', 'customShape'],
        ['psCustomSVG', 'customSVG'],
        ['psSpikeWidth', 'spikeWidth'],
        ['psOffset', 'offset'],
        ['psBarWidth', 'barWidth'],
        ['psMinValue', 'minValue'],
        ['psMaxValue', 'maxValue'],
        ['psFill', 'fill'],
        ['psFillOpacity', 'fillOpacity'],
        ['psStroke', 'stroke'],
        ['psStrokeWidth', 'strokeWidth'],
        ['psStrokeOpacity', 'strokeOpacity'],
        ['psSizeScale', 'sizeScale'],
        ['psMinSize', 'minSize'],
        ['psMaxSize', 'maxSize'],
        ['psClasses', 'classes'],
        ['psColors', 'colors'],
        ['psColorFun', 'colorFun'],
        ['psClassToFillStyle', 'classToFillStyle'],
        ['psThresholds', 'thresholds'],
        ['psClassificationMethod', 'classificationMethod'],
        ['psBrightenFactor', 'brightenFactor'],
        ['psCodeLabels', 'codeLabels'],
    ]

    deprecatedPsSettingsWrappers.forEach(function ([legacyMethod, settingsKey]) {
        layer[legacyMethod] = function (v) {
            console.warn(`map.${legacyMethod}() is now DEPRECATED. Please use map.psSettings({ ${settingsKey} }) instead.`)
            if (!arguments.length) return layer.psSettings()[settingsKey]
            layer.psSettings({ [settingsKey]: v })
            return layer
        }
    })

    //@override
    layer.updateClassification = function () {
        try {
            const map = layer.map
            //define classifiers for sizing and colouring
            defineClassifiers(layer)

            // apply classification to all insets that are outside of the main map's SVG
            if (map.insetTemplates_) {
                executeForAllInsets(map.insetTemplates_, map.svgId_, (inset) => applyClassificationToMap(inset, layer))
            }

            // apply to main map
            applyClassificationToMap(map, layer)

            return layer
        } catch (e) {
            console.error('Error in proportional symbols classification: ' + e.message)
            console.error(e)
        }
    }

    function applyStyleToMap(map) {
        //define style per class
        if (!layer.psClassToFillStyle_) layer.psClassToFillStyle_ = getColorLegend(layer.psColorFun_, layer.psColors_)

        // if size dataset not defined then use default
        // Always source size data from the owning PS layer. Inset map objects
        // may not carry populated stat datasets, especially with external inset SVGs.
        const sizeData = getSizeStatData(layer)
        // an arrow's colour and direction tell its sign, even when all the values on the map have the same one
        layer._psSigned = layer.psShape_ === 'arrow' || hasNegativeValues(sizeData)

        // Gate background color: skip if a base layer (e.g. choropleth) is present below us!
        const hasBaseLayer = map.layers_ && map.layers_.some((l) => l.role === 'base' && l !== layer)
        if (!hasBaseLayer) {
            // update region color according to symbol color
            const backgroundSymbolFill = layer.classifierColor_ ? layer.psClassToFillStyle_((layer._classCount ?? layer.psClasses_) - 1, layer._classCount ?? layer.psClasses_) : layer.psFill_
            updateBackgroundColor(map, layer.categoryShading_ || usesNeutralBackground(layer) ? '#000000' : backgroundSymbolFill)
        }

        // Render symbols against the main layer group on the main map, but against
        // the inset map container when styling an inset. Otherwise inset symbols
        // can be cleared/appended in the main map group instead of the inset.
        const symbolTarget = map === layer.map ? layer : map

        if (map.svg_) {
            // Ensure centroid anchors exist for the target context (main map or inset).
            // External inset SVG containers may not have centroid groups yet.
            let centroidsGroup = getCentroidsGroup(symbolTarget)
            if (!centroidsGroup || centroidsGroup.empty() || centroidsGroup.selectAll('g.em-centroid').size() === 0) {
                addCentroidsToMap(symbolTarget)
                centroidsGroup = getCentroidsGroup(symbolTarget)
            }

            //clear previous symbols in this layer group
            centroidsGroup.selectAll('g.em-centroid > *').remove()

            // 'small' centroids on top of big ones
            layer.updateSymbolsDrawOrder.call(symbolTarget, map)

            // append symbols to centroids
            let symb
            if (layer.psNested_) {
                symb = appendNestedCirclesToMap(symbolTarget, layer)
            } else if (layer.psCustomSVG_) {
                symb = appendCustomSymbolsToMap(map, sizeData, symbolTarget, layer)
            } else if (layer.psShape_ == 'bar') {
                symb = appendBarsToMap(map, sizeData, symbolTarget, layer)
            } else if (layer.psShape_ == 'circle') {
                symb = appendCirclesToMap(map, sizeData, symbolTarget, layer)
            } else if (layer.psShape_ == 'spike') {
                symb = appendSpikesToMap(map, sizeData, symbolTarget, layer)
            } else if (layer.psShape_ == 'arrow') {
                symb = appendArrowsToMap(map, sizeData, symbolTarget, layer)
            } else {
                // circle, cross, star, triangle, diamond, square, wye or custom
                symb = appendD3SymbolsToMap(map, sizeData, symbolTarget, layer)
            }

            setRegionStyles(map, sizeData)
            // (nested circles have the colours of their statistics)
            if (!layer.psNested_) setSymbolStyles(symb, sizeData)
            appendLabelsToSymbols(map, sizeData, layer)

            const transitionDuration = map.transitionDuration_ || 0
            if (transitionDuration > 0) {
                setTimeout(() => {
                    addMouseEvents(map, layer)
                }, transitionDuration + 100)
            } else {
                addMouseEvents(map, layer)
            }

            // Update labels for statistical values if required
            if (map.labels_?.values) {
                map.updateValuesLabels(map)
            }

            //add hatching if needed
            if (map.patternFill_) {
                applyPatternFill(map, map.patternFill_)
            }
        }
        return map
    }

    const setRegionStyles = function (map, sizeData) {
        // set style of symbols
        const selector = getRegionsSelector(map)
        const regions = map.svg().selectAll(selector)
        const hasBaseLayer = map.layers_ && map.layers_.some((l) => l.role === 'base' && l !== layer)
        const dataRegions =
            map.nutsLevel_ === 0 || map.nutsLevel_ === '0' || map.nutsLevel_ === 'mixed'
                ? regions
                : regions.filter(function () {
                      return !this.parentNode.classList.contains('em-cntrg')
                  })

        if (map.geo_ !== 'WORLD') {
            if (map.nutsLevel_ == 'mixed') {
                styleMixedNUTSRegions(map, sizeData, regions)
            }

            // An extra categorical value (e.g. IMAGE's "edit classification" categories, like a
            // region belonging to some qualitative group) colors the region's own polygon here,
            // independently of its symbol - a region can have both a sized symbol (e.g. a sheep
            // count) AND a categorical polygon color (e.g. membership of a welfare scheme) at
            // once, since they're two different visual channels. A region whose value IS the
            // category string (no separate numeric size) still gets no symbol - see
            // circles.js's setRadius() - but its polygon is colored here regardless.
            const categoryOf = (rg) => categoryValueOf(layer, (name) => layer.statData(name), sizeData, rg.properties.id)
            const getCategoryColor = (rg) => {
                // (categoryOnSymbols colours the symbols of the category, and leaves the regions as they are)
                if (layer.categoryOnSymbols_) return undefined
                const value = categoryOf(rg)
                if (value !== undefined && layer.categoryFillStyle_ && Object.prototype.hasOwnProperty.call(layer.categoryFillStyle_, value)) {
                    return layer.categoryFillStyle_[value]
                }
                return undefined
            }

            // In layered maps with a base layer, preserve region ecl classes from the base
            // so choropleth legend hover remains functional.
            if (!hasBaseLayer) {
                // apply 'nd' class to no data regions for legend item hover
                dataRegions.attr('ecl', function (rg) {
                    const sv = sizeData.get(rg.properties.id)
                    // a category from its own statistic is independent of the size, and comes first
                    if (layer.categoryStat_ && getCategoryColor(rg) !== undefined) return toCategoryEcl(categoryOf(rg))
                    if (!sv || (!sv.value && sv !== 0 && sv.value !== 0 && sv.value !== '0')) {
                        // NO INPUT
                        return 'ni'
                    } else if (sv && sv.value) {
                        if (sv.value == ':') {
                            // DATA NOT AVAILABLE (no data)
                            return 'nd'
                        }
                        const categoryColor = getCategoryColor(rg)
                        if (categoryColor !== undefined) return toCategoryEcl(sv.value)
                    }
                })

                // RS and EL cntrg polygons are excluded from getRegionsSelector because they
                // include territory not in the NUTS topology (Kosovo for RS, Mount Athos for EL).
                // They never receive ecl='ni' via the main loop, so they inherit the has-data tint
                // from the em-cntrg group CSS rule.  Override that by always marking them no-input.
                map.svg().selectAll('#em-cntrg-RS, #em-cntrg-EL').attr('ecl', 'ni')
            }

            // Only apply no-data fill colors if we are styling the background
            if (!hasBaseLayer) {
                // 1) clear any previous inline fill so CSS can apply to regions that now have data
                dataRegions.style('fill', null)
                // drop the saved fill too: a stale one (e.g. grey from an earlier no-data render) would be restored on hover-out
                dataRegions.attr('fill___', null)

                // 2) apply gray only to current no-data (":") regions
                dataRegions
                    .filter((rg) => {
                        const sv = sizeData.get(rg.properties.id)
                        return sv && sv.value === ':'
                    })
                    .style('fill', layer.noDataFillStyle())
                    .attr('fill___', layer.noDataFillStyle()) // save for legend mouseover

                // 3) paint regions whose value matches an extra categorical class
                dataRegions
                    .filter((rg) => getCategoryColor(rg) !== undefined)
                    .style('fill', getCategoryColor)
                    .attr('fill___', getCategoryColor) // save for legend mouseover
            }
        }
    }

    /**
     * @description sets color/stroke/opacity styles of all symbols
     * @param {d3.selection} symb symbols d3 selection
     * @param {*} sizeData the size dataset, which gives the sign of each value
     */
    function setSymbolStyles(symb, sizeData) {
        if (layer.categoryShading_) return setShadedSymbolStyles(symb)
        const styleOf = function (node) {
            let classColor
            if (layer.classifierColor_) {
                //for ps, ecl attribute belongs to the parent g.em-centroid node created in map-template
                const ecl = select(node.parentNode).attr('ecl')
                classColor = !ecl || ecl === 'nd' ? layer.noDataFillStyle_ || 'gray' : layer.psClassToFillStyle_(ecl, layer._classCount ?? layer.psClasses_)
            }
            if (!layer._psSigned) return { fill: layer.classifierColor_ ? classColor : layer.psFill_ }
            // arrows turned by a second statistic take their sign, and so their colour, from it
            const angleStat = layer.psShape_ === 'arrow' && arrowSettingsOf(layer).angleStat
            const signed = angleStat ? layer.statData(angleStat) : sizeData
            const value = signed.get(node.__data__?.properties?.id)?.value
            return getSignStyle(layer, Number(value) < 0, classColor)
        }
        // the symbols of the regions of an extra category (categoryOnSymbols) have the colour of the category
        const symbolCategory = layer.categoryOnSymbols_ && layer.categoryFillStyle_
        const fillOf = function () {
            if (symbolCategory) {
                const id = this.__data__?.properties?.id ?? this.parentNode?.__data__?.properties?.id
                const value = categoryValueOf(layer, (name) => layer.statData(name), sizeData, id)
                if (value !== undefined && Object.prototype.hasOwnProperty.call(layer.categoryFillStyle_, value)) return layer.categoryFillStyle_[value]
            }
            return styleOf(this).fill
        }
        symb.attr('fill-opacity', layer.psFillOpacity_)
            .attr('stroke-opacity', layer.psStrokeOpacity_)
            .attr('stroke', layer.psStroke_)
            .attr('stroke-width', layer.psStrokeWidth_)
            .style('fill', fillOf)
            // Set fill___ to the same value as fill (don't read back style, as it may not be applied yet during transitions)
            .attr('fill___', fillOf)

        if (layer._psSigned) {
            symb.each(function () {
                const { outline } = styleOf(this)
                if (outline) {
                    select(this)
                        .style('stroke', outline)
                        .style('stroke-width', Math.max(OUTLINE_STROKE_WIDTH, layer.psStrokeWidth_) + 'px')
                }
            })
        }
    }

    /** Category shading: each symbol takes the colour of its category, in the shade of its 'shade' value. */
    function setShadedSymbolStyles(symb) {
        const settings = layer.categoryShading_
        const categoryData = getCategoryData(layer)
        const shadeData = getShadeData(layer)
        const classify = function (node) {
            const id = select(node.parentNode).datum()?.properties?.id
            const category = categoryData?.get(id)?.value
            const color = settings.colors?.[category]
            const shade = shadeClass(shadeData?.get(id)?.value, settings.thresholds)
            return color === undefined || shade === undefined ? {} : { category, shade, fill: shadeColor(settings, color, shade) }
        }
        const fill = function () {
            return classify(this).fill || layer.noDataFillStyle_ || 'gray'
        }
        symb.attr('fill-opacity', layer.psFillOpacity_)
            .attr('stroke-opacity', layer.psStrokeOpacity_)
            .attr('stroke', layer.psStroke_)
            .attr('stroke-width', layer.psStrokeWidth_)
            .attr('data-category', function () {
                return classify(this).category ?? null
            })
            .attr('data-shade', function () {
                return classify(this).shade ?? null
            })
            .style('fill', fill)
            .attr('fill___', fill)
    }

    /**
     * @description Updates the draw order of the symbols according to their data values
     * @param {*} map map instance
     */
    layer.updateSymbolsDrawOrder = function (map) {
        const target = this || layer
        // Draw-order must use the layer's size dataset, not inset-local stat data.
        const sizeData = getSizeStatData(layer)

        // target.centroidsFeatures_ is the authoritative, level-filtered set kept up-to-date
        // by renderCentroidsForLayer / refreshCentroidsForLayer for BOTH facade and real
        // layers.  map.Geometries.centroidsFeatures is only updated for the facade path
        // (layer === map), so using it here caused level switches to use stale NUTS-N-1
        // features and produce an empty sorted set → no circles.
        let centroidFeatures = target.centroidsFeatures_
        if (!centroidFeatures?.length) {
            // Fallback: read from DOM on very first render before centroidsFeatures_ is set
            centroidFeatures = map
                .svg()
                .selectAll('g.em-centroid')
                .data()
                .filter((d) => d?.properties?.centroid)
            target.centroidsFeatures_ = centroidFeatures
        }
        // Keep the legacy property in sync for any external readers
        map.Geometries.centroidsFeatures = centroidFeatures

        // Sort features by descending value (largest first so small ones are on top).
        // Keep every anchor, even ones with no resolvable value here - dropping them
        // entirely (rather than sorting them last) used to wipe out every symbol for a
        // layer/inset whose own centroid ids (e.g. an inset's NUTS2/3-level anchors like
        // 'ES70', 'FRY1') don't literally match a coarser dataset (e.g. country-level
        // 'ES', 'FR'). appendCirclesToMap() already renders r=0 (invisible) for any
        // anchor without a real value, so keeping them here is harmless and only affects
        // z-order, not which regions end up with a visible circle.
        const valueOf = (f) => {
            const v = sizeData.get?.(f.properties.id)?.value
            return v != null && v !== ':' && !isNaN(+v) ? Math.abs(+v) : -Infinity
        }
        // arrows whose widths stand for data cover most when wide: the widest go underneath
        const widthStat = layer.psShape_ === 'arrow' && arrowSettingsOf(layer).widthStat
        const widthData = widthStat ? layer.statData(widthStat) : undefined
        const orderOf = widthData ? (f) => Number(widthData.get(f.properties.id)?.value) || 0 : valueOf
        const sorted = centroidFeatures.slice().sort((a, b) => orderOf(b) - orderOf(a))

        // Clear old symbol containers
        const centroidsGroup = getCentroidsGroup(target)
        centroidsGroup.selectAll('g.em-centroid').remove()

        // Re-select fresh, then recreate sorted symbol containers
        centroidsGroup
            .selectAll('g.em-centroid')
            .data(sorted, (d) => d.properties.id)
            .enter()
            .append('g')
            .attr('class', 'em-centroid')
            .attr('id', (d) => 'ps' + d.properties.id)
            .attr('transform', (d) => `translate(${d.properties.centroid[0].toFixed(3)},${d.properties.centroid[1].toFixed(3)})`)

        // Re-apply classification to the new containers. Pass the real (shared) layer, not
        // target: classifierColor_ is only ever defined on the owning layer - an inset is a
        // separate map instance with no classifier of its own - so passing target here made
        // applyClassificationToMap() think color classification wasn't configured for insets,
        // skipping it and leaving their centroids without a numeric [ecl] class.
        applyClassificationToMap(map, layer)

        // applyClassificationToMap() only tags g.em-centroid with [ecl] when a color
        // encoding is configured - for a size-only PS map it bails out early, leaving
        // symbols without an [ecl] attribute at all. The size legend's no-data swatch
        // hover (highlightPsRegions/highlightPsSymbols) relies on that attribute to find
        // and dim/restore symbols, so it silently did nothing. Fall back to tagging by
        // the SIZE stat's own resolvability whenever there's no color classifier.
        if (!layer.classifierColor_) {
            centroidsGroup.selectAll('g.em-centroid').attr('ecl', (d) => {
                const v = sizeData.get(d.properties.id)?.value
                return v == null || v === ':' ? 'nd' : 'has-data'
            })
        }
    }

    /**
     * @description adds proportional symbols to each regions in a map with mixed NUTS levels (IMAGE)
     * @param {*} map
     * @param {*} sizeData
     * @param {*} regions
     * @return {*}
     */
    function styleMixedNUTSRegions(map, sizeData, regions) {
        // toggle display of mixed NUTS levels
        regions.style('display', function (rg) {
            if (this.parentNode.classList.contains('em-cntrg')) return // Skip country regions
            const sv = sizeData.get(rg.properties.id)
            if (!sv || (!sv.value && sv !== 0 && sv.value !== 0 && sv.value !== '0')) {
                // no symbol for no data
                return 'none'
            } else if (map.geo_ == 'WORLD') {
                return 'block'
            }
        })

        // nuts border stroke (and on world maps its width): regions with data below level 0 get
        // their current stroke (inline, else computed) set inline, the others have it removed.
        // Read every value first, then write: reading a computed style right after an inline
        // style write forces a style recalculation, once per region when interleaved.
        const strokes = new Map()
        const strokeWidths = new Map()
        regions.each(function (rg) {
            const sv = sizeData.get(rg.properties.id)
            if (!sv || !sv.value) return
            const sel = select(this)
            if (sel.attr('lvl') === '0') return
            strokes.set(this, sel.style('stroke'))
            if (map.geo_ == 'WORLD') strokeWidths.set(this, sel.style('stroke-width'))
        })
        regions
            .style('stroke', function () {
                if (strokes.has(this)) return strokes.get(this) || '#777'
            })
            .style('stroke-width', function () {
                if (strokeWidths.has(this)) return strokeWidths.get(this) || '#777'
            })
    }

    //@override
    layer.updateStyle = function () {
        try {
            const map = layer.map
            // apply to main map
            applyStyleToMap(map)

            // apply style to insets
            if (map.insetTemplates_) {
                executeForAllInsets(map.insetTemplates_, map.svgId_, applyStyleToMap)
            }

            // dorling cartogram
            if (layer.dorling_) {
                // Dorling currently reads nodes from map.Geometries.centroidsFeatures.
                // In migrated single-layer maps, centroids are maintained on the active layer.
                if (layer.centroidsFeatures_?.length) {
                    map.Geometries.centroidsFeatures = layer.centroidsFeatures_
                }

                const sizeData = getSizeStatData(layer)
                const ringData = getCircleRingStatData(layer)
                runDorlingSimulation(
                    layer,
                    (d) => {
                        const datum = sizeData.get(d.properties.id)
                        const r = datum ? layer.classifierSize_(+datum.value) : 0
                        if (r > 0 && ringData && parseCircleRingValue(ringData.get(d.properties.id)?.value) !== undefined) {
                            return r + layer.psRingWidth_
                        }
                        return layer.psShape_ === 'square' ? (r / 2) * Math.SQRT2 : r
                    },
                    layer.dorlingSettings_.padding || 0
                )
            } else {
                stopDorlingSimulation(map)
            }

            return layer
        } catch (e) {
            console.error('Error in proportional symbols styling: ' + e.message)
            console.error(e)
        }
    }

    /** Colours and outlines the symbols already on the map again, where they are (see map.restyle()). */
    layer.restyleSymbols = function () {
        layer.updateClassification()
        const restyle = (map) => {
            if (!map.svg_) return
            // the symbol of each anchor: labels may follow it
            setSymbolStyles(map.svg().selectAll('g.em-centroid > :first-child'), getSizeStatData(layer))
        }
        restyle(layer.map)
        if (layer.map.insetTemplates_) executeForAllInsets(layer.map.insetTemplates_, layer.map.svgId_, restyle)
        return layer
    }

    //@override
    layer.getLegendConstructor = function () {
        return ProportionalSymbolLegend.legend
    }

    //@override
    layer.getRankedBarChartConstructor = function () {
        return RankedBarChart.rankedBarChart
    }

    return layer
}

//build a color legend object
export const getColorLegend = function (colorFun, colorArray) {
    colorFun = colorFun || interpolateOrRd
    if (colorArray) {
        // Build a piecewise Lab interpolator across the palette so any number of
        // classes maps cleanly onto the full color range, even when numberOfClasses
        // differs from colorArray.length.
        const interpolator = piecewise(interpolateLab, colorArray)
        return function (ecl, numberOfClasses) {
            if (numberOfClasses <= 1) return colorArray[0]
            return interpolator(ecl / (numberOfClasses - 1))
        }
    }
    return function (ecl, numberOfClasses) {
        return colorFun(ecl / (numberOfClasses - 1))
    }
}

export function getSizeStatData(layerOrMap) {
    const { layer, map } = getLayerAndMap(layerOrMap)
    if (layer.psNested_) return getNestedSizeData(layer)
    const encodedSizeData = layer.getEncodingStatData?.('size', undefined, 'size')
    const hasExplicitSizeSource = !!(layer.getEncodingStat?.('size') || map.stat_?.size || layer.stat_?.size)

    if (hasExplicitSizeSource) return encodedSizeData || map.statData('size')

    const legacySizeData = map.statData('size')
    if (legacySizeData?.getArray?.()?.length) return legacySizeData

    // Backward compatibility: old proportional-symbol maps often populated the
    // default stat dataset via map.statData().setData(...)
    return map.statData()
}

const getCategoryData = (layer) =>
    (layer.categoryStat_ && layer.map.statData(layer.categoryStat_)) || layer.getEncodingStatData?.('color', undefined, 'color') || layer.map.statData('color')

const getShadeData = (layer) => layer.getEncodingStatData?.('shade', undefined, 'shade') || layer.map.statData('shade')

/**
 * Specific function for tooltip text.
 *
 * @param {*} rg The region to show information on.
 * @param {*} layerOrMap The layer or map element
 */

const tooltipTextFunPs = function (region, layerOrMap) {
    const { layer, map } = getLayerAndMap(layerOrMap)
    if (map.tooltip_.omitRegions && map.tooltip_.omitRegions.includes(region.properties.id)) {
        return '' // Skip tooltip for omitted regions
    }

    const regionName = region.properties.na
    const regionId = region.properties.id

    const formatValue = (val, unit, noDataText) => {
        if (val === ':' || val === undefined || val === null || (typeof val === 'number' && Number.isNaN(val))) {
            return noDataText || 'Data not available'
        }
        return spaceAsThousandSeparator(val) + (unit ? ' ' + unit : '')
    }

    // nested circles: a row for each statistic, with the colour of its circle
    if (layer.psNested_) {
        const nested = layer.psNested_
        const rows = nested.stats
            .map((code, index) => {
                const data = layer.statData(code)
                const label = nested.labels?.[index] ?? data?.label_ ?? code
                const swatch = `<span class="em-venn-tooltip-swatch" aria-hidden="true" style="background-color:${nested.colors[index]}"></span>`
                return `<tr><td>${swatch}${label}</td><td>${formatValue(data?.get(regionId)?.value, data?.unitText?.() || '', map.noDataText_)}</td></tr>`
            })
            .join('')
        return `
    <div class="em-tooltip-bar">
      <b>${regionName}</b>${regionId ? ` (${regionId})` : ''}
    </div>
    <div class="em-tooltip-text">
      <table class="em-tooltip-table">
        <tbody>${rows}</tbody>
      </table>
    </div>
  `.trim()
    }

    // Stat 1
    const v1 = getSizeStatData(layer)
    const sv1 = v1.get(region.properties.id)
    const unit1 = v1.unitText?.() || ''
    const row1 = `<tr><td>${formatValue(sv1?.value, unit1, map.noDataText_)}</td></tr>`

    // Stat 2 (optional)
    let row2 = ''
    let v2 = null
    const encodedColorStat = layer.getEncodingStat?.('color')
    if (encodedColorStat) {
        const encodedColorData = layer.getEncodingStatData?.('color')
        if (encodedColorData?.getArray()?.length) v2 = encodedColorData
    } else {
        const legacyColorData = map.statData('color')
        if (legacyColorData?.getArray()?.length) v2 = legacyColorData
    }

    if (layer.categoryShading_) {
        const category = getCategoryData(layer)?.get(regionId)?.value
        const shade = getShadeData(layer)
        const label = layer.categoryShading_.labels?.[category] ?? category
        row2 = `<tr><td>${label ?? map.noDataText_ ?? 'Data not available'}</td></tr>
          <tr><td>${formatValue(shade?.get(regionId)?.value, shade?.unitText?.() || '', map.noDataText_)}</td></tr>`
    } else if (v2) {
        const sv2 = v2.get(region.properties.id)
        const unit2 = v2.unitText?.() || ''
        row2 = `<tr><td>${formatValue(sv2?.value, unit2, map.noDataText_)}</td></tr>`
    }

    const ringData = getCircleRingStatData(layer)
    const ringValue = ringData && parseCircleRingValue(ringData.get(regionId)?.value)
    const ringRow = ringData ? `<tr><td>${formatValue(ringValue, '%', map.noDataText_)}</td></tr>` : ''

    return `
    <div class="em-tooltip-bar">
      <b>${regionName}</b>${regionId ? ` (${regionId})` : ''}
    </div>
    <div class="em-tooltip-text">
      <table class="em-tooltip-table">
        <tbody>
          ${row1}
          ${row2}${ringRow}
        </tbody>
      </table>
    </div>
  `.trim()
}

registerLayerType('proportionalSymbol', 'overlay', decorateProportionalSymbolLayer)
registerLayerType('ps', 'overlay', decorateProportionalSymbolLayer)
registerLayerType('proportionalSymbols', 'overlay', decorateProportionalSymbolLayer)
