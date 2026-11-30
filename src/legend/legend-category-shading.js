// Legend of shaded categories: one row of swatches per category, from the lightest to the darkest shade, with the
// thresholds written once above, at the boundaries between swatches.
import { select } from 'd3-selection'
import { shadeColor } from '../core/category-shading'
import { appendLegendSwatch, appendLegendSwatchLabel, titleClearance } from './legend-swatch'

/**
 * @param {object} legend the legend object (fonts and the map)
 * @param {object} container d3 selection to draw in, already positioned
 * @param {object} options
 * @param {{key: string, color: string, label: string}[]} options.categories rows, from top to bottom
 * @param {object} options.settings category shading settings
 * @param {string} [options.title]
 * @param {number} [options.titlePadding]
 */
export function appendShadingLegend(legend, container, { categories, settings, title, titlePadding = 8 }) {
    const { thresholds } = settings
    const count = thresholds.length + 1
    const fontSize = legend.labelFontSize || 12
    // wide enough for a threshold between each pair of swatches, unless compact: then only the ends are labelled
    const width = settings.compact ? Math.max(3, settings.swatchWidth || 9) : Math.max(settings.swatchWidth || 22, Math.round(fontSize * 1.8))
    const height = Math.max(settings.swatchHeight || 16, fontSize + 2)
    const gap = 2
    let y = 0

    if (title) {
        const size = legend.titleFontSize || 14
        container.append('text').attr('class', 'em-color-legend-title').attr('x', 0).attr('y', size).text(title)
        y = size + titleClearance(titlePadding, size)
    }
    if (settings.title) {
        appendLegendSwatchLabel(container, { x: 0, y: y + fontSize, text: settings.title })
        y += fontSize + 6
    }

    // thresholds, centred on the boundaries between swatches. Without any, each category has its one colour
    thresholds.forEach((threshold, i) => {
        if (settings.compact && i > 0 && i < thresholds.length - 1) return
        appendLegendSwatchLabel(container, {
            x: (i + 1) * width,
            y: y + fontSize,
            anchor: 'middle',
            text: settings.labelFormatter ? settings.labelFormatter(threshold) : threshold,
        })
    })
    if (thresholds.length) y += fontSize + 4

    categories.forEach((category, row) => {
        const top = y + row * (height + gap)
        const item = container.append('g').attr('class', 'em-legend-item')
        for (let i = 0; i < count; i++) {
            appendLegendSwatch(item, {
                x: i * width,
                y: top,
                width,
                height,
                color: shadeColor(settings, category.color, i),
                onEnter: () => highlightShade(legend.map, category.key, i),
                onLeave: () => highlightShade(legend.map),
            })
        }
        appendLegendSwatchLabel(item, { x: count * width + 6, y: top + height / 2, dy: '0.35em', text: category.label })
    })
}

/** Fades the regions and symbols which are not of a category and shade class; without a category, restores them all. */
function highlightShade(map, category, index) {
    map.svg_?.selectAll('[data-category]').each(function () {
        const element = select(this)
        const match = category === undefined || (element.attr('data-category') === String(category) && +element.attr('data-shade') === index)
        element.style('opacity', match ? null : 0.15)
    })
}
