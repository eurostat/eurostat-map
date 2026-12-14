import { csv } from 'd3-fetch'
import { getEstatDataURL } from './utils'
import JSONstat from 'jsonstat-toolkit'
import { csvToIndex, jsonstatToIndex } from './utils'
import { showEurostatApiErrorToast } from './toast'
import { warnMisspelledOptions, suggestOption } from './option-check.js'

const EUROSTAT_API_DOWN_MESSAGE =
    'The Eurostat data service is currently unavailable, possibly for maintenance (announced on ec.europa.eu/eurostat). Please try again later.'
const OFFLINE_MESSAGE = 'No internet connection: the statistical data could not be loaded.'

/** Whether a code is a total over several countries (EU27_2020, EA20, EEA30_2007, EFTA) rather than a place. */
export const isAggregate = (id) => /^(EU|EA|EEA|EFTA)($|[\d_])/.test(id)

/** Build an error whose message can be shown to the end user as it is. */
const userFacingError = function (message, cause) {
    const err = new Error(message)
    err.userMessage = message
    if (cause) err.cause = cause
    return err
}

/**
 * Fetch a JSON-stat response from the Eurostat API, turning the failures a browser reports
 * opaquely into errors with a message for the end user (err.userMessage).
 *
 * When the API is down, the EC proxy answers with a 307 redirect to https://sorry.ec.europa.eu/
 * (an HTML page, without CORS headers). A browser follows it, blocks the response and rejects
 * with a bare TypeError ("Failed to fetch", "Load failed", "NetworkError when attempting to
 * fetch resource" depending on the browser), with no status code to look at.
 *
 * @param {string} url
 * @returns {Promise<object>}
 */
const fetchEurostatJSON = async function (url) {
    let response
    try {
        response = await fetch(url)
    } catch (cause) {
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false
        throw userFacingError(offline ? OFFLINE_MESSAGE : EUROSTAT_API_DOWN_MESSAGE, cause)
    }

    // The API reports its own errors (unknown dataset, invalid filter...) as JSON with a 4xx status.
    let data
    try {
        data = await response.json()
    } catch (cause) {
        data = undefined
    }
    if (data && typeof data === 'object' && (response.ok || data.error)) return data

    // Not JSON: a maintenance or error page (also where a followed redirect lands outside a browser).
    if (!response.ok && response.status < 500 && response.status !== 429) {
        throw userFacingError('Eurostat API request failed: ' + response.status + ' ' + response.statusText)
    }
    throw userFacingError(EUROSTAT_API_DOWN_MESSAGE)
}

/** Every option of a stat() config. */
export const STAT_OPTIONS = [
    'eurostatDatasetCode',
    'filters',
    'precision',
    'csvURL',
    'geoCol',
    'valueCol',
    'unitText',
    'preprocess',
    'transform',
    'label',
    'labels',
    'code',
    'customData',
    'categoryParameter',
    'categoryCodes',
    'categoryLabels',
    'categoryColors',
    'totalCode',
    'dates',
]

/** @typedef {import('../types/core/stat/StatData').StatData} StatData */
/** @typedef {import('../types/core/stat/StatConfig').StatConfig} StatConfig */

/**
 * Creates a statistical dataset for use with a eurostat-map instance.
 * @param {StatConfig} [config]
 * @returns {StatData}
 */
