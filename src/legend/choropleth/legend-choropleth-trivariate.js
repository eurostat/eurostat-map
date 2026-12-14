// legend-choropleth-trivariate.js
import { getVariableName } from '../../core/variable-names.js'
import * as Legend from '../legend'
import { select } from 'd3-selection'
import { TricoloreViz } from '../../lib/tricolore/src'
import { executeForAllInsets, getLegendRegionsSelector } from '../../core/utils'
import { drawVennLegend } from './legend-venn'
import { appendPatternFillLegend } from '../legend-pattern-fill'
//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/legend/TrivariateLegendConfig').TrivariateLegendConfig} TrivariateLegendConfig */

/**
 * Legend for trivariate (ternary) choropleth maps
 * rendered via Tricolore.
 */

let activeLegendIndex = null
let activeLegendColor = null
let activeLegendElement = null
let resetTimer = null
let resetGeneration = 0
let isHighlighting = false

export const legend = function (map, /** @type {TrivariateLegendConfig} */ config = {}) {
    const out = Legend.legend(map)

    // --- defaults ---
    out.width = 160
    out.height = 160
    out.padding = { top: 50, right: 50, bottom: 10, left: 50 }
    out.type = 'continuous'
    out.showCenter = true
    out.centerLabel = 'Average'
    out.showLines = false
    out.gridBreaks = 5
    out.minorSubdivisions = 5
    out.labels = ['Variable 1', 'Variable 2', 'Variable 3']
    out.labelPosition = 'edge'
    out.colorTarget = 'points'
    out.showData = true
    out.vennRadius = 26
    out.centerAnnotationOffsets = { labelX: 70, labelY: 10, curveX: -20, curveY: -20 }
    // what is said on hovering a colour of the triangle: (info, map) => html, or false for nothing
    out.triangleTooltipFunction = describeColourTooltip

    Object.assign(out, config)

    out.update = function () {
        out.updateConfig()
        out.updateContainer()

        if (!out.lgg.node() || (out.layer || out.map)._ternaryInvalid) return out

        out.makeBackgroundBox()
        if (out.title) out.addTitle()
        if (out.subtitle) out.addSubtitle()

        if (out.layer.vennSettings_) drawVennLegend(out)
        else drawTricoloreLegend()

        if (out.map.patternFill_) {
            const drawn = out.lgg.node().getBBox()
            const items = out.lgg.append('g').attr('class', 'pattern-fill-legend')
            appendPatternFillLegend(out, items.attr('transform', `translate(${out.getBaseX()},${drawn.y + drawn.height})`))
        }

        out.setBoxDimension()
        return out
    }

    // the author's labels, or a name found for each variable (one line each: there is no room for more)
    function axisNames() {
        const layer = out.layer || map
        if (layer.legend_?.labels !== undefined || config?.labels !== undefined) return out.labels
        const keys = layer.getTernaryStatCodes?.() || layer.ternaryCodes_ || []
        return out.labels.map((placeholder, i) => {
            const name = getVariableName(out.map, keys[i], keys)
            return name ? shortName(name) : placeholder
        })
    }

    // an edge of the triangle holds about 14 characters: what tells the variable apart, or the start of its name
    function shortName(name) {
        const short = name.match(/\(([^()]*)\)\s*$/)?.[1] || name
        return short.length > 14 ? short.slice(0, 13).trimEnd() + '…' : short
    }

    // a single layer has no tooltip of its own: it is the map's
    function tooltipHost() {
        return map._tooltip || out.map?._tooltip || map.map?._tooltip
    }

    function drawTricoloreLegend() {
        // Force clear any lingering highlight state from previous render
        cancelReset()
        isHighlighting = false
        activeLegendElement = null
        activeLegendIndex = null
        activeLegendColor = null
        resetRegions(map)

        const baseY = out.getBaseY()
        const baseX = out.getBaseX()

        const container = out.lgg.append('g').attr('class', 'em-ternary-legend').attr('transform', `translate(${baseX},${baseY})`)

        container.selectAll('*').remove()

        const tricoloreContainer = container
            .append('foreignObject')
            .attr('x', 0)
            .attr('y', 0)
            .attr('width', out.width)
            .attr('height', out.height)
            .append('xhtml:div')
            .style('width', `${out.width}px`)
            .style('height', `${out.height}px`)

        const viz = new TricoloreViz(tricoloreContainer.node(), out.width, out.height, out.padding)

        const opts = {
            center: map._ternaryCenter_,
            hue: map.ternarySettings_.hue,
            chroma: map.ternarySettings_.chroma,
            lightness: map.ternarySettings_.lightness,
            contrast: map.ternarySettings_.contrast,
            spread: map.ternarySettings_.spread,
            values: map.ternarySettings_.sextantColors,
            corners: map.ternarySettings_.colors ? { colors: map.ternarySettings_.colors, neutral: map.ternarySettings_.neutralColor } : undefined,
            labels: axisNames(),
            labelPosition: out.labelPosition,
            showCenter: out.showCenter,
            centerLabel: out.centerLabel,
            showLines: out.showLines,
            gridBreaks: out.gridBreaks,
            minorSubdivisions: out.minorSubdivisions,
            breaks: map.ternarySettings_.breaks,
            colorTarget: out.colorTarget,
            showData: out.showData,
            centerAnnotationOffsets: out.centerAnnotationOffsets,

            // ---- LEGEND INTERACTIONS ----
            dataPointHandlers: {
                mouseover: (e, d) => {
                    cancelReset()
                    isHighlighting = true
                    const el = select(e.currentTarget)

                    if (activeLegendElement) {
                        activeLegendElement.attr('stroke', null).attr('stroke-width', null)
                    }

                    activeLegendElement = el
                    activeLegendIndex = d.index
                    activeLegendColor = null

                    highlightRegionsByClass(map, d.index)

                    if (map.insetTemplates_) {
                        executeForAllInsets(map.insetTemplates_, map.svgId, highlightRegionsByClass, d.index)
                    }

                    const rg = getRegionByClassIndex(map, d.index)
                    if (rg) {
                        map._tooltip?.mouseover(map.tooltip_.textFunction(rg, map))
                    }

                    el.attr('stroke', 'red').attr('stroke-width', 2).raise()
                },

                mousemove: (e) => {
                    map._tooltip?.mousemove(e)
                },

                mouseout: (e) => {
                    if (!isHighlighting) return
                    const el = select(e.currentTarget)
                    el.attr('stroke', null).attr('stroke-width', null).lower()
                    activeLegendElement = null
                    isHighlighting = false
                    map._tooltip?.mouseout()
                    scheduleReset(map)
                },
            },

            // The triangle background is tiled with many small colour-swatch grid cells
            // (createDiscretePlot's polygons) covering the WHOLE plot area, not just where data
            // points actually sit - hovering any cell, including ones with no plotted point
            // underneath, matched and highlighted every region sharing that colour. That's the
            // desired interaction when colorTarget is 'triangles' (hover a colour area, see which
            // regions belong to it), but when colorTarget is 'points' the intended interaction is
            // dataPointHandlers above (hover an actual plotted region, see just that one) - the
            // background grid should be inert then, not a second, coarser, easy-to-trigger-by-
            // accident highlight path. Gate the whole handler on colorTarget so 'points' mode skips
            // it entirely.
            triangleHandlers: {
                mouseover: (e, color) => {
                    if (out.colorTarget !== 'triangles') return
                    cancelReset()
                    isHighlighting = true
                    const el = select(e.currentTarget)

                    if (activeLegendElement) {
                        activeLegendElement.attr('stroke', null).attr('stroke-width', null)
                    }

                    activeLegendElement = el
                    activeLegendColor = color
                    activeLegendIndex = null

                    highlightRegionsByColor(map, color)
                    // the colour cells carry no text: this is what the keyboard navigation announces
                    el.node().__emName = describeColourCell(map, color)

                    if (map.insetTemplates_) {
                        executeForAllInsets(map.insetTemplates_, map.svgId, highlightRegionsByColor, color)
                    }

                    el.attr('stroke', 'red').attr('stroke-width', 2).raise()

                    if (out.triangleTooltipFunction) {
                        tooltipHost()?.mouseover(out.triangleTooltipFunction(colourInfo(map, color, axisNames()), map), e)
                    }
                },

                mousemove: (e) => {
                    if (out.colorTarget === 'triangles' && out.triangleTooltipFunction) tooltipHost()?.mousemove(e)
                },

                mouseout: (e) => {
                    if (out.colorTarget !== 'triangles') return
                    if (!isHighlighting) return
                    const el = select(e.currentTarget)
                    el.attr('stroke', null).attr('stroke-width', null).lower()
                    activeLegendElement = null
                    isHighlighting = false
                    tooltipHost()?.mouseout()
                    scheduleReset(map)
                },
            },
        }

        if (map.ternarySettings_.sextant) {
            viz.createSextantPlot(map._ternaryData_, opts)
        } else if (map.ternarySettings_.breaks < 30) {
            viz.createDiscretePlot(map._ternaryData_, opts)
        } else {
            viz.createContinuousPlot(map._ternaryData_, opts)
        }

        // Use mouseleave on the foreignObject container as a reliable fallback
        // This fires when the mouse leaves the entire legend area
        container.on('mouseleave', () => {
            if (!isHighlighting) return
            if (activeLegendElement) {
                activeLegendElement.attr('stroke', null).attr('stroke-width', null)
            }
            activeLegendElement = null
            isHighlighting = false
            tooltipHost()?.mouseout()
            scheduleReset(map)
        })
    }

    return out
}

