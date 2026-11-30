// A button which appears while the map is zoomed or panned and takes it back to its first view: on a touch screen
// without zoom buttons there is otherwise no quick way out. Enabled with map.resetViewButton(true).
// It is an HTML element, so that a page can place it where the reader will see it (class em-reset-view).
import { zoomIdentity } from 'd3-zoom'

export function updateResetViewButton(map, transform) {
    const svg = map.svg_?.node?.()
    const host = svg?.parentNode
    if (!host) return
    let button = host.querySelector(':scope > .em-reset-view')
    if (!map.resetViewButton_) return button?.remove()
    const moved = Math.abs(transform.k - 1) > 1e-6 || Math.hypot(transform.x, transform.y) > 0.5
    if (!button) {
        if (!moved) return
        button = document.createElement('button')
        button.type = 'button'
        button.className = 'em-reset-view'
        host.appendChild(button)
    }
    button.textContent = typeof map.resetViewButton_ === 'string' ? map.resetViewButton_ : 'Reset view'
    const reset = () => map.svg_.transition().duration(400).call(map.__zoomBehavior.transform, zoomIdentity)
    button.onclick = reset
    // on the touch itself: a phone may not send the click which should follow it
    button.ontouchend = (event) => {
        event.preventDefault()
        reset()
    }
    button.hidden = !moved
}
