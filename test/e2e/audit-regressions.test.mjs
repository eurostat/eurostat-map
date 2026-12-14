// Browser checks for bugs found by the 2026-12 audit. Offline: synthetic Nuts2json and statistics.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { ORIGIN, jsonstat, routeFixtures, topology } from '../helpers/synthetic-nuts.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const HOST = '<div id="host" style="width:900px"><svg id="map"></svg></div>'
let browser
before(async () => (browser = await chromium.launch()))
after(() => browser.close())

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** A page with the built library; `routes` overrides fixtures, `query` is the page address's. */
const open = async (t, { query = '', routes } = {}) => {
    const page = await browser.newPage({ acceptDownloads: true })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    t.after(async () => {
        await page.close()
        assert.deepEqual(errors, [])
    })
    await routeFixtures(page, { root, bodyHtml: HOST })
    await page.route(ORIGIN + '/?*', (route) => route.fulfill({ contentType: 'text/html', body: HOST }))
    if (routes) await routes(page)
    await page.goto(ORIGIN + '/' + query)
    await page.addScriptTag({ url: ORIGIN + '/build/eurostatmap.js' })
    return page
}

test('setFromURL() applies the parameters of the page address', async (t) => {
    const page = await open(t, { query: '?time=2020&x=4300000&y=2700000&z=5000&lvl=1' })
    const asked = page.waitForRequest(/dissemination\/statistics/)
    const view = await page.evaluate(() => {
        const map = eurostatmap.map('choropleth').stat('v', { eurostatDatasetCode: 'x' }).encoding('fill', { stat: 'v' }).insets(false)
        map.setFromURL().build()
        return { position: map.position(), level: map.nutsLevel() }
    })
    assert.deepEqual(view, { position: { x: 4300000, y: 2700000, z: 5000 }, level: '1' })
    const url = (await asked).url()
    assert.match(url, /time=2020/)
    assert.doesNotMatch(url, /lastTimePeriod/)
})

test('a data value cannot run code from the tooltip', async (t) => {
    const page = await open(t)
    await page.evaluate(() => {
        const nasty = '<img src=x onerror="window.pwned=1"><a href="java\tscript:window.pwned=1">link</a><script>window.pwned=1</script>'
        eurostatmap
            .map('choropleth')
            .stat('v', { customData: { FR: nasty, DE: 2 } })
            .encoding('fill', { stat: 'v' })
            .nutsLevel(0)
            .insets(false)
            .transitionDuration(0)
            .build()
    })
    await page.locator('#em-nutsrg-FR').waitFor({ state: 'attached' })
    await wait(300)
    await page.locator('#em-nutsrg-FR').dispatchEvent('mouseover')
    await wait(300)
    const tooltip = page.locator('.em-tooltip')
    assert.equal(await tooltip.locator('.em-tooltip-bar').count(), 1, 'the tooltip still shows its contents')
    assert.equal(await tooltip.locator('script, [onerror], [href]').count(), 0)
    assert.equal(await page.evaluate(() => window.pwned), undefined)
})

test('an older geometry download does not overwrite a newer one', async (t) => {
    const page = await open(t, {
        routes: (p) =>
            p.route(/\/10M\/1\.json/, async (route) => {
                await wait(1000)
                await route.fulfill({ contentType: 'application/json', body: JSON.stringify(topology(1)) })
            }),
    })
    await page.evaluate(() => (window.map = eurostatmap.map('choropleth').nutsLevel(0).scale('10M').insets(false).build()))
    await page.locator('#em-nutsrg-FR').waitFor({ state: 'attached' })
    await page.evaluate(() => {
        window.map.nutsLevel(1).updateGeoData()
        window.map.nutsLevel(2).updateGeoData()
    })
    await wait(2000)
    const drawn = await page.locator('#em-nutsrg path').evaluateAll((paths) => paths.map((p) => p.id))
    assert.deepEqual(drawn, ['em-nutsrg-FR10', 'em-nutsrg-DE11', 'em-nutsrg-RS11'])
})

