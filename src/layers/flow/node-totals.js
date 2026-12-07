/** The unit of a flow map's values: that of its network dataset (`stat(name, { nodes, links, unitText })`), else the default one. */
export const flowUnit = (layer) => layer.flowGraph_?.unitText ?? layer.statData?.()?.unitText?.() ?? ''

/**
 * Sets `node.value` to the sum of the values of the links which start or end at the node.
 *
 * A link's `source` and `target` are node ids when the graph is given and node objects once it has been prepared for
 * drawing, so both are read: a redraw (a resize, `updateStyle()`) must give the same totals as the first draw.
 *
 * @param {{ nodes: Array<{ id: string, value?: number }>, links: Array<{ source: any, target: any, value: number }> }} graph
 */
export function calculateNodeTotals({ nodes, links }) {
    const idOf = (end) => end?.id ?? end
    const totals = new Map()
    links.forEach((link) => {
        totals.set(idOf(link.source), (totals.get(idOf(link.source)) || 0) + link.value)
        totals.set(idOf(link.target), (totals.get(idOf(link.target)) || 0) + link.value)
    })
    nodes.forEach((node) => {
        node.value = totals.get(node.id) || 0
    })
}
