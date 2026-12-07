const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', '..')
const EXAMPLES_DIR = path.join(ROOT, 'examples')
const MANIFEST_PATH = path.join(__dirname, 'example-manifest.js')

function toPosix(filePath) {
    return filePath.split(path.sep).join('/')
}

function collectExampleHtmlFiles(dirPath) {
    let out = []

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
        const absPath = path.join(dirPath, entry.name)

        if (entry.isDirectory()) {
            out = out.concat(collectExampleHtmlFiles(absPath))
            continue
        }

        if (!entry.isFile() || !entry.name.endsWith('.html')) continue

        const relPath = toPosix(path.relative(EXAMPLES_DIR, absPath))
        if (relPath === 'index.html' || relPath === 'view.html') continue

        out.push(relPath)
    }

    return out
}

function stringifyPaths(paths) {
    return paths.map((p) => `        '${p}',`).join('\n')
}

function buildManifestContent(paths) {
    return `;(function (root, factory) {
    const manifest = factory()

    if (typeof module === 'object' && module.exports) {
        module.exports = manifest
    }

    root.eurostatMapExamples = manifest
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
    const paths = [
${stringifyPaths(paths)}
    ]

    const previewPathFor = (examplePath) => './img/previews/' + examplePath.replace(/\\.html$/, '.png')

    const legacyPreviewPathFor = (examplePath) => {
        const basename = examplePath.split('/').pop() || ''
        return './img/previews/' + basename.replace(/\\.html$/, '.png')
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
`
}

function safeLoadCurrentPaths() {
    try {
        // Remove from module cache so reruns in the same node process stay fresh.
        delete require.cache[require.resolve('./example-manifest')]
        const current = require('./example-manifest')
        return Array.isArray(current.paths) ? current.paths : []
    } catch {
        return []
    }
}

function main() {
    const currentPaths = safeLoadCurrentPaths()
    const nextPaths = collectExampleHtmlFiles(EXAMPLES_DIR).sort((a, b) => a.localeCompare(b))

    const currentSet = new Set(currentPaths)
    const nextSet = new Set(nextPaths)

    const added = nextPaths.filter((p) => !currentSet.has(p))
    const removed = currentPaths.filter((p) => !nextSet.has(p))

    const nextContent = buildManifestContent(nextPaths)
    fs.writeFileSync(MANIFEST_PATH, nextContent, 'utf8')

    console.log(`[update-examples-manifest] Wrote ${nextPaths.length} paths to examples/scripts/example-manifest.js`)
    if (added.length > 0) console.log('[update-examples-manifest] Added:\n' + added.join('\n'))
    if (removed.length > 0) console.log('[update-examples-manifest] Removed:\n' + removed.join('\n'))
    if (added.length === 0 && removed.length === 0) console.log('[update-examples-manifest] No path changes detected.')
}

main()
