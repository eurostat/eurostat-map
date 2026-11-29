// Labels which belong to a symbol: `{ text, x, y, follow: regionId }`. A Dorling cartogram moves symbols away from
// their places, and such labels move with them: to the top right of the symbol with `anchor: 'start'`, to its middle
// otherwise.
import { select } from 'd3-selection'
import { hideCollidingLabels } from './label-layout'

export function positionFollowingLabels(map) {
    if (!map?.svg_ || !map.labels_?.labels?.some((d) => d.follow !== undefined)) return
    const zoomGroup = map.svg_.select('#em-zoom-group-' + map.svgId_)

    const symbols = new Map()
    zoomGroup.selectAll('g.em-centroid').each(function (d) {
        if (d?.properties?.id !== undefined) symbols.set(String(d.properties.id), this)
    })
    const placeOf = (d) => {
        const symbol = symbols.get(String(d.follow))
        const match = /translate\(\s*([^,\s)]+)[,\s]+([^)\s]+)/.exec(symbol?.getAttribute('transform') || '')
        if (!match) return null
        // the point of a circle's outline half way between its top and its right
        const edge = d.anchor === 'start' ? (symbol.getBBox().width / 2) * Math.SQRT1_2 : 0
        return [+match[1] + edge, +match[2] - edge]
    }

    zoomGroup.selectAll('#em-labels g.em-geographic-label').each(function (d) {
        const place = d?.follow !== undefined && placeOf(d)
        if (place) select(this).attr('transform', `translate(${place[0]},${place[1]})`)
    })
    zoomGroup.selectAll('#em-labels .em-label-halos text').each(function (d) {
        const place = d?.follow !== undefined && placeOf(d)
        if (place) select(this).attr('x', place[0]).attr('y', place[1])
    })
    hideCollidingLabels(map) // they have moved
}
