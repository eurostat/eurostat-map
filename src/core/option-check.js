// Spelling checks for options the library would otherwise ignore without a word.

/** Every option a legend() config accepts, whatever the map type. test/unit/core/option-check.test.mjs keeps it in step with src/types/legend. */
export const LEGEND_OPTIONS = [
    'addSubtitle',
    'addTitle',
    'alphaLegend',
    'annotationLineEndOffsets',
    'annotationLineLength',
    'annotationOffsets',
    'annotations',
    'appendCategoryLegend',
    'appendNoDataLegend',
    'applyPosition',
    'arrowHeight',
    'arrowPadding',
    'arrowWidth',
    'ascending',
    'axisArrows',
    'axisArrowsBidirectional',
    'axisExtremes',
    'axisTitleFontSize',
    'barHeight',
    'bottom',
    'bottomLeft',
    'bottomRight',
    'boxOpacity',
    'boxPadding',
    'breaks1',
    'breaks2',
    'build',
    'cellNb',
    'cellPadding',
    'centerAnnotationOffsets',
    'triangleTooltipFunction',
    'centerLabel',
    'color',
    'colorLegend',
    'colorTarget',
    'compareColors',
    'curveX',
    'curveY',
    'decimals',
    'extraItems',
    'extraTitle',
    'decorate',
    'divergingArrowLength',
    'divergingLineLength',
    'divergingLinePadding',
    'exampleData',
    'flowColorLegend',
    'flowWidthLegend',
    'gap',
    'getBaseX',
    'getBaseY',
    'getClassToFillStyle',
    'getColorClassifier',
    'getColorStats',
    'getHighlightFunction',
    'getLabelFormatter',
    'getNumberOfClasses',
    'getSizeStats',
    'getUnHighlightFunction',
    'gridBreaks',
    'gridSize',
    'height',
    'high',
    'highLabel',
    'highlightTolerance',
    'histogram',
    'itemGap',
    'items',
    'key',
    'label',
    'label1',
    'label2',
    'labelDecNb',
    'labelDy',
    'labelFontSize',
    'labelFormatter',
    'labelOffset',
    'labelOffsetX',
    'labelOffsets',
    'lineLength',
    'labelPosition',
    'labelRotation',
    'labelType',
    'labelX',
    'labelY',
    'labels',
    'labelsV1',
    'labelsV2',
    'layer',
    'left',
    'legendBackground',
    'legendLabel',
    'lgg',
    'lineOpacity',
    'lineStrokeWidth',
    'low',
    'lowLabel',
    'makeBackgroundBox',
    'map',
    'margin',
    'marginTop',
    'maxDepth',
    'maxMin',
    'maxMinLabels',
    'maxMinRegionLabels',
    'maxMinTickLength',
    'mergeArrays',
    'minorSubdivisions',
    'noData',
    'noDataLegend',
    'noDataPadding',
    'noDataShapeHeight',
    'noDataShapeWidth',
    'noDataText',
    'noDataYOffset',
    'nodeSizeLegend',
    'offsetX',
    'onlyApplyOpacityWhileZoomed',
    'order',
    'orientation',
    'pad',
    'padding',
    'pattern',
    'patternId',
    'divergenceValue',
    'pointOfDivergence',
    'pointOfDivergenceLabel',
    'pointOfDivergenceLabelsAtExtremes',
    'pointOfDivergenceLabelsStacked',
    'pointOfDivergencePadding',
    'position',
    'radius',
    'regionColorLegend',
    'right',
    'ringLabel',
    'showAllSeries',
    'signKey',
    'positiveText',
    'negativeText',
    'followZoom',
    'shaftWidth',
    'angleTitle',
    'dialFill',
    'angleEndLabels',
    'angleSideLabels',
    'angleLabelFormatter',
    'widthTitle',
    'widthValues',
    'widthLabelFormatter',
    'rotation',
    'rowClass',
    'scaleLegend',
    'segments',
    'sepLineLength',
    'sepLineStroke',
    'sepLineStrokeWidth',
    'setBoxDimension',
    'shapeFill',
    'shapeHeight',
    'shapeOffsets',
    'shapePadding',
    'shapeStroke',
    'shapeStrokeWidth',
    'shapeWidth',
    'show',
    'showAxisExtremes',
    'showCenter',
    'showCounts',
    'showData',
    'showDivergingLine',
    'showExampleChart',
    'showLines',
    'showMaxRegion',
    'showPercentages',
    'showXAxis',
    'sizeLegend',
    'squareSize',
    'startY',
    'strokeOpacity',
    'subtitle',
    'svg',
    'svgId',
    'swatchHeight',
    'swatchWidth',
    'text',
    'tickCount',
    'tickFormat',
    'tickLabels',
    'tickLength',
    'tickValues',
    'ticks',
    'timeLegend',
    'title',
    'titleFontSize',
    'titlePadding',
    'top',
    'topLeft',
    'topRight',
    'type',
    'update',
    'updateBackgroundBoxOpacity',
    'updateConfig',
    'updateContainer',
    'values',
    'valuesV1',
    'valuesV2',
    'vennRadius',
    'width',
    'widthLegend',
    'x',
    'xAxisLabelsOffset',
    'xAxisRotation',
    'xAxisTickStep',
    'xAxisTitleOffset',
    'y',
    'yAxisLabelsOffset',
    'yAxisTitleOffset',
]

