// Runs the code of the documentation (tutorial, README quick start, agent skill) and checks a few API behaviours, in
// headless Chromium against the built dev bundle, offline (synthetic Nuts2json and statistics).
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { ORIGIN, jsonstat, routeFixtures } from '../helpers/synthetic-nuts.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

let browser
before(async () => (browser = await chromium.launch()))
after(async () => browser?.close())

/** A page with the bundle loaded; `maps` collects every map it creates, and `messages` what it logs. */
async function openPage({ failStatistics = false } = {}) {
    const page = await browser.newPage()
    const messages = []
    page.on('console', (m) => messages.push(`${m.type()}: ${m.text()}`))
    page.on('pageerror', (error) => messages.push(`pageerror: ${error.message}`))
    await routeFixtures(page, { root: ROOT })
    // like the real service, a request for the last time period gets one year (a later route takes precedence)
    await page.route('**/dissemination/statistics/**', (route) => {
        const url = new URL(route.request().url())
        if (url.searchParams.has('lastTimePeriod')) url.searchParams.set('time', '2021')
        url.searchParams.delete('lastTimePeriod')
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(jsonstat(url.href)) })
    })
    if (failStatistics) await page.route('**/dissemination/statistics/**', (route) => route.fulfill({ status: 500, body: '' }))
    await page.goto(ORIGIN + '/')
    await page.addScriptTag({ url: ORIGIN + '/build/eurostatmap.js' })
    await page.evaluate(() => {
        window.maps = []
        const library = window.eurostatmap // its exports are read-only: the global is replaced
        window.eurostatmap = {
            ...library,
            map: (...args) => {
                const map = library.map(...args)
                window.maps.push(map)
                return map
            },
        }
    })
    return { page, messages }
}

const complaints = (messages) => messages.filter((m) => m.startsWith('pageerror') || m.startsWith('error') || m.includes('[eurostat-map]') || /deprecated/i.test(m))

