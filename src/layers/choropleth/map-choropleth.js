//map-choropleth.js
import { breakAtPivot, mergeClassBreaks, reportNonNumericValues } from '../../core/class-breaks.js'
import { warnUnknownClassification } from '../../core/option-check'
import { select } from 'd3-selection'
import { min, max } from 'd3-array'
import { scaleQuantile, scaleQuantize, scaleThreshold } from 'd3-scale'
import { interpolateYlGnBu } from 'd3-scale-chromatic'
import { piecewise, interpolateLab } from 'd3-interpolate'
import {
    EUROSTAT_SINGLE_HUES,
    EUROSTAT_DIVERGING_SCHEMES,
    isSingleHueName,
    isDivergingName,
    singleHuePalette,
    divergingInterpolator,
    divergingPalette,
    divergingClassColors,
} from '../../core/color-palettes'
import { colorStretch } from '../../core/color-stretch'
import { createStatMap, buildSingleLayerMap } from '../../core/stat-map'
import { registerLayerType } from '../../core/layer-registry'
import * as ChoroplethLegend from '../../legend/choropleth/legend-choropleth'
import * as RankedBarChart from '../../core/decoration/ranked-bar-chart'
import {
    applyNiceNumbers,
    checkIfDiverging,
    executeForAllInsets,
    getRegionsSelector,
    getTextColorForBackground,
    spaceAsThousandSeparator,
    flags,
    toCategoryEcl,
    fromCategoryEcl,
    categoryValueOf,
} from '../../core/utils'
import { jenks, ckmeans } from 'simple-statistics'
import { applyPatternFill } from '../../core/decoration/pattern-fill'
import { getMaxDomainPrecision } from '../../legend/legend-utils'

//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/layers/choropleth/ChoroplethConfig').ChoroplethConfig} ChoroplethConfig */
/** @typedef {import('../../types/layers/choropleth/ChoroplethMap').ChoroplethMap} ChoroplethMap */

/**
 * Returns a choropleth map.
 * @param {ChoroplethConfig} [config]
 * @returns {ChoroplethMap}
 */
export const map = function (config) {
    return buildSingleLayerMap('choropleth', config)
}

/**
 * Decorates a Layer object with choropleth-specific state and methods.
 * @param {object} layer
 * @param {object} config
 */