/** The options of an encoding(channel, config). A unit test keeps it in step with types/core/encoding/EncodingConfig.d.ts. */
export const ENCODING_OPTIONS = [
    'stat', 'stats', 'by', 'type', 'scale', 'range', 'values', 'labels', 'categories', 'shade', 'overrides', 'max', 'sweep',
    'color', 'min', 'headRatio', 'headElongation', 'fill', 'colors', 'categoryCodes', 'classes', 'thresholds', 'scheme', 'unitText',
]

/** The options of every *Settings object. A unit test keeps them in step with src/types. */
export const SETTINGS_OPTIONS = Object.fromEntries(
    Object.entries({
        barSettings: 'cornerRadius groupGap groupMaxHeight groupMaxValue groupMaxWidth groupMaxWidthValue groupMinHeight groupMinWidth groupWidth height maxWidth minWidth otherColor otherText showCategoryLabels strokeFill strokeWidth tooltipHeight tooltipWidth type',
        bundleSettings: 'alphaDecay chargeStrength distanceMax linkIterations linkStrength',
        coastalMarginSettings: 'color height opacity standardDeviation strokeWidth width x y',
        compositionSettings: 'agePyramidHeightFactor hoverOutline hoverRing maxSize minSize offsetAngle order otherColor otherText radarValueMode reverseOrder stripedCircleMinRadius stripedCircleProportion stripesOrientation strokeFill strokeWidth type',
        countryLabelSettings: 'countryLabelAvoidOverlap countryLabelFontSize countryLabelMinFontSize countryLabelPadding countryLabels',
        coxcombSettings: 'maxRadius minRadius offsets rings strokeFill strokeWidth',
        curvatureSettings: 'bumpY curvature gapX padX padY',
        dorlingSettings: 'animate iterations onProgress padding progressText strength worker workerD3URL',
        flowBundleSettings: 'alphaDecay chargeStrength distanceMax linkIterations linkStrength',
        flowCurvatureSettings: 'bumpY curvature gapX padX padY',
        flowSettings: 'arrowScale arrows bidirectional bidirectionalLayout bundleSettings color colorGradient curvatureSettings edgeBundling internal labelOffsets lineGeometry lineType maxWidth minWidth nodeLabelPosition nodeLabels nodeSizeBy nodeSizeScale nodeType nodes opacity opacityGradient order outlineColor outlineWidth outlines regionColors regionLabels stack topLocations topLocationsType widthDomain widthGradient widthGradientSettings',
        flowWidthGradientSettings: 'capEnd curvatureFollow minStartWidth samples startRatio',
        gridCartogramSettings: 'cellPadding chartOffset countryLabelAvoidOverlap countryLabelFontSize countryLabelMinFontSize countryLabelPadding countryLabelSettings countryLabels margins positions shape',
        mushroomSettings: 'codes colors maxSize minSize orientation sizeScaleFunction sizeScaleFunctionV1 sizeScaleFunctionV2',
        pieSettings: 'innerRadius',
        psArrowSettings: 'headElongation headLength headRatio headWidth negativeAngle positiveAngle width',
        psSettings: 'barWidth brightenFactor classToFillStyle classes classificationMethod codeLabels colorFun colors customSVG customShape fill fillOpacity hoverRing maxSize maxValue minSize minValue negativeFill nested offset positiveFill ringColor ringTrackColor ringWidth shape sizeScale spikeWidth stroke strokeOpacity strokeWidth thresholds',
        sparkSettings: 'areaColor lineChartFunction lineCircleRadius lineColor lineHeight lineOffsets lineOpacity lineStrokeWidth lineWidth tooltipChart type',
        stripeSettings: 'fixedWidth gradient orientation otherColor otherText width',
        ternarySettings: 'breaks chroma colors contrast hue lightness meanCentering neutralColor sextant sextantColors spread',
        vennSettings: 'belowColor colors thresholds',
        waffleSettings: 'cellPadding gridSize maxSize minSize otherColor otherText roundedCorners strokeFill strokeWidth tooltipSize',
        widthGradientSettings: 'capEnd curvatureFollow minStartWidth samples startRatio',
    }).map(([name, options]) => [name, options.split(' ')])
)

