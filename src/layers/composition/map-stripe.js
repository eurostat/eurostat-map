import { warnMisspelledSettings } from '../../core/option-check.js'
import { select } from 'd3-selection'
import { arc, pie } from 'd3-shape'
import { buildSingleLayerMap } from '../../core/stat-map'
import { registerLayerType } from '../../core/layer-registry'
import * as StripeCompositionLegend from '../../legend/legend-stripe-composition'
import { executeForAllInsets, getRegionsSelector } from '../../core/utils'
import {
    buildGetterSetters,
    applyConfigValues,
    getComposition,
    addMouseEventsToRegions,
    buildStatCompositionMethod,
    ensureCategoryColors,
} from './composition-map'
//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/layers/composition/stripe/StripeMapConfig').StripeMapConfig} StripeMapConfig */
/** @typedef {import('../../types/layers/composition/stripe/StripeMap').StripeMap} StripeMap */

/**
 * Return a stripe composition map.
 *
 * Regions are filled with a proportional stripe pattern — one stripe per category,
 * widths proportional to the category share. Unlike pie/waffle/bar maps, this type
 * fills regions directly rather than drawing a centroid symbol, and has no
 * proportional sizing (all regions show the same total stripe width).
 *
 * @param {StripeMapConfig} [config]
 * @returns {StripeMap}
 */
export const map = function (config) {
    return buildSingleLayerMap('stripeComposition', config)
}

