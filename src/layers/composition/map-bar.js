import { warnMisspelledSettings } from '../../core/option-check.js'
import { scaleSqrt, scaleLinear } from 'd3-scale'
import { select } from 'd3-selection'
import { buildSingleLayerMap } from '../../core/stat-map'
import { registerLayerType } from '../../core/layer-registry'
import { applyPatternFill } from '../../core/decoration/pattern-fill'
import * as BarChartLegend from '../../legend/composition/legend-bar-chart'
import { formatSizeLabel } from '../../legend/legend-utils'
import { executeForAllInsets, getRegionsSelector, spaceAsThousandSeparator, getTextColorForBackground } from '../../core/utils'
import { runDorlingSimulation, stopDorlingSimulation } from '../../core/dorling/dorling'
import { adjustGridCartogramTextLabels, getGridCartogramChartAnchor } from '../../core/cartograms'
import {
    buildGetterSetters,
    applyConfigValues,
    getComposition,
    getRegionTotal,
    applyClassificationToMap,
    ensureCategoryColors,
    addMouseEventsToRegions,
    addMouseEventsToGridCartogram,
    styleMixedNUTSRegions,
    hasExplicitNoDataForComposition,
    applyCompositionRegionDataFill,
    buildCompositionCategoryColorFn,
    buildStatCompositionMethod,
    buildTooltipBreakdownHTML,
} from './composition-map'
import { getCentroidsGroup } from '../../core/geo/centroids'
import { getMobileSymbolScale, getResponsiveSymbolSize } from '../../core/responsive'

//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/layers/composition/bar/BarMapConfig').BarMapConfig} BarMapConfig */
/** @typedef {import('../../types/layers/composition/bar/BarMap').BarMap} BarMap */

/**
 * Returns a proportional bar chart map.
 *
 * Supports two layout modes, controlled by `barType`:
 *
 * **'stacked'** (default) — horizontal proportional stacked bars.
 * Bar width scales with the region total; segments represent category shares
 * left-to-right. Good for comparing totals AND composition simultaneously.
 *
 * **'grouped'** — vertical grouped bars, one bar per category.
 * Bar height scales with the individual category value; bars sit side by side
 * centered on the region centroid. Good for comparing absolute category values
 * across regions without collapsing them into proportions.
 *
 * @param {BarMapConfig} [config]
 * @returns {BarMap}
 *
 * @example — stacked
 * eurostatmap.map('bar')
 *   .statBar({
 *     eurostatDatasetCode: 'tour_occ_nin2',
 *     filters: { unit: 'NR', time: '2022', nace_r2: 'I551-I553' },
 *     unitText: 'Nights',
 *     categoryParameter: 'c_resid',
 *     categoryCodes: ['FOR', 'DOM'],
 *     categoryLabels: ['Foreign', 'Domestic'],
 *     categoryColors: ['#7fc97f', '#beaed4'],
 *     totalCode: 'TOTAL',
 *   })
 *   .build()
 *
 * @example — grouped vertical
 * eurostatmap.map('bar')
 *   .barType('grouped')
 *   .statBar({ ... })
 *   .build()
 */
export const map = function (config) {
    return buildSingleLayerMap('bar', config)
}

