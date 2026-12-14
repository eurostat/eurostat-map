import { warnMisspelledSettings } from '../../core/option-check.js'
// Import required D3 modules
// import { sankey, sankeyLinkHorizontal } from 'd3-sankey'

import { min, max } from 'd3-array'
import { scaleLinear } from 'd3-scale'
import { geoPath } from 'd3-geo'
import { buildSingleLayerMap } from '../../core/stat-map'
import { registerLayerType } from '../../core/layer-registry'
import { warnDeprecated } from '../../core/errors'
import * as FlowLegend from '../../legend/flow/legend-flow'
import { select } from 'd3-selection'
import { createSankeyFlowMap } from './sankey'
import { getRegionsSelector, spaceAsThousandSeparator } from '../../core/utils'
import { createFlowMap } from './straight'
import { DEFAULT_BUNDLE_SETTINGS } from './edge-bundling'
import { drawNodeDonuts } from './donuts'
import { drawNodeCircles, prepareCircleNodes } from './circles'
import { buildBidirectionalRouteMap } from './flow-bidirectional'
import { scaleOrdinal } from 'd3-scale'
import { addFlowValueLabels, addFlowNodeLabels } from '../../core/decoration/labels'
import { calculateNodeTotals, flowUnit } from './node-totals.js'
import { getResponsiveSymbolSize } from '../../core/responsive'
//types
/** @typedef {import('../../types/core/MapInstance').MapInstance} MapInstance */
/** @typedef {import('../../types/layers/flow/FlowMapConfig').FlowMapConfig} FlowMapConfig */
/** @typedef {import('../../types/layers/flow/FlowMap').FlowMap} FlowMap */

/**
 * Returns a flow map.
 *
 * @param {FlowMapConfig} [config]
 * @returns {FlowMap}
 */
export const map = function (config) {
    return buildSingleLayerMap('flow', config)
}

