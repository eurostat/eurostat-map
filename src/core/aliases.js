// Consistent names for methods and config keys whose old names remain: IMAGE, exported maps and most users call those.

/** new name -> the name it stands for */
export const ALIASES = {
    resolution: 'scale', // of the boundaries: '60M', '20M'... (`scale` also means a value scale in encodings)
    showGraticule: 'drawGraticule',
    showCoastalMargin: 'drawCoastalMargin',
    insetsBoxPosition: 'insetBoxPosition',
    insetsBoxPadding: 'insetBoxPadding',
    insetsBoxWidth: 'insetBoxWidth',
    insetsScale: 'insetScale',
    insetsZoomExtent: 'insetZoomExtent',
    noDataFill: 'noDataFillStyle',
    classFills: 'classToFillStyle',
}

/**
 * Adds each new name as a method which calls the old one on the same object, looked up at call time: map types add and
 * replace methods after the map is created.
 */
export function attachAliases(target) {
    Object.entries(ALIASES).forEach(([name, original]) => {
        target[name] = function (...args) {
            return this[original](...args)
        }
    })
    return target
}

/** A config with the new names turned into the old ones, which the library reads. The caller's object is not changed. */
export function resolveAliases(config) {
    if (!config || typeof config !== 'object' || !Object.keys(ALIASES).some((name) => name in config)) return config
    const out = { ...config }
    Object.entries(ALIASES).forEach(([name, original]) => {
        if (!(name in out)) return
        if (out[original] === undefined) out[original] = out[name]
        delete out[name]
    })
    return out
}
