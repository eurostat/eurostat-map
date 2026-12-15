/**
 * Draws the `extraItems` of a legend config below the legend: an optional title (`extraTitle`), then one row per item
 * with a swatch the caller draws (`draw(group, { width, height })`, a d3 selection of a <g> the size of one swatch) and a label.
 * For marks that no map encoding makes a legend of, such as the width of custom geometry.
 * @param {object} out the legend
 */
export function appendExtraItems(out) {
    const gap = out.boxPadding + 12
    const container = out.lgg
        .append('g')
        .attr('class', 'em-legend-extra-items')
        .attr('transform', `translate(${out.getBaseX()}, ${out.lgg.node().getBBox().height + gap})`)

    let y = 0
    if (out.extraTitle) {
        container.append('text').attr('class', 'em-legend-subtitle').attr('x', 0).attr('y', 0).attr('dominant-baseline', 'hanging').text(out.extraTitle)
        y = (container.select('text').node().getBBox().height || 14) + out.titlePadding
    }

    out.extraItems.forEach((item) => {
        const row = container.append('g').attr('class', 'em-legend-item em-legend-extra-item').attr('transform', `translate(0, ${y})`)
        const swatch = row.append('g').attr('class', 'em-legend-extra-swatch')
        if (typeof item.draw === 'function') item.draw(swatch, { width: out.shapeWidth, height: out.shapeHeight })
        row.append('text')
            .attr('class', 'em-legend-label')
            .attr('x', out.shapeWidth + out.labelOffsets.x)
            .attr('y', out.shapeHeight / 2)
            .attr('dominant-baseline', 'middle')
            .text(item.label ?? '')
        y += out.shapeHeight + out.shapePadding
    })
}