export const decorateChoroplethLayer = function (layer, config) {
    //the number of classes
    layer.numberOfClasses_ = 7
    //the classification method
    layer.classificationMethod_ = 'quantile' // or: ckmeans, jenks, equinter, threshold
    //the threshold, when the classification method is 'threshold'
    layer.thresholds_ = [0]
    layer._defaultThresholds = layer.thresholds_
    //colors to use for classes
    layer.colors_ = null
    //when computed automatically, ensure the threshold are nice rounded values
    layer.makeClassifNice_ = false
    //the color function [0,1] -> color
    const paletteA = ['#D4DAF0', '#C1C9EB', '#A8B4E6', '#93A2DC', '#7C90D6', '#677CD2', '#5169BE', '#3C57B0', '#2644A7', '#15246B']
    layer.colorFunction_ = (t) => piecewise(interpolateLab, paletteA)(Math.min(Math.max(0, t), 1)) // default
    //a function returning the color from the class i
    layer.classToFillStyle_ = undefined
    //the classifier: a function which return a class number from a stat value.
    layer.classifier_ = undefined
    /** Fill style for extra categorical values mixed into this choropleth's classification.
     * Ex.: { '-': '#cccccc' } to give regions whose raw value is the string '-' their own colour
     * instead of falling into a numeric class or being treated as plain "no data". */
    layer.categoryFillStyle_ = undefined
    /** Legend/tooltip text for each extra category. Ex.: { '-': 'No railway lines' } */
    layer.categoryText_ = undefined
    layer.categoryStat_ = undefined
    // set tooltip function
    layer.tooltip_ = layer.tooltip_ || {}
    layer.tooltip_.textFunction = choroplethTooltipFunction

    // continuous color schemes
    layer.colorSchemeType_ = 'discrete' // or 'continuous'
    layer.valueTransform_ = (x) => x // for distribution stretching in continuous mode
    layer.valueUntransform_ = (x) => x // the legends need to 'untransform' the value to show the original value
    layer.colorStretch_ = null // named stretching of a continuous scheme: 'linear', 'sqrt', 'cbrt' or 'log' (sets valueTransform/valueUntransform)
    layer.skipNormalization_ = false // whether to skip normalization step for continuous color schemes (e.g. for pre-normalized data like quantile)
    layer.pointOfDivergence_ = null // the point in the domain where the color diverges (e.g. 0 for a diverging color scheme)
    layer.divergingBreak_ = false // a class boundary at pointOfDivergence

    // Getter/setters for exposed attributes
    const paramNames = [
        'numberOfClasses_',
        'classificationMethod_',
        'thresholds_',
        'makeClassifNice_',
        'colorFunction_',
        'classToFillStyle_',
        'noDataFillStyle_',
        'categoryFillStyle_',
        'categoryText_',
        'categoryStat_',
        'classifier_',
        'colors_',
        'colorFunction_',
        'colorSchemeType_',
        'valueTransform_',
        'valueUntransform_',
        'colorStretch_',
        'pointOfDivergence_',
        'divergingBreak_',
        'skipNormalization_',
    ]
    paramNames.forEach(function (att) {
        layer[att.substring(0, att.length - 1)] = function (v) {
            if (!arguments.length) return layer[att]
            layer[att] = v
            return layer
        }
    })

    /**
     * colors(['#fff', ...]) sets explicit class colours. colors('teal') picks a Eurostat single-hue
     * palette (see EUROSTAT_SINGLE_HUES) and colors('cobalt-plum') a diverging one (two single hues
     * joined at a neutral, centred on pointOfDivergence(), which defaults to 0). Named palettes are
     * generated for the current number of classes, and also drive colorFunction() for continuous schemes.
     */
    layer.colors = function (v) {
        if (!arguments.length) return resolveNamedColors()
        layer.colorsName_ = typeof v === 'string' ? v : null
        layer.divergingScheme_ = false
        if (layer.colorsName_) {
            if (isDivergingName(layer.colorsName_)) {
                layer.divergingScheme_ = true
                layer.colorFunction_ = divergingInterpolator(layer.colorsName_)
            } else if (isSingleHueName(layer.colorsName_)) {
                const ramp = piecewise(interpolateLab, singleHuePalette(layer.colorsName_, 9))
                layer.colorFunction_ = (t) => ramp(Math.min(Math.max(0, t), 1))
            } else {
                throw new Error(
                    'Unknown colour palette: ' +
                        layer.colorsName_ +
                        '. Available: ' +
                        Object.keys(EUROSTAT_SINGLE_HUES).join(', ') +
                        ', or a diverging pair such as ' +
                        EUROSTAT_DIVERGING_SCHEMES.slice(0, 3).join(', ')
                )
            }
        }
        layer.colors_ = layer.colorsName_ ? null : v
        return layer
    }
    // the number of classes drawn: fewer than asked for when the data cannot fill them
    const classCount = () => layer._classCount ?? layer.numberOfClasses_
    // the colours of the classes. A list of colours is spread over fewer classes, keeping both its ends.
    function classColors() {
        const colors = resolveNamedColors()
        if (layer._classCount === undefined || layer.colorsName_ || !colors?.length) return colors
        const k = Math.max(1, layer._classCount)
        const at = (j) => (k === 1 ? Math.floor(colors.length / 2) : Math.round((j * (colors.length - 1)) / (k - 1)))
        return Array.from({ length: k }, (_, j) => colors[at(j)])
    }
    // regenerate a named palette for the current number of classes
    function resolveNamedColors() {
        const name = layer.colorsName_
        if (!name) return layer.colors_
        if (layer.colorSchemeType_ === 'continuous') return (layer.colors_ = null) // the colour function drives continuous schemes
        if (!layer.divergingScheme_) {
            // a single class takes the darker of two shades
            layer.colors_ = classCount() === 1 ? singleHuePalette(name, 2).slice(1) : singleHuePalette(name, classCount())
        } else {
            layer.colors_ = divergingColorsForClasses(name)
        }
        return layer.colors_
    }
    // class colours of a diverging scheme: the neutral sits at the point of divergence
    function divergingColorsForClasses(name) {
        const n = classCount()
        const classifier = layer.classifier_
        const extent = layer.dataExtent_
        // the caller's thresholds fix the classes whatever the data: maps which share them (small multiples, a map whose
        // data are updated) must give a class the same colour
        const fixed = layer.classificationMethod_ === 'threshold'
        if (!classifier || (!fixed && !extent) || typeof classifier.invertExtent !== 'function') return divergingPalette(name, n)

        const pivot = layer.pointOfDivergence_ ?? 0
        if (!fixed && pivot <= extent[0]) return divergingClassColors(name, 0, false, n) // every class is above it
        if (!fixed && pivot >= extent[1]) return divergingClassColors(name, n, false, 0) // every class is below it

        // upper limit of every class but the last
        const limits = Array.from({ length: n - 1 }, (_, i) => classifier.invertExtent(i)[1])
        const onLimit = limits.findIndex((l) => Math.abs(l - pivot) <= 1e-9 * Math.max(1, Math.abs(pivot)))
        if (onLimit >= 0) return divergingClassColors(name, onLimit + 1, false, n - onLimit - 1)
        const containing = classifier(pivot)
        return divergingClassColors(name, containing, true, n - 1 - containing)
    }

    //override attribute values with config values
    if (config) {
        paramNames.forEach(function (key) {
            let k = key.slice(0, -1) // remove trailing underscore
            if (config[k] != undefined) layer[k](config[k])
        })
    }

    //override of some special getters/setters
    layer.colorFunction = function (v) {
        if (!arguments.length) return layer.colorFunction_
        layer.colorFunction_ = v
        if (layer.filtersDefinitionFunction_) {
            // dot density style
            layer.classToFillStyle(getFillPatternLegend())
        } else {
            // update color function
            const newFunction = getColorFunction(layer.colorFunction_, resolveNamedColors(), layer.colorSchemeType_)
            layer.classToFillStyle(newFunction)
        }

        return layer
    }
    layer.threshold = function (v) {
        if (!arguments.length) return layer.thresholds_
        layer.thresholds_ = v
        layer.numberOfClasses(v.length + 1)
        return layer
    }
    layer.filtersDefinitionFunction = function (v) {
        if (!arguments.length) return layer.filtersDefinitionFunction_
        layer.filtersDefinitionFunction_ = v
        const map = layer.map
        if (map && map.svg()) layer.filtersDefinitionFunction_(map.svg(), layer.numberOfClasses_)
        return layer
    }

    //@override
    layer.updateClassification = function () {
        try {
            const map = layer.map
            // apply classification to all insets that are outside of the main map's SVG
            if (map.insetTemplates_) {
                executeForAllInsets(map.insetTemplates_, map.svgId_, applyClassificationToMap)
            }

            // apply to main map
            applyClassificationToMap(map)

            return layer
        } catch (e) {
            console.error('Error in updateClassification:', e.message)
            console.error(e)
        }
    }

    function applyClassificationToMap(map) {
        const generateRange = (nb) => [...Array(nb).keys()]
        const resolveFillData = () => {
            const rootMap = layer.map || map
            const preferred = layer.getEncodingStatData?.('fill', undefined, 'default') || map.statData()
            if (preferred?.getArray?.()?.length) return preferred

            // Backward compatibility: some legacy flows populate a single named
            // stat dataset (e.g. statData('value').setData(...)) without setting
            // encoding('fill', ...) or stat('default', ...).
            const allStats = rootMap?.statData_ || {}
            const populatedKeys = Object.keys(allStats).filter((k) => k !== 'default' && allStats[k]?.getArray?.()?.length)
            if (populatedKeys.length === 1) return allStats[populatedKeys[0]]

            return preferred
        }

        const fillData = resolveFillData()
        const dataArray = fillData.getArray()
        const dataArrayNumeric = (dataArray || []).map((v) => +v).filter((v) => Number.isFinite(v))
        layer.dataExtent_ = dataArrayNumeric.length ? [min(dataArrayNumeric), max(dataArrayNumeric)] : null // used to place a diverging scheme's neutral

        if (map === layer.map) reportNonNumericValues(layer.map, dataArray, layer.categoryFillStyle_)

        if (dataArray) {
            const setupClassifier = () => {
                const range = generateRange(layer.numberOfClasses_)
                layer._classCount = undefined
                layer._singleClassValue = undefined

                // nothing to classify: no classes, rather than a legend of NaN
                if (!dataArrayNumeric.length && layer.colorSchemeType_ !== 'continuous' && layer.classificationMethod_ !== 'threshold') {
                    layer.classifier(scaleThreshold().domain([]).range([0]))
                    layer._classCount = 0
                    return
                }

                if (layer.colorSchemeType_ === 'continuous') {
                    if (layer.colorStretch_) {
                        // stretch the distance from the point of divergence, or from the lowest value
                        const reference = checkIfDiverging(layer) ? (layer.pointOfDivergence_ ?? 0) : min(dataArrayNumeric)
                        const { transform, untransform } = colorStretch(layer.colorStretch_, reference)
                        layer.valueTransform_ = transform
                        layer.valueUntransform_ = untransform
                    }
                    const valueTransform = layer.valueTransform_ || ((d) => d)

                    if (layer.skipNormalization_) {
                        // Transform already outputs 0-1 (e.g. quantile, jenks)
                        // No domain normalisation needed
                        layer.domain_ = null
                    } else {
                        const transformedValues = dataArrayNumeric.map(valueTransform)
                        const minVal = min(transformedValues)
                        const maxVal = max(transformedValues)
                        const isDiverging = checkIfDiverging(layer)
                        const isFullScale = typeof layer.colorFunction_?.domain === 'function'

                        if (!isFullScale) {
                            if (isDiverging) {
                                const divergence = valueTransform(layer.pointOfDivergence_ ?? 0)
                                layer.domain_ = [minVal, divergence, maxVal]
                            } else {
                                layer.domain_ = [minVal, maxVal]
                            }
                        }
                    }

                    layer.classifier((val) => val) // identity
                }

                switch (layer.classificationMethod_) {
                    case 'quantile': {
                        layer.classifier(scaleQuantile().domain(dataArrayNumeric).range(range))
                        break
                    }
                    case 'equal-interval':
                    case 'equinter': {
                        layer.classifier(
                            scaleQuantize()
                                .domain([min(dataArrayNumeric), max(dataArrayNumeric)])
                                .range(range)
                        )
                        break
                    }
                    case 'threshold': {
                        layer.numberOfClasses(layer.thresholds_.length + 1)
                        layer.classifier(scaleThreshold().domain(layer.thresholds_).range(generateRange(layer.numberOfClasses_)))
                        break
                    }
                    case 'jenks': {
                        // jenks()/ckmeans() (simple-statistics) can't produce more classes than
                        // there are data points - jenks returns null outright when asked to
                        // (crashing the .slice() below), so clamp rather than pass the configured
                        // class count through unchecked. layer.numberOfClasses_ itself is left
                        // alone so the legend still shows its configured number of classes/colors;
                        // any classes beyond what the data supports simply end up unused.
                        const nClasses = Math.min(layer.numberOfClasses_, dataArrayNumeric.length) || 1
                        const jenksBreaks = jenks(dataArrayNumeric, nClasses) //data, lowerClassLimits, nClasses
                        const domain = jenksBreaks ? jenksBreaks.slice(1, -1) : []
                        layer.classifier(scaleThreshold().domain(domain).range(range))
                        break
                    }
                    case 'ckmeans': {
                        // Unlike jenks(), ckmeans() throws rather than returning null when asked
                        // for more classes than there are data points - guard the zero-data case
                        // explicitly rather than relying on the clamp below to avoid it.
                        const nClasses = Math.min(layer.numberOfClasses_, dataArrayNumeric.length)
                        const domain = nClasses > 0 ? ckmeans(dataArrayNumeric, nClasses).map((cluster) => cluster.pop()).slice(0, -1) : []
                        layer.classifier(scaleThreshold().domain(domain).range(range))
                        break
                    }
                    default: {
                        // a continuous scheme needs no method, and a classifier the caller set stays
                        if (layer.colorSchemeType_ === 'continuous') break
                        warnUnknownClassification(layer.classificationMethod_, ['quantile', 'equinter', 'equal-interval', 'threshold', 'jenks', 'ckmeans'])
                        if (!layer.classifier_) layer.classifier(scaleQuantile().domain(dataArrayNumeric).range(range))
                    }
                }

                // For quantile, keep exact quantile thresholds so class counts stay balanced.
                if (layer.makeClassifNice_) {
                    const rawThresholds = layer.classifier_.domain()
                    const niceThresholds = applyNiceNumbers(rawThresholds, dataArrayNumeric)
                    layer.classifier_.domain(niceThresholds)
                }

                // a boundary at the point of divergence, so that the values below and above it never share a class
                if (layer.divergingBreak_ && layer.colorSchemeType_ !== 'continuous' && layer.classificationMethod_ !== 'threshold') {
                    const current = layer.classifier_
                    const breaks = (current.quantiles || current.thresholds || current.domain).call(current)
                    const moved = breakAtPivot(breaks, dataArrayNumeric, layer.pointOfDivergence_ ?? 0)
                    if (moved) layer.classifier(scaleThreshold().domain(moved).range(generateRange(moved.length + 1)))
                }

                // ties, or fewer values than classes: leave out the classes no value could fall into
                const method = layer.classificationMethod_
                if (layer.colorSchemeType_ !== 'continuous' && ['quantile', 'equinter', 'equal-interval', 'jenks', 'ckmeans'].includes(method)) {
                    const current = layer.classifier_
                    const breaks = (current.quantiles || current.thresholds || current.domain).call(current)
                    const merged = mergeClassBreaks(dataArrayNumeric, breaks, method, layer.numberOfClasses_)
                    if (merged) {
                        layer._classCount = merged.length + 1
                        if (!merged.length) layer._singleClassValue = dataArrayNumeric[0]
                        layer.classifier(scaleThreshold().domain(merged).range(generateRange(layer._classCount)))
                        if (map === layer.map) {
                            console.warn(
                                `[eurostat-map] The data has too few distinct values for ${layer.numberOfClasses_} classes: ${layer._classCount} shown.`
                            )
                        }
                    }
                }
            }

            // add class attributes to region elements
            const classifyRegions = (regions) => {
                regions
                    .attr('ni', null) // reset
                    .attr('ecl', null)

                regions.each(function (rg) {
                    const sel = select(this)

                    const regionData = fillData.get(rg.properties.id)

                    // a category named by its own statistic (categoryStat) wins over the number
                    if (layer.categoryStat_ && layer.categoryFillStyle_) {
                        const own = categoryValueOf(layer, (name) => layer.map.statData(name), fillData, rg.properties.id)
                        if (own !== undefined && Object.prototype.hasOwnProperty.call(layer.categoryFillStyle_, own)) {
                            sel.attr('ecl', toCategoryEcl(own))
                            return
                        }
                    }

                    //no input
                    if (!regionData) {
                        sel.attr('ni', 1)
                        return
                    }

                    const value = regionData.value

                    // extra categorical value (e.g. "no railway lines") mixed into this
                    // otherwise numeric/discrete classification - takes priority over
                    // both numeric classification and the generic no-data handling below
                    if (layer.categoryFillStyle_ && Object.prototype.hasOwnProperty.call(layer.categoryFillStyle_, value)) {
                        sel.attr('ecl', toCategoryEcl(value))
                        return
                    }

                    // no data
                    if (value === ':' || value == null || value === '' || !Number.isFinite(Number(value))) {
                        sel.attr('ecl', 'nd')
                        return
                    }

                    //continuous (raw value as attribute for color function)
                    if (layer.colorSchemeType_ === 'continuous') {
                        sel.attr('ecl', value)
                        return
                    }

                    // classification into discrete classes
                    sel.attr('ecl', +layer.classifier_(value))
                })
            }

            // Initialize classifier and apply classification
            setupClassifier()

            if (map.svg_) {
                const selector = getRegionsSelector(map)
                classifyRegions(map.svg().selectAll(selector))

                if (map.nutsLevel_ === 'mixed') {
                    const nuts0Regions = map.svg().selectAll('path.em-nutsrg0')
                    classifyRegions(nuts0Regions)
                }
            }
        }
    }

    //@override
    layer.updateStyle = function () {
        try {
            const map = layer.map
            // apply style to insets
            if (map.insetTemplates_) {
                executeForAllInsets(map.insetTemplates_, map.svgId_, applyStyleToMap)
            }

            // apply to main map
            applyStyleToMap(map)

            return layer
        } catch (e) {
            console.error('Error in updateStyle:', e.message)
            console.error(e)
        }
    }

    function applyStyleToMap(map) {
        // Define function to get a class' color
        if (layer.filtersDefinitionFunction_) {
            // Dot density style
            layer.classToFillStyle(getFillPatternLegend())
        } else {
            // Color legend style
            const fill = getColorFunction(layer.colorFunction_, classColors())
            // a single class of a colour function takes its darker half
            layer.classToFillStyle(layer._classCount === 1 && !layer.colors_ ? () => fill(1, 2) : fill)
        }

        // Apply color and events to regions if SVG exists
        if (map.svg_) {
            const selector = getRegionsSelector(map)
            const regions = map.svg().selectAll(selector)

            const finalizeRegionStyling = () => {
                // Store the original color for each region
                regions.each(function () {
                    const sel = select(this)
                    sel.attr('fill___', sel.style('fill'))
                })
                // Set up mouse events
                addMouseEventsToRegions(map, regions)

                // update font color for grid cartograms (contrast)
                if (layer.map.gridCartogram_) {
                    map.svg()
                        .selectAll('.em-grid-text')
                        .each(function () {
                            const cellColor = select(this.parentNode).style('fill')
                            select(this).attr('fill', getTextColorForBackground(cellColor))
                        })
                }
            }

            // Apply transition and set initial fill colors with data-driven logic
            regions.style('pointer-events', 'none') // disable interaction during transition

            if ((map.transitionDuration?.() || 0) <= 0) {
                // Synchronous path avoids transition interruption races during rapid rebuilds.
                regions.style('fill', regionsFillFunction)
                regions.style('pointer-events', null)
                finalizeRegionStyling()
            } else {
                regions
                    .transition()
                    .duration(map.transitionDuration())
                    .style('fill', regionsFillFunction)
                    .end()
                    .then(() => {
                        // Re-enable interaction after the transition
                        regions.style('pointer-events', null)
                        finalizeRegionStyling()
                    })
                    .catch((err) => {
                        //console.error('Error applying transition to regions:', err)
                    })
            }
            // Apply additional settings for mixed NUTS level view
            if (map.nutsLevel_ === 'mixed') {
                styleMixedNUTS(map)
            }

            // Update labels for statistical values if required
            if (map.labels_) {
                if (map.labels_.values) map.updateValuesLabels(map)
            }

            //add hatching if needed
            if (map.patternFill_) {
                applyPatternFill(map, map.patternFill_)
            }
        }
    }

    //@override
    layer.getLegendConstructor = function () {
        return ChoroplethLegend.legend
    }

    //@override
    layer.getRankedBarChartConstructor = function () {
        return RankedBarChart.rankedBarChart
    }

    // when mixing different NUTS levels (e.g. showing NUTS 1 and NUTS 2 data simultaneously)
    const styleMixedNUTS = function (map) {
        map.svg()
            .selectAll(getRegionsSelector(map))
            .each(function () {
                if (this.parentNode.classList.contains('em-cntrg')) return // Skip country regions
                const sel = select(this)
                const ecl = sel.attr('ecl')
                const lvl = sel.attr('lvl')

                // Determine display visibility
                const isVisible = ecl || lvl === '0'

                // Apply styles efficiently
                sel.style('display', isVisible ? 'block' : 'none')

                if (ecl && lvl !== '0') {
                    const stroke = sel.style('stroke') || '#777'
                    const strokeWidth = sel.style('stroke-width') || 0.2
                    sel.style('stroke', stroke).style('stroke-width', strokeWidth)
                }
            })
    }

    const regionsFillFunction = function (rg) {
        const sel = select(this)
        const ecl = sel.attr('ecl') // may be a class index or a raw value
        const isNoInput = sel.attr('ni') === '1'
        const colorSchemeType = layer.colorSchemeType_ || 'discrete'

        if (!ecl && ecl !== '0') {
            return // input not added
        }

        // Data not available or region missing in input data
        if (ecl === 'nd' || isNoInput) {
            return layer.noDataFillStyle_ || 'gray'
        }

        // Extra categorical value mixed into this classification
        const categoryValue = fromCategoryEcl(ecl)
        if (categoryValue !== undefined) {
            return (layer.categoryFillStyle_ && layer.categoryFillStyle_[categoryValue]) || layer.noDataFillStyle_ || 'gray'
        }

        // Dot-density or pattern-fill mode
        if (layer.filtersDefinitionFunction_) {
            return layer.classToFillStyle_(ecl)
        }

        // Continuous color scheme
        if (colorSchemeType === 'continuous') {
            const rawValue = +ecl
            return getContinuousColor(rawValue, layer)
        }

        // Discrete color scheme
        if (layer.map.Geometries?.userGeometries) {
            return layer.classToFillStyle_(ecl, classCount() || 1)
        }

        if (layer.map.geo_ === 'WORLD') {
            const fillStyle = layer.classToFillStyle_(ecl, classCount() || 1)
            return fillStyle || layer.map.cntrgFillStyle_
        }

        // Default (NUTS case)
        return layer.classToFillStyle_(ecl, classCount() || 1)
    }

    const addMouseEventsToRegions = function (map, regions) {
        const tooltipHost = map._tooltip || layer.map?._tooltip
        const shouldOmit = (id) => map.tooltip_.omitRegions?.includes(id)
        regions
            .on('mouseover', function (e, rg) {
                if (shouldOmit(rg.properties.id)) return
                const sel = select(this)
                sel.style('fill', map.hoverColor_) // Apply highlight color
                if (tooltipHost) tooltipHost.mouseover(layer.tooltip_.textFunction(rg, layer))
                if (map.onRegionMouseOver_) map.onRegionMouseOver_(e, rg, this, map)
            })
            .on('mousemove', function (e, rg) {
                if (shouldOmit(rg.properties.id)) return
                if (tooltipHost) tooltipHost.mousemove(e)
                if (map.onRegionMouseMove_) map.onRegionMouseMove_(e, rg, this, map)
            })
            .on('mouseout', function (e, rg) {
                if (shouldOmit(rg.properties.id)) return
                const sel = select(this)
                sel.style('fill', sel.attr('fill___')) // Revert to original color
                if (tooltipHost) tooltipHost.mouseout()
                if (map.onRegionMouseOut_) map.onRegionMouseOut_(e, rg, this, map)
            })
    }

    // Manually highlight a region by ID (simulate mouseover)
    layer.highlightRegion = function (regionId) {
        const map = layer.map
        if (!map.svg_) return layer

        const selector = getRegionsSelector(map)
        const region = map
            .svg()
            .selectAll(selector)
            .filter((d) => d.properties.id === regionId)

        if (!region.empty()) {
            const rg = region.datum()
            const sel = region
            sel.style('fill', map.hoverColor_ || 'orange')

            if (map._tooltip) {
                const html = layer.tooltip_.textFunction(rg, layer)
                map._tooltip.mouseover(html)

                // Get region bounds (in SVG space)
                const bbox = region.node().getBBox()

                // Apply current zoom/pan transform
                const transform = map.__lastTransform || { x: 0, y: 0, k: 1 }
                const scaledX = (bbox.x + bbox.width / 2) * transform.k + transform.x
                const scaledY = (bbox.y + bbox.height / 2) * transform.k + transform.y

                // Convert to screen coords
                const mapRect = map.svg().node().getBoundingClientRect()
                const x = mapRect.left + scaledX
                const y = mapRect.top + scaledY

                map._tooltip.ensureTooltipOnScreen(x, y)
            }

            if (map.onRegionMouseOver_) {
                map.onRegionMouseOver_(null, rg, region.node(), map)
            }
        }
        return layer
    }

    // Manually clear the highlight (simulate mouseout)
    layer.clearHighlight = function () {
        const map = layer.map
        if (!map.svg_) return layer

        const selector = getRegionsSelector(map)
        map.svg()
            .selectAll(selector)
            .each(function () {
                const sel = select(this)
                const original = sel.attr('fill___')
                if (original) sel.style('fill', original)
            })

        if (map._tooltip) {
            map._tooltip.mouseout()
        }

        return layer
    }

    return layer
}