export const decorateStripeLayer = function (out, config) {

    // ── Config defaults ──────────────────────────────────────────────────────

    out.stripeWidth_ = 50
    out.stripeOrientation_ = 0 // degrees; 0 = vertical stripes

    out.catColors_ = undefined
    out.catLabels_ = undefined
    out.stripeOtherColor_ = '#FFCC80'
    out.stripeOtherText_ = 'Other'
    out.showOnlyWhenComplete_ = false

    // Tooltip pie chart dimensions
    out.pieChartRadius_ = 40
    out.pieChartInnerRadius_ = 15

    // Internal
    out.stripeTotalCode_ = undefined
    out.statCodes_ = undefined

    const defaultStripeSettings = {
        width: out.stripeWidth_,
        orientation: out.stripeOrientation_,
        otherColor: out.stripeOtherColor_,
        otherText: out.stripeOtherText_,
        fixedWidth: false,
        gradient: false,
    }

    out.stripeSettings_ = { ...defaultStripeSettings, ...(config?.stripeSettings || {}) }
    out.stripeWidth_ = out.stripeSettings_.width
    out.stripeOrientation_ = out.stripeSettings_.orientation
    out.stripeOtherColor_ = out.stripeSettings_.otherColor
    out.stripeOtherText_ = out.stripeSettings_.otherText

    // ── Getters/setters ──────────────────────────────────────────────────────
    buildGetterSetters(out, [
        'stripeWidth_',
        'stripeOrientation_',
        'catColors_',
        'catLabels_',
        'stripeOtherColor_',
        'stripeOtherText_',
        'showOnlyWhenComplete_',
        'noDataFillStyle_',
        'pieChartRadius_',
        'pieChartInnerRadius_',
        'stripeTotalCode_',
        'statCodes_',
    ])

    out.stripeSettings = function (v) {
        warnMisspelledSettings('stripeSettings', v)
        if (!arguments.length) {
            return {
                width: out.stripeWidth_,
                orientation: out.stripeOrientation_,
                otherColor: out.stripeOtherColor_,
                otherText: out.stripeOtherText_,
                fixedWidth: out.stripeSettings_.fixedWidth,
                gradient: out.stripeSettings_.gradient,
            }
        }

        out.stripeSettings_ = { ...out.stripeSettings_, ...v }
        if (v.width !== undefined) out.stripeWidth_ = v.width
        if (v.orientation !== undefined) out.stripeOrientation_ = v.orientation
        if (v.otherColor !== undefined) out.stripeOtherColor_ = v.otherColor
        if (v.otherText !== undefined) out.stripeOtherText_ = v.otherText
        return out
    }

    const legacyStripeSettingsWrappers = {
        stripeWidth: 'width',
        stripeOrientation: 'orientation',
        stripeOtherColor: 'otherColor',
        stripeOtherText: 'otherText',
    }

    Object.entries(legacyStripeSettingsWrappers).forEach(([legacyMethod, settingsKey]) => {
        out[legacyMethod] = function (v) {
            if (!arguments.length) return out.stripeSettings()[settingsKey]
            console.warn(`map.${legacyMethod}() is now DEPRECATED. Please use map.stripeSettings({ ${settingsKey} }) instead.`)
            out.stripeSettings({ [settingsKey]: v })
            return out
        }
    })

    applyConfigValues(out, config, [
        'stripeSettings',
        'stripeWidth',
        'stripeOrientation',
        'catColors',
        'catLabels',
        'stripeOtherColor',
        'stripeOtherText',
        'showOnlyWhenComplete',
        'noDataFillStyle',
        'pieChartRadius',
        'pieChartInnerRadius',
        'stripeTotalCode',
        'statCodes',
    ])

    // ── Convenience wrapper ──────────────────────────────────────────────────
    const _getComposition = (id) => getComposition(id, out, 'stripeTotalCode_')

    // ── statStripe config method ───────────────────────────────────────────────

    /**
     * Configure the stripe composition map using a single config object.
     *
     * @param {Object} config
     * @param {String} config.eurostatDatasetCode
     * @param {Object} [config.filters]
     * @param {String} [config.unitText]
     * @param {String} config.categoryParameter
     * @param {Array}  config.categoryCodes
     * @param {Array}  [config.categoryLabels]
     * @param {Array}  [config.categoryColors]
     * @param {String} [config.totalCode]
     *
     * @example
     * .statStripe({
     *   eurostatDatasetCode: 'demo_pjan',
     *   filters: { sex: 'T' },
     *   unitText: 'Population',
     *   categoryParameter: 'age',
     *   categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'],
     *   categoryLabels: ['Under 15', '15-64', '65+'],
     *   categoryColors: ['#4daf4a', '#377eb8', '#e41a1c'],
     * })
     */
    out.statStripe = buildStatCompositionMethod(out, 'stripeTotalCode_')

    // ── Classification ───────────────────────────────────────────────────────

    //@override
    out.updateClassification = function () {
        // Resolve statCodes from registered stat data if not explicitly set
        if (!out.statCodes_) {
            out.statCodes_ = Object.keys(out.statData_)
            const index = out.statCodes_.indexOf('default')
            if (index > -1) out.statCodes_.splice(index, 1)
        }
        return out
    }

    // ── Styling ──────────────────────────────────────────────────────────────

    //@override
    out.updateStyle = function () {
        // Assign defaults, including optional "other" bucket when totalCode is used
        ensureCategoryColors(out, 'stripeTotalCode_', out.stripeOtherColor_, out.stripeOtherText_)

        out.catLabels_ = out.catLabels_ || {}

        // Apply style to insets first
        if (out.insetTemplates_) {
            executeForAllInsets(out.insetTemplates_, out.svgId_, applyStyleToMap)
        }

        // Apply style to main map
        applyStyleToMap(out)

        return out
    }

    function applyStyleToMap(map) {
        if (!map.svg_) return

        // Insets can be external SVGs and may not initialize their own tooltip instance.
        // Reuse the main map tooltip so hover still works. out is the stripe layer, so its
        // real tooltip lives on out.map (the facade), not on out itself.
        if (!map._tooltip && out.map._tooltip) {
            map._tooltip = out.map._tooltip
        }

        // Apply stripe fill patterns directly to region paths
        map.svg()
            .selectAll(getRegionsSelector(map))
            .style('fill', function (d) {
                if (this.parentNode.classList.contains('em-cntrg')) return

                const id = d.properties.id
                const composition = _getComposition(id)

                if (!composition) return out.noDataFillStyle() || 'gray'

                if (out.stripeSettings_.gradient) return appendStripeGradient(map, id, composition)

                // Build an SVG <pattern> for this region, in place of the one from an earlier draw: two with one id
                // would leave the old stripes on screen
                const patternId = `em-stripe-pattern-${out.svgId_}-${id}`
                map.svg().select('#' + patternId).remove()
                const patt = map
                    .svg()
                    .append('pattern')
                    .attr('id', patternId)
                    .attr('x', '0')
                    .attr('y', '0')
                    .attr('width', out.stripeWidth())
                    .attr('height', 1)
                    .attr('patternUnits', 'userSpaceOnUse')

                if (out.stripeSettings_.fixedWidth) {
                    // kept as wide on screen at every zoom: core/zoom.js rewrites the transform when a zoom ends
                    const k = out.map.__lastTransform?.k || 1
                    patt.attr('data-em-fixed-width', out.stripeOrientation() || 0).attr('patternTransform', `scale(${1 / k}) rotate(${out.stripeOrientation() || 0})`)
                } else if (out.stripeOrientation()) {
                    patt.attr('patternTransform', 'rotate(' + out.stripeOrientation() + ')')
                }

                // Background fallback
                patt.append('rect')
                    .attr('x', 0)
                    .attr('y', 0)
                    .attr('width', out.stripeWidth())
                    .attr('height', 1)
                    .style('stroke', 'none')
                    .style('fill', 'lightgray')

                // One stripe rect per category, proportionally wide, animated
                let x = 0
                for (const code in composition) {
                    let dx = composition[code]
                    if (!dx) continue
                    dx *= out.stripeWidth()

                    patt.append('rect')
                        .attr('x', x)
                        .attr('y', 0)
                        .attr('height', 1)
                        .style('stroke', 'none')
                        .attr('code', code)
                        .style('fill', out.catColors()[code] || 'lightgray')
                        .style('pointer-events', 'none')
                        .transition()
                        .duration(out.transitionDuration())
                        .on('end', function () {
                            select(this).style('pointer-events', null)
                        })
                        .attr('width', dx)

                    x += dx
                }

                return `url(#${patternId})`
            })
            .attr('nd', function (d) {
                return !_getComposition(d.properties.id) ? 'nd' : ''
            })

        // Region hover/tooltip events
        const regions = map.svg().selectAll(getRegionsSelector(map))
        addMouseEventsToRegions(regions, map)
    }

    /**
     * The same stripes as the pattern's, drawn by a repeating gradient with hard stops. Browsers paint a gradient far
     * faster than a pattern, which they draw as a little picture for each region: thousands of striped regions can then
     * be panned and zoomed smoothly.
     */
    function appendStripeGradient(map, id, composition) {
        const gradientId = `em-stripes-${out.svgId_}-${id}`
        const svg = map.svg()
        svg.select(`[id="${gradientId}"]`).remove() // of an earlier styling
        const orientation = out.stripeOrientation() || 0
        const gradient = svg
            .append('linearGradient')
            .attr('id', gradientId)
            .attr('class', 'em-stripe-gradient')
            .attr('gradientUnits', 'userSpaceOnUse')
            .attr('x2', out.stripeWidth())
            .attr('y2', 0)
            .attr('spreadMethod', 'repeat')

        if (out.stripeSettings_.fixedWidth) {
            const k = out.map.__lastTransform?.k || 1
            gradient.attr('data-em-fixed-width', orientation).attr('gradientTransform', `scale(${1 / k}) rotate(${orientation})`)
        } else if (orientation) {
            gradient.attr('gradientTransform', `rotate(${orientation})`)
        }

        // two stops of one colour for each stripe, from its start to its end
        let x = 0
        const stripe = (share, color, code) => {
            for (const offset of [x, x + share]) gradient.append('stop').attr('offset', Math.min(1, offset)).attr('code', code).style('stop-color', color)
            x += share
        }
        for (const code in composition) {
            if (composition[code]) stripe(composition[code], out.catColors()[code] || 'lightgray', code)
        }
        // what the categories leave, as the pattern's background shows it
        if (x < 0.999) stripe(1 - x, 'lightgray', null)

        return `url(#${gradientId})`
    }

    // ── Legend ───────────────────────────────────────────────────────────────
    out.getLegendConstructor = function () {
        return StripeCompositionLegend.legend
    }

    // ── Tooltip ──────────────────────────────────────────────────────────────

    // Pre-build pie arcs for tooltip (stripe maps show a summary pie in the tooltip)
    const _tooltipPie = pie()
        .sort(null)
        .value((d) => d.value)

    const tooltipTextFunction = function (rg, map) {
        const regionName = rg.properties.na || rg.properties.name
        const regionId = rg.properties.id
        const comp = _getComposition(regionId)
        const data = comp ? Object.entries(comp).map(([code, value]) => ({ code, value })) : []

        let html = `<div class="em-tooltip-bar"><b>${regionName}</b>${regionId ? ` (${regionId})` : ''}</div>`

        if (!data.length) {
            html += `<div class="em-tooltip-text">${out.noDataText()}</div>`
            return html
        }

        const r = out.pieChartRadius()
        const ir = out.pieChartInnerRadius()
        const arcGen = arc().innerRadius(ir).outerRadius(r)
        const pieData = _tooltipPie(data)

        let paths = ''
        for (const d of pieData) {
            const fill = out.catColors()[d.data.code] || 'lightgray'
            paths += `<path d="${arcGen(d)}" fill="${fill}" stroke="darkgray"></path>`
        }

        html += `
        <div style="display: flex; justify-content: center;">
            <svg viewBox="${-r} ${-r} ${2 * r} ${2 * r}" width="${2 * r}">
                <g>${paths}</g>
            </svg>
        </div>`

        return html
    }

    out.tooltip_.textFunction = tooltipTextFunction

    return out
}

registerLayerType('stripeComposition', 'base', decorateStripeLayer)
registerLayerType('scomp', 'base', decorateStripeLayer)
registerLayerType('stripe', 'base', decorateStripeLayer)
