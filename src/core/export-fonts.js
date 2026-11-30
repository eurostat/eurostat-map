// An svg drawn as an image (as for a PNG) cannot load the page's web fonts: those it uses are written into it.

const clean = (family) => family.trim().replace(/^["']|["']$/g, '').toLowerCase()

/** The first font family named by each text of an svg whose styles are inlined. */
function familiesUsed(svg) {
    const families = new Set()
    svg.querySelectorAll('text, tspan').forEach((text) => {
        const family = text.style.fontFamily?.split(',')[0]
        if (family) families.add(clean(family))
    })
    return families
}

/** The page's @font-face rules, with the address each one's files are relative to. */
function fontFaceRules() {
    const found = []
    const walk = (sheet) => {
        let rules
        try {
            rules = sheet.cssRules
        } catch (e) {
            return // a sheet from elsewhere which does not allow reading
        }
        for (const rule of rules) {
            if (rule.styleSheet) walk(rule.styleSheet)
            else if (rule.constructor.name === 'CSSFontFaceRule') found.push({ rule, base: sheet.href || document.baseURI })
        }
    }
    for (const sheet of document.styleSheets) walk(sheet)
    return found
}

const dataUrl = (blob) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(blob)
    })

/**
 * Adds to an svg, as data, the web fonts its texts use. A font which cannot be fetched is left out: the picture then
 * falls back to the next font of the list, as it did before.
 * @param {SVGSVGElement} svg a clone prepared for export, with computed styles inlined
 */
export async function embedWebFonts(svg) {
    const used = familiesUsed(svg)
    if (!used.size || typeof document === 'undefined') return
    const faces = await Promise.all(
        fontFaceRules()
            .filter(({ rule }) => used.has(clean(rule.style.getPropertyValue('font-family'))))
            .map(async ({ rule, base }) => {
                const address = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(rule.style.getPropertyValue('src'))?.[1]
                if (!address) return ''
                try {
                    const response = await fetch(new URL(address, base))
                    if (!response.ok) return ''
                    const data = await dataUrl(await response.blob())
                    const property = (name) => rule.style.getPropertyValue(name)
                    return `@font-face{font-family:${property('font-family')};src:url(${data});${['font-weight', 'font-style', 'unicode-range']
                        .filter(property)
                        .map((name) => `${name}:${property(name)};`)
                        .join('')}}`
                } catch (e) {
                    return ''
                }
            })
    )
    const css = faces.join('')
    if (!css) return
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
    style.textContent = css
    svg.insertBefore(style, svg.firstChild)
}