//build a color legend object
export const getColorFunction = function (colorFunction, colorArray, schemeType = 'discrete') {
    colorFunction = colorFunction || interpolateYlGnBu

    if (schemeType === 'continuous') {
        return function (value, domain = [0, 1]) {
            const t = (value - domain[0]) / (domain[1] - domain[0])
            // (0 / 0 where every value is the same: the middle colour)
            return colorFunction(Number.isNaN(t) ? 0.5 : Math.min(Math.max(t, 0), 1))
        }
    }

    if (colorArray) {
        return function (ecl, numberOfClasses) {
            return colorArray[ecl]
        }
    }

    return function (ecl, numberOfClasses) {
        return colorFunction(ecl / (numberOfClasses - 1))
    }
}

/**
 * Build a fill pattern legend object { nd:"white", 0:"url(#pattern_0)", 1:"url(#pattern_1)", ... }
 */
export const getFillPatternLegend = function () {
    return function (ecl) {
        return 'url(#pattern_' + ecl + ')'
    }
}

/**
 * Formats a tooltip value, preserving trailing zeros to a fixed decimal count instead of
 * spaceAsThousandSeparator's toLocaleString-based formatting (which silently drops them, e.g.
 * 7.0 -> "7" - toLocaleString has no way to distinguish "no decimals" from "decimals that
 * happen to be zero"). Precision is explicit tooltip_.decimals when set (a per-map/dataset
 * property no JS number can recover on its own); otherwise falls back to the max precision
 * seen across the stat's own values, reusing the legend's getMaxDomainPrecision - see
 * comments.md's tooltip decimal-truncation item for the reasoning.
 */