/** True when `a` becomes `b` by one insertion, deletion, substitution or swap of neighbouring letters. */
export const isOneEditAway = function (a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false
    let i = 0
    while (i < a.length && a[i] === b[i]) i++
    if (a.length === b.length) {
        const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
        return swapped || a.slice(i + 1) === b.slice(i + 1)
    }
    const [long, short] = a.length > b.length ? [a, b] : [b, a]
    return long.slice(i + 1) === short.slice(i)
}

/** The known option a name is most likely a misspelling of, or undefined. Short names are too alike to judge. */
export const suggestOption = function (name, known) {
    if (name.length < 5 || known.includes(name)) return undefined
    const lower = name.toLowerCase()
    return known.find((option) => option.toLowerCase() === lower) || known.find((option) => isOneEditAway(lower, option.toLowerCase()))
}

const warned = new Set()

/**
 * Warns once about each option of a config (and of its sub-objects, e.g. sizeLegend) that looks misspelt.
 * @param {object} config
 * @param {string[]} known
 * @param {string} context e.g. 'legend'
 */
export const warnMisspelledOptions = function (config, known = LEGEND_OPTIONS, context = 'legend') {
    if (!config || typeof config !== 'object') return
    Object.keys(config).forEach((key) => {
        const value = config[key]
        const suggestion = suggestOption(key, known)
        const path = context + '.' + key
        if (suggestion) {
            if (!warned.has(path)) console.warn(`[eurostat-map] Unknown option "${path}": did you mean "${suggestion}"?`)
            warned.add(path)
        } else if (/(Legend|Settings)$/.test(key) && Object.prototype.toString.call(value) === '[object Object]') {
            warnMisspelledOptions(value, SETTINGS_OPTIONS[key] || known, path)
        }
    })
}

/** Warns once about each misspelt option of a settings object, e.g. psSettings({ minSise }). */
export const warnMisspelledSettings = function (name, settings) {
    warnMisspelledOptions(settings, SETTINGS_OPTIONS[name], name)
}

/**
 * Warns once about each option of an encoding which nothing reads. The options are a closed set, so every unknown one is
 * reported, with the likely spelling when there is one.
 * @param {string} channel
 * @param {object} config
 */
export const warnUnknownEncodingOptions = function (channel, config) {
    if (!config || typeof config !== 'object') return
    Object.keys(config).forEach((key) => {
        if (ENCODING_OPTIONS.includes(key)) return
        const path = `encoding('${channel}').${key}`
        if (warned.has(path)) return
        warned.add(path)
        const suggestion = suggestOption(key, ENCODING_OPTIONS)
        console.warn(
            `[eurostat-map] Unknown option "${path}"` + (suggestion ? `: did you mean "${suggestion}"?` : `. Options: ${ENCODING_OPTIONS.join(', ')}.`)
        )
    })
}

/**
 * A width or height as a number of pixels: 800, '800' or '800px'. Anything else (e.g. '50%') gives undefined, with a
 * warning, so that the map takes its default size.
 * @param {*} value
 * @param {string} name 'width' or 'height'
 * @returns {number|undefined}
 */
export const parsePixelSize = function (value, name) {
    if (value === undefined || value === null) return undefined
    const text = typeof value === 'string' ? value.trim().replace(/px$/i, '') : value
    const size = text === '' ? NaN : Number(text)
    if (Number.isFinite(size) && size > 0) return size
    console.warn(`[eurostat-map] ${name}(${JSON.stringify(value)}) is not a size in pixels: the default ${name} is used.`)
    return undefined
}

/** @param {string} method @param {string[]} valid */
export const warnUnknownClassification = function (method, valid) {
    console.warn(`[eurostat-map] Unknown classification method "${method}": using "quantile". Valid methods: ${valid.join(', ')}.`)
}