export const decorateFlowLayer = function (out, config) {
    out.strokeWidthScale = null // function to scale flow widths

    // override tooltip function
    out.tooltip_.textFunction = flowMapTooltipFunction

    // flow type settings
    out.flowLineType_ = 'curved' // type of flow map values: curved || straight
    out.flowLineGeometry_ = 'straight' // shape of straight routes: 'straight' (a line in the map projection) | 'greatCircle' (the shortest path on the globe)
    out.flowBidirectional_ = true // Whether flows should be bidirectional (true) or unidirectional (false). If there are flows to and from 2 nodes and flowBidirectional is set to false, then these flows will be merged into one line.
    out.flowBidirectionalLayout_ = 'midpoint'
    out.flowNodeSizeBy_ = 'total'
    out.flowNodeLabels_ = false // name each circle node (node.name, else its id)
    out.flowNodeLabelPosition_ = 'top' // 'top' | 'bottom' | 'left' | 'right' of the node circle. A node can override it with node.labelPosition
    out.flowStack_ = true // stack flows at origin/destination for sankeys (set to false for flows to be drawn on top of each other at origin/destination)
    out.flowEdgeBundling_ = false // whether to use edge bundling for curved flow lines
    out.flowCurvatureSettings_ = {
        gapX: 10, // how far before/after node to begin/end curve
        padX: 2, // horizontal clearance near node stems
        padY: 2, // vertical collision detection padding
        bumpY: 1, // extra height for hop
        curvature: 0.5, // 0..1; default sankey smoothness
    }

    //out.flowThicknessType_ = 'linear' // gradual?
    out.flowColor_ = '#848484ff'
    out.flowRegionColors_ = ['#bbd7ee', '#c7e3c6'] // net exporter, net importers
    out.flowRegionLabels_ = ['Exporter', 'Importer']
    out.flowMaxWidth_ = 30
    out.flowMinWidth_ = 1
    out.flowWidthDomain_ = null // [min, max] flow values the widths are scaled to (null: this map's own smallest and largest flow)
    out.flowArrows_ = false
    out.flowArrowScale_ = 0.7 // scale of arrow markers
    out.flowOutlines_ = true
    out.flowOutlineWidth_ = 1.2 // width of outline around flow lines
    out.flowOutlineColor_ = '#ffffff' // color of outline around flow lines
    out.flowLabelOffsets_ = { x: 3, y: 0 } // Offsets for flow labels
    out.flowOpacity_ = 0.9 // Default opacity for flow lines

    out.flowOrder_ = (a, b) => {
        const nodeAx = a.link.source?.x ?? a.link.target?.x ?? 0
        const nodeAy = a.link.source?.y ?? a.link.target?.y ?? 0
        const nodeBx = b.link.source?.x ?? b.link.target?.x ?? 0
        const nodeBy = b.link.source?.y ?? b.link.target?.y ?? 0
        const angleA = Math.atan2(a.otherY - nodeAy, a.otherX - nodeAx)
        const angleB = Math.atan2(b.otherY - nodeBy, b.otherX - nodeBx)
        const da = angleA - angleB
        if (Math.abs(da) > 1e-6) return da
        return (b.link.value ?? 0) - (a.link.value ?? 0)
    }

    //add proportional symbols to nodes
    out.flowNodes_ = false // whether to draw proportional symbols at flow nodes
    out.flowNodeType_ = 'circle' // 'circle' || 'donut' (total count only vs inbound/outbound)
    out.flowMinNodeSize_ = 3 // min size for node symbols
    out.flowMaxNodeSize_ = 10 // max size for node symbols
    out.flowNodeSizeScale_ = null // custom size scale for nodes

    // include internal flow
    out.flowInternal_ = true // Whether to include internal flows in donuts

    // top N coloring
    out.flowTopLocations_ = 0 // Number of top locations to colour categorically. currently only for flowLineType_ 'straight'. Set to 0 to disable.
    out.flowTopLocationsType_ = 'destination' // 'sum' | 'origin' | 'destination' top locations can be defined by sum of flows or by origin or destination

    // gradients
    out.flowColorGradient_ = false // color at origin to color at destination
    out.flowOpacityGradient_ = false // 0 origin to 1 at destination
    out.flowWidthGradient_ = false // thin at origin to thick at destination
    out.flowWidthGradientSettings_ = {
        startRatio: 0.25, // starting thickness (as a fraction of final width)
        samples: 48, // number of resampled points along path (smoothness)
        minStartWidth: 1.5, // ensures very thin flows don't taper to zero
        capEnd: true, // closes the end cleanly (flat tail)
        curvatureFollow: true, // keeps offset normal perpendicular to local tangent
    }
    out.flowBundleSettings_ = { ...DEFAULT_BUNDLE_SETTINGS } // chargeStrength > 0 bundles routes, < 0 un-bundles them (they fan out into arcs)

    // encoding('width', { stat: 'exports', min, max }): the links of a network dataset (stat('exports', { nodes, links })), drawn
    // as lines whose width shows their value; encoding('stroke', { color }): their colour
    out.onEncodingChange_ = function () {
        const layer = this // (the layer the encoding was set on, which may not be `out`)
        const width = layer.encodings_?.width
        const size = layer.encodings_?.size
        const graphs = layer.map?.graphs_ ?? layer.graphs_
        const graph = (width?.stat && graphs?.[width.stat]) || (size?.stat && graphs?.[size.stat])
        if (graph) layer.flowGraph_ = graph
        // size: circles at the nodes, as large as what flows through them (by: 'total', or 'internal' for flows within a node)
        if (size && graph) {
            layer.flowNodes_ = true
            if (size.by !== undefined) layer.flowNodeSizeBy_ = size.by
            if (size.min !== undefined) layer.flowMinNodeSize_ = size.min
            if (size.max !== undefined) layer.flowMaxNodeSize_ = size.max
            if (typeof size.scale === 'function') layer.flowNodeSizeScale_ = size.scale
        }
        // fill: the colour and legend text of the regions of the net exporters and importers
        const roles = layer.encodings_?.fill?.categories
        if (roles && (roles.exporter || roles.importer)) {
            layer.flowRegionColors_ = [roles.exporter?.fill ?? layer.flowRegionColors_[0], roles.importer?.fill ?? layer.flowRegionColors_[1]]
            layer.flowRegionLabels_ = [roles.exporter?.label ?? layer.flowRegionLabels_[0], roles.importer?.label ?? layer.flowRegionLabels_[1]]
        }
        if (width?.min !== undefined) layer.flowMinWidth_ = width.min
        if (width?.max !== undefined) layer.flowMaxWidth_ = width.max
        const stroke = layer.encodings_?.stroke
        if (stroke?.color !== undefined) layer.flowColor_ = stroke.color
    }

    /**
     * flowmap-specific setters/getters
     */
    const paramNames = [
        'flowGraph_',
        'flowColor_',
        'flowRegionColors_',
        'flowRegionLabels_',
        'flowArrows_',
        'flowArrowScale_',
        'flowMaxWidth_',
        'flowMinWidth_',
        'flowOutlines_',
        'flowOutlineWidth_',
        'flowOutlineColor_',
        'flowColorGradient_',
        'flowStack_',
        'flowNodes_',
        'flowNodeType_',
        'flowLabelOffsets_',
        'flowLineType_',
        'flowLineGeometry_',
        'flowNodeSizeScale_',
        'flowOpacity_',
        'flowInternal_',
        'flowTopLocations_',
        'flowTopLocationsType_',
        'flowCurvatureSettings_',
        'flowOrder_',
        'flowWidthGradient_',
        'flowOpacityGradient_',
        'flowWidthGradientSettings_',
        'flowBidirectional_',
        'flowEdgeBundling_',
        'flowBundleSettings_',
    ]
    paramNames.forEach(function (att) {
        out[att.substring(0, att.length - 1)] = function (v) {
            if (!arguments.length) return out[att]
            if (att === 'flowGraph_')
                warnDeprecated(out, 'flowGraph()', "stat(name, { nodes, links }) with encoding('width', { stat: name })")
            out[att] = v
            return out
        }
    })

    const getFlowSettingsSnapshot = function () {
        return {
            color: out.flowColor_,
            regionColors: out.flowRegionColors_,
            regionLabels: out.flowRegionLabels_,
            arrows: out.flowArrows_,
            arrowScale: out.flowArrowScale_,
            maxWidth: out.flowMaxWidth_,
            minWidth: out.flowMinWidth_,
            widthDomain: out.flowWidthDomain_,
            outlines: out.flowOutlines_,
            outlineWidth: out.flowOutlineWidth_,
            outlineColor: out.flowOutlineColor_,
            colorGradient: out.flowColorGradient_,
            stack: out.flowStack_,
            nodes: out.flowNodes_,
            nodeType: out.flowNodeType_,
            nodeSizeBy: out.flowNodeSizeBy_,
            nodeLabels: out.flowNodeLabels_,
            nodeLabelPosition: out.flowNodeLabelPosition_,
            labelOffsets: out.flowLabelOffsets_,
            lineType: out.flowLineType_,
            lineGeometry: out.flowLineGeometry_,
            nodeSizeScale: out.flowNodeSizeScale_,
            opacity: out.flowOpacity_,
            internal: out.flowInternal_,
            topLocations: out.flowTopLocations_,
            topLocationsType: out.flowTopLocationsType_,
            curvatureSettings: out.flowCurvatureSettings_,
            order: out.flowOrder_,
            widthGradient: out.flowWidthGradient_,
            opacityGradient: out.flowOpacityGradient_,
            widthGradientSettings: out.flowWidthGradientSettings_,
            bidirectional: out.flowBidirectional_,
            bidirectionalLayout: out.flowBidirectionalLayout_,
            edgeBundling: out.flowEdgeBundling_,
            bundleSettings: out.flowBundleSettings_,
        }
    }

    const applyFlowSettings = function (v) {
        if (v.color !== undefined) out.flowColor_ = v.color
        if (v.regionColors !== undefined) out.flowRegionColors_ = v.regionColors
        if (v.regionLabels !== undefined) out.flowRegionLabels_ = v.regionLabels
        if (v.arrows !== undefined) out.flowArrows_ = v.arrows
        if (v.arrowScale !== undefined) out.flowArrowScale_ = v.arrowScale
        if (v.maxWidth !== undefined) out.flowMaxWidth_ = v.maxWidth
        if (v.minWidth !== undefined) out.flowMinWidth_ = v.minWidth
        if (v.widthDomain !== undefined) out.flowWidthDomain_ = v.widthDomain
        if (v.outlines !== undefined) out.flowOutlines_ = v.outlines
        if (v.outlineWidth !== undefined) out.flowOutlineWidth_ = v.outlineWidth
        if (v.outlineColor !== undefined) out.flowOutlineColor_ = v.outlineColor
        if (v.colorGradient !== undefined) out.flowColorGradient_ = v.colorGradient
        if (v.stack !== undefined) out.flowStack_ = v.stack
        if (v.nodes !== undefined) out.flowNodes_ = v.nodes
        if (v.nodeType !== undefined) out.flowNodeType_ = v.nodeType
        if (v.nodeSizeBy !== undefined) out.flowNodeSizeBy_ = v.nodeSizeBy
        if (v.nodeLabels !== undefined) out.flowNodeLabels_ = v.nodeLabels
        if (v.nodeLabelPosition !== undefined) out.flowNodeLabelPosition_ = v.nodeLabelPosition
        if (v.labelOffsets !== undefined) out.flowLabelOffsets_ = v.labelOffsets
        if (v.lineType !== undefined) out.flowLineType_ = v.lineType
        if (v.lineGeometry !== undefined) out.flowLineGeometry_ = v.lineGeometry
        if (v.nodeSizeScale !== undefined) out.flowNodeSizeScale_ = v.nodeSizeScale
        if (v.opacity !== undefined) out.flowOpacity_ = v.opacity
        if (v.internal !== undefined) out.flowInternal_ = v.internal
        if (v.topLocations !== undefined) out.flowTopLocations_ = v.topLocations
        if (v.topLocationsType !== undefined) out.flowTopLocationsType_ = v.topLocationsType
        if (v.curvatureSettings !== undefined) out.flowCurvatureSettings_ = v.curvatureSettings
        if (v.order !== undefined) out.flowOrder_ = v.order
        if (v.widthGradient !== undefined) out.flowWidthGradient_ = v.widthGradient
        if (v.opacityGradient !== undefined) out.flowOpacityGradient_ = v.opacityGradient
        if (v.widthGradientSettings !== undefined) out.flowWidthGradientSettings_ = v.widthGradientSettings
        if (v.bidirectional !== undefined) out.flowBidirectional_ = v.bidirectional
        if (v.bidirectionalLayout !== undefined) out.flowBidirectionalLayout_ = v.bidirectionalLayout
        if (v.edgeBundling !== undefined) out.flowEdgeBundling_ = v.edgeBundling
        if (v.bundleSettings !== undefined) out.flowBundleSettings_ = { ...out.flowBundleSettings_, ...v.bundleSettings }
    }

    //override attribute values with config values
    if (config) {
        paramNames.forEach(function (key) {
            let k = key.slice(0, -1) // remove trailing underscore
            if (config[k] != undefined) out[k](config[k])
        })
    }

    out.flowSettings_ = getFlowSettingsSnapshot()
    if (config?.flowSettings !== undefined) {
        out.flowSettings_ = { ...out.flowSettings_, ...config.flowSettings }
        applyFlowSettings(config.flowSettings)
    }

    out.flowSettings = function (v) {
        warnMisspelledSettings('flowSettings', v)
        if (!arguments.length) return getFlowSettingsSnapshot()
        if (!v || typeof v !== 'object' || Array.isArray(v)) return out
        out.flowSettings_ = { ...out.flowSettings_, ...v }
        applyFlowSettings(v)
        return out
    }

    const deprecatedFlowSettingsWrappers = [
        ['flowColor', 'color'],
        ['flowRegionColors', 'regionColors'],
        ['flowRegionLabels', 'regionLabels'],
        ['flowArrows', 'arrows'],
        ['flowArrowScale', 'arrowScale'],
        ['flowMaxWidth', 'maxWidth'],
        ['flowMinWidth', 'minWidth'],
        ['flowOutlines', 'outlines'],
        ['flowOutlineWidth', 'outlineWidth'],
        ['flowOutlineColor', 'outlineColor'],
        ['flowColorGradient', 'colorGradient'],
        ['flowStack', 'stack'],
        ['flowNodes', 'nodes'],
        ['flowNodeType', 'nodeType'],
        ['flowLabelOffsets', 'labelOffsets'],
        ['flowLineType', 'lineType'],
        ['flowNodeSizeScale', 'nodeSizeScale'],
        ['flowOpacity', 'opacity'],
        ['flowInternal', 'internal'],
        ['flowTopLocations', 'topLocations'],
        ['flowTopLocationsType', 'topLocationsType'],
        ['flowCurvatureSettings', 'curvatureSettings'],
        ['flowOrder', 'order'],
        ['flowWidthGradient', 'widthGradient'],
        ['flowOpacityGradient', 'opacityGradient'],
        ['flowWidthGradientSettings', 'widthGradientSettings'],
        ['flowBidirectional', 'bidirectional'],
        ['flowEdgeBundling', 'edgeBundling'],
        ['flowBundleSettings', 'bundleSettings'],
    ]

    deprecatedFlowSettingsWrappers.forEach(function ([legacyMethod, settingsKey]) {
        out[legacyMethod] = function (v) {
            console.warn(`map.${legacyMethod}() is now DEPRECATED. Please use map.flowSettings({ ${settingsKey} }) instead.`)
            if (!arguments.length) return out.flowSettings()[settingsKey]
            out.flowSettings({ [settingsKey]: v })
            return out
        }
    })

    //@override
    out.updateStyle = function () {
        // if donuts are enabled, flows must have categorical colors
        if (out.flowNodes_ && out.flowNodeType_ === 'donut' && out.flowTopLocations_ == 0) {
            out.flowTopLocations_ = 4 // force top locations to enable categorical coloring
        }

        // some pre-calculations
        prepareFlowGraph(out)

        // update stroke width function
        defineWidthScale(out)

        // Define our container SVG
        const zoomGroup = select('#em-zoom-group-' + out.svgId_)

        // Try to select existing container
        let flowContainer = zoomGroup.select('#em-flow-container')

        // If it doesn't exist, create it
        if (flowContainer.empty()) {
            flowContainer = zoomGroup.append('g').attr('id', 'em-flow-container').attr('class', 'em-flow-container')

            //hacky: move it up one so that it is above the regions but below the labels
            // (only once: moving it on every redraw would sink it below the regions)
            const node = flowContainer.node()
            if (node && node.previousSibling) {
                node.parentNode?.insertBefore(node, node.previousSibling)
            }
        } else {
            // If it exists, clear existing contents
            flowContainer.selectAll('*').remove()
        }

        // Show importer/exporter regions by coloring them
        addOverlayPolygons(out)

        const circleNodes = out.flowNodes_ && out.flowNodeType_ === 'circle' ? prepareCircleNodes(out) : null
        if (out.flowLineType_ === 'curved' || out.flowLineType_ === 'sankey') {
            // Create the sankey layout
            createSankeyFlowMap(out, flowContainer)
        } else {
            // Draw straight lines by flow
            createFlowMap(out, flowContainer, circleNodes)
        }

        // node labels from a previous draw go away if nodeLabels was switched off
        if (!out.flowNodeLabels_) out.svg().selectAll('.em-flow-node-labels').remove()

        // draw nodes
        if (out.flowNodes_) {
            if (out.flowNodeType_ === 'donut') {
                drawNodeDonuts(out, flowContainer)
            } else {
                drawNodeCircles(out, flowContainer, circleNodes)
                if (out.flowNodeLabels_) addFlowNodeLabels(out, circleNodes)
            }
        }

        // Add labels to nodes
        if (out.labels_?.values) {
            const zoomGroup = out.svg().select('#em-zoom-group-' + out.svgId_)
            addFlowValueLabels(out, zoomGroup)
        }
    }

    /**
     * Applies a changed maxWidth/minWidth to a built map, and updates its legend. Edge-bundled routes keep their
     * shape (only their stroke widths change); other layouts depend on the widths, so their flows are redrawn.
     */
    out.updateFlowWidths = function () {
        const flowContainer = select('#em-zoom-group-' + out.svgId_).select('#em-flow-container')
        if (flowContainer.empty()) return out // not built yet

        if (out.flowLineType_ === 'straight' && out.flowEdgeBundling_) {
            defineWidthScale(out)
            flowContainer.selectAll('path.em-flow-link').attr('stroke-width', function () {
                return out.strokeWidthScale(this.getAttribute('data-nb'))
            })
        } else {
            out.updateStyle()
        }
        out.legendObj_?.update()
        return out
    }

    //@override
    out.updateClassification = function () {}

    //@override
    out.getLegendConstructor = function () {
        return FlowLegend.legend
    }

    return out
}