// --------------------------------------------------
// Highlight Logic (Non-destructive)
// --------------------------------------------------

// Only the regions whose opacity changes are touched: restyling thousands of them on every move is slow.
function setOpacities(map, opacityOf) {
    const regions = map.svg_?.node()?.querySelectorAll(getLegendRegionsSelector(map) + ' [ecl], ' + getLegendRegionsSelector(map) + '[ecl]')
    regions?.forEach((region) => {
        const opacity = String(opacityOf(region))
        if (region.style.opacity !== opacity) region.style.opacity = opacity
    })
}

function highlightRegionsByClass(map, classIndex) {
    setOpacities(map, (region) => (+region.getAttribute('ecl') === classIndex ? 1 : 0.15))
}

function highlightRegionsByColor(map, color) {
    const target = normalizeColor(color)
    setOpacities(map, (region) => (normalizeColor(region.getAttribute('fill___')) === target ? 1 : 0.15))
}

/**
 * What the regions of one colour have in common: how many there are and their average composition, beside the
 * composition the colours are compared with.
 */
function colourInfo(map, color, labels) {
    const target = normalizeColor(color)
    const ids = []
    const sum = [0, 0, 0]
    map._ternaryColorById_?.forEach((own, id) => {
        if (normalizeColor(own) !== target) return
        ids.push(id)
        const values = map._ternaryData_[map._ternaryClassById_.get(id)]
        const total = values[0] + values[1] + values[2]
        values.forEach((v, i) => (sum[i] += v / total))
    })
    return {
        color,
        ids,
        count: ids.length,
        shares: ids.length ? sum.map((v) => v / ids.length) : null,
        average: map._ternaryCenter_,
        labels,
    }
}