export const statData = function (config) {
    //build stat data object
    const out = {}

    out.__data = undefined //for debugging

    //out.maxNumberOfDecimalsInDataset = undefined

    /**
     * The statistical values, indexed by NUTS id.
     * Each stat value is an object {value,status}.
     */
    out._data_ = undefined

    // optional preprocessing and transform hooks
    out.preprocess_ = undefined // optional (regionId, value, entry) => newValue | {value,status} | null/undefined/false to filter out
    out.transform_ = undefined // optional (value) => value function

    const applyPreprocessAndTransform = function () {
        if (!out._data_) return

        // preprocess first: allows filtering and value/status editing with region context
        if (out.preprocess_) {
            Object.keys(out._data_).forEach((regionId) => {
                const entry = out._data_[regionId]
                if (!entry || typeof entry !== 'object') return

                const next = out.preprocess_(regionId, entry.value, entry)

                // explicit filter out
                if (next === null || next === undefined || next === false) {
                    delete out._data_[regionId]
                    return
                }

                // allow replacing full stat entry when returning { value, status? }
                if (typeof next === 'object' && next !== null && Object.prototype.hasOwnProperty.call(next, 'value')) {
                    out._data_[regionId] = next
                    return
                }

                // otherwise treat return value as the new entry value
                entry.value = next
            })
        }

        // preserve existing transform semantics: apply to non-null, non-":" values
        if (out.transform_) {
            Object.values(out._data_).forEach((entry) => {
                if (entry && entry.value != null && entry.value !== ':') {
                    entry.value = out.transform_(entry.value)
                }
            })
        }
    }

    /**
     * Return the stat value {value,status} from a nuts id.
     * If no argument is specified, returns the entire index.
     * @param {*} nutsId
     */
    out.get = (nutsId) => {
        if (!nutsId) {
            return out._data_
        } else {
            if (out._data_) {
                return out._data_[nutsId]
            } else {
                return undefined
            }
        }
    }

    /**
     * Return the stat value from a nuts id.
     * @param {*} nutsId
     */
    out.getValue = (nutsId) => {
        const s = out.get(nutsId)
        return s ? s.value : undefined
    }

    /**
     * Set a stat value from a nuts id.
     *
     * @param {String} nutsId
     * @param {Object || String || Number} stat The new statistical data. The format can be either {value:34.324,status:"e"} or a the value only.
     */
    out.set = (nutsId, stat) => {
        out._data_ = out._data_ || {}
        const s = out._data_[nutsId]

        // A stat object is {value, status}. Test for the key, not for a truthy value:
        // `stat.value ? ...` treated {value: 0} as a bare value and nested the whole object.
        const isStatObject = stat !== null && typeof stat === 'object' && 'value' in stat

        if (s) {
            if (isStatObject) {
                s.value = stat.value
                s.status = stat.status
            } else {
                // be careful here setting values here, we need to maintain strings with trailing zeros because in JSON 1.0 === 1 and they are removed. User might want stats labels with trailing zeros.
                s.value = stat
                //s.value = isNaN(+stat) ? stat : +stat
            }
        } else {
            // be careful here setting values here, we need to maintain strings with trailing zeros because in JSON 1.0 === 1 and they are removed. User might want stats labels with trailing zeros.
            out._data_[nutsId] = isStatObject ? stat : { value: stat }
            //out._data_[nutsId] = stat.value ? stat : { value: isNaN(+stat) ? stat : +stat}
        }
        return out
    }

    /**
     * Set statistical data, already indexed by nutsId.
     *
     * @param {Object} data Something like: { "PT":0.2, "LU":0.6, ...}, or with status: { "PT": {value:0.2, status:"e"}, "LU":0.6, ...}
     */
    out.setData = (data) => {
        out.__data = data // for debugging
        out._data_ = {} // overwrite existing data
        Object.keys(data).forEach((nutsId) => out.set(nutsId, data[nutsId]))
        applyPreprocessAndTransform()
        return out
    }

    //eg for sparklines
    out.setManualMultiDate = function (dataObject) {
        out._data_ = out._data_ || {}

        for (const regionId in dataObject) {
            const dateValueMap = dataObject[regionId]
            out._data_[regionId] = {}

            for (const date in dateValueMap) {
                const value = dateValueMap[date]
                out._data_[regionId][date] = { value: value }
            }
        }

        return out
    }

    out.hasData = function () {
        return out._data_ != undefined && Object.keys(out._data_).length > 0
    }

    out.hasNumericData = function () {
        if (!out._data_) return false

        return Object.values(out._data_).some((d) => Number.isFinite(+d.value))
    }

    /** The entries of places: a total such as EU27_2020 is not one, and would distort classes, sizes and max/min. */
    const placeEntries = () => Object.entries(out._data_).filter(([id]) => !isAggregate(id))
    const placeStats = () => placeEntries().map(([, s]) => s)

    /** Return all stat values as an array. This can be used to classify the values. */
    out.getArray = function () {
        if (out.hasData()) {
            return placeStats()
                .map((s) => s.value)
                .filter((s) => s == 0 || s)
        }
    }

    /** Return stat unique values. This can be used for categorical maps. */
    out.getUniqueValues = function () {
        if (out.hasData()) {
            return Object.values(out._data_)
                .map((s) => s.value)
                .filter((item, i, ar) => ar.indexOf(item) === i)
        }
    }
    /** The values that are numbers (not ':', empty or other text). */
    const numericValues = () =>
        placeStats()
            .map((s) => s.value)
            .filter((v) => v !== '' && v !== null && v !== ':' && Number.isFinite(Number(v)))
            .map(Number)
    /** Get min value. */
    out.getMin = function () {
        if (out.hasNumericData()) {
            return numericValues().reduce((acc, v) => Math.min(acc, v), Infinity)
        }
    }
    /** Get max value. */
    out.getMax = function () {
        if (out.hasNumericData()) {
            return numericValues().reduce((acc, v) => Math.max(acc, v), -Infinity)
        }
    }
    /** Get max value region. */
    out.getMaxRegionId = function () {
        if (out.hasNumericData()) {
            let maxVal = -Infinity
            let maxRegion = null
            for (const [regionId, s] of placeEntries()) {
                const val = s.value
                if (val != null && val !== ':' && val > maxVal) {
                    maxVal = val
                    maxRegion = regionId
                }
            }
            return maxRegion
        }
    }
    /** Get min value region. */
    out.getMinRegionId = function () {
        if (out.hasNumericData()) {
            let minVal = Infinity
            let minRegion = null
            for (const [regionId, s] of placeEntries()) {
                const val = s.value
                if (val != null && val !== ':' && val < minVal) {
                    minVal = val
                    minRegion = regionId
                }
            }
            return minRegion
        }
    }

    /** Check if the stat data is ready. */
    out.isReady = function () {
        return out.hasData()
    }

    /** Some metadata */
    out.metadata = undefined

    //a text for the statitics unit of measure, to be shown in the tooltip
    out.unitText_ = undefined

    /**
     * Retrieve stat data from remote data sources.
     *
     * @param {*} nutsLevel
     * @param {*} callback
     */
    out.retrieveFromRemote = function (nutsLevel, lang, callback) {
        if (out.eurostatDatasetCode_) updateEurobase(nutsLevel, lang, callback)
        else if (out.csvURL_) updateCSV(callback)
        else {
            // a misspelt data source leaves the map with nothing to load
            const typo = Object.keys(config || {}).find((key) => ['eurostatDatasetCode', 'csvURL'].includes(suggestOption(key, STAT_OPTIONS)))
            if (typo && callback) callback(userFacingError(`stat() option "${typo}": did you mean "${suggestOption(typo, STAT_OPTIONS)}"?`))
        }
        return out
    }

    //TODO decompose into Eurobase/jsonstat and CSV types ?

    /**
     * Eurobase/jsonstat data source
     * See https://ec.europa.eu/eurostat/web/json-and-unicode-web-services/getting-started/rest-request
     */

    /** The Eurobase dataset code */
    out.eurostatDatasetCode_ = undefined
    /** The Eurobase code */
    out.filters_ = { lastTimePeriod: 1 }
    /** The precision (number of decimal places) */
    out.precision_ = 2
    /** Dataset label/name */
    out.label_ = undefined

    /**
     * Return promise for Eurobase/jsonstat data.
     */
    const getEurobasePromise = function (nutsLevel, lang) {
        //set precision //DEPRECATED 16/11/2021 https://ec.europa.eu/eurostat/online-help/public/en/NAVIGATION_WDDSTranslator_migration_en/#DECOMMISSION
        //out.filters_["precision"] = out.precision_;
        //select only required geo groups, depending on the specified nuts level.
        //an explicit geo or geoLevel already set by the caller (e.g. a stat() config's filters)
        //is always respected as-is - it reflects a deliberate choice (like a NUTS-level dropdown
        //re-fetch) and must not be silently overwritten by the map's own nutsLevel_.
        if (!out.filters_.geo && !out.filters_.geoLevel) {
            if (nutsLevel === 'mixed') {
                // Mixed-level maps need all available NUTS levels from the dataset.
                delete out.filters_.geoLevel
            } else {
                out.filters_['geoLevel'] = nutsLevel + '' === '0' ? 'country' : 'nuts' + nutsLevel
            }
        }

        //force filtering of euro-geo-aggregates
        //out.filters_["filterNonGeo"] = 1; //DEPRECATED 16/11/2021

        //retrieve stat data from Eurostat API
        return fetchEurostatJSON(getEstatDataURL(out.eurostatDatasetCode_, out.filters_, lang))
    }

    //for eurobase statistical data to retrieve from Eurostat API
    const updateEurobase = function (nutsLevel, lang, callback) {
        //erase previous data
        out._data_ = null

        getEurobasePromise(nutsLevel, lang)
            .then(function (data___) {
                if (data___.error) {
                    const label = data___.error[0]?.label || 'Eurostat API request failed.'
                    showEurostatApiErrorToast('Eurostat API request failed: ' + label)
                    console.error('Error retrieving Eurostat data: ' + label)
                    // Caller's loading counter (which drives the spinner overlay) only decrements
                    // inside this callback - skipping it on an API-reported error left the spinner
                    // spinning forever even though the request itself completed.
                    if (callback) callback(userFacingError('Eurostat API request failed: ' + label))
                    return
                }
                //decode stat data
                const jsd = JSONstat(data___)

                //store jsonstat metadata
                out.metadata = {
                    label: jsd.label,
                    href: jsd.href,
                    source: jsd.source,
                    updated: jsd.updated,
                    extension: jsd.extension,
                }
                out.metadata.time = jsd.Dimension('time').id[0]

                // the label of the category shown in each dimension, which tells two variables of one dataset apart
                out.metadata.dimensions = {}
                const used = {}
                jsd.id?.forEach((dimension) => {
                    if (dimension !== 'geo') used[dimension] = jsd.Dimension(dimension).id[0]
                })

                out.metadata.dimensionNames = {}
                jsd.id?.forEach((dimension) => (out.metadata.dimensionNames[dimension] = jsd.Dimension(dimension).label))

                //index
                out._data_ = jsonstatToIndex(jsd, (choices) => {
                    choices.forEach((c) => (used[c.dimension] = c.used))
                    const time = choices.find((c) => c.dimension === 'time')
                    if (time) out.metadata.time = time.used
                    const list = choices.map((c) => `"${c.dimension}" has ${c.count} values, using "${c.used}"`).join('; ')
                    console.warn(
                        `[eurostat-map] ${out.eurostatDatasetCode_}: more than one value per region (${list}). Set these in the stat() filters to choose.`
                    )
                })
                //TODO: use maybe https://github.com/badosa/JSON-stat/blob/master/utils/fromtable.md to build directly an index ?

                Object.entries(used).forEach(([dimension, code]) => {
                    out.metadata.dimensions[dimension] = jsd.Dimension(dimension).Category(code)?.label || code
                })

                //handle null values
                // #172 when using jsonstat-toolkit, values of null mean 'no data' and are converted to ":"
                Object.keys(out._data_).forEach((k) => {
                    // Handle case where entire entry is null
                    if (out._data_[k] === null) {
                        out._data_[k] = { value: ':' }
                    } else if (out._data_[k].value === null) {
                        // Handle case where entry exists but value is null
                        out._data_[k].value = ':'
                    }
                })

                //e.g. PTZZ
                removeNonGeoRegions(out._data_)

                applyPreprocessAndTransform()

                const values = Object.values(out._data_)
                if (!values.some((v) => v && v.value !== ':')) {
                    const message = `${out.eurostatDatasetCode_}: no values matched these filters.`
                    console.warn('[eurostat-map] ' + message)
                    if (callback) callback(userFacingError(message))
                    return
                }

                if (callback) callback()
            })
            .catch(function (err) {
                const message = err?.userMessage || 'Eurostat API request failed: ' + (err?.message || 'the response could not be read.')
                showEurostatApiErrorToast(message)
                console.error('Error retrieving Eurostat data: ' + message, err)
                // Same reasoning as the data___.error branch above: a rejected fetch must still
                // run the callback or the spinner never hides.
                if (callback) callback(userFacingError(message, err))
            })
    }

    /** Filter out pseudo-regions with no geographic location (e.g. PTZZ, ESZZ). */
    const removeNonGeoRegions = (data) => {
        Object.keys(data).forEach((k) => {
            if (k.toUpperCase().endsWith('ZZ')) delete data[k]
        })
    }

    /**
     * Return the time stamp of the jsonstat dataset.
     */
    out.getTime = function () {
        const t = out.filters_.time
        // several requested periods: the map shows one of them, recorded in the metadata
        if (t && !Array.isArray(t)) return t
        if (!out._data_) return
        return out.metadata.time
    }

    /**
     * CSV data source
     */

    /** The CSV file URL */
    out.csvURL_ = undefined
    /** The CSV column with the NUTS ids */
    out.geoCol_ = 'geo'
    /** The CSV column with the statistical values */
    out.valueCol_ = 'value'

    /**
     * Return promise for CSV data.
     */
    const getCSVPromise = function (nutsLevel) {
        return csv(out.csvURL_)
    }

    //for statistical data to retrieve from CSV file
    const updateCSV = function (callback) {
        //erase previous data
        out._data_ = null

        //retrieve csv data
        getCSVPromise()
            .then(function (data___) {
                const columns = data___.columns || []
                const missing = [out.geoCol_, out.valueCol_].filter((c) => !columns.includes(c))
                if (missing.length) {
                    const message = `CSV column "${missing.join('", "')}" not found in ${out.csvURL_}. Columns: ${columns.join(', ')}.`
                    console.error('[eurostat-map] ' + message)
                    if (callback) callback(userFacingError(message))
                    return
                }

                //decode stat data
                out._data_ = csvToIndex(data___, out.geoCol_, out.valueCol_)

                //store some metadata
                out.metadata = { href: out.csvURL_ }

                applyPreprocessAndTransform()

                if (callback) callback()
            })
            .catch(function (err) {
                // Same reasoning as updateEurobase's .catch: a rejected fetch must still run the
                // callback, or the caller's loading counter never decrements and the spinner spins forever.
                const message = err?.message || 'Network or parsing error while retrieving CSV data.'
                showEurostatApiErrorToast('CSV data request failed: ' + message)
                console.error('Error retrieving CSV data:', err)
                if (callback) callback(userFacingError('CSV data request failed: ' + message, err))
            })
    }

    /**
     * Definition of getters/setters for all previously defined attributes.
     * Each method follow the same pattern:
     *  - There is a single method as getter/setter of each attribute. The name of this method is the attribute name, without the trailing "_" character.
     *  - To get the attribute value, call the method without argument.
     *  - To set the attribute value, call the same method with the new value as single argument.
     */
    ;['unitText_'].forEach(function (att) {
        out[att.substring(0, att.length - 1)] = function (v) {
            if (!arguments.length) return out[att]
            out[att] = v
            return out
        }
    })

    //override attribute values with config values
    if (config) warnMisspelledOptions(config, STAT_OPTIONS, 'stat')
    if (config) for (let key in config) out[key + '_'] = config[key]

    return out
}
