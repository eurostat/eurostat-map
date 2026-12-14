import { checkMapSetup } from './setup-check.js'
import { executeForAllInsets, getURLParameterByName } from './utils'
import { isCompact, observeContainer } from './layout-profile'
import * as StatisticalData from './stat-data'
import * as Legend from '../legend/legend'
import { select } from 'd3-selection'
import * as tp from '../tooltip/tooltip'
import { hideSpinner, showSpinner } from './decoration/spinner'
import { hideCollidingLabels } from './decoration/label-layout'
import { attachStatChannels, attachStatAccessors } from './stat-api'
import { createMapInstance, updateGeoMapTemplate } from './map-instance'
import { refreshCentroids } from './geo/centroids'
import { exportMapToPNG, exportMapToSVG } from './export'
import { buildGridCartogramBase } from './cartograms'
import { reportMapError } from './errors'
import { createReadiness } from './ready'
import { attachAliases } from './aliases'
import { warnMisspelledOptions } from './option-check'
import { prefersReducedMotion, setupLegendNavigation } from './accessibility'
import { createLayer, makeMapSelfLayer } from './layer'
import { getRole, isLayerTypeRegistered, getLayerType } from './layer-registry'

/** @typedef {import('../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../types/core/MapConfig').MapConfig} MapConfig */
/** @typedef {import('../types/core/stat/StatConfig').StatConfig} StatConfig */
/** @typedef {import('../types/core/stat/StatData').StatData} StatData */
/** @typedef {import('../types/legend/LegendConfig').LegendConfig} LegendConfig */

/**
 * @param {MapConfig} config
 * @param {boolean} withCenterPoints
 * @param {string} mapType
 * @returns {MapInstance}
 */
