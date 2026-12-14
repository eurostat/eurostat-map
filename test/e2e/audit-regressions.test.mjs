// Browser checks for bugs found by the 2026-12 audit. Offline: synthetic Nuts2json and statistics.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { ORIGIN, routeFixtures, topology } from '../helpers/synthetic-nuts.mjs'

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
