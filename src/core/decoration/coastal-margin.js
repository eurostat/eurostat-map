import { select } from 'd3-selection'
import { executeForAllInsets } from '../utils'

export function appendCoastalMargin(out) {
    if (!out.svg_ || !out._pathFunction) return

    const draw = (map) => {
        const zg = select('#em-zoom-group-' + map.svgId_)
        if (zg.empty()) return

        // Remove only within THIS zoom group
        zg.select('.em-coastal-margin').remove()

        if (!map.drawCoastalMargin_) return

        // custom geometries: the layers marked as land
        const land = (map.Geometries.userGeometries || []).filter((layer) => layer.coastalMargin).flatMap((layer) => layer.features)

        // Ensure filter once (SVG-level)
        ensureCoastalMarginFilter(map.svg_, map.coastalMarginSettings_, land.length > 0)

        // Create margin group
        const cg = zg
            .append('g')
            .attr('class', 'em-coastal-margin')
            .attr('filter', 'url(#em-coastal-margin-filter)')
            .attr('fill', 'none')
            .style('stroke', map.coastalMarginSettings_.color)
            .style('stroke-width', map.coastalMarginSettings_.strokeWidth)
            .style('opacity', map.coastalMarginSettings_.opacity)
            .attr('pointer-events', 'none')

        // Helper
        const drawPaths = (features, predicate, cls) => {
            if (!features) return
            cg.append('g').attr('class', cls).selectAll('path').data(features.filter(predicate)).enter().append('path').attr('d', map._pathFunction)
        }

        // the shapes of custom land are filled, so that the blur surrounds them like a soft shadow under the map
        if (land.length) {
            // (set as styles: the stylesheet's rule for the margin of NUTS maps only blurs lines)
            cg.style('fill', map.coastalMarginSettings_.color).attr('fill', null).style('filter', 'url(#em-coastal-margin-filter)')
            cg.append('g').attr('class', 'em-coastal-margin-custom').selectAll('path').data(land).enter().append('path').attr('d', map._pathFunction)
        }

        drawPaths(map.Geometries.geoJSONs.cntbn, (d) => d.properties.co === 'T', 'em-coastal-margin-cnt')

        drawPaths(map.Geometries.geoJSONs.nutsbn, (d) => d.properties.co === 'T', 'em-coastal-margin-nuts')

        drawPaths(map.Geometries.geoJSONs.worldbn, (d) => d.properties.COAS_FLAG === 'T', 'em-coastal-margin-world')

        // Z-order: above sea, below land. Custom geometries share their group with the sea: just under the first of them
        const parent = cg.node().parentNode
        if (land.length) {
            const first = zg.select('.em-background-map-group > g').node()
            if (first) first.parentNode.insertBefore(cg.node(), first)
        } else {
            const refIndex = map.geo_ === 'WORLD' ? 3 : 1
            if (parent.childNodes[refIndex]) parent.insertBefore(cg.node(), parent.childNodes[refIndex])
        }
        scaleCoastalMargin(map, map.__lastTransform?.k || 1)
    }

    // Insets first (their own SVGs)
    if (out.insetTemplates_) {
        executeForAllInsets(out.insetTemplates_, out.svgId_, draw)
    }

    // Main map
    draw(out)
}

/**
 * Keeps the blur of the margin as wide on screen at a zoom of k: it is measured in the coordinates of the map, which
 * the zoom enlarges.
 */
export function scaleCoastalMargin(map, k) {
    if (!map.drawCoastalMargin_) return
    map.svg_?.select('#em-coastal-margin-filter feGaussianBlur').attr('stdDeviation', map.coastalMarginSettings_.standardDeviation / k)
}

/** Blurring is slow: the margin is left out while the map moves. */
export function showCoastalMargin(map, show) {
    if (map.drawCoastalMargin_) map.svg_?.selectAll('.em-coastal-margin').style('display', show ? null : 'none')
}

function ensureCoastalMarginFilter(svg, settings, shadow) {
    const defs = svg.select('defs').empty() ? svg.append('defs') : svg.select('defs')

    if (!defs.select('#em-coastal-margin-filter').empty()) return

    const filter = defs
        .append('filter')
        .attr('id', 'em-coastal-margin-filter')
        .attr('x', '-50%')
        .attr('y', '-50%')
        .attr('width', '200%')
        .attr('height', '200%')

    // Outer glow
    filter.append('feGaussianBlur').attr('in', 'SourceGraphic').attr('stdDeviation', settings.standardDeviation).attr('result', 'blur')

    // a shadow is the blur alone: the margin group's opacity fades it
    if (shadow) return

    // Fade it
    filter
        .append('feColorMatrix')
        .attr('in', 'blur')
        .attr('type', 'matrix')
        .attr(
            'values',
            `
            1 0 0 0 0
            0 1 0 0 0
            0 0 1 0 0
            0 0 0 ${settings.opacity ?? 0.4} 0
        `
        )
        .attr('result', 'blurred')

    // Merge sharp line back on top
    const merge = filter.append('feMerge')
    merge.append('feMergeNode').attr('in', 'blurred')
    merge.append('feMergeNode').attr('in', 'SourceGraphic')
}