function formatTooltipValue(value, statData, tooltipConfig) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return spaceAsThousandSeparator(value)

    const decimals =
        typeof tooltipConfig?.decimals === 'number'
            ? tooltipConfig.decimals
            : getMaxDomainPrecision({ domain: () => [0, max((statData.getArray?.() || []).map((v) => +v).filter(Number.isFinite)) ?? value] })

    // toFixed()'s decimal part is kept as a literal string (spaceAsThousandSeparator/toLocaleString
    // would round-trip through Number and re-drop trailing zeros, e.g. Number("7.0") === 7).
    // Only the integer part goes through the normal thousand-separator formatting.
    const [integerPart, decimalPart] = value.toFixed(decimals).split('.')
    const formattedInteger = spaceAsThousandSeparator(Number(integerPart))
    return decimalPart ? `${formattedInteger}.${decimalPart}` : formattedInteger
}

const choroplethTooltipFunction = function (region, layer) {
    if (layer.map.tooltip_.omitRegions && layer.map.tooltip_.omitRegions.includes(region.properties.id)) {
        return '' // Skip tooltip for omitted regions
    }
    const buf = []

    // Header with region name and ID
    const regionName = region.properties.na || region.properties.name
    const regionId = region.properties.id
    buf.push(`
        <div class="em-tooltip-bar">
            <b>${regionName}</b>${regionId ? ` (${regionId})` : ''}
        </div>
    `)

    // Retrieve region's data value and unit
    const statData = layer.getEncodingStatData?.('fill', undefined, 'default') || layer.map.statData()
    const sv = statData.get(regionId)
    const unit = statData.unitText() || ''

    // Extra categorical value case (e.g. "no railway lines")
    const category = categoryValueOf(layer, (name) => layer.map.statData(name), statData, regionId)
    if (category !== undefined && layer.categoryFillStyle_ && Object.prototype.hasOwnProperty.call(layer.categoryFillStyle_, category)) {
        const categoryLabel = (layer.categoryText_ && layer.categoryText_[category]) || category
        buf.push(`
            <div class="em-tooltip-text no-data">
                <table class="em-tooltip-table">
                    <tbody>
                        <tr><td>${categoryLabel}</td></tr>
                    </tbody>
                </table>
            </div>
        `)
        return buf.join('')
    }

    // No data case
    if (!sv || (sv.value !== 0 && !sv.value) || sv.value === ':') {
        buf.push(`
            <div class="em-tooltip-text no-data">
                <table class="em-tooltip-table">
                    <tbody>
                        <tr><td>${layer.map.noDataText_}</td></tr>
                    </tbody>
                </table>
            </div>
        `)
        return buf.join('')
    }

    // Data display
    // unit is used verbatim, right after the value with no separator inserted - callers control
    // spacing entirely through unitText itself (e.g. unitText: ' years' for "17.4 years",
    // unitText: '%' for "17.4%"), rather than the library guessing when a space belongs.
    const formattedValue = formatTooltipValue(sv.value, statData, layer.map.tooltip_)
    buf.push(`
        <div class="em-tooltip-text">
            <table class="em-tooltip-table">
                <tbody>
                    <tr><td>${formattedValue}${unit}</td></tr>
                </tbody>
            </table>
        </div>
    `)

    // Optional status flag
    const statusFlag = sv.status
    if (statusFlag && layer.map.tooltip_.showFlags) {
        const flagText = layer.map.tooltip_.showFlags === 'short' ? statusFlag : flags[statusFlag] || statusFlag
        buf.push(` <span class="status-flag">${flagText}</span>`)
    }

    return buf.join('')
}

