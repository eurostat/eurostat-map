import { extent } from 'd3-array'
import { spaceAsThousandSeparator } from '../../core/utils'

/**
 * The legend of the opacity channel of a value-by-alpha map: a bar from the faintest to the strongest.
 * Configured with legend({ alphaLegend: { title, values, labels, width, color } }), or left out with alphaLegend: false.
 *
 * @param {Object} out the choropleth legend
 * @param {number} x left edge of the bar and its title
 * @param {number} y top of the title
 */
export function createAlphaLegend(out, x, y) {
    const config = out.alphaLegend
    if (config === false) return
    const layer = out.layer
    const data = layer.alphaData_
    const scale = layer.opacityScale_
    if (!data?.isReady?.() || !scale) return

    // the values at the two ends: as configured, else those of the scale, else those of the data (a plain function has no domain)
    const values = config?.values ?? scale.domain?.() ?? extent(data.getArray().filter((v) => v !== ':' && v != null && !isNaN(+v)), Number)
    const from = +values[0]
    const to = +values[values.length - 1]
    if (!isFinite(from) || !isFinite(to)) return

    const labels = config?.labels ?? [from, to].map((v) => (out.labelFormatter ?? spaceAsThousandSeparator)(v))
    const title = config?.title ?? data.unitText?.() ?? 'Opacity'
    const width = config?.width ?? 120
    const height = 10
    const steps = 40
    const titleHeight = 16

    const g = out.lgg.append('g').attr('class', 'em-alpha-legend').attr('transform', `translate(${x},${y})`)
    g.append('text').attr('class', 'em-legend-label em-alpha-legend-title').attr('y', titleHeight - 4).text(title)

    for (let i = 0; i < steps; i++) {
        g.append('rect')
            .attr('class', 'em-alpha-legend-step')
            .attr('x', (i * width) / steps)
            .attr('y', titleHeight)
            .attr('width', width / steps)
            .attr('shape-rendering', 'crispEdges') // neither overlapping (dark stripes) nor anti-aliased apart (light ones)
            .attr('height', height)
            .style('fill', config?.color ?? '#333')
            .style('opacity', scale(from + ((to - from) * i) / (steps - 1)))
    }

    const label = (text, at, anchor) =>
        g
            .append('text')
            .attr('class', 'em-legend-label')
            .attr('x', at)
            .attr('y', titleHeight + height + 14)
            .attr('text-anchor', anchor)
            .text(text)
    const low = label(labels[0], 0, 'start')
    const high = label(labels[1], width, 'end')
    // long labels on a short bar: the second one goes on a line of its own
    if (low.node().getComputedTextLength() + high.node().getComputedTextLength() + 8 > width) high.attr('y', titleHeight + height + 30)
}