export const createStatMap = function (config, withCenterPoints, mapType) {
    //build stat map from map template
    const out = createMapInstance(config, withCenterPoints, mapType)
    attachAliases(out)

    // build-completion latch
    out._geoDone_ = false
    out._statDone_ = false
    out._finalized_ = false
    out._readiness = createReadiness()

    /**
     * Resolves with the map when the build has finished (as onBuild()), and rejects when its boundaries or statistics
     * cannot be loaded (as onError()): `await map.build().ready()`.
     * @returns {Promise<object>}
     */
    out.ready = () => out._readiness.promise(out)

    const tryFinalize = function () {
        if (out._finalized_) return
        if (!out._geoDone_ || !out._statDone_) return
        out._finalized_ = true
        // the title, subtitle and legend are drawn after the labels, so only now can collisions with them be judged
        hideCollidingLabels(out)
        // a callback that throws must not leave ready() waiting for ever
        try {
            if (out.onBuild()) out.onBuild()(out)
        } catch (e) {
            console.error('[eurostat-map] The onBuild callback failed:', e)
            reportMapError(out, { type: 'render', message: e?.message || String(e), cause: e })
        }
        out._readiness.succeed(out)
    }

    // render scheduling flag
    let _renderScheduled = false
    // updateGeoData() bookkeeping: the latest call, and how many of its targets (main map and
    // insets) have not reported their geometry yet
    let _geoGeneration = 0
    let _geoTargetsPending = 0
    out._loadingGeoCount_ = 0
    out._loadingStatCount_ = 0

    const countGeoUpdateTargets = function (map) {
        let count = 1

        if (!map?.insetTemplates_) return count

        executeForAllInsets(map.insetTemplates_, map.svgId_, (inset) => {
            count += countGeoUpdateTargets(inset)
        })

        return count
    }

    attachStatChannels(out)

    // ── Layer 0 facade + thematic API ─────────────────────────────────────────────
    // The map is its own layer 0 until its type is migrated to a real Layer (Phase 3+).
    // makeMapSelfLayer installs the (relocated) encoding API onto the map.
    makeMapSelfLayer(out)

    // ── Layer stack ───────────────────────────────────────────────────────────────
    out.layers_ = mapType ? [out] : [] // facade: the map is its own layer 0 if type specified, empty stack if not
    out.activeLayerIndex_ = 0

    out.activeLayer = () => out.layers_[out.activeLayerIndex_]

    out.layer = function (ref) {
        if (ref == null) return out.activeLayer()
        if (typeof ref === 'number') return out.layers_[ref]
        return out.layers_.find((l) => l.id === ref || l.layerId_ === ref)
    }

    out.activeLayerIndex = function (i) {
        if (!arguments.length) return out.activeLayerIndex_
        out.activeLayerIndex_ = i
        return out
    }

    out.addLayer = function (typeOrConfig, config) {
        const cfg = typeof typeOrConfig === 'string' ? { type: typeOrConfig, ...(config || {}) } : { ...typeOrConfig }
        const role = cfg.role || getRole(cfg.type)
        const addingBase = role === 'base'
        const onlyFacade = out.layers_.length === 1 && out.layers_[0] === out

        // A real base replaces the self-facade base.
        if (addingBase && onlyFacade && out.role === 'base') out.layers_ = []

        // Enforce: at most one base.
        if (addingBase && out.layers_.some((l) => l.role === 'base')) {
            console.error(`[eurostat-map] A base layer already exists; ignoring extra base layer "${cfg.type}".`)
            return out.activeLayer()
        }

        // Real Layer path is only available for REGISTERED types (Phase 3+).
        if (!isLayerTypeRegistered(cfg.type)) {
            console.error(
                `[eurostat-map] Layer type "${cfg.type}" is not yet available as a layer. ` +
                    `Use eurostatmap.map('${cfg.type}') for a standalone single-type map for now.`
            )
            return out.activeLayer()
        }

        const layer = createLayer(out, cfg)
        getLayerType(cfg.type).decorate(layer, cfg)

        if (addingBase) out.layers_.unshift(layer)
        else out.layers_.push(layer)
        return layer
    }

    out.layers = function (configs) {
        if (!arguments.length) return out.layers_
        out.layers_ = []
        ;(configs || []).forEach((c) => out.addLayer(c))
        if (out.layers_.length === 0 && out._mapType) out.layers_ = [out] // keep facade if nothing was added and type was specified
        return out
    }

    out.removeLayer = function (ref) {
        const l = out.layer(ref)
        if (!l || l === out) return out
        const svg = out.svg && out.svg()
        if (svg) {
            const g = svg.select('#em-layer-' + l.id + '-' + out.svgId_)
            if (!g.empty()) g.remove()
            if (l.legendObj_) {
                // Global lookup, not svg.select(...): a caller-managed external legend container
                // (see _hasExternalSvgId) may live outside this map's own SVG subtree.
                const ls = select('#' + l.legendObj_.svgId)
                if (!ls.empty()) ls.remove()
            }
        }
        out.layers_ = out.layers_.filter((x) => x !== l)
        if (out.layers_.length === 0 && out._mapType) out.layers_ = [out]
        if (out.activeLayerIndex_ >= out.layers_.length) out.activeLayerIndex_ = out.layers_.length - 1
        return out
    }

    // Orchestration: classify+style every layer, then update every layer's legend and (if
    // present, independently) ranked bar chart.
    // For a legacy single-layer map this loops [out] once and is behaviour-identical.
    out.updateAllLayers = function () {
        out.layers_.forEach((l) => {
            l.updateClassification?.()
            l.updateStyle?.()
        })
        out.layers_.forEach((l) => {
            if (l.legend_ && l.legendObj_) l.legendObj_.update?.()
            if (l.rankedBarChart_ && l.rankedBarChartObj_) l.rankedBarChartObj_.update?.()
        })
        return out
    }

    attachStatAccessors(out)

    /**
     * Text shown in the tooltip and legend for regions with no data.
     * @type {string}
     * @default 'No data available'
     * @example map.noDataText('Data not available')
     */
    out.noDataText_ = 'Data unavailable'
    /**
     * BCP 47 language tag used when fetching labels from the Eurostat API.
     * @type {string}
     * @default 'en'
     * @example map.language('fr')
     */
    out.language_ = 'en'
    /**
     * Duration in milliseconds for D3 transitions when the map updates.
     * Set to 0 to disable transitions.
     * @type {number}
     * @default 500, or 0 when the reader asks the system for reduced motion
     * @example map.transitionDuration(0)
     */
    out.transitionDuration_ = prefersReducedMotion() ? 0 : 500
    //specific tooltip text function
    out.tooltip_.textFunction = undefined
    /**
     * A function that defines SVG filter/pattern definitions used for fill patterns.
     * Receives (svg, numberOfClasses) as arguments.
     * See also: getFillPatternDefinitionFunction() in the public API.
     * @type {function|undefined}
     */
    out.filtersDefinitionFunction_ = undefined
    /**
     * Callback fired when the map has fully built (geo + stat data both loaded): after build(), and again after the
     * rebuild which follows a change of the container's width.
     * Receives the map instance as its only argument.
     * @type {function(map: object): void | undefined}
     * @example
     * map.onBuild(m => console.log('Map ready', m))
     */
    out.onBuild_ = undefined
    /**
     * Called when part of the map fails: boundary data or statistics that cannot be loaded, or an error while drawing.
     * onBuild is not called for a map whose data failed.
     * @type {function(error: {type: string, message: string, statKey?: string, cause?: *}, map: object): void | undefined}
     * @example
     * map.onError((error) => showMessage(error.message))
     */
    out.onError_ = undefined
    /**
     * Legend configuration object. Passed to the legend constructor.
     * The available properties depend on the map type's legend.
     * @type {object|undefined}
     * @example
     * map.legend({ x: 10, y: 90, title: 'Density, people/km²' })
     */
    out.legend_ = undefined
    out.legendObj_ = undefined

    /**
     * Ranked bar chart configuration object, independent of the legend (its own container/
     * positioning - may render into an entirely different SVG element to the legend's).
     * @type {object|undefined}
     * @example
     * map.rankedBarChart({ svgId: 'my-bar-chart-container' })
     */
    out.rankedBarChart_ = undefined
    out.rankedBarChartObj_ = undefined

    // Shared by the initial render AND toggleLegendVisibility, so both agree on what "undefined"
    // (i.e. the user never called setLegendVisibility/toggleLegendVisibility) means. These used to
    // be computed independently: the initial render defaulted to hidden on mobile
    // (window.innerWidth <= legendVisibilityBreakpoint_) when a legend button is present, but
    // toggleLegendVisibility's fallback always assumed "currently visible" regardless of screen
    // width. On mobile that made the first click a no-op (it computed current=true, flipped to
    // false, re-applied display:none - the legend was already hidden) and the second click was the
    // one that actually showed it.
    const getDefaultLegendVisible = function () {
        if (out.legendButton_) {
            return !isCompact(out, out.legendVisibilityBreakpoint_)
        }
        return true
    }

    const applyLegendVisibilityForLayer = function (layer) {
        const legend = layer.legendObj_
        if (!legend) return

        const visible = out.legendVisible_ === undefined ? getDefaultLegendVisible() : out.legendVisible_

        // Global lookup, not out.svg().select(...): a caller-managed external legend container
        // (see _hasExternalSvgId) may live outside this map's own SVG subtree.
        const legendSvg = select('#' + legend.svgId)
        if (!legendSvg.empty()) {
            legendSvg.style('display', visible ? null : 'none')
        }
    }

    const applyLegendVisibility = function () {
        if (out.layers_ && Array.isArray(out.layers_)) {
            out.layers_.forEach(applyLegendVisibilityForLayer)
        }
    }

    out.setLegendVisibility = function (visible) {
        out.legendVisible_ = !!visible
        applyLegendVisibility()
        return out
    }

    out.toggleLegendVisibility = function () {
        const current = out.legendVisible_ === undefined ? getDefaultLegendVisible() : !!out.legendVisible_
        out.legendVisible_ = !current
        applyLegendVisibility()
        return out
    }

    /**
     * Definition of getters/setters for all previously defined attributes.
     * Each method follow the same pattern:
     *  - There is a single method as getter/setter of each attribute. The name of this method is the attribute name, without the trailing "_" character.
     *  - To get the attribute value, call the method without argument.
     *  - To set the attribute value, call the same method with the new value as single argument.
     */
    ;[
        'legend_',
        'legendObj_',
        'rankedBarChart_',
        'rankedBarChartObj_',
        'noDataText_',
        'language_',
        'transitionDuration_',
        'filtersDefinitionFunction_',
        'onBuild_',
        'onError_',
    ].forEach(function (att) {
        out[att.substring(0, att.length - 1)] = function (v) {
            if (!arguments.length) return out[att]
            out[att] = v
            return out
        }
    })

    //override attribute values with config values
    if (config) for (let key in config) if (out[key] && config[key] != undefined) out[key](config[key])

    // override legend for updating after build
    out.legend = function (v) {
        if (!arguments.length) return out.legend_

        // clear existing legend
        if (v == false) {
            const legend = out.legendObj()
            if (legend) {
                const legendSvg = select('#' + legend.svgId)
                if (legendSvg.size() > 0) {
                    legendSvg.selectAll('*').remove()
                }
            }
            out.svg()?.select('#em-legend-button').remove()
            out.legend_ = v
            return out
        }
        //set new legend config
        out.legend_ = v
        warnMisspelledOptions(v)
        //update if existing legend
        if (out.legendObj_) out.updateLegend()
        return out
    }

    out.updateLegend = function (v) {
        if (out.layers_ && Array.isArray(out.layers_)) {
            out.layers_.forEach((l) => {
                if (l.legendObj_) {
                    if (l.updateClassification) l.updateClassification()
                    if (l.updateStyle) l.updateStyle()
                    l.legendObj_.update()
                }
            })
            applyLegendVisibility()
        }
        return out
    }

    /**
     * Applies colour and style settings changed after the map was built. Unlike a rebuild, and unlike updateLegend(),
     * it leaves symbols where they are: nothing is sized, created or arranged (Dorling) again.
     */
    out.restyle = function () {
        if (!out.svg_) return out
        for (const l of out.layers_ || []) {
            if (l.restyleSymbols) l.restyleSymbols()
            else {
                l.updateClassification?.()
                l.updateStyle?.()
            }
            l.legendObj_?.update()
        }
        applyLegendVisibility()
        return out
    }

    // override rankedBarChart for updating after build. Deliberately independent of legend_/
    // legendObj_ above - its own container/positioning, so it can render into an entirely
    // different SVG element to the legend's rather than being a sub-feature of it.
    out.rankedBarChart = function (v) {
        if (!arguments.length) return out.rankedBarChart_

        // clear existing ranked bar chart
        if (v == false) {
            const rankedBarChartObj = out.rankedBarChartObj()
            if (rankedBarChartObj) {
                const rbcSvg = select('#' + rankedBarChartObj.svgId)
                if (rbcSvg.size() > 0) {
                    rbcSvg.selectAll('*').remove()
                }
            }
            out.rankedBarChart_ = v
            return out
        }
        //set new ranked bar chart config
        out.rankedBarChart_ = v
        if (out.rankedBarChartObj_) {
            //update if already built
            out.updateRankedBarChart()
        } else if (out._finalized_) {
            // Unlike the legend (always present from the first build), the ranked bar chart
            // commonly starts disabled and gets turned on later via a live toggle, after the map
            // has already finished its initial build. Build it now instead of silently doing
            // nothing until some future map.build() that may never happen again.
            out.buildRankedBarChart()
            // buildRankedBarChart() only calls .build() on the new object (sets up its empty
            // container) - the actual content draw happens in .update(), which is normally
            // triggered later by updateAllLayers() once stat data resolves. That pass already
            // ran during the initial build, before this object existed, and won't run again on
            // its own - so without this, the container stays empty until some unrelated future
            // update happens to sweep it in.
            out.updateRankedBarChart()
        }
        return out
    }

    out.updateRankedBarChart = function () {
        if (out.layers_ && Array.isArray(out.layers_)) {
            out.layers_.forEach((l) => {
                if (l.rankedBarChartObj_) {
                    if (l.updateClassification) l.updateClassification()
                    if (l.updateStyle) l.updateStyle()
                    l.rankedBarChartObj_.update()
                }
            })
        }
        return out
    }

    /**
     * Builds the map from scratch. Should be called once after initial configuration.
     * Triggers geo data retrieval, stat data retrieval, legend build, and tooltip setup.
     * Returns the map instance for chaining.
     *
     * @returns {object} The map instance (builder pattern).
     *
     * @example
     * eurostatmap.map('choropleth')
     *   .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
     *   .legend({ x: 10, y: 90 })
     *   .build()
     */
    out.build = function (keepStats) {
        // keepStats: the rebuild after a resize, which draws the statistics already loaded or on their way
        // RESET BUILD LIFECYCLE FLAGS
        out._geoDone_ = false
        out._statDone_ = false
        out._finalized_ = false
        _renderScheduled = false
        out._readiness.reset()
        if (out._insetsRead_ && Array.isArray(out.insets_) && !out.insets_.length) {
            console.warn("[eurostat-map] insets() without a value only reads the setting. To draw insets use insets(true) or insets('default').")
        }

        if (out.projectionFunction_) out.proj('4326') //when using custom d3 projection function always request NUTS2JSON in WGS84

        //build map template base
        out.buildMapTemplateBase()
        // rebuild when the room the map has changes enough to change its layout (see layout-profile.js)
        observeContainer(out)

        //add additional filters for fill patterns for example
        if (out.filtersDefinitionFunction_) {
            out.filtersDefinitionFunction_(out.svg(), out.numberOfClasses_)
        }

        //legend element
        out.buildLegend()

        //ranked bar chart element (independent of the legend)
        out.buildRankedBarChart()

        //define tooltip
        //prepare map tooltip
        if (out.tooltip_) {
            out._tooltip = tp.tooltip(out.tooltip_)
        } else {
            //no config specified, use default
            if (!out.tooltip_) out.tooltip_ = { id: out.svgId() }
            out._tooltip = tp.tooltip(out.tooltip_)
        }

        //launch geo data retrieval
        out.updateGeoData()

        //launch stat data retrieval
        if (!(keepStats === true && (out._loadingStatCount_ > 0 || isStatDataReady()))) out.updateStatData()

        return out
    }

    out.updateLoader = () => {
        if (out.isInset) return

        // 🛠 Ensure wrapper exists (lazy creation)
        if (!out._wrapper_) {
            const svg = out.svg?.()
            if (!svg || svg.empty()) return
            out._wrapper_ = svg.node().parentNode?.classList?.contains('em-map-wrapper') ? svg.node().parentNode : null
        }

        if (!out._wrapper_) return

        if (out._loadingGeoCount_ > 0 || out._loadingStatCount_ > 0) {
            showSpinner(out._wrapper_, 'Loading…')
        } else {
            hideSpinner(out._wrapper_)
        }
    }

    out.buildLegendForLayer = function (layer) {
        const isFacade = layer === out
        const legendConfig = isFacade ? out.legend() : layer.legend_
        if (!legendConfig) return out
        warnMisspelledOptions(legendConfig)

        const constructor = isFacade ? out.getLegendConstructor() : layer.getLegendConstructor()
        if (!layer.legendObj_) {
            layer.legendObj_ = constructor(layer, legendConfig)
            // every redraw of a legend replaces its items: make them reachable from the keyboard again
            const legendObj = layer.legendObj_
            const update = legendObj.update
            legendObj.update = function (...args) {
                const result = update.apply(this, args)
                setupLegendNavigation(legendObj)
                return result
            }
        }
        const legend = layer.legendObj_

        // Global lookup, not out.svg().select(...): a caller-managed external legend container
        // (see _hasExternalSvgId in legend.js) is commonly kept outside the map's own SVG
        // subtree entirely — e.g. as a sibling of the map's zoom group, so it stays fixed on
        // screen during pan/zoom — so it would never be found by a lookup scoped to out.svg().
        // Scoping this to out.svg() meant such containers were never found, and a second,
        // wrongly-nested element with the same id got created here instead, leaving the
        // caller-managed one empty while the real legend rendered into the wrong element.
        let legendSvg = select('#' + legend.svgId)
        if (legendSvg.empty()) {
            out.svg().append('g').attr('id', legend.svgId).attr('class', 'em-legend')
        }

        legend.build()
        // Resolve config (incl. _hasExternalSvgId) synchronously, right after construction.
        // Layout passes (e.g. recalculateLayout's deferred applyPosition() call) can run before
        // stat data resolves and the legend's first full update() ever fires - without this, that
        // premature applyPosition() sees _hasExternalSvgId still unset, wrongly concludes the
        // legend is unpositioned, and stamps a default 'top right' transform over the caller's
        // own positioning that update() never gets a chance to correct afterwards (update()'s own
        // applyPosition() call then finds _hasExternalSvgId=true and leaves the bad transform alone).
        legend.updateConfig()
        applyLegendVisibilityForLayer(layer)
        return out
    }

    out.buildLegend = function () {
        if (out.layers_ && Array.isArray(out.layers_)) {
            out.layers_.forEach((l) => {
                const isFacade = l === out
                const legendConfig = isFacade ? out.legend() : l.legend_
                if (legendConfig) {
                    out.buildLegendForLayer(l)
                }
            })
        }
    }

    // Independent of buildLegendForLayer/buildLegend above - its own container, so it can render
    // into an entirely different SVG element to the legend's (see rankedBarChart() override).
    out.buildRankedBarChartForLayer = function (layer) {
        const isFacade = layer === out
        const rankedBarChartConfig = isFacade ? out.rankedBarChart() : layer.rankedBarChart_
        if (!rankedBarChartConfig) return out

        const constructor = isFacade ? out.getRankedBarChartConstructor() : layer.getRankedBarChartConstructor()
        if (!constructor) return out
        if (!layer.rankedBarChartObj_) {
            layer.rankedBarChartObj_ = constructor(layer, rankedBarChartConfig)
        }
        const rankedBarChartObj = layer.rankedBarChartObj_

        // Global lookup, not out.svg().select(...): a caller-managed external container may live
        // outside this map's own SVG subtree entirely (see the equivalent comment on
        // buildLegendForLayer above).
        let rbcSvg = select('#' + rankedBarChartObj.svgId)
        if (rbcSvg.empty()) {
            out.svg().append('g').attr('id', rankedBarChartObj.svgId).attr('class', 'em-ranked-bar-chart')
        }

        rankedBarChartObj.build()
        return out
    }

    out.buildRankedBarChart = function () {
        if (out.layers_ && Array.isArray(out.layers_)) {
            out.layers_.forEach((l) => {
                const isFacade = l === out
                const rankedBarChartConfig = isFacade ? out.rankedBarChart() : l.rankedBarChart_
                if (rankedBarChartConfig) {
                    out.buildRankedBarChartForLayer(l)
                }
            })
        }
    }

    /** Check if all stat datasets have been loaded. */
    const isStatDataReady = function () {
        for (const key in out.statData_) {
            const hasConfig = !!out.stat_[key]
            const hasManualData = !!(out.statData_[key] && out.statData_[key].get())

            if (!hasConfig && !hasManualData) continue
            if (!out.statData_[key].isReady()) return false
        }
        return true
    }

    /**
     * Re-fetches geographic data and rebuilds the map geometry.
     * Call this when any geo-related attribute changes (geo, proj, nutsLevel,
     * nutsYear, scale, etc.) after the initial build.
     * @returns {object} The map instance.
     */
    out.updateGeoData = function () {
        const targets = countGeoUpdateTargets(out)
        out._loadingGeoCount_ += targets
        out.updateLoader()

        // updateGeoMapTemplate() calls the callback below once per target (main map and every
        // inset, nested ones included), each time that target's geometry has loaded (or failed to)
        // and its template is built. Classify and style only once, when the last target of this
        // call has reported: every map is then built and updateStatValues() styles them all.
        // Running it on every callback that finds all geometry loaded restyled every map once per
        // map (main + 14 insets = 15 full passes) whenever geometry came from the cache.
        // A later updateGeoData() (or build()) supersedes this one: its pending callbacks still do
        // the loader bookkeeping, but no longer trigger styling.
        const generation = ++_geoGeneration
        let remaining = targets
        _geoTargetsPending = targets

        updateGeoMapTemplate(() => {
            out._loadingGeoCount_ = Math.max(0, out._loadingGeoCount_ - 1)
            out.updateLoader()

            if (generation !== _geoGeneration) return
            // a callback that throws is called a second time by updateGeoMapTemplate's catch, so
            // remaining can drop below 0: that call runs the styling again, as it always did
            remaining--
            _geoTargetsPending = Math.max(0, remaining)
            if (remaining > 0) return

            if (!out.Geometries.isGeoReady()) return

            out._geoDone_ = true

            if (isStatDataReady()) {
                out._statDone_ = true
                out.updateStatValues()
            }

            tryFinalize()
        }, out)

        return out
    }

    /**
     * Re-fetches all configured statistical datasets and refreshes the map.
     * Call this when stat configuration changes after the initial build
     * (e.g. changing filters, dataset code, or CSV URL).
     * For changes to already-loaded data values, use updateStatValues() instead.
     * @returns {object} The map instance.
     */
    out.updateStatData = function () {
        for (let statKey in out.stat_) {
            const config = out.stat(statKey)
            const manualData = out.statData(statKey).get?.()

            if (!config && !manualData) continue

            if (config) {
                const statData = StatisticalData.statData(config)
                out.statData(statKey, statData)
                // the period asked for in the page address (setFromURL)
                if (out._urlTime_) {
                    statData.filters_ = { ...statData.filters_, time: out._urlTime_ }
                    delete statData.filters_.lastTimePeriod
                }

                // detect remote on statData, not config
                const isRemote = !!statData.eurostatDatasetCode_ || !!statData.csvURL_

                if (isRemote) {
                    out._loadingStatCount_++
                    out.updateLoader()
                }

                let nl = out.nutsLevel_
                // Keep mixed level for sparkline maps so remote data includes all NUTS levels.
                // Other map types keep historical behavior (country-level fallback).
                if (nl === 'mixed' && out._mapType !== 'spark') nl = 0

                statData.retrieveFromRemote(nl, out.language(), (error) => {
                    // bookkeeping MUST always run
                    if (isRemote) {
                        out._loadingStatCount_ = Math.max(0, out._loadingStatCount_ - 1)
                        out.updateLoader()
                    }

                    if (error) reportMapError(out, { type: 'data', statKey, message: error.userMessage || error.message, cause: error })

                    if (!isStatDataReady()) return

                    out._statDone_ = true
                    // geometry still loading/building: its last callback styles the maps
                    if (_geoTargetsPending > 0 || !out.Geometries.isGeoReady()) return

                    if (_renderScheduled) {
                        // Render already scheduled, but still need to ensure callback fires
                        tryFinalize()
                        return
                    }

                    _renderScheduled = true
                    Promise.resolve().then(() => {
                        _renderScheduled = false
                        out.updateStatValues()
                        tryFinalize()
                    })
                })
            }
        }

        return out
    }

    /**
     * Re-applies classification and styling using the currently loaded stat data.
     * Call this after directly modifying statData values (e.g. via setData())
     * without needing to re-fetch from remote.
     * @returns {object} The map instance.
     */
    out.updateStatValues = function () {
        if (out.gridCartogram_ && out._gridCartogramNeedsStatFilterRefresh_) {
            out._gridCartogramNeedsStatFilterRefresh_ = false
            out.svg()
                .select('#em-zoom-group-' + out.svgId_)
                .selectAll('*')
                .remove()
            buildGridCartogramBase(out)
        }

        // filter out centroids without stat data
        if (withCenterPoints) {
            // insets
            if (out.insetTemplates_) {
                executeForAllInsets(out.insetTemplates_, out.svgId_, refreshCentroids)
            }
            //main map
            refreshCentroids(out)
        }

        out.updateAllLayers()
        if (out.svg_ && out.Geometries.isGeoReady()) checkMapSetup(out)

        return out
    }

    out.regionCentroids = function () {
        return out.Geometries.getRegionCentroids(out._pathFunction)
    }

    /**
     * Abstract method — implemented by each concrete map type.
     * Updates the map's data classification (class breaks, thresholds, etc.)
     * without re-fetching data. Call after changing numberOfClasses,
     * classificationMethod, thresholds, or similar attributes.
     * @returns {object} The map instance.
     */
    out.updateClassification = function () {
        console.warn('Map updateClassification function not implemented')
        return out
    }

    /**
     * Abstract method — implemented by each concrete map type.
     * Re-applies visual styling (fill colors, symbol sizes, etc.)
     * to already-classified data. Call after changing color schemes,
     * symbol styles, or other purely visual attributes.
     * @returns {object} The map instance.
     */
    out.updateStyle = function () {
        console.warn('Map updateStyle function not implemented')
        return out
    }

    /**
     * Abstract method.
     * Function which return the legend constructor function for the map.
     */
    out.getLegendConstructor = function () {
        console.warn('Map getLegendConstructor function not implemented')
        return Legend.legend
    }

    /**
     * Abstract method, overridden by map types that support it (see map-choropleth.js).
     * Function which returns the ranked bar chart constructor function for the map, or
     * undefined for map types that don't support it.
     */
    out.getRankedBarChartConstructor = function () {
        return undefined
    }

    /**
     * Returns the time stamp of the loaded Eurostat dataset.
     * Useful when fetching the most recent available data and wanting to
     * display the actual time period in the map title.
     * Only meaningful for stat data fetched from the Eurostat API.
     *
     * @returns {string|undefined} The time dimension value, e.g. '2021'.
     *
     * @example
     * map.onBuild(() => map.title('Population density ' + map.getTime()))
     */
    out.getTime = function () {
        return out.statData('default').getTime()
    }

    /**
     * Set some map attributes based on the following URL parameters:
     * "w":width, "h":height, "x":xGeoCenter, "y":yGeoCenter, "z":pixGeoSize, "s":scale, "lvl":nuts level, "time":time,
     * "proj":CRS, "geo":geo territory, "ny":nuts version, "language":langage, "sl":show legend, "numberOfClasses":class number
     */
    out.setFromURL = function () {
        const opts = getURLParameters()
        if (opts.w) out.width(opts.w)
        if (opts.h) out.height(opts.h)
        if (opts.x && opts.y) Object.assign(out.position_, { x: +opts.x, y: +opts.y })
        if (opts.z) out.position_.z = +opts.z
        if (opts.s) out.scale(opts.s)
        if (opts.lvl) out.nutsLevel(opts.lvl)
        if (opts.time) out._urlTime_ = opts.time
        if (opts.proj) out.proj(opts.proj)
        if (opts.geo) out.geo(opts.geo)
        if (opts.ny) out.nutsYear(opts.ny)
        if (opts.language) out.language(opts.language)
        if (opts.sl) out.setLegendVisibility(true)
        if (opts.numberOfClasses) out.numberOfClasses?.(+opts.numberOfClasses)
        return out
    }

    out.exportMapToPNG = function (width, height, filename, options) {
        return exportMapToPNG(out, width, height, filename, options)
    }

    out.exportMapToSVG = function (filename) {
        return exportMapToSVG(out, filename)
    }

    return out
}

/**
 * Retrieve some URL parameters, which could be then reused as map definition parameters.
 * This allow a quick map customisation by simply adding and changing some URL parameters.
 * See map method: setFromURL(...)
 */
export const getURLParameters = function () {
    const ps = {}
    const p = ['w', 'h', 'x', 'y', 'z', 's', 'lvl', 'time', 'proj', 'geo', 'ny', 'language', 'sl', 'numberOfClasses']
    for (let i = 0; i < p.length; i++) ps[p[i]] = getURLParameterByName(p[i])
    return ps
}

export { buildSingleLayerMap } from './single-layer-map'
