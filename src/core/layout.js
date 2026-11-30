import { select, selectAll } from 'd3-selection'
import { updateLegendButtonPosition } from './buttons/legend-button'
import { updateInsetsButtonPosition } from './buttons/insets-button'
import { updateZoomButtonsPosition } from './buttons/zoom-buttons'
import { placeLegendsBelow } from './legend-below'

//types
/** @typedef {import('../types/core/MapInstance').MapInstance} MapInstance */

/**
 * @param {MapInstance} out
 */
export const createMapSVG = function (out) {
    //get svg element. Create it if it does not exists
    let svg = select('#' + out.svgId())
    if (svg.size() == 0) {
        // allowed (a script may rely on it), but more often a mistyped id: say where the map went
        if (!out.isInset) console.warn(`[eurostat-map] No element with the id "${out.svgId()}": a new <svg> was added at the end of the page.`)
        svg = select('body').append('svg').attr('id', out.svgId())
    }
    svg.attr('class', 'em-map')
    if (out.isInset) svg.classed('em-inset', true)

    // Determine the base map type
    const baseLayer = out.layers_ && out.layers_.find((l) => l.role === 'base')
    const mapType = baseLayer ? baseLayer.type || baseLayer._mapType : out._mapType

    const CANONICAL_MAP_TYPES = {
        choropleth: 'ch',
        ch: 'ch',
        categorical: 'ct',
        ct: 'ct',
        proportionalSymbol: 'ps',
        proportionalSymbols: 'ps',
        ps: 'ps',
        bivariateChoropleth: 'chbi',
        chbi: 'chbi',
        trivariateChoropleth: 'chtri',
        ternary: 'chtri',
        chtri: 'chtri',
        stripeComposition: 'scomp',
        stripe: 'scomp',
        scomp: 'scomp',
        pieChart: 'pie',
        pie: 'pie',
        composition: 'pie',
        sparkline: 'spark',
        spark: 'spark',
        sparklines: 'spark',
        flow: 'flow',
        flowmap: 'flow',
        coxcomb: 'coxcomb',
        polar: 'coxcomb',
    }
    const typeClass = CANONICAL_MAP_TYPES[mapType] || mapType

    if (typeClass) {
        svg.classed('em--' + typeClass, true)
        // pies and coxcombs are proportional symbols, so add proportional-symbols class too
        if (typeClass === 'pie' || typeClass === 'coxcomb' || typeClass === 'ps') {
            svg.classed('em--ps', true)
        }
    }
    applyBorderModeClasses(out, false, svg)
    return svg
}

/**
 * Sets the border mode modifier classes (em--borders-light, em--dark) on a map's svg. The styles
 * live in css/border-modes.css. Insets get their own call (their svg is a separate map).
 * @param {MapInstance} out
 * @param {boolean} restyle true when switching the mode of an already-built map
 * @param {*} svg d3 selection of the map svg (defaults to the built one)
 */
export const applyBorderModeClasses = function (out, restyle, svg = out.svg_) {
    if (!svg || svg.empty()) return
    svg.classed('em--borders-light', !!out.lightBorders_).classed('em--dark', !!out.darkMode_)
    if (restyle) {
        // Region outlines of mixed-NUTS maps get their computed stroke copied inline when the
        // data is styled, which would freeze the previous mode's colour: let the CSS apply again.
        svg.selectAll('.em-nutsrg path[lvl]').style('stroke', null).style('stroke-width', null)
    }
}

export const wrapMapSvg = function (svg) {
    const node = svg.node()
    if (!node) return

    const parent = node.parentNode
    if (!parent) return

    // already wrapped
    if (parent.classList?.contains('em-map-wrapper')) return parent

    // If parent is itself SVG (e.g. IMAGE, which nests the whole map inside one outer
    // <svg> so static PNG/SVG exports are a single self-contained document), a plain HTML
    // <div> can't be inserted there and the map node can't be reparented into one without
    // breaking its coordinate system. Walk up to the first non-SVG ancestor (the real HTML
    // element the SVG document sits in) and overlay the spinner/tooltip wrapper there instead.
    if (parent instanceof SVGElement) {
        let host = parent
        while (host instanceof SVGElement) {
            host = host.parentNode
            if (!host) return
        }

        // Reuse the existing overlay host rather than creating a new one on every rebuild -
        // buildMapTemplateBase() calls wrapMapSvg() again on each build()/update(), and each
        // fresh div left the previous one (potentially still showing "Loading...") orphaned on
        // top of the new map, since it's a sibling overlay appended to `host` rather than a
        // container the old svg node was reparented into (unlike the non-nested-SVG branch below,
        // where `parent.classList.contains('em-map-wrapper')` correctly detects reuse because the
        // svg node's own parent *is* the wrapper).
        const existingOverlayHost = host.querySelector(':scope > .em-map-wrapper')
        if (existingOverlayHost) return existingOverlayHost

        const overlayHost = document.createElement('div')
        overlayHost.className = 'em-map-wrapper'
        overlayHost.style.position = 'absolute'
        overlayHost.style.inset = '0'
        // This div sits on top of the existing map content (rather than containing it, like the
        // normal wrapper below), so it must not block hover/click on the map underneath. Only
        // #em-loading-overlay (which sets its own pointer-events: auto while visible) should
        // ever intercept events here.
        overlayHost.style.pointerEvents = 'none'
        if (getComputedStyle(host).position === 'static') {
            host.style.position = 'relative'
        }
        host.appendChild(overlayHost)

        return overlayHost
    }

    const wrapper = document.createElement('div')
    wrapper.className = 'em-map-wrapper'

    parent.insertBefore(wrapper, node)
    wrapper.appendChild(node)

    return wrapper
}