registerLayerType('flow', 'overlay', decorateFlowLayer)
registerLayerType('flowmap', 'overlay', decorateFlowLayer)

function defineWidthScale(out) {
    const upper = out.maxFlowCount

    // visual params
    const minW = getResponsiveSymbolSize(Math.max(0, out.flowMinWidth_ || 0), 0) // visible floor (px)
    const maxW = getResponsiveSymbolSize(out.flowMaxWidth_, 2) // max stroke width (px)

    // Base linear scale for positives only
    const base = scaleLinear().domain([0, upper]).range([0, maxW]).clamp(true)

    // Final classifier, force min width
    const strokeWidthScale = (v) => {
        const x = +v
        if (!Number.isFinite(x) || x <= 0) return 0
        return Math.max(minW, base(x))
    }

    // Optional: expose domain method to be compatible with legacy code
    strokeWidthScale.domain = (...args) => {
        if (args.length) {
            base.domain(...args)
            return strokeWidthScale
        }
        return base.domain()
    }

    out.strokeWidthScale = strokeWidthScale
}

function prepareFlowGraph(out) {
    // if nodes in the graph dont have coordinates specified by the user then use nuts2json centroids instead
    addCoordinatesToGraph(out)
    projectAllNodeCoordinates(out)
    leaveOutUnplacedNodes(out)
    calculateNodeTotals(out.flowGraph_)
    computeNodeLinks(out)
    if (out.flowTopLocations_) computeTopFlowLocations(out) // compute top locations based on user-selected type
    computeMaxMinFlowCounts(out)

    out.nodeNameMap = new Map(out.flowGraph_.nodes.map((n) => [n.id, n.name || n.id]))
    out._nodeById = new Map(out.flowGraph_.nodes.map((node) => [node.id, node]))
}

