import { getRegionsSelector } from '../../core/utils'
import { getSizeStatData } from './map-proportional-symbols'
import { select } from 'd3-selection'
import { showSymbolRing, hideSymbolRing } from '../../core/symbol-ring'

export function addMouseEvents(map, layer) {
    // Clear any existing event handlers first to prevent duplicates during rebuilds
    clearMouseEvents(map, layer)

    addMouseEventsToSymbols(map, layer)
    if (shouldHandleRegionHover(map, layer)) {
        addMouseEventsToRegions(map, layer)
    }
}

function shouldHandleRegionHover(map, layer) {
    // In multi-layer maps, keep polygon hover/tooltip owned by the base layer.
    return !(map.layers_ && map.layers_.some((l) => l.role === 'base' && l !== layer))
}

function clearMouseEvents(map, layer) {
    // Remove existing handlers from symbols
    map.svg().selectAll('g.em-centroid').on('mouseover', null).on('mousemove', null).on('mouseout', null)

    // Only clear region handlers when proportional-symbol owns region hover.
    if (shouldHandleRegionHover(map, layer)) {
        map.svg().selectAll(getRegionsSelector(map)).on('mouseover', null).on('mousemove', null).on('mouseout', null)
    }
}

const addMouseEventsToRegions = function (map, layer) {
    const regions = map.svg().selectAll(getRegionsSelector(map))
    const sizeData = getSizeStatData(layer)
    const tooltipHost = map._tooltip || layer.map?._tooltip

    // Country polygons (em-cntrg) are only interactive when the active level shows country-level symbols.
    const isActiveRegion = function (element) {
        const isCountry = element.parentNode.classList.contains('em-cntrg')
        if (!isCountry) return true
        const lvl = map.nutsLevel_
        return lvl === 0 || lvl === '0' || lvl === 'mixed'
    }

    regions
        .on('mouseover', function (e, rg) {
            if (!isActiveRegion(this)) return
            const sv = sizeData.get(rg.properties.id)
            if (!sv || sv.value === undefined || sv.value === null) return

            select(this).style('fill', map.hoverColor_)
            if (tooltipHost) tooltipHost.mouseover(layer.tooltip_.textFunction(rg, layer))
            if (map.onRegionMouseOver_) map.onRegionMouseOver_(e, rg, this, map)
        })
        .on('mousemove', function (e, rg) {
            if (!isActiveRegion(this)) return
            const sv = sizeData.get(rg.properties.id)
            if (!sv || sv.value === undefined || sv.value === null) return

            if (tooltipHost) tooltipHost.mousemove(e)
            if (map.onRegionMouseMove_) map.onRegionMouseMove_(e, rg, this, map)
        })
        .on('mouseout', function (e, rg) {
            if (!isActiveRegion(this)) return
            const sv = sizeData.get(rg.properties.id)
            if (!sv || sv.value === undefined || sv.value === null) return

            const sel = select(this)
            sel.style('fill', sel.attr('fill___'))
            if (tooltipHost) tooltipHost.mouseout()
            if (map.onRegionMouseOut_) map.onRegionMouseOut_(e, rg, this, map)
        })
}

const addMouseEventsToSymbols = function (map, layer) {
    const symbols = map.svg().selectAll('g.em-centroid')
    const tooltipHost = map._tooltip || layer.map?._tooltip
    //symbols
    symbols
        .on('mouseover', function (e, rg) {
            const sel = select(this.childNodes[0])
            // the ring points the symbol out without hiding its colour
            if (layer.psNested_) select(this).selectAll('circle').style('stroke', '#000').style('stroke-width', 1)
            else if (layer.psHoverRing_) showSymbolRing(this.childNodes[0])
            else {
                sel.attr('fill___', sel.style('fill'))
                sel.style('fill', map.hoverColor_)
            }
            if (tooltipHost) tooltipHost.mouseover(layer.tooltip_.textFunction(rg, layer))
            if (map.onRegionMouseOver_) map.onRegionMouseOver_(e, rg, this, map)
        })
        .on('mousemove', function (e, rg) {
            if (tooltipHost) tooltipHost.mousemove(e)
            if (map.onRegionMouseMove_) map.onRegionMouseMove_(e, rg, this, map)
        })
        .on('mouseout', function (e, rg) {
            if (layer.psNested_) {
                select(this).selectAll('circle').style('stroke', null).style('stroke-width', null)
                if (tooltipHost) tooltipHost.mouseout()
            } else if (layer.psHoverRing_) {
                hideSymbolRing()
                if (tooltipHost) tooltipHost.mouseout()
            } else {
                const sel = select(this.childNodes[0])
                let newFill = sel.attr('fill___')
                if (newFill) {
                    sel.style('fill', newFill)
                    if (tooltipHost) tooltipHost.mouseout()
                }
            }
            if (map.onRegionMouseOut_) map.onRegionMouseOut_(e, rg, this, map)
        })
}