test('a resize redraws without asking for the statistics again, and keeps one minimap listener', async (t) => {
    const page = await open(t)
    let requests = 0
    page.on('request', (request) => /dissemination\/statistics/.test(request.url()) && requests++)
    await page.evaluate(() => {
        window.built = 0
        window.listening = new Set()
        const { addEventListener: add, removeEventListener: remove } = window
        window.addEventListener = (type, listener, options) => {
            if (type.startsWith('estatmap:zoomed')) window.listening.add(listener)
            add.call(window, type, listener, options)
        }
        window.removeEventListener = (type, listener, options) => {
            window.listening.delete(listener)
            remove.call(window, type, listener, options)
        }
        eurostatmap
            .map('choropleth')
            .stat('v', { eurostatDatasetCode: 'x' })
            .encoding('fill', { stat: 'v' })
            .nutsLevel(0)
            .insets(false)
            .minimap({ x: 0, y: 0 })
            .onBuild(() => window.built++)
            .build()
    })
    await page.waitForFunction(() => window.built === 1)
    for (const [i, width] of [600, 900, 650].entries()) {
        await page.locator('#host').evaluate((host, w) => (host.style.width = w + 'px'), width)
        await page.waitForFunction((n) => window.built === n, i + 2)
    }
    assert.equal(requests, 1)
    assert.equal(await page.evaluate(() => window.listening.size), 1)
    assert.ok(await page.locator('#em-nutsrg-FR[ecl]').count(), 'the rebuilt map is classified')
})

test('ready() rejects when onBuild throws, even with statistics arriving last', async (t) => {
    const page = await open(t, {
        routes: (p) =>
            p.route(/dissemination/, async (route) => {
                await wait(500)
                await route.fallback()
            }),
    })
    const outcome = await page.evaluate(() => {
        const map = eurostatmap
            .map('choropleth')
            .stat('v', { eurostatDatasetCode: 'x' })
            .encoding('fill', { stat: 'v' })
            .nutsLevel(0)
            .insets(false)
            .onBuild(() => {
                throw new Error('boom')
            })
            .build()
        const settled = map.ready().then(
            () => 'resolved',
            (error) => error.message
        )
        return Promise.race([settled, new Promise((resolve) => setTimeout(() => resolve('never settles'), 4000))])
    })
    assert.equal(outcome, 'boom')
})

test('maps which start together share one geometry download, and SVG export has a name', async (t) => {
    const page = await open(t)
    let requests = 0
    page.on('request', (request) => /nuts2json.*\/0\.json/i.test(request.url()) && requests++)
    await page.evaluate(async () => {
        document.body.insertAdjacentHTML('beforeend', '<svg id="second"></svg>')
        const make = (id) => eurostatmap.map('choropleth').svgId(id).nutsLevel(0).insets(false).build()
        window.map = make('map')
        await Promise.all([window.map.ready(), make('second').ready()])
    })
    assert.equal(requests, 1)
    const download = page.waitForEvent('download')
    await page.evaluate(() => window.map.exportMapToSVG())
    assert.equal((await download).suggestedFilename(), 'eurostatmap.svg')
})

test('a sparkline redraw follows the new data, on the insets too', async (t) => {
    const page = await open(t)
    await page.evaluate(() => {
        window.map = eurostatmap.map('sparkline').nutsLevel(0).insets(true).transitionDuration(0)
        window.map.statSpark({ customData: { FR: { a: 1, b: 2 }, DE: { a: 3, b: 4 }, RS: { a: -5, b: 5 } } }).build()
    })
    const charts = () =>
        page.evaluate(() => {
            const all = [...document.querySelectorAll('.em-sparkline-chart')]
            const main = all.filter((chart) => !chart.closest('.em-inset')).map((chart) => chart.parentNode.id)
            const insets = new Set(all.map((chart) => chart.closest('.em-inset')?.id).filter(Boolean))
            return { main: main.sort(), insets: insets.size, tallest: Math.max(...all.map((chart) => chart.getBBox().height)) }
        })
    await page.waitForFunction(() => document.querySelectorAll('.em-inset .em-sparkline-chart').length)
    const first = await charts()
    assert.deepEqual(first.main, ['spark_DE', 'spark_FR', 'spark_RS'], 'a series which sums to zero is drawn')
    assert.ok(first.insets > 1, 'every inset has its own charts')
    await page.evaluate(() => window.map.sparklineData({ FR: { a: 100, b: 200 }, DE: { a: ':', b: ':' }, RS: { a: 3, b: 3 } }).updateStatValues())
    await wait(300)
    const next = await charts()
    assert.deepEqual(next.main, ['spark_FR', 'spark_RS'], 'the chart of a region without data is gone')
    assert.ok(next.tallest <= 25, `the scale follows the data (tallest chart ${next.tallest}px)`)
})