function computeMaxMinFlowCounts(out) {
    const { nodes, links } = out.flowGraph_
    const parallel = out.flowLineType_ === 'straight' && out.flowBidirectional_ && out.flowBidirectionalLayout_ === 'parallel' && !out.flowEdgeBundling_
    const values = (parallel
        ? Array.from(buildBidirectionalRouteMap(nodes, links).values())
              .filter(({ idA, idB }) => idA !== idB)
              .flatMap(({ flowAB, flowBA }) => [flowAB, flowBA])
        : links.map((link) => link.value)
    ).filter((value) => value > 0)
    const domain = out.flowWidthDomain_
    const fixed = Array.isArray(domain) && domain.length === 2 && domain.every(Number.isFinite)
    out.maxFlowCount = fixed ? Math.max(...domain) : values.length ? max(values) : 0
    out.minFlowCount = fixed ? Math.min(...domain) : values.length ? min(values) : 0
}

/**
 * Compute top N flow locations based on user-selected type:
 *  - 'sum'         => incoming + outgoing
 *  - 'origin'      => outgoing only
 *  - 'destination' => incoming only
 *
 * Updates:
 *   out.topLocationKeys (Set of IDs)
 *   out.topLocationColorScale (Ordinal scale for coloring)
 */
function computeTopFlowLocations(out) {
    const nodes = out.flowGraph_.nodes
    const topN = out.flowTopLocations_
    const topType = out.flowTopLocationsType_ || 'sum'

    // Calculate score for each node based on selected type
    nodes.forEach((node) => {
        const outgoing = node.sourceLinks.reduce((sum, l) => sum + l.value, 0)
        const incoming = node.targetLinks.reduce((sum, l) => sum + l.value, 0)

        if (topType === 'origin') {
            node.topScore = outgoing
        } else if (topType === 'destination') {
            node.topScore = incoming
        } else {
            node.topScore = outgoing + incoming
        }
    })

    // Sort by score descending and select top N
    const topLocations = [...nodes].sort((a, b) => b.topScore - a.topScore).slice(0, topN)

    // Save results
    out.topLocationKeys = new Set(topLocations.map((loc) => loc.id))

    // Assign colors to top locations
    out.topLocationColorScale = scaleOrdinal()
        .domain(topLocations.map((d) => d.id))
        .range([
            '#00B3E3', // bright turquoise
            '#FBBA00', // golden yellow
            '#2BA966', // medium green
            '#D23142', // red pink
            '#005289', // deep blue
            '#93397F', // deep mauve
            '#E73E11', // bright red orange
            '#4E4084', // muted purple
            '#056731', // dark green
            '#00667E', // teal blue
            '#B5B900', // light green
        ])
}

