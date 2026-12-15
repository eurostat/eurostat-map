;(function (root, factory) {
    const manifest = factory()

    if (typeof module === 'object' && module.exports) {
        module.exports = manifest
    }

    root.eurostatMapExamples = manifest
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
    const paths = [
        'bar-chart/bar-chart.html',
        'bivariate/pop-unemploy-bivariate.html',
        'cartogram/area/contiguous.html',
        'cartogram/area/non-contiguous.html',
        'cartogram/dorling.html',
        'cartogram/grid/bivariate-choropleth.html',
        'cartogram/grid/choropleth.html',
        'cartogram/grid/coxcomb.html',
        'cartogram/grid/degurba.html',
        'cartogram/grid/grid-cartogram.html',
        'cartogram/grid/pie.html',
        'cartogram/grid/sparklines.html',
        'cartogram/grid/stripe.html',
        'cartogram/grid/waffle.html',
        'cartogram/trade-asymmetry/index.html',
        'categorical/categorical.html',
        'categorical/coastal-typology.html',
        'choropleth/annotations.html',
        'choropleth/basic.html',
        'choropleth/category-on-number.html',
        'choropleth/continuous.html',
        'choropleth/EU_only.html',
        'choropleth/eurostat-colour-palettes.html',
        'choropleth/gdp-per-inhabitant.html',
        'choropleth/labelling.html',
        'choropleth/labels.html',
        'choropleth/linked_maps.html',
        'choropleth/population-change.html',
        'choropleth/population-density.html',
        'choropleth/small_multiple.html',
        'choropleth/spain.html',
        'choropleth/world.html',
        'composition/composition.html',
        'composition/striped-circles.html',
        'coxcomb/coxcomb.html',
        'dot-density/population-dot-density.html',
        'flow/commuting-corridors-insee.html',
        'flow/commuting-corridors.html',
        'flow/flights/capital-airports.html',
        'flow/flights/flights.html',
        'flow/flowmap.html',
        'flow/great-circles.html',
        'flow/immigration.html',
        'misc/annotations.html',
        'misc/custom-geometries.html',
        'misc/custom-stats.html',
        'misc/dark-mode.html',
        'misc/export.html',
        'misc/hatching.html',
        'misc/locations.html',
        'misc/minimap.html',
        'misc/mixed-nuts-levels.html',
        'misc/placenames.html',
        'misc/projection.html',
        'misc/scalebar.html',
        'misc/spilhaus-ocean-currents.html',
        'misc/stamp.html',
        'misc/story-map/index.html',
        'misc/swipe-compare.html',
        'misc/swipe-layers.html',
        'multi-layer/choropleth-with-proportional-symbols.html',
        'multi-layer/renewable-electricity.html',
        'mushroom/mushroom.html',
        'mushroom/population-age-groups.html',
        'pie-charts/prop-piecharts.html',
        'proportional-symbols/nested-circles.html',
        'proportional-symbols/population-change.html',
        'proportional-symbols/population-ring.html',
        'proportional-symbols/population-total.html',
        'proportional-symbols/prop-circles.html',
        'proportional-symbols/prop-symbols.html',
        'proportional-symbols/spikes-upper-bound.html',
        'proportional-symbols/swingometer.html',
        'proportional-symbols/symbols-category.html',
        'RYB/2026/CH02/CH02M02.html',
        'RYB/2026/CH02/CH02M03.html',
        'RYB/2026/CH02/static/CH02M03.html',
        'RYB/2026/CH03/CH03M02.html',
        'RYB/2026/CH03/static/static.html',
        'RYB/2026/CH04/CH04M03.html',
        'RYB/2026/CH08/CH08M03.html',
        'RYB/2026/CH08/CH08M04.html',
        'RYB/2026/CH10/CH10M02.html',
        'RYB/2026/CH10/CH10M06.html',
        'RYB/2026/CH10/static/CH10M02.html',
        'RYB/2026/CH10/static/CH10M06.html',
        'RYB/2026/CH11/CH11M04.html',
        'RYB/2026/CH11/CH11M05.html',
        'RYB/2026/CH11/static/CH11M04.html',
        'RYB/2026/CH11/static/CH11M05.html',
        'RYB/2026/CH13/CH13M02.html',
        'RYB/2026/index.html',
        'sparklines/sparklines-grid-cartogram.html',
        'sparklines/sparklines.html',
        'statistics-explained/business/construction/choropleth/index.html',
        'statistics-explained/business/construction/proportional-circle/index.html',
        'statistics-explained/business/distributive-trade/choropleth/index.html',
        'statistics-explained/business/distributive-trade/proportional-circle/index.html',
        'statistics-explained/business/human-services/choropleth/index.html',
        'statistics-explained/business/human-services/proportional-circle/index.html',
        'statistics-explained/business/index.html',
        'statistics-explained/business/manufacturing/choropleth/index.html',
        'statistics-explained/business/manufacturing/proportional-circle/index.html',
        'statistics-explained/business/NACE/choropleth/index.html',
        'statistics-explained/business/NACE/proportional-circle/index.html',
        'statistics-explained/business/services/choropleth/index.html',
        'statistics-explained/business/services/proportional-circle/index.html',
        'statistics-explained/index.html',
        'statistics-explained/transport/air/airports/2025/index.html',
        'statistics-explained/transport/air/airports/2026/index.html',
        'statistics-explained/transport/air/airports/index.html',
        'statistics-explained/transport/air/freight/2025/index.html',
        'statistics-explained/transport/air/freight/2026/index.html',
        'statistics-explained/transport/air/freight/index.html',
        'statistics-explained/transport/air/passengers/2025/index.html',
        'statistics-explained/transport/air/passengers/2026/index.html',
        'statistics-explained/transport/air/passengers/index.html',
        'statistics-explained/transport/index.html',
        'statistics-explained/transport/maritime/flows/2025/index.html',
        'statistics-explained/transport/maritime/flows/2026/index.html',
        'statistics-explained/transport/maritime/flows/index.html',
        'statistics-explained/transport/maritime/ports/2025/index.html',
        'statistics-explained/transport/maritime/ports/2026/index.html',
        'statistics-explained/transport/maritime/ports/index.html',
        'stripe/farm_size.html',
        'stripe/livestock_composition.html',
        'trivariate/trivariate.html',
        'trivariate/venn.html',
        'URE/2026/gdp-change.html',
        'URE/2026/index.html',
        'URE/2026/natural-population-change.html',
        'URE/2026/net-migration.html',
        'URE/2026/old-age-dependency-ratio.html',
        'URE/2026/population-change.html',
        'URE/2026/poverty-or-social-exclusion-rate.html',
        'URE/2026/poverty-rate.html',
        'URE/2026/severe-material-social-deprivation-rate.html',
        'URE/2026/unemployment.html',
        'URE/2026/very-low-work-intensity.html',
        'value-by-alpha/unemployment.html',
        'waffle/livestock.html',
        'waffle/waffle.html',
    ]

    const previewPathFor = (examplePath) => './img/previews/' + examplePath.replace(/\.html$/, '.png')

    const legacyPreviewPathFor = (examplePath) => {
        const basename = examplePath.split('/').pop() || ''
        return './img/previews/' + basename.replace(/\.html$/, '.png')
    }

    const isShowcasePath = (examplePath) =>
        !examplePath.startsWith('statistics-explained/') &&
        !examplePath.startsWith('RYB/') &&
        !examplePath.startsWith('URE/') &&
        !examplePath.startsWith('ur/') &&
        !examplePath.startsWith('CCM/')

    const primaryTypeForPath = (examplePath) => {
        if (examplePath.startsWith('bar-chart/')) return 'Bar Chart'
        if (examplePath.startsWith('bivariate/')) return 'Bivariate'
        if (examplePath.startsWith('cartogram/')) return 'Cartogram'
        if (examplePath.startsWith('cartograms/')) return 'Cartogram'
        if (examplePath.startsWith('categorical/')) return 'Categorical'
        if (examplePath.startsWith('CCM/')) return 'Country Comparison'
        if (examplePath.startsWith('choropleth/')) return 'Choropleth'
        if (examplePath.startsWith('composition/')) return 'Pie Charts'
        if (examplePath.startsWith('coxcomb/')) return 'Coxcomb'
        if (examplePath.startsWith('dot-density/')) return 'Dot Density'
        if (examplePath.startsWith('flow/')) return 'Flow Map'
        if (examplePath.startsWith('miscellaneous/')) return 'Miscellaneous'
        if (examplePath.startsWith('multi-layer/')) return 'Multiple Layers'
        if (examplePath.startsWith('mushroom/')) return 'Mushroom'
        if (examplePath.startsWith('pie-charts/')) return 'Pie Charts'
        if (examplePath.startsWith('proportional/') || examplePath.startsWith('proportional-symbols/')) return 'Proportional'
        if (examplePath.startsWith('RYB/')) return 'RYB'
        if (examplePath.startsWith('sparklines/')) return 'Spark charts'
        if (examplePath.startsWith('statistics-explained/')) return 'Statistics Explained'
        if (examplePath.startsWith('stripe/')) return 'Stripe'
        if (examplePath.startsWith('trivariate/')) return 'Trivariate'
        if (examplePath.startsWith('value-by-alpha/')) return 'Value-by-alpha'
        if (examplePath.startsWith('ur/')) return 'Urban-Rural'
        if (examplePath.startsWith('waffle/')) return 'Waffle'
        return 'Other'
    }

    const secondaryTypeMatchers = [
        ['Bar Chart', /(^|[/_-])bar(?:-chart)?([/_.-]|$)/],
        ['Bivariate', /(^|[/_-])bivariate([/_.-]|$)/],
        ['Cartogram', /cartogram/],
        ['Categorical', /(^|[/_-])categorical([/_.-]|$)/],
        ['Choropleth', /(^|[/_-])choropleth([/_.-]|$)/],
        ['Coxcomb', /(^|[/_-])coxcomb([/_.-]|$)/],
        ['Dot Density', /dot-density/],
        ['Flow Map', /(^|[/_-])flow([/_.-]|$)/],
        ['Mushroom', /(^|[/_-])mushroom([/_.-]|$)/],
        ['Pie Charts', /(^|[/_-])pie([/_.-]|$)/],
        ['Proportional', /(^|[/_-])proportional([/_.-]|$)/],
        ['Spark charts', /spark/],
        ['Stripe', /(^|[/_-])stripe([/_.-]|$)/],
        ['Trivariate', /(^|[/_-])trivariate([/_.-]|$)/],
        ['Waffle', /(^|[/_-])waffle([/_.-]|$)/],
    ]

    const additionalTypesByPath = {
        'cartogram/dorling.html': 'Proportional',
        'cartogram/grid/degurba.html': 'Bar Chart',
        'cartogram/grid/grid-cartogram.html': 'Choropleth',
        'cartogram/trade-asymmetry/index.html': 'Choropleth',
        'composition/composition.html': 'Cartogram',
        'proportional-symbols/population-change.html': 'Cartogram',
        'proportional-symbols/prop-circles.html': 'Cartogram',
    }

    // many small maps side by side, one per time, place or category
    const smallMultiplePaths = ['choropleth/small_multiple.html', 'flow/flights/capital-airports.html']

    const typesForPath = (examplePath) => {
        const types = [primaryTypeForPath(examplePath)]
        const additionalType = additionalTypesByPath[examplePath]
        if (additionalType) types.push(additionalType)
        secondaryTypeMatchers.forEach(([type, pattern]) => {
            if (pattern.test(examplePath) && !types.includes(type)) types.push(type)
        })
        if (types.includes('Trivariate') && !types.includes('Choropleth')) types.push('Choropleth')
        if (smallMultiplePaths.includes(examplePath)) types.push('Small Multiples')
        return types
    }

    const typeForPath = (examplePath) => typesForPath(examplePath)[0]

    return {
        paths,
        previewPathFor,
        legacyPreviewPathFor,
        isShowcasePath,
        typeForPath,
        typesForPath,
    }
})