function getContinuousColor(value, layer) {
    const colorFn = layer.colorFunction_
    const transform = layer.valueTransform_ || ((d) => d)
    const transformed = transform(value)
    if (isNaN(transformed)) return layer.noDataFillStyle_ || 'gray'

    // skipNormalization: transform already returns 0-1
    if (layer.skipNormalization_) {
        return colorFn(Math.min(Math.max(transformed, 0), 1))
    }

    const domain = layer.domain_ || [0, 1]
    const isD3Scale = typeof colorFn?.domain === 'function'
    if (isD3Scale) return colorFn(transformed)

    let t
    if (domain.length === 3) {
        const [d0, , d2] = domain
        const divT = transform(layer.pointOfDivergence_ ?? 0)
        t = transformed < divT ? (0.5 * (transformed - d0)) / (divT - d0) : 0.5 + (0.5 * (transformed - divT)) / (d2 - divT)
    } else {
        const [d0, d1] = domain
        t = (transformed - d0) / (d1 - d0)
    }

    // (0 / 0 where every value is the same: the middle colour)
    return colorFn(Number.isNaN(t) ? 0.5 : Math.min(Math.max(t, 0), 1))
}

registerLayerType('choropleth', 'base', decorateChoroplethLayer)
registerLayerType('ch', 'base', decorateChoroplethLayer)