export const updateResponsiveMap = function (out) {
    const svg = (out.svg_ ?? (typeof out.svg === 'function' ? out.svg() : undefined))?.node?.()
    // the wrapper is found from the DOM: the map asked may be a layer (a legend asks), which has no _wrapper_ of its own
    const wrapper = svg?.parentNode?.classList?.contains('em-map-wrapper') ? svg.parentNode : undefined
    const standalone = svg && wrapper && svg.tagName.toLowerCase() === 'svg'
    if (!standalone) return

    wrapper.classList.toggle('em-map-wrapper--responsive', !!out.responsive_)
    // a key above the map is drawn at negative y: the viewBox reaches up to it
    const above = out._legendsAboveHeight_ || 0
    if (out.responsive_ || above) {
        // The viewBox is ours when there was none or when the library set it: a map built again into the same svg
        // (a new map() call, as examples do when a setting changes) must update it, not keep the one of the map before.
        if (!svg.hasAttribute('viewBox') || svg.hasAttribute('data-em-viewbox')) out._responsiveViewBoxNode = svg
        if (out._responsiveViewBoxNode === svg) {
            svg.setAttribute('viewBox', `0 ${above ? -above : 0} ${svg.getAttribute('width')} ${svg.getAttribute('height')}`)
            svg.setAttribute('data-em-viewbox', '')
        }
    } else if (out._responsiveViewBoxNode === svg || svg.hasAttribute('data-em-viewbox')) {
        svg.removeAttribute('viewBox')
        svg.removeAttribute('data-em-viewbox')
        out._responsiveViewBoxNode = undefined
    }
}

export const recalculateLayout = function (out) {
    const svg = out.svg()
    const header = svg.select('#em-header-' + out.svgId_)
    const drawing = svg.select('#em-drawing-' + out.svgId_)
    const footer = svg.select('#em-footer-' + out.svgId_)
    const frame = drawing.select('#em-frame-' + out.geo_)
    const clipRect = svg.select(`#${out.svgId_}-clip-path rect`)

    let headerHeight = 0
    let footerHeight = 0

    // --- Define consistent vertical padding between header and map ---
    const headerMapPadding = out.headerPadding_ ? out.headerPadding_ : 20 // px (tweak visually as needed)
    const footerMapPadding = out.footerPadding_ ? out.footerPadding_ : 10 // px below map before footer

    // --- Measure header height ---
    if (out.header_ && !header.empty()) {
        const hb = header.node()?.getBBox?.()
        if (hb) headerHeight = hb.height + headerMapPadding
    }

    // --- Measure footer height ---
    if (out.footer_ && !footer.empty()) {
        const fb = footer.node()?.getBBox?.()
        if (fb) footerHeight = fb.height + footerMapPadding
    }

    // --- Move the map group below the header ---
    drawing.attr('transform', `translate(0, ${headerHeight})`)
    out._headerHeight_ = headerHeight

    // --- Compact layout: the legends go under the map, which makes the svg taller ---
    // (a shortened key above the map asks to be laid out again when it is opened or closed)
    out._onLegendKeyToggle_ = () => {
        recalculateLayout(out)
        out.svg_?.node()?.querySelector('.em-legend-more')?.focus({ preventScroll: true })
    }
    const legendsHeight = placeLegendsBelow(out, headerHeight + out.height_)
    out._legendsBelowHeight_ = legendsHeight

    // --- Move footer below map ---
    footer.attr('transform', `translate(0, ${headerHeight + out.height_ + legendsHeight + footerMapPadding})`)

    // --- Frame bounds ---
    frame.attr('x', 0).attr('y', 0).attr('width', out.width_).attr('height', out.height_)

    // --- Update clipRect (same dimensions as map area) ---
    clipRect.attr('x', 0).attr('y', 0).attr('width', out.width_).attr('height', out.height_)

    // --- Resize entire SVG ---
    // (a key above the map takes room above it, at negative y: see updateResponsiveMap)
    const totalHeight = out.height_ + headerHeight + legendsHeight + footerHeight + footerMapPadding + (out._legendsAboveHeight_ || 0)
    svg.attr('width', out.width_).attr('height', totalHeight)
    updateResponsiveMap(out)

    if (out.zoomButtons_ && !out.gridCartogram_) updateZoomButtonsPosition(out)
    // Always attempt this (not gated on out.insetsButton_): the button may exist even when that
    // flag is false, via the mobile auto-show default in map-instance.js. updateInsetsButtonPosition
    // itself no-ops safely if the button isn't in the DOM.
    updateInsetsButtonPosition(out)
    if (out.legendButton_) updateLegendButtonPosition(out)
    if (out.legendObj_?.applyPosition) out.legendObj_.applyPosition()
}