for (const type of ['bar', 'waffle', 'pie']) {
    test(`a ${type} map redraws without piling up charts, on the insets too`, async (t) => {
        const page = await open(t)
        await page.evaluate((type) => {
            window.map = eurostatmap
                .map(type)
                .nutsLevel(0)
                .insets(true)
                .stat('a', { customData: { FR: 1, DE: 2, RS: 3 } })
                .stat('b', { customData: { FR: 3, DE: 2, RS: 1 } })
                .encoding('composition', { stats: ['a', 'b'] })
                .transitionDuration(0)
                .build()
        }, type)
        const chart = `.${type === 'pie' ? 'piechart' : type + 'chart'}`
        const count = () =>
            page.evaluate((chart) => {
                const inInset = [...document.querySelectorAll('.em-inset ' + chart)]
                return { all: document.querySelectorAll(chart).length, insets: new Set(inInset.map((c) => c.closest('.em-inset').id)).size }
            }, chart)
        await page.waitForFunction((chart) => document.querySelectorAll('.em-inset ' + chart).length, chart)
        await wait(300)
        const colours = await page.evaluate((chart) => new Set([...document.querySelector(chart).querySelectorAll('rect, path')].map((part) => part.getAttribute('fill'))).size, chart)
        assert.equal(colours, 2, 'each part has its own colour, without any being asked for')
        const first = await count()
        assert.ok(first.insets > 1, 'every inset has its own charts')
        await page.evaluate(() => window.map.updateStatValues())
        await wait(300)
        assert.deepEqual(await count(), first)
    })
}

test('a stripe map redraw shows the new stripes', async (t) => {
    const page = await open(t)
    await page.evaluate(() => {
        window.map = eurostatmap
            .map('stripe')
            .nutsLevel(0)
            .insets(false)
            .stat('a', { customData: { FR: 1 } })
            .stat('b', { customData: { FR: 3 } })
            .encoding('composition', { stats: ['a', 'b'] })
            .transitionDuration(0)
            .build()
    })
    const widths = () =>
        page.evaluate(() => {
            const id = /#([^")]+)/.exec(document.querySelector('#em-nutsrg-FR').style.fill)[1]
            const same = document.querySelectorAll(`[id="${id}"]`)
            return { patterns: same.length, stripes: [...document.getElementById(id).querySelectorAll('rect[code]')].map((r) => +r.getAttribute('width')) }
        })
    await page.waitForFunction(() => document.querySelector('#em-nutsrg-FR')?.style.fill.includes('url'))
    await wait(300)
    const before = await widths()
    await page.evaluate(() => {
        window.map.statData('a').setData({ FR: 3 })
        window.map.statData('b').setData({ FR: 1 })
        window.map.updateStatValues()
    })
    await wait(300)
    const next = await widths()
    assert.equal(next.patterns, 1)
    assert.deepEqual(next.stripes, [...before.stripes].reverse())
})

const NODES = `[{ id: 'FR' }, { id: 'DE' }, { id: 'RS' }]`
const nothing = (page) => page.route(/dissemination\/statistics/, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...jsonstat(route.request().url()), value: {} }) }))

for (const [name, code, routes] of [
    ['a continuous choropleth of one value', `map('choropleth').nutsLevel(0).stat({ customData: { FR: 7, DE: 7 } }).colorSchemeType('continuous').legend({})`],
    ['a mushroom map without data', `map('mushroom').stat('v1', { eurostatDatasetCode: 'x' }).stat('v2', { eurostatDatasetCode: 'y' }).legend({})`, nothing],
    ['a symbol map without data', `map('proportionalSymbol').stat('size', { eurostatDatasetCode: 'x' }).stat('color', { eurostatDatasetCode: 'y' }).legend({})`, nothing],
    ['a flow between countries on a NUTS 2 map', `map('flow').nutsLevel(2).flowGraph({ nodes: ${NODES}, links: [{ source: 'FR', target: 'DE', value: 10 }] }).legend({})`],
]) {
    test(`${name} draws without errors or NaN`, async (t) => {
        const page = await open(t, { routes })
        const messages = []
        page.on('console', (message) => message.type() === 'error' && !/no values matched|Failed to load resource/.test(message.text()) && messages.push(message.text()))
        await page.evaluate((code) => new Function('map', `window.map = ${code}.insets(true).transitionDuration(0).build()`)(eurostatmap.map), code)
        await page.waitForFunction(() => document.querySelector('#em-nutsrg path'))
        await wait(1000)
        assert.deepEqual(messages, [])
        assert.equal(await page.evaluate(() => [...document.querySelectorAll('svg text')].filter((text) => /NaN|undefined/.test(text.textContent)).length), 0)
    })
}