export const decorateBarLayer = function (out, config) {

    // ── Config defaults ──────────────────────────────────────────────────────

    out.dorling_ = config?.dorling || false

    // Bar settings with defaults
    const defaultBarSettings = {
        type: 'grouped', // 'stacked' | 'grouped'
        minWidth: 10,
        maxWidth: 40,
        height: 8,
        groupWidth: undefined, // defaults to cell width ÷ number of categories at render time
        groupMinWidth: 2,
        groupMaxWidth: undefined,
        groupGap: 0,
        groupMinHeight: 2,
        groupMaxHeight: 40,
        groupMaxValue: undefined, // optional override for grouped mode max value - for sharing scales across maps
        strokeFill: 'white',
        strokeWidth: 0.3,
        cornerRadius: 1,
        otherColor: '#FFCC80',
        otherText: 'Other',
        tooltipWidth: 150,
        tooltipHeight: 10,
        showCategoryLabels: true, // show the category name (e.g. "Cities:") before each tooltip value
    }

    out.barSettings_ = { ...defaultBarSettings, ...(config?.barSettings || {}) }

    // ── Category data ─────────────────────────────────────────────────────────
    out.catColors_ = undefined
    out.catLabels_ = undefined
    out.showOnlyWhenComplete_ = false
    out.categoryFillStyle_ = undefined
    out.categoryText_ = undefined
    out.categoryStat_ = undefined

    // ── Internal ──────────────────────────────────────────────────────────────
    out.classifierSize_ = null
    out.classifierWidth_ = null
    out._groupedMaxCatValue = 1
    out._groupedMaxWidthValue = 1
    out.barTotalCode_ = undefined
    out.statCodes_ = undefined

    // ── Getters/setters ──────────────────────────────────────────────────────

    // Primary barSettings getter/setter
    out.barSettings = function (v) {
        warnMisspelledSettings('barSettings', v)
        if (!arguments.length) return out.barSettings_
        out.barSettings_ = { ...out.barSettings_, ...v }
        return out
    }

    const legacyBarConfigToSettings = {
        barType: 'type',
        barMinWidth: 'minWidth',
        barMaxWidth: 'maxWidth',
        barHeight: 'height',
        barGroupWidth: 'groupWidth',
        barGroupMinWidth: 'groupMinWidth',
        barGroupMaxWidth: 'groupMaxWidth',
        barGroupGap: 'groupGap',
        barGroupMinHeight: 'groupMinHeight',
        barGroupMaxHeight: 'groupMaxHeight',
        barGroupMaxValue: 'groupMaxValue',
        barStrokeFill: 'strokeFill',
        barStrokeWidth: 'strokeWidth',
        barCornerRadius: 'cornerRadius',
        barOtherColor: 'otherColor',
        barOtherText: 'otherText',
        barTooltipWidth: 'tooltipWidth',
        barTooltipHeight: 'tooltipHeight',
    }

    const legacyBarSettingsWrappers = {
        barType: 'type',
        barMinWidth: 'minWidth',
        barMaxWidth: 'maxWidth',
        barHeight: 'height',
        barGroupWidth: 'groupWidth',
        barGroupMinWidth: 'groupMinWidth',
        barGroupMaxWidth: 'groupMaxWidth',
        barGroupGap: 'groupGap',
        barGroupMinHeight: 'groupMinHeight',
        barGroupMaxHeight: 'groupMaxHeight',
        barGroupMaxValue: 'groupMaxValue',
        barStrokeFill: 'strokeFill',
        barStrokeWidth: 'strokeWidth',
        barCornerRadius: 'cornerRadius',
        barOtherColor: 'otherColor',
        barOtherText: 'otherText',
        barTooltipWidth: 'tooltipWidth',
        barTooltipHeight: 'tooltipHeight',
    }

    Object.entries(legacyBarSettingsWrappers).forEach(([legacyMethod, settingsKey]) => {
        out[legacyMethod] = function (v) {
            if (!arguments.length) return out.barSettings()[settingsKey]
            console.warn(`map.${legacyMethod}() is now DEPRECATED. Please use map.barSettings({ ${settingsKey} }) instead.`)
            out.barSettings({ [settingsKey]: v })
            return out
        }
    })

    if (config) {
        const legacySettingsPatch = {}
        Object.entries(legacyBarConfigToSettings).forEach(([legacyKey, settingsKey]) => {
            if (config[legacyKey] !== undefined) legacySettingsPatch[settingsKey] = config[legacyKey]
        })
        if (Object.keys(legacySettingsPatch).length) out.barSettings(legacySettingsPatch)
    }

    buildGetterSetters(out, [
        'catColors_',
        'catLabels_',
        'showOnlyWhenComplete_',
        'noDataFillStyle_',
        'dorling_',
        'barTotalCode_',
        'statCodes_',
        'categoryFillStyle_',
        'categoryText_',
        'categoryStat_',
    ])

    applyConfigValues(out, config, ['catColors', 'catLabels', 'showOnlyWhenComplete', 'noDataFillStyle', 'statCodes'])

    // ── Convenience wrappers ─────────────────────────────────────────────────

    const _getComposition = (id) => getComposition(id, out, 'barTotalCode_')
    const _getRegionTotal = (id) => getRegionTotal(id, out, 'barTotalCode_')
    const _getAnchors = (map) =>
        map.gridCartogram_ ? map.svg().selectAll('#em-grid-container .em-grid-cell') : getCentroidsGroup(map).selectAll('g.em-centroid')

    function _getPrimaryCategoricalStatName() {
        return (
            out.encoding('height')?.stat ||
            out.encoding('composition')?.stat ||
            (out.statMeta_?.height ? 'height' : undefined) ||
            (out.statMeta_?.composition ? 'composition' : undefined) ||
            Object.keys(out.statMeta_ || {})[0]
        )
    }

    function _getCategoryCodes() {
        const statName = _getPrimaryCategoricalStatName()
        return out.statMeta_?.[statName]?.categoryCodes || out.statCodes_
    }

    function _getCategoryColor(code) {
        const colorEncoding = out.encoding('color')
        if (colorEncoding?.values) {
            if (Array.isArray(colorEncoding.values)) {
                const codes = colorEncoding.categoryCodes || _getCategoryCodes() || []
                const index = codes.indexOf(code)
                if (index >= 0 && colorEncoding.values[index] != null) return colorEncoding.values[index]
            } else if (colorEncoding.values[code] != null) {
                return colorEncoding.values[code]
            }
        }
        return out.catColors_?.[code] || 'lightgray'
    }

    function _getCategoryLabel(code) {
        const colorEncoding = out.encoding('color')
        if (colorEncoding?.labels) {
            if (Array.isArray(colorEncoding.labels)) {
                const codes = colorEncoding.categoryCodes || _getCategoryCodes() || []
                const index = codes.indexOf(code)
                if (index >= 0 && colorEncoding.labels[index] != null) return colorEncoding.labels[index]
            } else if (colorEncoding.labels[code] != null) {
                return colorEncoding.labels[code]
            }
        }
        return out.catLabels_?.[code] || code
    }

    function _hasGroupedData(regionId) {
        const codes = _getCategoryCodes()
        return !!codes?.some((code) => _getHeightValue(regionId, code) > 0)
    }

    function _getGroupedPresenceValue(regionId) {
        return _hasGroupedData(regionId) ? 1 : undefined
    }

    // ── statBar config method ────────────────────────────────────────────────

    out.statBar = buildStatCompositionMethod(out, 'barTotalCode_')

    // ── Classification ───────────────────────────────────────────────────────

    //@override
    out.updateClassification = function () {
        const settings = getResponsiveBarSettings()
        if (out.barSettings_.type === 'grouped') {
            // Grouped mode: classifier maps individual category value → bar height.
            // The shared applyClassificationToMap works on region totals, which is
            // wrong here — we need the max per-category value across all regions.
            if (out.insetTemplates_) {
                executeForAllInsets(out.insetTemplates_, out.svgId_, computeGroupedClassifier)
            }
            computeGroupedClassifier()
            computeGroupedWidthClassifier()
        } else {
            // Stacked mode: classifier maps region total → total bar width (unchanged).
            if (out.insetTemplates_) {
                executeForAllInsets(out.insetTemplates_, out.svgId_, (map) =>
                    applyClassificationToMap(map, out, _getAnchors, 'barTotalCode_', settings.minWidth, settings.maxWidth)
                )
            }
            applyClassificationToMap(out, out, _getAnchors, 'barTotalCode_', settings.minWidth, settings.maxWidth)
        }
        return out
    }
    /**
     * Resolve the pixel width of each bar in grouped mode.
     * If groupWidth_ is explicitly set, use that.
     * Otherwise divide the container width (bbox) by the number of categories.
     * @param {number} n - number of categories
     * @param {DOMRect|null} bbox - bounding box of the container cell, or null
     */
    function _resolvedGroupWidth(n, bbox) {
        const settings = getResponsiveBarSettings()
        if (settings.groupWidth != null) return settings.groupWidth
        if (!bbox || !n) return 9 // safe fallback
        const gap = settings.groupGap
        // total available width = bbox.width; solve for bw: n*bw + (n-1)*gap = bbox.width
        return Math.max(1, (bbox.width - Math.max(0, n - 1) * gap) / n)
    }

    function _hasWidthChannel() {
        const widthStat = out.encoding('width')?.stat
        return !!widthStat || !!out.statMeta_?.width || !!out.statData('width')?.hasData?.()
    }

    // the statistic holding a category's height: the dataset with the categories, or, where each category is a
    // statistic of its own (encoding('composition', { stats })), the one of that name
    const _getHeightStat = (code) => _getPrimaryCategoricalStatName() ?? code

    function _getChannelStatKey(channel, code) {
        const fallbackStat = channel === 'height' ? _getHeightStat(code) : channel
        return out.getEncodingStatKey(channel, code, fallbackStat)
    }

    function _getHeightValue(regionId, code) {
        const value = out.getEncodingValue('height', regionId, code, _getHeightStat(code))
        return value != null && !isNaN(value) && value !== ':' ? +value : 0
    }

    function _getRawHeightValue(regionId, code) {
        return out.getEncodingValue('height', regionId, code, _getHeightStat(code))
    }

    function _getWidthValue(regionId, code) {
        const widthStat = out.getEncodingStat('width', 'width')
        const categoryCode = out.statMeta_?.[widthStat]?.statKeys ? code : undefined
        const value = out.getEncodingValue('width', regionId, categoryCode, 'width')
        return value != null && !isNaN(value) && value !== ':' ? +value : 0
    }

    function _getRawWidthValue(regionId, code) {
        const widthStat = out.getEncodingStat('width', 'width')
        const categoryCode = out.statMeta_?.[widthStat]?.statKeys ? code : undefined
        return out.getEncodingValue('width', regionId, categoryCode, 'width')
    }

    function _effectiveGroupMaxWidth(n, bbox) {
        const settings = getResponsiveBarSettings()
        if (settings.groupMaxWidth != null) return settings.groupMaxWidth
        if (!bbox || !n) return settings.groupWidth || 9
        const gap = settings.groupGap
        return Math.max(1, (bbox.width - Math.max(0, n - 1) * gap) / n)
    }

    function _resolvedVariableGroupWidth(rawValue, n, bbox) {
        if (!_hasWidthChannel()) return _resolvedGroupWidth(n, bbox)
        if (rawValue <= 0) return 0

        const settings = getResponsiveBarSettings()
        const widthRange = out.encoding('width')?.range
        const maxWidth = widthRange?.[1] ?? _effectiveGroupMaxWidth(n, bbox)
        const minWidth = Math.min(widthRange?.[0] ?? settings.groupMinWidth, maxWidth)
        const width = out.classifierWidth_ ? out.classifierWidth_(rawValue) : maxWidth
        return Math.min(maxWidth, Math.max(minWidth, width))
    }

    function _effectiveGroupMaxHeight(bbox) {
        const configuredMaxHeight = out.encoding('height')?.range?.[1] ?? getResponsiveBarSettings().groupMaxHeight
        if (!out.gridCartogram_ || !bbox) return configuredMaxHeight
        return Math.max(0, Math.min(configuredMaxHeight, bbox.height))
    }

    function _resolvedGroupHeight(rawValue, bbox) {
        if (rawValue <= 0) return 0

        const maxHeight = _effectiveGroupMaxHeight(bbox)
        if (maxHeight <= 0) return 0

        const minHeight = Math.min(out.encoding('height')?.range?.[0] ?? getResponsiveBarSettings().groupMinHeight, maxHeight)
        if (!out.gridCartogram_ || !bbox) {
            return Math.min(maxHeight, Math.max(minHeight, out.classifierSize_(rawValue)))
        }

        const height = scaleLinear()
            .domain([0, out._groupedMaxCatValue || 1])
            .range([0, maxHeight])
            .clamp(true)(rawValue)
        return Math.min(maxHeight, Math.max(minHeight, height))
    }

    function _isMissingTooltipValue(value) {
        return value === ':' || value === null || value === undefined || value === '' || Number.isNaN(+value)
    }

    function _formatTooltipValue(rawValue, unitText) {
        if (_isMissingTooltipValue(rawValue)) return 'n/a'
        const numericValue = +rawValue
        const formattedValue = Number.isInteger(numericValue) ? numericValue.toFixed(1) : rawValue
        const separator = unitText && unitText !== '%' ? ' ' : ''
        return `${formattedValue}${unitText ? `${separator}${unitText}` : ''}`
    }

    function _getGridCellShapeBBox(cellSelection) {
        const shapeEl = cellSelection.select('.em-grid-shape, .em-grid-rect, .em-grid-hexagon').node()
        return shapeEl?.getBBox() || cellSelection.node().getBBox()
    }

    /**
     * For grouped mode: find the maximum individual category value across all
     * regions and all categories, then build a scaleSqrt mapping that value to
     * barGroupMaxHeight. This ensures bars are comparable across regions.
     */
    function computeGroupedClassifier() {
        const codes = _getCategoryCodes()
        if (!codes) return

        let maxCatValue = out.barSettings_.groupMaxValue || 0

        _getAnchors(out).each(function (rg) {
            const id = rg.properties.id
            for (const code of codes) {
                const value = _getHeightValue(id, code)
                if (value) maxCatValue = Math.max(maxCatValue, value)
            }
        })

        // Check if there are custom size legend values that exceed the observed max
        const legendConfig = out.legend()
        if (legendConfig && legendConfig.sizeLegend && Array.isArray(legendConfig.sizeLegend.values)) {
            const maxLegendValue = Math.max(...legendConfig.sizeLegend.values)
            if (maxLegendValue > maxCatValue) {
                maxCatValue = maxLegendValue
            }
        }

        if (maxCatValue === 0) maxCatValue = 1 // guard against empty data

        out._groupedMaxCatValue = maxCatValue
        out.classifierSize_ = scaleLinear()
            .domain([0, maxCatValue])
            .range([0, out.encoding('height')?.range?.[1] ?? getResponsiveBarSettings().groupMaxHeight])
            .clamp(true)
    }

    function computeGroupedWidthClassifier() {
        out.classifierWidth_ = null
        const codes = _getCategoryCodes()
        if (!_hasWidthChannel() || !codes) return

        let maxWidthValue = out.barSettings_.groupMaxWidthValue || 0

        _getAnchors(out).each(function (rg) {
            const id = rg.properties.id
            const widthStat = out.getEncodingStat('width', 'width')
            if (out.statMeta_?.[widthStat]?.statKeys) {
                for (const code of codes) {
                    maxWidthValue = Math.max(maxWidthValue, _getWidthValue(id, code))
                }
            } else {
                maxWidthValue = Math.max(maxWidthValue, _getWidthValue(id))
            }
        })

        if (maxWidthValue === 0) maxWidthValue = 1

        const settings = getResponsiveBarSettings()
        const maxWidth = out.encoding('width')?.range?.[1] ?? settings.groupMaxWidth ?? settings.groupWidth ?? 9
        out._groupedMaxWidthValue = maxWidthValue
        out.classifierWidth_ = scaleLinear().domain([0, maxWidthValue]).range([0, maxWidth]).clamp(true)
    }

    // ── Styling ──────────────────────────────────────────────────────────────

    //@override
    out.updateStyle = function () {
        try {
            if (!out.classifierSize_) return

            ensureCategoryColors(out, 'barTotalCode_', out.barSettings_.otherColor, out.barSettings_.otherText)

            if (out.insetTemplates_) {
                executeForAllInsets(out.insetTemplates_, out.svgId_, applyStyleToMap)
            }
            applyStyleToMap(out)

            if (out.dorling_ && !out.gridCartogram_) {
                runDorlingSimulation(
                    out,
                    (d) => {
                        return _getDorlingRadius(d.properties.id)
                    },
                    out.dorlingSettings_.padding || 0
                )
            } else {
                stopDorlingSimulation(out)
            }

            return out
        } catch (e) {
            console.error('Error in bar chart styling: ' + e.message, e)
        }
    }

    /**
     * The "radius" used by the Dorling simulation to prevent chart overlap.
     * Stacked: half the total bar width.
     * Grouped: half the total group footprint width.
     */
    function _getDorlingRadius(regionId) {
        if (out.barSettings_.type === 'grouped') {
            const n = _getCategoryCodes()?.length || 1
            return _groupFootprintWidth(n, null, regionId) / 2
        }
        const total = _getRegionTotal(regionId) || 0
        return total ? out.classifierSize_(total) / 2 : 0
    }

    /** Total pixel width of a grouped bar cluster for n categories. */
    function _groupFootprintWidth(n, bbox = null, regionId = null) {
        const settings = getResponsiveBarSettings()
        const codes = _getCategoryCodes()
        if (_hasWidthChannel() && regionId && codes?.length) {
            const widths = codes.map((code) => _resolvedVariableGroupWidth(_getWidthValue(regionId, code), n, bbox))
            return widths.reduce((sum, width) => sum + width, 0) + Math.max(0, n - 1) * settings.groupGap
        }
        const bw = _resolvedGroupWidth(n, bbox)
        return n * bw + Math.max(0, n - 1) * settings.groupGap
    }

    function applyStyleToMap(map) {
        if (!out.svg_) return

        if (map.gridCartogram_) {
            applyStyleToGridCartogram(map)
        } else {
            let regionFeatures = []
            const s = getCentroidsGroup(map)
            if (!s) return

            // the charts of an earlier draw go first, or they would pile up under the new ones
            s.selectAll('g.em-centroid > g.em-bar').remove()

            s.selectAll('g.em-centroid')
                .append('g')
                .attr('class', 'em-bar')
                .attr('id', (rg) => {
                    regionFeatures.push(rg)
                    return 'bar_' + rg.properties.id
                })

            const selector = getRegionsSelector(map)
            const regions = map.svg().selectAll(selector)

            applyCompositionRegionDataFill(
                regions,
                out.barSettings_.type === 'grouped' ? _hasGroupedData : _getComposition,
                (regionId) => hasExplicitNoDataForComposition(map, out, regionId, 'barTotalCode_'),
                out.noDataFillStyle(),
                buildCompositionCategoryColorFn(map, out)
            )

            if (map.geo_ !== 'WORLD' && map.nutsLevel_ == 'mixed') {
                styleMixedNUTSRegions(map, regions, out.barSettings_.type === 'grouped' ? _hasGroupedData : _getComposition)
            }

            if (out.barSettings_.type === 'grouped') {
                addGroupedBarChartsToMap(map, regionFeatures)
            } else {
                addBarChartsToMap(map, regionFeatures)
            }

            addMouseEventsToRegions(regions, out)
        }

        if (out.patternFill_) {
            applyPatternFill(map, out.patternFill_)
        }
    }

    function applyStyleToGridCartogram(map) {
        const settings = getResponsiveBarSettings()
        const regionIds = []
        _getAnchors(map).attr('id', (rg) => {
            regionIds.push(rg.properties.id)
            return 'bar_' + rg.properties.id
        })

        if (out.barSettings_.type === 'grouped') {
            addGroupedBarChartsToGridCartogram(regionIds, map)
        } else {
            addBarChartsToGridCartogram(regionIds, map)
        }

        addMouseEventsToGridCartogram(
            out,
            '.barchart',
            out.barSettings_.type === 'grouped' ? _getGroupedPresenceValue : _getRegionTotal,
            (chart) => chart.style('stroke-width', settings.strokeWidth + 1).style('stroke', 'black'),
            (chart) => chart.style('stroke-width', settings.strokeWidth).style('stroke', settings.strokeFill)
        )
    }

    // ── Stacked bar rendering ────────────────────────────────────────────────

    /**
     * Convert composition proportions into positioned horizontal bar segments.
     * Returns [{x, width, code, color}] for SVG rect elements.
     *
     * The last segment fills any remaining width to avoid floating-point pixel gaps.
     */
    function buildBarSegments(comp, totalWidth) {
        const segments = []
        let x = 0
        const codes = Object.keys(comp)

        for (let i = 0; i < codes.length; i++) {
            const code = codes[i]
            const segWidth = i === codes.length - 1 ? totalWidth - x : Math.max(0, comp[code] * totalWidth)

            if (segWidth > 0) {
                segments.push({ x, width: segWidth, code, color: _getCategoryColor(code) })
                x += segWidth
            }
        }
        return segments
    }

    /**
     * Render a horizontal stacked bar into a container group.
     * Centered at (0, 0): x offset by -totalWidth/2, y offset by -barHeight/2.
     */
    function renderBar(container, comp, totalWidth, animated) {
        const settings = getResponsiveBarSettings()
        const segments = buildBarSegments(comp, totalWidth)
        const h = settings.height
        const r = settings.cornerRadius
        const halfW = totalWidth / 2
        const halfH = h / 2

        const rects = container
            .selectAll('rect')
            .data(segments)
            .join('rect')
            .attr('x', (d) => d.x - halfW)
            .attr('y', -halfH)
            .attr('width', (d) => d.width)
            .attr('height', h)
            .attr('rx', r)
            .attr('ry', r)
            .attr('fill', (d) => d.color)
            .attr('code', (d) => d.code)

        if (animated) {
            rects
                .attr('transform', 'scaleX(0)')
                .transition()
                .delay((d, i) => i * 80)
                .duration(out.transitionDuration_)
                .attr('transform', 'scaleX(1)')
        }

        return rects
    }

    function addBarChartsToMap(map, regionFeatures) {
        const settings = getResponsiveBarSettings()
        regionFeatures.forEach((region) => {
            const regionId = region.properties.id
            const comp = _getComposition(regionId)
            if (!comp) return

            const total = _getRegionTotal(regionId)
            const totalWidth = out.classifierSize_(total)

            const chartNode = map
                .svg()
                .select('#bar_' + regionId)
                .append('g')
                .attr('class', 'barchart')
                .attr('stroke', settings.strokeFill)
                .attr('stroke-width', settings.strokeWidth + 'px')

            renderBar(chartNode, comp, totalWidth, true)

            chartNode
                .on('mouseover', function (e, rg) {
                    if (out.tooltip_.omitRegions?.includes(rg.properties.id)) return
                    select(this)
                        .style('stroke-width', settings.strokeWidth + 1)
                        .style('stroke', 'black')
                    if (out.map._tooltip) out.map._tooltip.mouseover(out.tooltip_.textFunction(rg, out), e)
                })
                .on('mousemove', function (e, rg) {
                    if (out.tooltip_.omitRegions?.includes(rg.properties.id)) return
                    if (out.map._tooltip) out.map._tooltip.mousemove(e)
                })
                .on('mouseout', function (e, rg) {
                    if (out.tooltip_.omitRegions?.includes(rg.properties.id)) return
                    select(this).style('stroke-width', settings.strokeWidth).style('stroke', settings.strokeFill)
                    if (out.map._tooltip) out.map._tooltip.mouseout()
                })
        })
    }

    function addBarChartsToGridCartogram(regionIds, map) {
        const settings = getResponsiveBarSettings()
        regionIds.forEach((regionId) => {
            const node = out.svg().select('#bar_' + regionId)
            if (node.empty()) return
            node.selectAll('.em-bar-chart').remove() // also when the region has lost its data

            const comp = _getComposition(regionId)
            if (!comp) return

            const bbox = node.node().getBBox()
            const anchor = getGridCartogramChartAnchor(out, bbox)

            const total = _getRegionTotal(regionId)
            const totalWidth = out.classifierSize_(total)

            const g = node
                .append('g')
                .attr('id', 'barchart_' + regionId)
                .attr('class', 'em-bar-chart')
                .attr('transform', `translate(${anchor.x}, ${anchor.y})`)

            const chartNode = g
                .append('g')
                .attr('class', 'barchart')
                .attr('stroke', settings.strokeFill)
                .attr('stroke-width', settings.strokeWidth + 'px')

            renderBar(chartNode, comp, totalWidth, true)

            const shapeEl = node.select('.em-grid-shape, .em-grid-rect, .em-grid-hexagon').node()
            if (shapeEl?.nextSibling) node.node().insertBefore(g.node(), shapeEl.nextSibling)
        })

        adjustGridCartogramTextLabels({
            map,
            getAnchors: _getAnchors,
            getRadius: (regionId) => {
                const total = _getRegionTotal(regionId)
                return total ? out.classifierSize_(total) / 2 : 0
            },
        })
    }

    // ── Grouped vertical bar rendering ────────────────────────────────────────

    /**
     * Build grouped vertical bar segment data from raw category values.
     *
     * Unlike stacked mode (which uses proportions from getComposition),
     * grouped mode uses absolute values — height encodes magnitude, not share.
     *
     * Returns [{x, height, code, color, rawValue}] where x is the left edge of
     * each bar relative to the group center.
     *
     * @param {string} regionId
     * @returns {Array|null}
     */
    function buildGroupedSegments(regionId, bbox) {
        const settings = getResponsiveBarSettings()
        const codes = _getCategoryCodes()
        if (!codes?.length) return null

        const segments = []
        const n = codes.length
        const gap = settings.groupGap
        const widths = codes.map((code) => _resolvedVariableGroupWidth(_getWidthValue(regionId, code), n, bbox))
        const totalGroupWidth = widths.reduce((sum, width) => sum + width, 0) + Math.max(0, n - 1) * gap
        const startX = -totalGroupWidth / 2
        let x = startX

        for (let i = 0; i < n; i++) {
            const code = codes[i]
            const rawValue = _getHeightValue(regionId, code)
            const rawWidthValue = _getWidthValue(regionId, code)
            const barHeight = _resolvedGroupHeight(rawValue, bbox)
            const barWidth = widths[i]

            segments.push({
                x,
                width: barWidth,
                height: barHeight,
                code,
                color: _getCategoryColor(code),
                rawValue,
                rawWidthValue,
            })
            x += barWidth + gap
        }

        return segments.some((s) => s.rawValue > 0) ? segments : null
    }

    /**
     * Render a grouped vertical bar chart into a container group.
     * Bars are centered horizontally on (0,0) and grow upward from y=0 (baseline).
     *
     * @param {Object} container - d3 selection of container <g>
     * @param {Array}  segments  - output of buildGroupedSegments
     * @param {boolean} animated
     */
    function renderGroupedBars(container, segments, animated) {
        const r = getResponsiveBarSettings().cornerRadius

        const rects = container
            .selectAll('rect')
            .data(segments)
            .join('rect')
            .attr('x', (d) => d.x)
            .attr('width', (d) => d.width)
            .attr('rx', r)
            .attr('ry', r)
            .attr('fill', (d) => d.color)
            .attr('code', (d) => d.code)

        if (animated) {
            // Start at zero height at the baseline, grow upward
            rects
                .attr('y', 0)
                .attr('height', 0)
                .transition()
                .delay((d, i) => i * 80)
                .duration(out.transitionDuration_)
                .attr('y', (d) => -d.height)
                .attr('height', (d) => d.height)
        } else {
            rects.attr('y', (d) => -d.height).attr('height', (d) => d.height)
        }

        return rects
    }

    function addGroupedBarChartsToMap(map, regionFeatures) {
        const settings = getResponsiveBarSettings()
        regionFeatures.forEach((region) => {
            const regionId = region.properties.id
            const segments = buildGroupedSegments(regionId, null) // ← null: no bbox in centroid mode
            if (!segments) return

            const chartNode = map
                .svg()
                .select('#bar_' + regionId)
                .append('g')
                .attr('class', 'barchart')
                .attr('stroke', settings.strokeFill)
                .attr('stroke-width', settings.strokeWidth + 'px')

            renderGroupedBars(chartNode, segments, true)

            chartNode
                .on('mouseover', function (e, rg) {
                    if (out.tooltip_.omitRegions?.includes(rg.properties.id)) return
                    select(this)
                        .style('stroke-width', settings.strokeWidth + 1)
                        .style('stroke', 'black')
                    if (out.map._tooltip) out.map._tooltip.mouseover(out.tooltip_.textFunction(rg, out), e)
                })
                .on('mousemove', function (e, rg) {
                    if (out.tooltip_.omitRegions?.includes(rg.properties.id)) return
                    if (out.map._tooltip) out.map._tooltip.mousemove(e)
                })
                .on('mouseout', function (e, rg) {
                    if (out.tooltip_.omitRegions?.includes(rg.properties.id)) return
                    select(this).style('stroke-width', settings.strokeWidth).style('stroke', settings.strokeFill)
                    if (out.map._tooltip) out.map._tooltip.mouseout()
                })
        })
    }

    function addGroupedBarChartsToGridCartogram(regionIds, map) {
        const settings = getResponsiveBarSettings()
        regionIds.forEach((regionId) => {
            const node = out.svg().select('#bar_' + regionId)
            if (node.empty()) return
            node.selectAll('.em-bar-chart').remove() // also when the region has lost its data

            const bbox = _getGridCellShapeBBox(node)
            const segments = buildGroupedSegments(regionId, bbox) // ← pass it in
            if (!segments) return

            const anchor = getGridCartogramChartAnchor(out, bbox)

            const g = node
                .append('g')
                .attr('id', 'barchart_' + regionId)
                .attr('class', 'em-bar-chart')
                .attr('transform', `translate(${anchor.x}, ${anchor.y})`)

            const chartNode = g
                .append('g')
                .attr('class', 'barchart')
                .attr('stroke', settings.strokeFill)
                .attr('stroke-width', settings.strokeWidth + 'px')

            renderGroupedBars(chartNode, segments, true)

            const shapeEl = node.select('.em-grid-shape, .em-grid-rect, .em-grid-hexagon').node()
            if (shapeEl?.nextSibling) node.node().insertBefore(g.node(), shapeEl.nextSibling)
        })

        adjustGridCartogramTextLabels({
            map,
            getAnchors: _getAnchors,
            getRadius: (regionId) => {
                const codes = _getCategoryCodes()
                if (!codes?.length) return 0
                let maxH = 0
                const node = out.svg().select('#bar_' + regionId)
                const bbox = node.empty() ? null : _getGridCellShapeBBox(node)
                for (const code of codes) {
                    const rawValue = _getHeightValue(regionId, code)
                    const barHeight = _resolvedGroupHeight(rawValue, bbox)
                    maxH = Math.max(maxH, barHeight)
                }
                return maxH
            },
        })
    }

    // ── Tooltip ──────────────────────────────────────────────────────────────

    function getResponsiveBarSettings() {
        const scale = getMobileSymbolScale()
        if (scale === 1) return out.barSettings_

        return {
            ...out.barSettings_,
            minWidth: getResponsiveSymbolSize(out.barSettings_.minWidth, 4),
            maxWidth: getResponsiveSymbolSize(out.barSettings_.maxWidth, 6),
            height: getResponsiveSymbolSize(out.barSettings_.height, 2),
            groupWidth: out.barSettings_.groupWidth == null ? out.barSettings_.groupWidth : getResponsiveSymbolSize(out.barSettings_.groupWidth, 1),
            groupMinWidth: getResponsiveSymbolSize(out.barSettings_.groupMinWidth, 1),
            groupMaxWidth:
                out.barSettings_.groupMaxWidth == null ? out.barSettings_.groupMaxWidth : getResponsiveSymbolSize(out.barSettings_.groupMaxWidth, 2),
            groupGap: getResponsiveSymbolSize(out.barSettings_.groupGap, 0),
            groupMinHeight: getResponsiveSymbolSize(out.barSettings_.groupMinHeight, 1),
            groupMaxHeight: getResponsiveSymbolSize(out.barSettings_.groupMaxHeight, 6),
            strokeWidth: getResponsiveSymbolSize(out.barSettings_.strokeWidth, 0),
            cornerRadius: getResponsiveSymbolSize(out.barSettings_.cornerRadius, 0),
            tooltipWidth: getResponsiveSymbolSize(out.barSettings_.tooltipWidth, 60),
            tooltipHeight: getResponsiveSymbolSize(out.barSettings_.tooltipHeight, 4),
        }
    }

    out.tooltip_.textFunction = function (rg, map) {
        const settings = getResponsiveBarSettings()
        const regionName = rg.properties.na || rg.properties.name
        const regionId = rg.properties.id

        let html = `<div class="em-tooltip-bar">${regionName}${regionId ? ` (${regionId})` : ''}</div>`

        if (out.barSettings_.type === 'grouped') {
            return html + buildGroupedTooltipHTML(regionId)
        }

        const comp = _getComposition(regionId)
        if (!comp) {
            html += `<div class="em-tooltip-text">${out.noDataText()}</div>`
            return html
        }

        // Stacked: show proportional bar SVG + breakdown table
        const tw = settings.tooltipWidth
        const th = settings.tooltipHeight
        const segments = buildBarSegments(comp, tw)
        const r = settings.cornerRadius

        let rects = ''
        for (const seg of segments) {
            rects += `<rect x="${seg.x}" y="0" width="${seg.width}" height="${th}"
                      rx="${r}" ry="${r}" fill="${seg.color}"
                      stroke="white" stroke-width="0.5"/>`
        }

        html += `
        <div class="em-tooltip-barchart-container">
            <svg width="${tw}" height="${th}" viewBox="0 0 ${tw} ${th}" style="display:block;">
                ${rects}
            </svg>
        </div>`

        html += buildTooltipBreakdownHTML(regionId, out, _getRegionTotal, spaceAsThousandSeparator)
        return html
    }

    function buildGroupedTooltipHTML(regionId) {
        const codes = _getCategoryCodes()
        if (!codes?.length) return `<div class="em-tooltip-text">${out.noDataText()}</div>`
        const rawValues = codes.map((code) => _getRawHeightValue(regionId, code))
        const hasAnyData = rawValues.some((value) => !_isMissingTooltipValue(value))
        if (!hasAnyData) return `<div class="em-tooltip-text">${out.noDataText()}</div>`

        const globalMaxValue = Math.max(1, out._groupedMaxCatValue || 0)
        const chartWidth = getResponsiveBarSettings().tooltipWidth
        const noDataColor = out.noDataFillStyle?.() || '#d9d9d9'

        const showCategoryLabels = out.barSettings_.showCategoryLabels !== false

        let html = '<div class="em-tooltip-breakdown em-tooltip-bar-grouped-breakdown">'
        codes.forEach((code) => {
            const rawValue = _getRawHeightValue(regionId, code)
            const isMissing = _isMissingTooltipValue(rawValue)
            const numericValue = isMissing ? null : +rawValue
            const unitText = out.getEncodingUnitText('height', code, _getHeightStat(code))
            const valueText = _formatTooltipValue(rawValue, unitText)
            const labelPrefix = showCategoryLabels ? `${_getCategoryLabel(code)}: ` : ''
            if (isMissing) {
                html += `
                    <div class="em-tooltip-bar-grouped-row em-tooltip-bar-grouped-row-missing">
                        ${showCategoryLabels ? `<span class="em-tooltip-bar-grouped-missing-label">${_getCategoryLabel(code)}:</span>` : ''}
                        <span class="em-tooltip-bar-grouped-missing-value">${out.noDataText()}</span>
                    </div>
                `
                return
            }

            const color = _getCategoryColor(code)
            const textColor = getTextColorForBackground(color)
            const reservedValueWidth = Math.max(28, Math.ceil((labelPrefix.length + valueText.length) * 6.5))
            const barWidth = Math.max(1, Math.round((Math.max(0, numericValue) / globalMaxValue) * chartWidth))
            const canShowValueInside = barWidth >= reservedValueWidth + 28

            html += `
                <div class="em-tooltip-bar-grouped-row">
                    <div class="em-tooltip-bar-grouped-row-inner">
                        <div class="em-tooltip-bar-grouped-badge" style="width:${barWidth}px;background:${color};">
                            ${
                                canShowValueInside
                                    ? `<span class="em-tooltip-bar-grouped-value em-tooltip-bar-grouped-value-inside" style="color:${textColor};">${labelPrefix}${valueText}</span>`
                                    : ''
                            }
                        </div>
                        ${canShowValueInside ? '' : `<span class="em-tooltip-bar-grouped-value em-tooltip-bar-grouped-value-outside">${labelPrefix}${valueText}</span>`}
                    </div>
                </div>
            `
        })
        html += '</div>'
        html += buildGroupedTooltipWidthValues(regionId, codes)
        return html
    }

    function buildGroupedTooltipWidthValues(regionId, codes) {
        if (!_hasWidthChannel()) return ''

        const widthStat = out.getEncodingStat('width', 'width')
        const widthHasCategoryKeys = !!(widthStat && out.statMeta_?.[widthStat]?.statKeys)
        const widthSectionTitle = widthStat || 'Width'

        let html = '<div class="em-tooltip-breakdown em-tooltip-bar-grouped-width-values">'
        html += `<div class="em-tooltip-bar-grouped-width-title">${widthSectionTitle}</div>`

        if (widthHasCategoryKeys) {
            codes.forEach((code) => {
                const rawWidthValue = _getRawWidthValue(regionId, code)
                const label = _getCategoryLabel(code)
                const unitText = out.getEncodingUnitText('width', code, 'width')
                const valueText = _formatWidthTooltipValue(rawWidthValue, unitText)

                html += `
                    <div class="em-tooltip-bar-grouped-width-row">
                        <span class="em-tooltip-bar-grouped-width-label">${label}</span>
                        <span class="em-tooltip-bar-grouped-width-value">${valueText}</span>
                    </div>
                `
            })
        } else {
            const rawWidthValue = _getRawWidthValue(regionId)
            const unitText = out.getEncodingUnitText('width', undefined, 'width')
            const valueText = _formatWidthTooltipValue(rawWidthValue, unitText)

            html += `
                <div class="em-tooltip-bar-grouped-width-row">
                    <span class="em-tooltip-bar-grouped-width-label">Value</span>
                    <span class="em-tooltip-bar-grouped-width-value">${valueText}</span>
                </div>
            `
        }

        html += '</div>'
        return html
    }

    function _formatWidthTooltipValue(rawValue, unitText) {
        if (_isMissingTooltipValue(rawValue)) return out.noDataText()
        const formattedValue = formatSizeLabel(+rawValue)
        return unitText ? `${formattedValue} ${unitText}` : formattedValue
    }

    // ── Legend ───────────────────────────────────────────────────────────────

    out.getLegendConstructor = function () {
        return BarChartLegend.legend
    }

    return out
}

registerLayerType('bar', 'base', decorateBarLayer)
registerLayerType('barComposition', 'base', decorateBarLayer)