// if nodes in the graph dont have coordinates specified by the user then use nuts2json centroids instead.
// Coordinates set here are RAW (un-projected), same coordinate space as the region geometries -
// projectAllNodeCoordinates() is the single place downstream that projects them to screen space.
function addCoordinatesToGraph(out) {
    // deliberately unprojected: gives the centroid in the feature's own (pre-projection) coordinate space
    const rawPath = geoPath()
    const { centroidsFeatures, _allCentroidsFeatures } = out.Geometries
    const centroidOf = (features, id) => features?.find((feature) => feature.properties.id == id)?.geometry.coordinates
    out.flowGraph_.nodes.forEach((node) => {
        if (typeof node.x === 'number' && typeof node.y === 'number') return
        // the shown level's centroid, else the middle of its area, else (a node of another NUTS level) any level's centroid
        const region = !centroidsFeatures && out.Geometries.getRegionFeatures?.()?.find((f) => f.properties.id === node.id)
        const coordinates = centroidOf(centroidsFeatures, node.id) ?? (region ? rawPath.centroid(region) : centroidOf(_allCentroidsFeatures, node.id))
        if (!coordinates) return console.error('could not find coordinates for', node.id)
        node.x = coordinates[0]
        node.y = coordinates[1]
    })
}

function projectAllNodeCoordinates(out) {
    const nodes = out.flowGraph_.nodes
    out._flowNodeCoordinates ||= new WeakMap()
    for (const node of nodes) {
        const previous = out._flowNodeCoordinates.get(node)
        const raw = previous && node.x === previous.screen[0] && node.y === previous.screen[1] ? previous.raw : [node.x, node.y]
        const screenCoords = out.map._projection(raw)
        out._flowNodeCoordinates.set(node, { raw, screen: screenCoords })
        node.x = screenCoords[0]
        node.y = screenCoords[1]
    }
}