function describeColourTooltip({ color, count, shares, average, labels }) {
    const percent = (v) => Math.round(100 * v) + '%'
    const rows = shares
        ? labels.map((label, i) => `<tr><td>${label}</td><td>${percent(shares[i])}</td><td>${percent(average[i])}</td></tr>`).join('')
        : ''
    return `<div class="em-tooltip-bar"><span style="display:inline-block;width:12px;height:12px;margin-right:6px;background:${color};border:1px solid #ffffff"></span>${count || 'No'} region${count === 1 ? '' : 's'} in this colour</div>
        <div class="em-tooltip-text">${
            shares
                ? `<table class="em-tooltip-table"><thead><tr><th></th><th>Here</th><th>Average</th></tr></thead><tbody>${rows}</tbody></table>
                   Shares of the three together`
                : 'No region has this mix'
        }</div>`
}

function describeColourCell(map, color) {
    const target = normalizeColor(color)
    const matching = map.svg_
        .selectAll(getLegendRegionsSelector(map))
        .selectAll('[ecl]:not(.pattern-fill-overlay)')
        .filter(function () {
            return normalizeColor(select(this).attr('fill___')) === target
        })
    const count = matching.size()
    return `Colour area: ${count || 'no'} region${count === 1 ? '' : 's'} on the map`
}

function resetRegions(map) {
    setOpacities(map, () => 1)
}

// --------------------------------------------------

function getRegionByClassIndex(map, classIndex) {
    const id = map._ternaryIdByClass_
        ? map._ternaryIdByClass_.get(classIndex)
        : [...map._ternaryClassById_.entries()].find(([, i]) => i === classIndex)?.[0]

    if (!id) return null

    return map.Geometries.getRegionFeatures()?.find((f) => f.properties.id === id) || null
}

// any CSS colour in one form, remembered: a map has few colours and many regions
const normalized = new Map()
let colorContext

function normalizeColor(c) {
    if (!c) return null
    let result = normalized.get(c)
    if (!result) {
        colorContext ||= document.createElement('canvas').getContext('2d')
        colorContext.fillStyle = c
        result = colorContext.fillStyle.toLowerCase()
        normalized.set(c, result)
    }
    return result
}

function scheduleReset(map) {
    const generation = ++resetGeneration
    resetTimer = setTimeout(() => {
        if (generation !== resetGeneration) return // a newer mouseover happened, abort
        resetTimer = null
        isHighlighting = false
        activeLegendElement = null
        activeLegendIndex = null
        activeLegendColor = null
        resetRegions(map)
        if (map.insetTemplates_) {
            executeForAllInsets(map.insetTemplates_, map.svgId, resetRegions)
        }
    }, 100)
}

function cancelReset() {
    resetGeneration++ // invalidate any pending reset
    if (resetTimer) {
        clearTimeout(resetTimer)
        resetTimer = null
    }
}
