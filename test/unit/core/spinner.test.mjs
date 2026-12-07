import assert from 'node:assert/strict'
import { test, mock } from 'node:test'
import { showSpinner, hideSpinner, SLOW_AFTER_MS, SLOW_LABEL } from '../../../src/core/decoration/spinner.js'

const fakeDom = () => {
    const element = () => {
        const children = {}
        return {
            classList: { add() {}, remove() {} },
            setAttribute() {},
            set innerHTML(_) {
                children['.em-loading-label'] = { textContent: '' }
            },
            querySelector: (selector) => children[selector],
            appendChild(child) {
                children['#' + child.id] = child
            },
        }
    }
    globalThis.document = { createElement: element }
    return element()
}

test('the loading overlay says it is still waiting after a while, and starts again after it was hidden', () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    try {
        const wrapper = fakeDom()
        const label = () => wrapper.querySelector('#em-loading-overlay').querySelector('.em-loading-label').textContent
        showSpinner(wrapper)
        mock.timers.tick(SLOW_AFTER_MS - 1000)
        showSpinner(wrapper) // another request does not restart the wait
        assert.equal(label(), 'Loading…')
        mock.timers.tick(1000)
        assert.equal(label(), SLOW_LABEL)
        showSpinner(wrapper)
        assert.equal(label(), SLOW_LABEL)

        hideSpinner(wrapper)
        showSpinner(wrapper)
        assert.equal(label(), 'Loading…')
        hideSpinner(wrapper)
        mock.timers.tick(SLOW_AFTER_MS)
        assert.equal(label(), 'Loading…')
    } finally {
        mock.timers.reset()
        delete globalThis.document
    }
})