for (const settings of [`{}`, `{ type: 'sankey' }`, `{ edgeBundling: true }`]) {
    test(`a flow to a mistyped node id draws the rest without SVG errors ${settings}`, async (t) => {
        const page = await open(t)
        const messages = []
        page.on('console', (message) => message.type() === 'error' && !/Failed to load resource/.test(message.text()) && messages.push(message.text()))
        await page.evaluate((settings) => {
            const flowSettings = new Function(`return ${settings}`)()
            window.graph = {
                nodes: [{ id: 'ZZ' }, { id: 'DE' }, { id: 'FR' }],
                links: [{ source: 'ZZ', target: 'DE', value: 10 }, { source: 'FR', target: 'DE', value: 3 }],
            }
            eurostatmap.map('flow').nutsLevel(0).insets(false).flowGraph(window.graph).flowSettings(flowSettings).legend({}).build()
        }, settings)
        await page.locator('.em-flow-container path').first().waitFor({ state: 'attached' })
        await wait(500)
        assert.deepEqual(messages, ['could not find coordinates for ZZ'])
        assert.equal(await page.evaluate(() => window.graph.links.length), 2, 'the given graph is not changed')
        assert.equal(await page.evaluate(() => [...document.querySelectorAll('#map *')].filter((el) => [...el.attributes].some((a) => /NaN/.test(a.value))).length), 0)
    })
}

test('flow labels are not repeated by a redraw, and a place without flows has no value label', async (t) => {
    const page = await open(t)
    await page.evaluate(() => {
        window.map = eurostatmap
            .map('flow')
            .nutsLevel(0)
            .insets(false)
            .flowGraph({ nodes: [{ id: 'FR' }, { id: 'DE' }, { id: 'RS' }], links: [{ source: 'FR', target: 'DE', value: 3 }] })
            .flowSettings({ nodes: true, nodeLabels: true })
            .labels({ values: true })
            .build()
    })
    const count = () => page.evaluate(() => [document.querySelectorAll('.em-flow-node-label text').length, document.querySelectorAll('.em-flow-label text').length])
    await page.locator('.em-flow-node-label text').first().waitFor({ state: 'attached' })
    await wait(500)
    const first = await count()
    await page.evaluate(() => window.map.updateStyle())
    await wait(500)
    assert.deepEqual(await count(), first)
    assert.equal(first[1], 1)
})

test('a symbol size legend follows new data, and a switched-off max/min stays off', async (t) => {
    const page = await open(t)
    await page.evaluate(() => {
        window.map = eurostatmap
            .map('proportionalSymbol')
            .nutsLevel(0)
            .insets(false)
            .stat('size', { customData: { FR: 10, DE: 20 } })
            .stat('color', { customData: { FR: 1, DE: 2 } })
            .psSettings({ shape: 'square' })
            .legend({ colorLegend: { maxMin: false } })
            .transitionDuration(0)
            .build()
    })
    const labels = page.locator('.em-size-legend-item text')
    await labels.first().waitFor({ state: 'attached' })
    await wait(300)
    assert.deepEqual(await labels.allTextContents(), ['20', '10'])
    assert.equal(await page.locator('.em-legend-label-max').count(), 0)
    await page.evaluate(() => {
        window.map.statData('size').setData({ FR: 300, DE: 700 })
        window.map.updateStatValues()
    })
    await wait(500)
    assert.deepEqual(await labels.allTextContents(), ['700', '300'])
})

test('a part that is zero everywhere still colours the trivariate map', async (t) => {
    const page = await open(t)
    await page.evaluate(() => {
        eurostatmap
            .map('trivariateChoropleth')
            .stat('v1', { customData: { FR: 1, DE: 3 } })
            .stat('v2', { customData: { FR: 2, DE: 1 } })
            .stat('v3', { customData: { FR: 0, DE: 0 } })
            .patternFill({ regionIds: ['FR'], legendLabel: 'Note' })
            .legend({})
            .nutsLevel(0)
            .insets(false)
            .transitionDuration(0)
            .build()
    })
    await page.locator('#em-nutsrg-FR').first().waitFor({ state: 'attached' })
    await wait(500)
    const [fr, de] = await page.evaluate(() => ['FR', 'DE'].map((id) => getComputedStyle(document.getElementById('em-nutsrg-' + id)).fill))
    assert.notEqual(fr, de, 'both regions have a colour of their own')
    assert.equal(await page.locator('path.pattern-fill-overlay[ecl]').count(), 1, 'the region is hatched')
    assert.equal(await page.locator('.em-pattern-legend-item').count(), 1, 'the legend says what the hatching is')
})

test('hatching is not repeated by a redraw', async (t) => {
    const page = await open(t)
    await page.evaluate(() => {
        window.map = eurostatmap
            .map('choropleth')
            .stat('v', { customData: { FR: 1, DE: 3 } })
            .encoding('fill', { stat: 'v' })
            .patternFill({ regionIds: ['FR'] })
            .nutsLevel(0)
            .insets(false)
            .transitionDuration(0)
            .build()
    })
    await page.locator('.pattern-fill-overlay').first().waitFor({ state: 'attached' })
    await wait(300)
    const overlays = () => page.locator('.pattern-fill-overlay').count()
    const first = await overlays()
    await page.evaluate(() => window.map.updateStyle())
    await wait(300)
    assert.equal(await overlays(), first)
})