// A node without coordinates (a mistyped id, say: it is reported in the console) cannot be drawn, nor can its links.
// The layer draws the rest; the caller's graph is left as it is.
function leaveOutUnplacedNodes(out) {
    const { nodes, links } = out.flowGraph_
    const placed = nodes.filter((node) => Number.isFinite(node.x) && Number.isFinite(node.y))
    if (placed.length === nodes.length) return
    const ids = new Set(placed.map((node) => node.id))
    const has = (end) => ids.has(end?.id ?? end)
    out.flowGraph_ = { ...out.flowGraph_, nodes: placed, links: links.filter((link) => has(link.source) && has(link.target)) }
}

export function computeNodeLinks(out) {
    const nodes = out.flowGraph_.nodes
    const links = out.flowGraph_.links
    const id = (d) => d.id
    for (const [i, node] of nodes.entries()) {
        node.index = i
        node.sourceLinks = []
        node.targetLinks = []
    }
    const nodeById = new Map(nodes.map((d, i) => [id(d, i, nodes), d]))
    for (const [i, link] of links.entries()) {
        link.index = i
        const source = (link.source = find(nodeById, link.source?.id ?? link.source))
        const target = (link.target = find(nodeById, link.target?.id ?? link.target))
        source.sourceLinks.push(link)
        target.targetLinks.push(link)
    }
}

