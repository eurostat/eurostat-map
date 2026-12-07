import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ENCODING_OPTIONS, SETTINGS_OPTIONS, warnUnknownEncodingOptions, warnMisspelledSettings } from '../../../src/core/option-check.js'
import { typedSettings } from '../../helpers/settings-types.mjs'

const warnings = (run) => {
    const found = []
    const original = console.warn
    console.warn = (message) => found.push(message)
    try {
        run()
    } finally {
        console.warn = original
    }
    return found
}

test('every typed setting is listed, so none is reported as misspelt', () => {
    assert.deepEqual(SETTINGS_OPTIONS, typedSettings(), 'update SETTINGS_OPTIONS in src/core/option-check.js')
})

test('every typed encoding option is listed', () => {
    const source = fs.readFileSync(new URL('../../../src/types/core/encoding/EncodingConfig.d.ts', import.meta.url), 'utf8')
    const typed = [...source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^ {4}(\w+)\??:/gm)].map((m) => m[1])
    assert.ok(typed.length > 15)
    assert.deepEqual(typed.filter((name) => !ENCODING_OPTIONS.includes(name)), [])
})

test('encoding options nothing reads are reported, with the likely spelling', () => {
    const found = warnings(() => warnUnknownEncodingOptions('fill', { stat: 'a', clases: 5, palette: 'teal' }))
    assert.equal(found.length, 2)
    assert.match(found[0], /encoding\('fill'\)\.clases": did you mean "classes"/)
    assert.match(found[1], /encoding\('fill'\)\.palette"\. Options: stat,/)
})

test('misspelt settings are reported, nested ones included', () => {
    const found = warnings(() => warnMisspelledSettings('flowSettings', { maxWidht: 3, bundleSettings: { chargeStrenght: 1 }, opacity: 1 }))
    assert.equal(found.length, 2)
    assert.match(found[1], /flowSettings\.bundleSettings\.chargeStrenght": did you mean "chargeStrength"/)
})
