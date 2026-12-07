import test from 'node:test'
import assert from 'node:assert/strict'
import { createReadiness, stopsTheBuild } from '../../../src/core/ready.js'

test('resolves those waiting, and those who ask afterwards', async () => {
    const readiness = createReadiness()
    const early = readiness.promise('map')
    readiness.succeed('map')
    assert.equal(await early, 'map')
    assert.equal(await readiness.promise('map'), 'map')
})

test('rejects with what onError() is given, until the next build', async () => {
    const readiness = createReadiness()
    const early = readiness.promise('map')
    readiness.fail({ type: 'data', statKey: 'density', message: 'no data' })
    await assert.rejects(early, { message: 'no data', type: 'data', statKey: 'density' })
    await assert.rejects(readiness.promise('map'), /no data/)
    readiness.reset()
    const next = readiness.promise('map')
    readiness.succeed('map')
    assert.equal(await next, 'map')
})

test('a mistake in the setup does not stop a build, a failed download does', () => {
    assert.ok(!stopsTheBuild({ type: 'data', message: 'no such statistic' }))
    assert.ok(stopsTheBuild({ type: 'data', statKey: 'density' }))
    assert.ok(stopsTheBuild({ type: 'geometry' }))
})