/** The scripts of the fenced code blocks of a Markdown file which build a map. */
function snippets(file, from, to) {
    let text = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n')
    if (from) text = text.slice(text.indexOf(from), to ? text.indexOf(to) : undefined)
    return [...text.matchAll(/```(html|javascript)\n([\s\S]*?)```/g)]
        .map(([, language, code]) => (language === 'html' ? [...code.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n') : code))
        .filter((code) => code.includes('.build()'))
}

const documents = {
    'docs/tutorial.md': snippets('docs/tutorial.md'),
    'README.md': snippets('README.md', '## Quick Start', '## Documentation'),
    'skills/eurostat-map/SKILL.md': snippets('skills/eurostat-map/SKILL.md'),
}

for (const [file, codes] of Object.entries(documents)) {
    test(`the code of ${file} builds its maps without complaints`, async () => {
        assert.ok(codes.length, 'no code found')
        for (const [i, code] of codes.entries()) {
            const { page, messages } = await openPage()
            await page.addScriptTag({ content: code })
            const built = await page.evaluate(() => Promise.all(window.maps.map((m) => m.ready())).then((maps) => maps.length))
            assert.ok(built, `snippet ${i + 1} made no map`)
            assert.deepEqual(complaints(messages), [], `snippet ${i + 1} of ${file}:\n${code}`)
            await page.close()
        }
    })
}

const mapWith = (setup) => `window.map = eurostatmap.map('choropleth').nutsLevel(0)${setup}.build()`

test('ready() rejects when the statistics cannot be loaded', async () => {
    const { page } = await openPage({ failStatistics: true })
    await page.addScriptTag({ content: mapWith(`.stat('density', { eurostatDatasetCode: 'demo_r_d3dens' }).encoding('fill', { stat: 'density' })`) })
    const outcome = await page.evaluate(() => window.map.ready().then(() => 'built', (error) => `${error.type} ${error.statKey}`))
    assert.equal(outcome, 'data density')
    await page.close()
})

test('a misspelt option, and insets() used as a switch, are reported', async () => {
    const { page, messages } = await openPage()
    await page.addScriptTag({
        content: `const m = eurostatmap.map('proportionalSymbol').nutsLevel(0).stat('v', { customData: { FR: 1, DE: 2 } })
            .encoding('size', { stat: 'v', rnge: [1, 9] }).psSettings({ minSise: 3 })
        m.insets()
        m.build()`,
    })
    await page.evaluate(() => window.maps[0].ready())
    const text = messages.join('\n')
    assert.match(text, /encoding\('size'\)\.rnge"/)
    assert.match(text, /psSettings\.minSise": did you mean "minSize"/)
    assert.match(text, /insets\(\) without a value only reads the setting/)
    await page.close()
})

test('statLabelsPositions moves those labels and keeps the other default positions', async () => {
    const { page } = await openPage()
    await page.addScriptTag({
        content: mapWith(
            `.stat('v', { customData: { FR: 1, DE: 2 } }).encoding('fill', { stat: 'v' }).labels({ values: true, statLabelsPositions: { FR: { x: 1, y: 2 } } })`
        ),
    })
    const positions = await page.evaluate(() => window.map.ready().then(() => window.map.labels().statLabelsPositions))
    assert.deepEqual(positions.FR, { x: 1, y: 2 })
    assert.ok(positions.DE && positions.XK, 'the default positions are gone')
    await page.close()
})

test('maps sharing the thresholds of a diverging scale share its colours, whatever their data', async () => {
    const { page } = await openPage()
    const colours = []
    for (const data of ['{ FR: 1, DE: 5 }', '{ FR: -5, DE: 5 }', '{ FR: -5, DE: -1 }']) {
        await page.evaluate(() => (document.getElementById('map').innerHTML = ''))
        await page.addScriptTag({
            content: mapWith(`.stat('v', { customData: ${data} }).encoding('fill', { stat: 'v', thresholds: [-2, 0, 2], range: 'sienna-teal' }).pointOfDivergence(0)`),
        })
        colours.push(await page.evaluate(() => window.map.ready().then(() => window.map.colors())))
    }
    assert.equal(colours[0].length, 4)
    assert.deepEqual(colours[1], colours[0])
    assert.deepEqual(colours[2], colours[0])
    await page.close()
})

test('the newer method and config names do what the old ones do', async () => {
    const { page, messages } = await openPage()
    await page.addScriptTag({
        content: `const m = eurostatmap.map('choropleth', { resolution: '10M', noDataFill: '#123456' }).nutsLevel(0)
            .showGraticule(true).stat('v', { customData: { FR: 1, DE: 2 } }).encoding('fill', { stat: 'v', classes: 2 })
        m.build()`,
    })
    const seen = await page.evaluate(() =>
        window.maps[0].ready().then((m) => [m.scale(), m.resolution(), m.noDataFillStyle(), m.drawGraticule(), typeof m.classFills()])
    )
    assert.deepEqual(seen, ['10M', '10M', '#123456', true, 'function'])
    assert.deepEqual(complaints(messages), [])
    await page.close()
})

test('the unit of a network dataset is shown in the tooltips of a flow map', async () => {
    const { page } = await openPage()
    await page.addScriptTag({
        content: `const nodes = [{ id: 'FR', x: 3700000, y: 2700000 }, { id: 'DE', x: 4300000, y: 3100000 }]
            eurostatmap.map('flow').nutsLevel(0).stat('trade', { nodes, links: [{ source: 'FR', target: 'DE', value: 7 }], unitText: 'lorries' })
                .encoding('width', { stat: 'trade' }).encoding('size', { stat: 'trade' }).build()`,
    })
    await page.waitForSelector('#map .em-node-circle')
    const tooltips = await page.evaluate(() =>
        ['#map .em-flow-link', '#map .em-node-circle'].map((selector) => {
            const element = document.querySelector(selector)
            element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
            const text = document.querySelector('.em-tooltip').textContent
            element.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
            return text
        })
    )
    tooltips.forEach((text) => assert.match(text, /lorries/))
    await page.close()
})

test('value-by-alpha: the opacity encoding has its legend and reaches the insets', async () => {
    const { page } = await openPage()
    await page.addScriptTag({
        content: `eurostatmap.map('valueByAlpha').nutsLevel(0).insets(true).transitionDuration(0)
            .stat('v', { customData: { FR: 5, DE: 9 } }).stat('people', { customData: { FR: 10, DE: 20 }, unitText: 'lorem' })
            .encoding('fill', { stat: 'v' }).encoding('opacity', { stat: 'people' }).opacityScale((n) => n / 40)
            .legend({ alphaLegend: { values: [0, 40], labels: ['none', 'many'] } }).build()`,
    })
    await page.waitForSelector('.em-alpha-legend-step')
    const result = await page.evaluate(() => ({
        legend: document.querySelector('.em-alpha-legend').textContent,
        opacities: [...document.querySelectorAll('g.em-nutsrg path')].filter((p) => p.__data__?.properties.id === 'DE').map((p) => p.style.opacity),
        marked: document.querySelectorAll('svg.em--alpha, svg .em--alpha').length,
    }))
    assert.equal(result.legend, 'loremnonemany')
    assert.ok(result.opacities.length && result.opacities.every((o) => o === '0.5'), result.opacities.join())
    assert.ok(result.marked > 1, 'insets are styled too')
    await page.close()
})

test("overrides on: 'regions' colours the regions of a category on a proportional symbol map, not the symbols", async () => {
    const fills = []
    for (const on of ['regions', 'symbols']) {
        const { page } = await openPage()
        await page.addScriptTag({
            content: `eurostatmap.map('proportionalSymbol').nutsLevel(0).transitionDuration(0).stat('v', { customData: { FR: 5, DE: '-' } })
                .encoding('size', { stat: 'v' })
                .encoding('color', { overrides: { on: '${on}', categories: { '-': { fill: 'rgb(1, 2, 3)', label: 'None' } } } }).build()`,
        })
        fills.push(
            await page.evaluate(() =>
                window.maps[0].ready().then(() => {
                    const region = [...document.querySelectorAll('#map g.em-nutsrg path')].find((p) => p.__data__.properties.id === 'DE')
                    return [window.maps[0].categoryOnSymbols(), getComputedStyle(region).fill]
                })
            )
        )
        await page.close()
    }
    assert.deepEqual(fills[0], [false, 'rgb(1, 2, 3)'])
    assert.equal(fills[1][0], true)
    assert.notEqual(fills[1][1], 'rgb(1, 2, 3)')
})
