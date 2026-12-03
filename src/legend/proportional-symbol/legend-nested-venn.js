import { pointer } from 'd3-selection'
import { executeForAllInsets, getFontSizeFromClass } from '../../core/utils'
import { vennCircleHits } from '../../layers/choropleth/venn-utils'

/**
 * The colour key of nested circles (psSettings({ nested })): a Venn diagram of the statistics, whose circles are the
 * colours of the map's. Hovering a circle or an overlap shows only the regions which have exactly those statistics;
 * hovering a label shows the regions which have that one.
 *
 * @param {*} out the proportional symbol legend
 * @param {number} x left of the diagram
 * @param {number} y top of the diagram (or of its title)
 */
export function drawNestedVennLegend(out, x, y) {
    const layer = out.layer
    const nested = layer.psNested_
    const radius = out.colorLegend.vennRadius ?? 26
    const container = out.lgg.append('g').attr('class', 'em-nested-venn-legend').attr('transform', `translate(${x},${y})`)
    out._discreteLegendContainer = container

    let top = 0
    if (out.colorLegend.title) {
        const title = container.append('text').attr('class', 'em-color-legend-title').attr('id', 'em-color-legend-title').attr('x', 0).attr('y', 0).text(out.colorLegend.title)
        top = (title.node()?.getBBox().height || 0) + (out.colorLegend.titlePadding ?? 10)
    }

    const separation = radius * 1.3
    const labelSize = getFontSizeFromClass('em-legend-label')
    const series = nested.stats.map((code, index) => ({ index, label: nested.labels?.[index] ?? layer.statData(code)?.label_ ?? code }))
    const diagram = container.append('g').attr('class', 'em-venn-legend').attr('transform', `translate(0,${top})`)
    const labels = diagram
        .selectAll('text')
        .data(series)
        .join('text')
        .attr('class', 'em-legend-label')
        .text(({ label }) => label)
    const left = radius + Math.max(...labels.nodes().map((node) => node.getBBox().width)) + 8
    const yThird = radius + (separation * Math.sqrt(3)) / 2
    const all = [
        [left, radius],
        [left + separation, radius],
        [left + separation / 2, yThird],
    ]
    // two statistics are side by side, three are a triangle
    const centres = series.length === 2 ? all.slice(0, 2) : all

    diagram
        .insert('g', 'text')
        .style('isolation', 'isolate')
        .selectAll('circle')
        .data(series)
        .join('circle')
        .attr('class', 'em-venn-legend-circle')
        .attr('cx', ({ index }) => centres[index][0])
        .attr('cy', ({ index }) => centres[index][1])
        .attr('r', radius)
        .attr('fill', ({ index }) => nested.colors[index])
        .attr('fill-opacity', nested.opacity)
        .style('mix-blend-mode', nested.blendMode)
    labels
        .attr('text-anchor', ({ index }) => ['end', 'start', 'middle'][index])
        .attr('x', ({ index }) => centres[index][0] + [-radius - 8, radius + 8, 0][index])
        .attr('y', ({ index }) => (index === 2 ? yThird + radius + labelSize + 4 : radius + labelSize / 3))

    // the symbols which have the hovered statistics (and no other), the others dimmed
    function highlight(matches) {
        const apply = (map) =>
            map
                .svg()
                ?.selectAll('g.em-centroid[data-nested-mask]')
                .style('opacity', function () {
                    return matches && !matches(+this.getAttribute('data-nested-mask')) ? 0.1 : null
                })
        apply(out.map)
        if (out.map.insetTemplates_) executeForAllInsets(out.map.insetTemplates_, out.map.svgId_, apply)
    }

    diagram
        .on('mousemove', (event) => {
            if (event.target.classList.contains('em-legend-label')) return
            const [px, py] = pointer(event, diagram.node())
            const hits = vennCircleHits(centres, radius, px, py)
            const mask = hits.reduce((value, index) => value | (1 << index), 0)
            highlight(mask ? (value) => value === mask : null)
        })
        .on('mouseleave', () => highlight(null))
    labels
        .attr('tabindex', 0)
        .style('cursor', 'pointer')
        .on('mouseenter focus', (event, { index }) => highlight((mask) => mask & (1 << index)))
        .on('blur', () => highlight(null))
}
