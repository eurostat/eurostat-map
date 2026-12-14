import { getRegionsSelector } from '../utils'
import { select } from 'd3-selection'

export function applyPatternFill(map, configs = []) {
    if (!configs) return
    if (!Array.isArray(configs)) {
        configs = [configs]
    }

    // a redraw replaces the overlays of the last one
    map.svg().selectAll('.pattern-fill-overlay').remove()

    let defs = map.svg().select('defs')
    if (defs.empty()) {
        defs = map.svg().append('defs')
    }

    // Prepare: map each regionId to an array of patternIds
    const regionToPatternIds = {}

    configs.forEach((config) => {
        const { pattern = 'hatching', regionIds = [], color = '#000', strokeWidth = 1, customPattern, spacing } = config

        let patternId

        if (customPattern) {
            const idMatch = customPattern.match(/id=['"]([^'"]+)['"]/)
            if (idMatch) {
                patternId = idMatch[1]

                if (map.svg().select(`#${patternId}`).empty()) {
                    defs.node().insertAdjacentHTML('beforeend', customPattern)
                }
            } else {
                console.warn('customPattern must include an id attribute.')
                return
            }
        } else {
            const colorKey = color.replace('#', '').toLowerCase()
            patternId = `${pattern}-${colorKey}-sw${strokeWidth}`
            definePattern(map, patternId, pattern, color, strokeWidth, spacing)
        }

        config.patternId = patternId

        regionIds.forEach((regionId) => {
            if (!regionToPatternIds[regionId]) {
                regionToPatternIds[regionId] = []
            }
            regionToPatternIds[regionId].push(patternId)
        })
    })

    // Apply all patterns for each region (stacking them)
    map.svg()
        .selectAll(getRegionsSelector(map))
        .each(function (d) {
            const id = d?.properties?.id || d?.id
            const patternIds = regionToPatternIds[id]

            if (patternIds && patternIds.length) {
                const original = select(this)
                let target = original
                if (map.gridCartogram_) {
                    target = original.select('.em-grid-shape')
                    if (target.empty()) target = original
                }

                patternIds.forEach((patternId) => {
                    const clone = target.node().cloneNode(true)

                    select(clone)
                        // an inline style, not the fill attribute: the map type's CSS (e.g. .em--ps .em-cntrg) would override an attribute
                        .style('fill', `url(#${patternId})`)
                        .attr('pointer-events', 'none')
                        .attr('class', (select(clone).attr('class') || '') + ' pattern-fill-overlay')

                    const targetNode = target.node()
                    targetNode.parentNode.insertBefore(clone, targetNode.nextSibling)
                })
            }
        })
}

function definePattern(map, patternId, patternName, color, strokeWidth, spacing = 8) {
    const defs = map.svg().select('defs')

    if (
        map
            .svg()
            .select(`#${CSS.escape(patternId)}`)
            .empty()
    ) {
        const pattern = defs
            .append('pattern')
            .attr('id', patternId)
            .attr('patternUnits', 'userSpaceOnUse')
            .attr('width', spacing)
            .attr('height', spacing)

        if (patternName === 'hatching') {
            // Diagonal stripes, scaled to spacing
            pattern
                .append('path')
                .attr(
                    'd',
                    `M-${spacing / 8},${spacing / 8} l${spacing / 4},-${spacing / 4} M0,${spacing} l${spacing},-${spacing} M${spacing - spacing / 8},${spacing + spacing / 8} l${spacing / 4},-${spacing / 4}`
                )
                .attr('stroke', color)
                .attr('stroke-width', strokeWidth)
        } else if (patternName === 'crosshatch') {
            // X shape
            pattern
                .append('path')
                .attr('d', `M0,0 l${spacing},${spacing} M${spacing},0 l-${spacing},${spacing}`)
                .attr('stroke', color)
                .attr('stroke-width', strokeWidth)
        } else if (patternName === 'dots') {
            // Center dot, radius proportional
            pattern
                .append('circle')
                .attr('cx', spacing / 2)
                .attr('cy', spacing / 2)
                .attr('r', strokeWidth)
                .attr('fill', color)
        } else {
            console.warn(`Unknown pattern "${patternName}", defaulting to hatching.`)
            pattern
                .append('path')
                .attr(
                    'd',
                    `M-${spacing / 8},${spacing / 8} l${spacing / 4},-${spacing / 4} M0,${spacing} l${spacing},-${spacing} M${spacing - spacing / 8},${spacing + spacing / 8} l${spacing / 4},-${spacing / 4}`
                )
                .attr('stroke', color)
                .attr('stroke-width', strokeWidth)
        }
    }
}
