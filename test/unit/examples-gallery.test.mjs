// The gallery makes each card from the page itself, so every example in it needs a title and a description of its own.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const { paths, isShowcasePath } = createRequire(import.meta.url)('../../examples/scripts/example-manifest.js')

test('every gallery example has a title and a one-line description', () => {
    const incomplete = paths.filter(isShowcasePath).filter((path) => {
        const html = readFileSync(new URL('../../examples/' + path, import.meta.url), 'utf8')
        return !/<title>[^<]+<\/title>/.test(html) || !/<meta\s+name="description"\s+content="[^"]{10,}"/.test(html)
    })
    assert.deepEqual(incomplete, [], 'add <title> and <meta name="description" content="..."> to these')
})