function find(nodeById, id) {
    const node = nodeById.get(id)
    if (!node) throw new Error('missing: ' + id)
    return node
}

/**
 * Adds geographical layers (regions, POI overlay, borders)
 */
function addOverlayPolygons(out) {
    const graph = out.flowGraph_
    const importerIds = []
    const exporterIds = []
    const features = out.Geometries.getRegionFeatures()

    if (!features) return

    const unmatched = []
    graph.nodes.forEach((node) => {
        // Compute totals for this node
        const outgoing = node.sourceLinks.reduce((sum, l) => sum + l.value, 0)
        const incoming = node.targetLinks.reduce((sum, l) => sum + l.value, 0)

        // Skip nodes that aren't in the geometry features
        const overlay = features.find((f) => f.properties.id === node.id)
        if (!overlay) {
            unmatched.push(node.id)
            return
        }

        // Classify based on net flow
        if (incoming > outgoing) {
            importerIds.push(node.id)
        } else if (outgoing > incoming) {
            exporterIds.push(node.id)
        }
        // optional: else neither if incoming == outgoing
    })

    // Nodes at custom coordinates (cities, airports...) have no region by design. Only a partial match suggests a typo.
    const customCoordinatesOnly = unmatched.length === graph.nodes.length
    if (unmatched.length && !customCoordinatesOnly) {
        console.warn(`flow nodes without a region geometry (drawn at their coordinates, not shaded as importers/exporters): ${unmatched.join(', ')}`)
    }
    out.importerRegionIds = importerIds
    out.exporterRegionIds = exporterIds

    if (importerIds.length === 0 && exporterIds.length === 0) {
        if (!customCoordinatesOnly) console.warn('No importer or exporter regions found in the flow graph.')
        return
    }

    // Update region fills and classes
    const selector = getRegionsSelector(out)
    const allRegions = out.svg_.selectAll(selector)

    allRegions.each(function () {
        const id = this.__data__.properties.id
        select(this)
            .style('fill', () => {
                if (importerIds.includes(id)) return out.flowRegionColors_[1] // net importer color
                if (exporterIds.includes(id)) return out.flowRegionColors_[0] // net exporter color
                return null
            })
            .attr('class', () => {
                if (importerIds.includes(id)) return 'em-flow-importer'
                if (exporterIds.includes(id)) return 'em-flow-exporter'
                return null
            })
    })
}

const flowMapTooltipFunction = function (link, map) {
    const buf = []
    const unit = flowUnit(map)

    // ---- FIX: determine true origin/destination for split flows ----
    const originId = link.originId ?? (link.source.isMidpoint ? null : link.source.id)

    const destId = link.destId ?? (link.target.isMidpoint ? null : link.target.id)

    const nodeById = map._nodeById || new Map()

    const originNode = nodeById.get(originId) || { id: originId, name: originId }
    const destNode = nodeById.get(destId) || { id: destId, name: destId }

    const originName = originNode.name || originNode.id
    const destName = destNode.name || destNode.id

    // Header
    const title = `${originName} to ${destName}`
    buf.push(`
        <div class="em-tooltip-bar">
            <b>${title}</b>
        </div>
    `)

    // Value
    buf.push(`
        <div class='em-tooltip-text'>
            <table class="em-tooltip-table">
                <tbody>
                    <tr><td>${spaceAsThousandSeparator(link.value)} ${unit}</td></tr>
                </tbody>
            </table>
        </div>
    `)

    return buf.join('')
}
