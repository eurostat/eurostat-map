# Release notes

## Unreleased

Fixes from a code audit.

### Changed

- **`onBuild` runs again after the rebuild which follows a change of the container's width** (it always did); that rebuild now draws the statistics already loaded instead of requesting them again.
- **The tooltip removes script, event handler attributes and `javascript:` links from its HTML**, so a value from a data file cannot run code.

### Fixes

- `setFromURL()` threw on every page address, and `?time=` could not work.
- A slow download of boundaries could overwrite the newer one asked for after it (e.g. quick changes of NUTS level).
- Every `updateGeoData()` added another set of zoom buttons.
- A minimap added a window listener at every build, and a new map in the same svg left the scalebar listener of the old one behind.
- `ready()` never settled when `onBuild` threw; it now rejects and `onError` reports a `'render'` error.
- A CSV cell holding only spaces read as 0 instead of no data; repeated regions in a CSV are now reported in the console.
- `exportMapToSVG()` without a name saved `undefined.svg`.
- Maps which start together share one download of each boundary file.
- Sparkline maps: insets had no charts; the y scale stayed that of the first data; a region which lost its data kept its chart; a series summing to zero was not drawn.
- Bar and waffle maps drew new charts over the old ones at every redraw. Bar charts were missing from insets.
- Bar maps whose parts are separate statistics (`encoding('composition', { stats })`) drew nothing, and such parts without a `fill` were all grey on any composition map.
- Stripe maps kept the old stripes after the data changed, and two maps on a page could share patterns.
- Errors and `NaN`s with unusual data: a continuous colour scheme of one value, a mushroom or proportional symbol map without any data, flow nodes of another NUTS level than the map's.
- Zoom and swipe comparison listeners piled up with every rebuild.

- Flow maps: a link to a mistyped node id logged SVG errors; the node is now reported and left out. A place without flows crashed the value labels, and flow labels were repeated at every redraw.
- Maps of ports and other points reported that none of the data's region ids was on the map.
- Legends: a largest or smallest aggregate was written "(undefined)"; `maxMin: false`, `noData: false` and `noDataText` were ignored by several legends; symbol size legends kept the old values after new data (and showed `NaN` for a single value); a subtitle needed a title; a continuous legend of constant data showed `NaN`.
- Legend hover: insets highlighted the wrong class of a histogram or nothing in a continuous legend, sparkline legends highlighted other maps on the page, and bivariate maps restored outdated colours.
- Pattern fill overlays piled up with every redraw.
- A trivariate map with one part equal to zero in every region showed no colour at all.
- Trivariate maps ignored `patternFill()`.
- Totals in the data, such as `EU27_2020` or `EA20`, counted as places: they stretched class breaks, continuous colour scales and symbol sizes, added a count to histograms and could be written as the largest or smallest value.
- A diverging legend and a bivariate legend on one page shared the arrowhead marker id. The markers are now `em-divergence-arrowhead` and `em-bivariate-arrowhead`.

## 4.19.2

Two label fixes and a leader line colour option. Everything from 4.19.1 keeps working.

### Added

- **`labels({ leaderColor })` sets the colour of the leader lines** of moved value labels. Default: the label halo colour (white, black in dark mode), with a faint casing in the opposite tone so the line stays readable on any fill.

    Example

    ```javascript
    map.labels({ values: true, leaderColor: '#6b7280' }) // grey leader lines and dots; omit for the halo colour
    ```

### Fixes

- **Value labels only move when they actually overlap, and a moved label keeps a clear gap.** Labels that merely came close (Macedonia next to Kosovo) no longer move, the overlap is judged on the label as seen (text and background shape), and a moved label is placed with a gap of a few pixels so that it does not read as part of its neighbour (Liechtenstein next to Switzerland). Where a place is too crowded for the gap (the Levant), a tighter one is used. The leader line's dot is never left under another label: it moves to the nearest spot of the place that no label covers, at least a few pixels from the place's border.
- **The Switzerland value label sits in the middle of Switzerland.** Its default anchor was 3 px from the southern border; it is now Switzerland's pole of inaccessibility.
- **Kosovo's value label stays on Kosovo; Montenegro's moves left instead.** When the two collide, the label of the sensitive place is the one that keeps its position, and Montenegro's label moves to the Adriatic side with a leader line to its dot (`DEFAULTSTATLABELPINNED` and `DEFAULTSTATLABELPREFER` in `default-labels.js`).
- **Moved value labels no longer mix up with the insets' labels.** The Malta and Liechtenstein insets live inside the map's svg, and their value labels were treated as main-map labels, so with halos a moved label's halo could end up on the wrong label (a garbled Malta label). Only the main map's labels are laid out now.
- **A bigger label background no longer moves a value label.** The collision check measured the label together with its background rectangle, so raising the background size made a label (Romania, for one) jump away from its place although its text touched nothing. Only the text is measured now.
- **The Malta label keeps its leader line.** It still sits beside the island, now a little further out, joined to a dot on Malta like every other moved label.

## 4.19.1

Value labels that move aside now look and behave like quiet annotations, and the Serbia label sits in Serbia. Everything from 4.19.0 keeps working.

### Fixes

- **Quieter leader lines.** The line and dot that join a moved value label to its place are now a thin mid-grey hairline (a lighter grey in dark mode) instead of black, so the values stay the heaviest thing on the map.

    Example

    ```javascript
    map.labels({ values: true }) // a label that has to move gets a grey hairline and a small dot on its place
    ```

- **A leader never runs over another label.** A moved label is placed where its line does not cross another label or another line, and never on top of another moved label's dot, so a line can no longer suggest a link that is not there.

    Example

    ```javascript
    map.labels({ values: true, avoidValueOverlap: true }) // default; false keeps every label on its anchor
    ```

- **The Malta value label sits beside Malta.** On the European map the label of a place that covers it, like Malta, now goes right beside the island, level with it, instead of below it with a line. A place with a neighbour on land (Luxembourg, Liechtenstein) keeps the line, so the label cannot be mistaken for a neighbouring country's.

    Example

    ```javascript
    map.labels({ values: true }) // Malta's value is written to the right of the island, with no line
    ```

- **The Serbia value label moved north.** On the European map its default position is now in the north of Serbia, clear of the Kosovo and Montenegro labels, so it sits on its country with no line at all.

    Example

    ```javascript
    map.labels({ values: true, statLabelsPositions: { RS: { x: 5200000, y: 2490000 } } }) // the new default, in EPSG:3035
    ```

## 4.19.0

Value labels stay out of each other's way, value-by-alpha maps get an opacity legend, and the main settings have consistent names. Everything from 4.18.0 keeps working.

### New

- **Value labels move only when they collide.** Labels stay on their anchors. A label that would overlap another, or that covers a whole small country (Luxembourg, Liechtenstein, Malta), moves to the nearest free spot inside the map, with a leader line and a dot on its anchor. The western Balkans (ME, XK, MK, RS) no longer need fixed offsets.

    Example

    ```javascript
    map.labels({ values: true }) // colliding labels get a leader line and a dot
    map.labels({ values: true, avoidValueOverlap: false }) // every label stays on its anchor
    ```

- **Opacity legend for value-by-alpha maps**, and the insets fade like the map.

    Example

    ```javascript
    eurostatmap
        .map('valueByAlpha')
        .stat('unemployment', { eurostatDatasetCode: 'lfst_r_lfu3rt', filters: { age: 'Y20-64', sex: 'T', unit: 'PC', isced11: 'TOTAL' } })
        .stat('density', { eurostatDatasetCode: 'demo_r_d3dens' })
        .encoding('fill', { stat: 'unemployment' })
        .encoding('opacity', { stat: 'density' })
        .legend({ title: '% unemployed', alphaLegend: { title: 'People per km²', values: [0, 300], labels: ['0', '300+'] } }) // alphaLegend: false leaves it out
        .build()
    ```

- **`map.ready()`**: a promise for the end of the build, rejected when the boundaries or statistics cannot be loaded.

    Example

    ```javascript
    await map.build().ready() // resolves like onBuild, rejects like onError
    ```

- **Consistent names** for settings: the new names work as methods and as config keys, the old ones stay and are not deprecated at run time.

    Example

    ```javascript
    map.resolution('20M') // scale
        .showGraticule(true) // drawGraticule
        .showCoastalMargin(true) // drawCoastalMargin
        .insetsBoxPosition([10, 10]) // insetBoxPosition (also insetsBoxPadding, insetsBoxWidth, insetsScale, insetsZoomExtent)
        .noDataFill('#ccc') // noDataFillStyle
        .classFills(['#eee', '#999']) // classToFillStyle
    ```

- **Categories colour the regions under proportional symbols**: add `on: 'regions'` to the `overrides` of the encoding.

    Example

    ```javascript
    map.encoding('fill', { stat: 'density', overrides: { stat: 'currency', categories, on: 'regions' } })
    ```

- **Misspelt options are reported**: unknown `encoding()` options and misspelt `*Settings` options log a warning with a suggestion, and so does `insets()` when it was only read (no insets are drawn).

    Example

    ```javascript
    map.encoding('fill', { stat: 'v', classes: 5 }) // a misspelling logs: Unknown option "encoding('fill').clases": did you mean "classes"?
    map.insets(true) // draws the default insets; insets() without a value only reads the setting
    ```

### Improvements

- **Typings** name the regions, features, flows and zoom events which callbacks receive instead of `any`, and the single `ps*` and `spark*` setters are marked deprecated in favour of the settings objects.

    Example

    ```ts
    import type { LabelsConfig } from 'eurostat-map'
    const labels: LabelsConfig = { values: true, avoidValueOverlap: true }
    ```

- **Diverging palettes with fixed thresholds** no longer depend on the data extent, so maps sharing a scale share colours.

    Example

    ```javascript
    map.encoding('fill', { stat: 'v', thresholds: [-2, 0, 2], range: 'sienna-teal' }).pointOfDivergence(0) // the same colours whatever the data
    ```

- **`statLabelsPositions`** moves the labels it names only; on the European map the others keep their defaults.

    Example

    ```javascript
    map.labels({ values: true, statLabelsPositions: { FR: { x: 3767740, y: 2662817 } } }) // DE, IT... keep their default positions
    ```

- **Loading spinner** in Eurostat colours; it says it is still waiting after 8 seconds.
- **Flow maps**: tooltips show the unit of the network dataset.
- **Install**: `d3-svg-annotation` moved to `devDependencies` (every bundle already contains it), so installing the package no longer pulls old D3 packages into your tree.

## 4.18.0

Every map is now described the same way: **name a dataset with `stat(name, config)`, then bind it to a visual variable with `encoding(channel, config)`**. The older map-type calls still work.

### New

- **Colour by a category**: a text dataset colours symbols (proportional symbols) or the regions of a category on top of their number (choropleths). `color` is the same channel as `fill`.

    Example

    ```javascript
    eurostatmap
        .map('proportionalSymbol')
        .stat('population', { eurostatDatasetCode: 'demo_gind', filters: { indic_de: 'JAN', time: 2023 } })
        .stat('currency', { customData: { FR: 'euro', DK: 'other' } })
        .encoding('size', { stat: 'population' })
        .encoding('fill', { stat: 'currency', categories: { euro: { fill: '#2166ac', label: 'Euro area' }, other: { fill: '#d6604d', label: 'Own currency' } } })
    ```

- **Categories among the numbers** (a `'-'` in a numeric dataset), and a number-and-category choropleth in one binding:

    Example

    ```javascript
    map.encoding('fill', { stat: 'density', overrides: { categories: { '-': { fill: '#ccc', label: 'No railway' } } } })
    // overrides: { stat: 'otherDataset', categories } takes the categories from a second dataset
    ```

- **Shade each category colour by a second dataset** (the winner of an election, by its share of the vote): `shade`.

    Example

    ```javascript
    map.encoding('fill', { stat: 'winner', categories, shade: { stat: 'share', thresholds: [30, 40, 50] } })
    ```

- **`classes`, `scale`, `thresholds` and `range` on `fill` and `size`**: how numbers become colours and sizes, on the encoding which binds them.

    Example

    ```javascript
    map.encoding('fill', { stat: 'density', scale: 'jenks', classes: 5, range: 'teal' })
    map.encoding('size', { stat: 'population', scale: 'sqrt', range: [5, 30] })
    ```

- **Arrows through encodings**: `rotation` turns each arrow by a second dataset (a swingometer), `width` sets the width of the shafts and the proportions of the heads (`headRatio`, `headElongation`).

    Example

    ```javascript
    map.encoding('rotation', { stat: 'swing', sweep: 90, max: 15 }).encoding('width', { stat: 'votes', headRatio: 2.2 })
    ```

- **Bivariate and trivariate colours** take their datasets as one binding.

    Example

    ```javascript
    map.encoding('fill', { stats: ['populationDensity', 'unemployment'] })
    ```

- **Nested circles**: several datasets on the `size` encoding draw one circle per dataset on a shared area scale, with their colours in `color`.

    Example

    ```javascript
    map.encoding('size', { stats: ['total', 'young', 'old'] }).encoding('color', { values: ['#888', '#2166ac', '#d6604d'], labels: ['All', 'Young', 'Old'] })
    ```

- **Flow maps with a network dataset**: nodes and links are a dataset, drawn with `width` (lines), `size` (node circles), `stroke` (colour) and `fill` (exporter and importer regions). `stat(name, newNetwork)` swaps the network of a built map.

    Example

    ```javascript
    map.stat('trade', { nodes, links })
        .encoding('width', { stat: 'trade', min: 3, max: 30 })
        .encoding('size', { stat: 'trade' })
        .encoding('stroke', { color: (link) => (link.value > 1e6 ? '#c00' : '#888') })
        .encoding('fill', { categories: { exporter: { fill: '#2171b5' }, importer: { fill: '#51824f' } } })
    ```

- **Pies, bars, waffles, stripes and coxcombs** take their parts as datasets: `encoding('composition', { stat })` for a dataset with a category dimension, or `{ stats, fill, labels }` for one dataset per part. Time series (sparklines, coxcombs) are `stat(name, { dates | times })` bound with `encoding('series' | 'composition', { stat })`.

    Example

    ```javascript
    map.stat('landUse', { eurostatDatasetCode: 'lan_lcv_ovw', categoryParameter: 'landcover', categoryCodes: ['LCV_A', 'LCV_B'], categoryLabels: ['Artificial', 'Forest'], categoryColors: ['#999', '#2a7'] })
        .encoding('composition', { stat: 'landUse' })
    ```

- **Setup checks**: console warnings (once per map) for an unnamed `stat({...})`, a dataset named after a channel (`stat('size', ...)`) that no encoding binds, `encoding('x')`/`encoding('y')` (use `fill` with `stats`), `flowGraph()` and `statPie()`/`statBar()`/`statWaffle()`, each naming the replacement. They all still work.

- **Flow width legend**: `lineLength` for the sample lines of the vertical legend.

    Example

    ```javascript
    map.legend({ flowWidthLegend: { orientation: 'vertical', lineLength: 70 } })
    ```

### Improvements

- The flow width legend no longer repeats its minimum and maximum under the line when the labels above it already show them.
- Hovering a legend item on a proportional symbol map clears the inline opacity instead of setting it, so thousands of symbols no longer become separate translucent groups.

### Fixes

- Flow maps: the value labels of nodes read 0 after a resize (the links held node objects instead of ids).
- Spikes: the key is drawn as wide as the spikes it stands for, and the `maxMin` options of proportional symbol colour legends are no longer dropped.
- A `fill` encoding without a `stat` on a map that uses the default dataset now shows its legend.
- `shape`, `pattern` and `alpha` were accepted as encoding channels but nothing read them: they are now reported as unknown channels.

### Deprecated

Still working; tagged `@deprecated` in the typings: `categoryStat`, `categoryFillStyle`, `categoryText`, `categoryOnSymbols` (use a `fill` encoding with `categories`), `flowGraph`, `flowSettings({ regionColors })`, `statPie`, `statBar`, `statWaffle`, `statStripe`, `statCoxcomb`, `statSpark`, `psArrowSettings` angle and width datasets, and the `type` and `scheme` options of an encoding (ignored).

### Breaking Changes

- `categoryShading()` (typed on proportional symbol and categorical maps, never in the release notes) is removed: shade the colour of each category by a second dataset with `shade` on the `fill` encoding.

    Example

    ```javascript
    // before: map.categoryShading({ stat: 'share', thresholds: [30, 40, 50] })
    map.encoding('fill', { stat: 'winner', categories, shade: { stat: 'share', thresholds: [30, 40, 50] } })
    ```

## 4.17.0

### New

- **Swingometer maps**: `psArrowSettings({ angleStat })` turns each arrow from straight down by a second statistic, such as a swing between two parties, while its size shows another, and the legend has a dial of directions. When the width comes from the statistic which sets the length too, the arrows of the key are as wide as those of the map. With `sizeScale: 'sqrt'`, a key which follows the zoom (`sizeLegend.followZoom`) keeps its lengths right.

Example

```javascript
map.statData('size').setData(votes)
map.statData('swing').setData(swing)
map.psSettings({ shape: 'arrow', sizeScale: 'sqrt' })
map.psArrowSettings({ angleStat: 'swing', sweep: 70 })
map.legend({ sizeLegend: { angleTitle: 'Swing (points)' } })
```

- **A dial for any meaning of the arrows**: the dial of a swingometer can be one colour (`sizeLegend.dialFill`), where the colours of the arrows mean something other than the direction, can say which way the arrows swing above its two ends (`sizeLegend.angleSideLabels`, an array of lines for each end) and below them (`angleEndLabels`), and hangs its needle from a pin. A `sweep` of 90 makes it a half circle with its two ends and its pin on one line.

Example

```javascript
map.psArrowSettings({ angleStat: 'swing', sweep: 90 })
map.legend({
    sizeLegend: {
        dialFill: '#6f6f6f',
        angleSideLabels: [['Swing', 'to the left'], ['Swing', 'to the right']],
    },
})
```

- **Arrow heads of your own proportions**: with `widthStat`, `psArrowSettings({ headRatio, headElongation })` set how many times as wide as its shaft the head is (1.6) and how many times as long as it is wide (0.8), for thin arrows with large heads.

Example

```javascript
map.psArrowSettings({ widthStat: 'width', headRatio: 2.4, headElongation: 1.2 })
```

- **One legend for two maps compared**: `legend({ compareColors })` adds a second set of swatches, such as the colours shown by `swipeCompare`.

Example

```javascript
map.legend({ labelType: 'ranges', compareColors: reds })
map.swipeCompare({ fill: (id) => redOf(id), labels: ['A', 'B'] })
```

- **A soft shadow round custom geometries**: layers marked `coastalMargin: true` get the coastal margin, which now keeps its width at every zoom and is left out while the map moves.

Example

```javascript
map.geometries([{ id: 'land', features: land, coastalMargin: true }, ...layers])
    .drawCoastalMargin(true)
    .coastalMarginSettings({ standardDeviation: 5, opacity: 0.35 })
```

- **Spikes and arrows sized by square roots**: `psSettings({ sizeScale: 'sqrt' })` makes the length of a spike or arrow follow the square root of its value, for amounts which differ a thousandfold, such as the votes of a village and of a city.

Example

```javascript
map.psSettings({ shape: 'spike', sizeScale: 'sqrt' })
```

- **A category on top of a number, on any map**: `categoryStat(name)` names the statistic whose values pick the categories of `categoryFillStyle` and `categoryText`, so a region keeps its number (colour class, symbol, pie or arrow) and also gets its category's colour and legend entry. Hovering the category in the legend shows only the symbols and colours of its regions. It works on choropleth, proportional symbol, pie, bar, waffle and coxcomb maps, for example the places where first place changed hands on a map of arrows. On proportional symbol maps `categoryOnSymbols(true)` colours the symbols of the category instead of the regions.

Example

```javascript
map.statData('flipped').setData({ ES11: 'pp', ES61: 'psoe' })
map.categoryStat('flipped')
    .categoryFillStyle({ pp: '#b3cdee', psoe: '#fdb4a6' })
    .categoryText({ pp: 'First place passed to PP', psoe: 'First place passed to PSOE' })
```

- **Layers which change with the swipe divider**: `swipeCompare({ leftLayers, rightLayers })` shows drawn layers, such as the seats of each election, only on one side of the divider.

Example

```javascript
map.swipeCompare({ fill: earlier, leftLayers: ['.seats-2023'], rightLayers: ['.seats-2026'] })
```

- **Only the upper (or lower) bound in a legend, with its region**: `legend({ maxMin: 'max' })` shows just the highest value at the top of a thresholds key, `'min'` just the lowest; `maxMinRegionLabels` adds the region's name, and now keeps the `maxMinLabels` suffix such as a percent sign.

Example

```javascript
map.legend({ labelType: 'thresholds', maxMin: 'max', maxMinLabels: ['', '%'], maxMinRegionLabels: true })
```

- **Stripe maps of thousands of regions can be panned and zoomed smoothly**: `stripeSettings({ gradient: true })` draws the stripes with repeating gradients, which browsers paint several times faster than patterns.

Example

```javascript
map.stripeSettings({ width: 6, fixedWidth: true, gradient: true })
```

- **Arrows can show a second variable by their width**: `psArrowSettings({ widthStat })` names a statistic which sets the width of each shaft, for example the votes behind a swing, while the length still shows the value. The legend gains a key of widths. `sizeLegend.shaftWidth` thickens the arrows of the key of lengths where those of the map are too thin to read. With `sizeLegend.followZoom` the key of spikes or arrows follows the zoom.

Example

```javascript
map.statData('width').setData(population)
map.psArrowSettings({ widthStat: 'width', maxWidth: 16 })
map.legend({ sizeLegend: { widthTitle: 'Population' } })
```

- **The Eurostat palettes can be used outside a map**: `singleHuePalette`, `divergingPalette`, `divergingClassColors`, `divergingInterpolator` and the lists of names are exported.

Example

```javascript
eurostatmap.divergingPalette('plum-cobalt', 7) // seven colours, lowest class first
```

- **Blue marks the high values** in the recommended diverging schemes: `EUROSTAT_DIVERGING_SCHEMES` now lists `'plum-cobalt'`, `'sienna-teal'` and so on. A scheme still runs from its first hue to its second, so `'cobalt-plum'` looks as before.

Example

```javascript
map.colors('plum-cobalt').pointOfDivergence(0)
```

### Fixes

- **The key of arrows leaves no empty space above its arrows**: it reserved the room of the longest arrow of the map even where the key shows shorter ones, so a gap separated its title from them.

Example

```javascript
map.legend({ sizeLegend: { title: 'Valid votes', values: [1000000, 400000] } })
```

- **A region hovered left of a swipe divider is highlighted**: the highlight was hidden under the other colours.

Example

```javascript
map.swipeCompare({ fill: (id) => earlierColour(id) }) // hover now shows on both sides
```

- **A tap shows the tooltip again after the map was moved**: on a touch screen, tapping the same region again after panning or zooming showed nothing, as the browser sent no new hover.

Example

```javascript
map.tooltip({ textFunction }) // pan, then tap the same region: the tooltip returns
```

- **Mushroom maps with the key above the map** (`legendCompactPosition('above')`) write the colours side by side and keep the size legend, with its title, under the map.

Example

```javascript
map.legendCompactPosition('above')
```

- **Maps with a mixed NUTS level** no longer report "None of the data's region ids is on this map" for your own NUTS 1, 2 or 3 data, which they draw correctly.

Example

```javascript
map.nutsLevel('mixed').statData().setData({ BE10: 12, BE21: 15 })
```

- `null` takes back a proportional symbol colour: `fill`, `positiveFill` and `negativeFill` could not be unset once chosen.

Example

```javascript
map.psSettings({ positiveFill: null, negativeFill: null }).updateStyle()
```

## 4.16.0

### New

- **Negative values on proportional symbol maps**, which were invisible and missing from the legend. Size shows the amount; blue and red show the sign (solid and outline with your own symbol colour), with a key in the legend.

Example

```javascript
map.psSettings({ positiveFill: '#2c7bb6', negativeFill: '#d7191c' })
    .legend({ sizeLegend: { positiveText: 'More arrivals', negativeText: 'More departures' } })
```

- **A class break at the point of divergence**, so that values on its two sides never share a colour.

Example

```javascript
map.colors('cobalt-plum').pointOfDivergence(0).divergingBreak(true)
```

- **Exported PNG and SVG images carry the boundary copyright** in a line below the map, in place of "Credits". `exportAttribution()` rewords it or turns it off.

Example

```javascript
map.exportAttribution('Boundaries: ©EuroGeographics').exportMapToPNG()
```

- **Maps work with a keyboard and a screen reader.** A built map is a named group, its zoom, legend and inset buttons are keyboard-operable, and one tab stop on the map lets the arrow keys move between regions, showing and announcing each tooltip (Page Up and Page Down change country, Escape leaves). On flow maps they move through places and flows. Legends that highlight the map on hover do the same from the keyboard. `keyboardNavigation(false)` turns this off.

Example

```javascript
eurostatmap
    .map('choropleth')
    .title('Population density in 2024')
    .ariaDescription('Density is highest in the Benelux countries and lowest in northern Scandinavia.')
    .build()
```

- **`map.onError()` reports failures.** It is called when boundary data (`geometry`) or statistics (`data`) cannot be loaded, or drawing fails (`render`). A map whose boundaries fail now also shows a message instead of staying blank.

Example

```javascript
map.onError((error) => {
    document.querySelector('#status').textContent = error.message
})
```

- **Great-circle flow routes** and documented un-bundling (a negative `chargeStrength` fans routes out).

Example

```javascript
map.flowSettings({ lineType: 'straight', lineGeometry: 'greatCircle' })
// or
map.flowSettings({ edgeBundling: true, bundleSettings: { chargeStrength: -20 } })
```

- **Reciprocal flows side by side**, with half-arrows and circles for internal traffic.

Example

```javascript
map.flowSettings({ lineType: 'straight', bidirectional: true, bidirectionalLayout: 'parallel', arrows: true, nodes: true, nodeSizeBy: 'internal' })
```

- **Comparable small multiples and in-place flow updates**: `widthDomain` gives several maps one width scale, `updateFlowWidths()` restyles a built map, and `updateStyle()` redraws only the flows.

Example

```javascript
map.flowSettings({ widthDomain: [0, 5_000_000] })
map.flowSettings({ maxWidth: 14 })
map.updateFlowWidths()
```

- **Export any SVG as an HD PNG** with `eurostatmap.exportSvgToPNG()`, for pictures made of several maps.

Example

```javascript
eurostatmap.exportSvgToPNG(document.querySelector('#poster'), { scale: 3, filename: 'poster.png' })
```

- **Percentage rings on proportional circles**, labelled in the legend.

Example

```javascript
map.encoding('size', { stat: 'population' }).encoding('ring', { stat: 'share65Plus' }).psSettings({ ringWidth: 4 })
```

- **Venn choropleths**: colour each region by which of three variables meet their thresholds.

Example

```javascript
map.addLayer('trivariateChoropleth').encoding('color', { stats: ['young', 'middle', 'older'] }).vennSettings({})
```

- **Eurostat colour palettes by name**, including diverging pairs, and stretching for skewed continuous data.

Example

```javascript
map.colors('teal')
map.colors('cobalt-plum').pointOfDivergence(0)
map.colorSchemeType('continuous').colorStretch('sqrt')
```

- **Aligned annotation text and matching hatching legends**: `note.textAlign`, and `legendBackground` for `patternFill`.

Example

```javascript
map.annotations({ annotations: [{ x: 300, y: 200, align: 'right', note: { label: 'Constanta', textAlign: 'right' } }] })
```

### Improvements

- **Legend numbers are formatted alike**, with the precision of the data ("1.0", "51.0", "100.0" for data with one decimal), and another decimal where two would look the same. Your own formatter or `decimals` still win.

Example

```javascript
map.legend({ sizeLegend: { decimals: 1 } })
```

- **Legends name their variables**: bivariate, trivariate and mushroom legends show your labels, else the statistic's `label`, the Eurostat dataset title or the statistic's name, instead of "Variable 1" or "v1".

Example

```javascript
map.stat('density', { eurostatDatasetCode: 'demo_r_d3dens', label: 'Population density' })
```

- **Easier to read**: the sparkline legend is a key (an example line, the lowest and highest values, the first and last date), pie legends have headings, and titles drawn over the map have a halo.

Example

```javascript
map.legend({ scaleLegend: { showAllSeries: true } }) // the previous sparkline legend
```

- **Legends keep clear of insets**: with no legend position set, the legend moves to the left where it would cover them.

Example

```javascript
map.insets('default').legend({ position: 'top right' }) // keeps it on the right
```

- **A real ES module build for bundlers.** The package's `module` entry (`build/eurostatmap.mjs`) imports D3 and most other dependencies instead of containing them (proj4 and the annotation library excepted): in a test application that also uses D3, the bundle is about 12% smaller gzipped than with 4.15.0. `import eurostatmap from 'eurostat-map'` now works in webpack, where it returned `undefined` before. The `build/eurostatmap.js` and `build/eurostatmap.min.js` files are unchanged in kind.

Example

```javascript
import eurostatmap from 'eurostat-map' // or: import { map } from 'eurostat-map'
```

- **The layout follows the width the map is drawn at**, not the window. In narrow containers the map is drawn at real size, legends sit under it, buttons are larger and a finger scrolls the page. `height()` accepts a function. Force a profile with `layout()`.

Example

```javascript
map.layout('desktop').legendCompactPosition('keep')
map.height(() => window.innerHeight - 60)
```

- **Legends do not overlap themselves** in any map type: titles, labels and sub-legends are placed from their measured sizes, discrete swatches share one layout, and every sub-legend can be switched off with `false`. The flow colour legend takes the choropleth's `orientation`, `labels`, `maxMin` and `maxMinLabels`.

Example

```javascript
map.legend({ flowColorLegend: { orientation: 'horizontal', width: 320, maxMin: true }, nodeSizeLegend: false })
```

- **PNG exports are HD by default** (twice the map's size and at least 1920 px wide) and keep the halos of labels readable.

Example

```javascript
map.exportMapToPNG()
```

- **Readers who ask for reduced motion get no transitions**, unless you set a duration.

Example

```javascript
map.transitionDuration(500) // always animate
```

- **Mistakes are reported in the console**: an unknown classification method (the map then uses `quantile`, where it used to crash), legend options that look misspelt, and an `svgId` that matches no element.

Example

```javascript
map.classificationMethod('quantil') // warns and draws quantile classes
map.legend({ titel: 'Density' }) // warns: did you mean "title"?
```

- **The package can be imported in Node** (server-side rendering, tests). Drawing a map still needs a browser.

Example

```javascript
const eurostatmap = require('eurostat-map') // no longer throws "self is not defined"
```

- **Smoother zooming**, with place names and strokes keeping a constant size.

Example

```javascript
map.zoomExtent([1, 10]).placenames(true)
```

- **Boundary attribution** appears when hovering or focusing **Credits**.

Example

```javascript
map.footnoteTooltipText(false) // keep only the attribution
```

### Fixes

- **Horizontal legends:** the "no data" and category swatches beside the bar are level with the class swatches; they sat a few pixels lower.
- TypeScript accepts the documented examples: legend options of every map type, sparkline `stat()` configs and the methods of an added choropleth or proportional symbol layer.

Example

```typescript
eurostatmap.map('flow').legend({ flowWidthLegend: { title: 'Passengers' } })
```

- `width('800px')` is read as 800 pixels, other unusable sizes and unknown inset presets give a warning instead of breaking the map, and mistakes that left a map empty without a word (unknown statistic or CSV column, region ids that match nothing, a misspelt data source) are reported to `onError`, with a suggestion where there is one.

Example

```javascript
map.onError((error) => console.log(error.message)) // "None of the data's region ids is on this map ... Did you mean 'EL' instead of 'GR'?"
```

- Coxcomb maps work without `totalCode`, and say what to use instead of `encoding('composition')`.
- Pie, stripe and waffle maps accept a composition statistic of any name, and sparkline maps a named statistic with `dates`. A trivariate map set up wrongly says so instead of staying empty.

Example

```javascript
map.stat('ages', { eurostatDatasetCode: 'demo_r_pjanaggr3', categoryParameter: 'age', categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'] })
    .encoding('composition', { stat: 'ages' })
```

- Data that cannot be drawn is reported instead of giving a legend of "NaN": a filter that matches nothing and values such as `'1,5'` reach `onError`, and those regions show as unavailable.
- Ties, or fewer distinct values than classes, no longer repeat legend labels: classes that no value can fall into are left out (thresholds you set are kept).

Example

```javascript
map.onError((error) => console.log(error.message))
```

- Asking Eurostat for several time periods no longer puts values on the wrong regions. With more than one value per region, the latest time period (or the first category of another dimension) is used, and a console warning says so.

Example

```javascript
map.stat({ eurostatDatasetCode: 'demo_r_d3dens', filters: { time: ['2021', '2022'] } }) // shows 2022, with a warning
```

- Insets keep their configured height, and bar, spike, shape and custom proportional symbols are now drawn in insets.

Example

```javascript
eurostatmap.map('proportionalSymbol').psSettings({ shape: 'spike' }).insets('default').build()
```

- `nutsbnStroke()` / `nutsbnStrokeWidth()` apply again, `patternFill` is visible on proportional-symbol maps, and level-0 proportional-symbol maps with a pattern no longer throw.

Example

```javascript
map.patternFill([{ pattern: 'hatching', regionIds: ['EE'], legendBackground: '#dcdcdc' }])
```

- Sankey flows end flat unless arrows are on, and a partial `bundleSettings` object no longer breaks bundled routes.

Example

```javascript
map.flowSettings({ edgeBundling: true, bundleSettings: { chargeStrength: 20 } })
```

- A TypeScript error for consumers without `skipLibCheck` (`zoomButtons` declared twice in `InsetConfig`) is fixed.

Example

```ts
const inset: InsetConfig = { geo: 'MT', zoomButtons: true }
```

### Behaviour changes to check

No API was removed, but these can change how an existing page looks or behaves:

- Maps that requested several values per region showed some of them against the wrong regions: they now show the latest time period, or the first category.
- Proportional symbol maps with negative values gain symbols, in blue and red unless a symbol colour is set.
- Data with ties or few distinct values gets fewer classes.
- Legend numbers may gain decimals ("131" becomes "131.0" for data with one decimal), and flow and coxcomb legends write millions in words ("1.7 million").
- Sparkline, pie and multi-variable legends have new contents; with insets, a legend with no position may move to the left.
- A footnote containing "Source:" hides the automatic source link, and exported images are one line taller for the copyright.
- Narrow containers switch to the compact layout, whatever the window width. Use `layout('desktop')` to keep the old one.
- Maps, legends and buttons add tab stops to the page. `keyboardNavigation(false)` removes the map's and the legend's.
- Some legends move slightly where parts used to touch or overlap; very short swatches grow to fit their labels.
- Bundlers now resolve `build/eurostatmap.mjs` instead of `build/eurostatmap.js`. A tool that cannot handle `.mjs` files (webpack 4, for example) can import `eurostat-map/build/eurostatmap.min.js`.
- TypeScript: sub-legend settings are now typed `Config | false`, so code that reads them needs to handle `false`.

Example

```ts
const sizeLegend = legend.sizeLegend || undefined
```

## 4.15.0

### New

- **`map.zoomTo()` glides the map to a position.** It takes the same `{x, y, z}` as `position()` (omitted values keep their current value) and animates the view with a smooth zoom that zooms out and back in on long moves. `null` glides back to the initial view. Options: `duration` in ms (default 1500, `0` jumps), `ease`, and `onEnd(map)`, called when the glide completes (not when it is interrupted). It needs zoom enabled (`zoomExtent` or `zoomButtons`) and is built for scrollytelling (see the story-map example).

Example:

```javascript
const map = eurostatmap.map('choropleth').zoomExtent([1, 30]).build()

map.zoomTo({ x: 3900000, y: 3000000, z: 2500 }, { duration: 2000, onEnd: () => console.log('arrived') })
map.zoomTo(null) // back to the initial view
```

### Improvements

- **Rounded corners on the inset map frame, sea and clip path.** Like the legend and zoom buttons in 4.14.2, the inset rectangles now have a 5 px corner radius (`rx`/`ry`).

Example:

```javascript
eurostatmap.map('choropleth').insets('default').build() // inset frames now have rounded corners
```

- **Labels rebuilt on a zoomed map match the zoom scale straight away.** Place-name labels that are re-created while the map is zoomed (for example after a data update) now get the same counter-scaling as the existing labels, instead of snapping to the wrong size until the next zoom.

Example:

```javascript
map.labels({ values: true }).zoomTo({ z: 2500 }) // labels rebuilt while zoomed keep the right size
```

### Fixes

- **Wide tooltips keep the hovered point visible.** When the tooltip cannot fit to the left or right, shared positioning logic places it below or above the point within the visible map area. Tooltips wrap long names and cap their width at 140 px on screens up to 375 px wide.

Example:

```javascript
eurostatmap.map('choropleth').svgId('map').tooltip({ containerId: 'map' }).build()
// Hover a region in a narrow map to see the tooltip move above or below the pointer when needed.
```

- **Locations added on a zoomed map keep a constant screen size.** Points and labels from `locations()` that are (re)rendered while the map is zoomed (for example after `zoomTo()` completes) now get the inverse scale straight away.

Example:

```javascript
map.zoomTo({ x: 3900000, y: 3000000, z: 2500 }, {
    onEnd: () => map.locations([{ lon: 2.35, lat: 48.85, label: 'Paris' }])
})
```

- **Proportional-symbol regions no longer turn grey after hovering once data arrives.** When values first came back empty and a later filter change returned data, hovering a region and moving out restored a stale grey fill. The saved fill is now dropped when a region gains data.

Example:

```javascript
map.stat('size', { eurostatDatasetCode: 'nama_10r_3gdp', filters: { unit: 'EUR_HAB', time: '2022' } }).updateStatValues()
// hover-out now restores the data fill, not grey
```

## 4.14.2

### Improvements

- **Rounded corners on the legend, ranked bar chart and IMAGE inset backgrounds.** Their background rectangles now have a 5 px corner radius (`rx`/`ry`), matching the zoom buttons. The old `rx: 0` / `ry: 0` CSS defaults are gone, so a custom stylesheet can still override the radius.

Example:

```css
/* square the corners again */
.em-legend-background {
    rx: 0;
    ry: 0;
}
```

### Fixes

- **A Eurostat API outage is reported in plain words.** When the API is down, the EC proxy redirects to `sorry.ec.europa.eu`, which a browser blocks, so the error toast used to read "Failed to fetch". It now says the Eurostat data service is unavailable (or that there is no internet connection); API errors returned as JSON with a 4xx status keep their own message.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .stat('default', { eurostatDatasetCode: 'nama_10r_3gdp', filters: { unit: 'EUR_HAB', time: '2023' } })
    .build() // during an outage: "The Eurostat data service is currently unavailable..."
```

## 4.14.1

### Improvements

- **Maps with insets restyle once per update instead of once per inset.** When geometry came from the cache (any rebuild after the first: switching map type, scale, insets or template), the main map and every inset each triggered a full classification and style pass of all maps, so a map with 14 insets was styled 15 times over. It is now styled once, after the last map is built. Rendering is unchanged; in a host app a proportional-symbol rebuild with the IMAGE insets went from 15 `updateStatValues()` passes to 1.

Example:

```javascript
// every one of these rebuilds now runs a single style pass, whatever the number of insets
map.scale('20M').build()
map.insets('image').build()
```

- **Faster proportional-symbol styling on mixed-NUTS maps.** `styleMixedNUTSRegions` read each region's computed stroke right after writing inline styles, forcing a style recalculation per region (thousands on a NUTS 3 map). It now reads all values first, then writes them.

Example:

```javascript
eurostatmap
    .map('proportionalSymbol')
    .nutsLevel('mixed')
    .stat('size', { eurostatDatasetCode: 'nama_10r_3gdp', filters: { unit: 'EUR_HAB', time: '2023' } })
    .build()
```

- **Proportional-symbol background rules no longer pile up or scan the page's stylesheets.** The background tint rules (`#<svgId>.em--ps .em-nutsrg`) are kept in eurostat-map's own `<style id="custom-styles">` and updated in place, instead of searching every rule of every stylesheet on each restyle (slow in apps with large CSS frameworks). Rules of maps and insets that are no longer in the document are removed: inset svg ids are random, so every rebuild used to add rules that were never deleted.

Example:

```javascript
// restyling, rebuilding or recreating insets leaves one set of rules per live map/inset
map.psSettings({ fill: '#2e7d32' }).updateStyle()
```

### Fixes

- **`dorlingSettings({ animate: false, worker: true })` now works outside this repository.** The Web Worker was a separate chunk requested from `/build/`, which only existed on the library's dev server: apps that bundle eurostat-map never shipped it, and pages using unpkg looked for it under their own origin, so the symbols never moved. The worker is now embedded in the bundle and started from a Blob URL. It falls back to running on the main thread where a worker can't start (for example a Content-Security-Policy without `worker-src blob:`), gives the same layout as the main-thread simulation, and a newer simulation stops a running one. Use it for large Dorling cartograms: the animated default rewrites every symbol on each of ~300 ticks, which can freeze the page for a long time on NUTS 3 data.

Example:

```javascript
eurostatmap
    .map('proportionalSymbol')
    .nutsLevel(3)
    .stat('size', { eurostatDatasetCode: 'demo_r_pjangrp3', filters: { time: '2023', sex: 'T', age: 'TOTAL' } })
    .dorling(true)
    .dorlingSettings({ animate: false, worker: true, onProgress: (p) => console.log(Math.round(p * 100) + '%') })
    .build()
```

```ts
interface DorlingSettings {
    animate: boolean
    /** Run the non-animated simulation in a Web Worker (embedded, Blob URL); main-thread fallback. */
    worker: boolean
}
```

## 4.14.0

### New

- **Border modes: `lightBorders()` and `darkMode()`.** Apps no longer need to override border CSS for white borders or a dark background. `map.lightBorders(true)` draws national, Kosovo, regional and disputed borders in white and removes the national border halo (national 1px, Kosovo 0.5px, regional 0.3px). On maps with near-white land (proportional symbol, pie, coxcomb, bar, waffle and sparkline maps), where white would vanish, they are light greys instead: national and Kosovo `#cfcfcf` (Kosovo thinner), regional `#dcdcdc`. `map.darkMode(true)` restyles the map only: a dark sea and land, dimmed coastlines, and a Kosovo border adjusted where needed so it keeps its place between national and regional borders. Titles, legends, labels and tooltips are not restyled. The two combine, apply to insets, can be switched on an already-built map, and are also accepted in the map config. They add the `em--borders-light` and `em--dark` classes to the map svg; every map type keeps its muted widths, the Kosovo rule holds in every combination, and disputed borders stay dashed. See the border modes in `docs/css.md`.

- **Categorical and bivariate maps: regions missing from the data follow the land colour.** They were painted with an inline `#e1e1e1`, which ignored `darkMode` (light grey regions on a dark map) and the world land colour. They now take the land fill from the stylesheet.

Example:

```javascript
const map = eurostatmap
    .map('proportionalSymbol')
    .nutsLevel(2)
    .stat('size', { eurostatDatasetCode: 'demo_r_pjangrp3', filters: { time: '2023', sex: 'T', age: 'TOTAL' } })
    .lightBorders(true) // white borders, no halo
    .darkMode(true) // dark sea and land
    .build()

// later, from a UI toggle: no rebuild needed
map.lightBorders(false)
```

```ts
interface MapInstance {
    lightBorders(): boolean
    lightBorders(light: boolean): this
    darkMode(): boolean
    darkMode(dark: boolean): this
}
```

### Fixes

- **The Kosovo border now always sits between national and regional borders, on every map type.** Eurostat's rule is that it must be less prominent than a national border and more prominent than a regional one, using stroke width and colour only. It used to have `opacity: 0.8`, which made its look depend on the fill underneath. That is gone: it is now a solid `#787878`, 0.5px line. Map types that mute their national borders used to draw Kosovo as heavy as, or heavier than, those borders: proportional symbol, pie, coxcomb, sparkline, flow, bar and waffle maps, plus world maps, whose national borders are only 0.5px. Each of these now scales the Kosovo border down to match. See the border hierarchy section in `docs/css.md` if you override border styles.

Example:

```css
/* defaults: national > Kosovo > regional */
.em-cntbn {
    stroke: #353535;
    stroke-width: 0.8px;
}
.em-kosovo-bn {
    stroke: #787878;
    /* no opacity, no dashing, no halo */
    stroke-width: 0.5px;
}
.em-bn-1,
.em-bn-2,
.em-bn-3 {
    stroke: #858585;
    stroke-width: 0.3px;
}
```

- **Border colours and widths follow the Eurostat guideline (visible change).** NUTS 1-3 borders (`.em-bn-1/2/3`, and the region outlines `.em-nutsrg [lvl]` on mixed-level maps) are now `#858585` and 0.3px instead of `#868686` and 0.4px, clearly lighter and thinner than the Kosovo border. Over mid-tone data colours (about L\* 43-52) a solid `#858585` line stands out slightly more than the `#787878` Kosovo line; the guideline accepts this (see `docs/css.md`). The white halo under national borders is now 1.9px instead of 1.5px. Coastlines keep 0.4px. To restore the previous look:

```css
.em-bn-1,
.em-bn-2,
.em-bn-3,
.em-nutsrg [lvl='1'],
.em-nutsrg [lvl='2'],
.em-nutsrg [lvl='3'] {
    stroke: #868686;
    stroke-width: 0.4px;
}
.em-cntbn-halo:not(.em-bn-co) {
    stroke-width: 1.5px;
}
```

- **Flow maps: regional borders are muted (visible change).** At their default NUTS level 3, flow maps drew regional borders (0.4px) thicker than their own muted national borders (0.25px). Regional borders are now 0.07px.
- **Proportional symbol, pie and coxcomb maps: regional borders and coastlines show more (visible change).** NUTS 1-3 borders are now 0.2px instead of 0.07px, and coastlines on proportional symbol and coxcomb maps 0.2px instead of 0.1px (as on pie maps). Coxcomb maps now use the standard proportional symbol border styling: their national borders are no longer thinned to 0.25px (grey 0.8px, no halo), and their Kosovo border is the same `#999` 0.5px line, which keeps it between national and the wider regional borders.

Example:

```css
/* restore the previous, finer regional borders and coastlines */
.em--ps .em-bn-1,
.em--ps .em-bn-2,
.em--ps .em-bn-3,
.em--ps .em-nutsrg [lvl='1'],
.em--ps .em-nutsrg [lvl='2'],
.em--ps .em-nutsrg [lvl='3'] {
    stroke-width: 0.07px;
}
.em--ps .em-bn-co {
    stroke-width: 0.1px;
}
```

- **Bar and waffle maps: national borders use a solid light grey (visible change).** They used to be muted with `opacity: 0.3`. They now use `stroke: #c2c2c2`, which looks the same on these maps' light fills but no longer depends on the fill. Their white halo is removed; at 0.3 opacity it was barely visible anyway.
- **The bivariate choropleth tooltip shows exact zeros** instead of leaving the value blank.
- **Geographic labels keep their background when zoomed.** The text used to drift away from its background box as you zoomed in.
- **Value labels use the encoded stat.** With a named stat, `labels({ values: true })` labelled the empty default dataset. It now labels the stat encoded by the fill (or size) channel.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .stat('value', { eurostatDatasetCode: 'demo_r_d3dens' })
    .encoding('fill', { stat: 'value' })
    .labels({ values: true }) // now labels 'value'
    .build()
```

- **Straight flow maps warn when a custom `flowColor` function throws**, instead of silently falling back to the default colours. Internal "not implemented" notices are now `console.warn`, and leftover debug logging has been removed.

### Improvements

- **Smaller bundles.** The minified bundle (`main`/`unpkg`) is down from 1.23 MB to 0.93 MB, and the unminified `module` bundle from 7.6 MB to 3.1 MB (it no longer inlines a source map). The minified bundle now targets browsers from roughly the last four years (Chrome/Edge/Firefox 100+, Safari 15+) and is no longer down-compiled to ES5.
- **Rounded zoom buttons.** The zoom-in/zoom-out stack now has rounded outer corners. Each button is drawn as a `path.em-button-shape` instead of a `rect`, so update any custom CSS that targets `.em-button rect` for the zoom buttons:

```css
.em-zoom-in path.em-button-shape,
.em-zoom-out path.em-button-shape {
    fill: #f7f7f7;
}
```

## 4.13.1

### Fixes

- **Exact zeros in `statData`.** `statData().set()` and `setData()` stored `{ value: 0 }` (and `{ value: '' }`) nested as `{ value: { value: 0 } }`, so the region was classified as `NaN`: grey on choropleth maps, and on proportional-symbol maps with a colour encoding the colour function threw, leaving later symbols unfilled and stopping the dorling layout. A stat object is now detected by its `value` key rather than a truthy value. Reported and fixed by @aborruso (#191, #192).

Example:

```javascript
const sd = eurostatmap.map('choropleth').statData()
sd.setData({ A: { value: 0, status: '' }, B: 0, C: { value: 1, status: 'e' } })
sd.get('A') // { value: 0, status: '' }  (was { value: { value: 0, status: '' } })
```

## 4.13.0

### Features

- **Horizontal discrete legends.** `legend({ orientation: 'horizontal', width })` now works for classed choropleth and proportional-symbol colour legends: a contiguous low-to-high bar with threshold labels under the seams (or range labels under each swatch), for wide-and-short layouts such as 4:5 social media maps. Supports max/min bounds (`maxMin`, `maxMinLabels`, `maxMinRegionLabels`, with the same hover-to-isolate behaviour) and the point of divergence (`pointOfDivergence`, `pointOfDivergenceLabel` incl. the `a|b` arrow form, `showDivergingLine`, `...LabelsStacked`, `...LabelsAtExtremes`), laid out horizontally.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .legend({
        orientation: 'horizontal',
        width: 300,
        labelType: 'thresholds', // or 'ranges' for a label under each swatch
    })
```

Example (bounds and point of divergence):

```javascript
eurostatmap
    .map('choropleth')
    .legend({
        orientation: 'horizontal',
        width: 520,
        maxMin: true, // min/max ticks at the ends of the bar, hover isolates the region
        maxMinLabels: [' (min)', ' (max)'],
        pointOfDivergence: 3,
        pointOfDivergenceLabel: 'Below|Above', // or a single label
    })
```

## 4.12.2

### Fixes

- **Disputed country boundaries are now dashed on Europe/EFTA maps**, matching the world map. Boundaries flagged `ps > 0` in Nuts2json >= 2.1 (e.g. Israel/Palestine) previously rendered as solid national borders. They now use the `em-bn-d` class (dashed, lighter stroke), with no halo underneath.

Example:

```css
/* disputed country boundaries pick up the same style as on the world map */
.em-bn-d {
    stroke: #818181;
    stroke-width: 0.3px;
    stroke-dasharray: 1 1;
}
```

## 4.12.1

### Fixes

- **Ranked bar chart hover now highlights the region on the main map.** Previously hovering a bar only ever affected inset copies of the region (visible only for Malta/Liechtenstein), never the main map, whenever the map was built into an existing `<g>` container via `svgId()` rather than a dedicated `<svg>`. Region scoping now uses the `em-map` root class instead of assuming the map root is an `<svg>` tag.

Example:

```javascript
// hovering a bar now highlights e.g. Italy on the main map, not just in insets
eurostatmap.map('ps').svgId('my-g-container').rankedBarChart({ show: true }).stat({ eurostatDatasetCode: 'nama_10r_3gdp', filters: { unit: 'MIO_EUR' } }).build()
```

- **Consistent decimal precision for word/compact-notation size labels** (e.g. "4.2 million"). `formatSizeLabel` used to pick decimals from each raw value's own digit count before scaling, so entries in the same legend/chart could show "4 million" next to "1.05 million". Values ≥ 1 million now default to 1 decimal place; an explicit decimals argument still overrides it.

Example:

```javascript
// ranked bar chart / size legends now render: 4.2 million, 2.8 million, 1.5 million, 1.1 million ...
eurostatmap.map('ps').rankedBarChart({ show: true }).stat({ eurostatDatasetCode: 'nama_10r_3gdp', filters: { unit: 'MIO_EUR' } }).build()
```

- **World map disputed-border halos no longer render thicker than regular borders.** The rule zeroing the halo width on disputed borders used a descendant selector that never matched (both classes sit on the same path).

Example:

```css
/* now applied as intended */
.em-worldbn-halo.em-bn-d:not(.em-bn-co) {
    stroke-width: 0px;
}
```

## 4.12.0

### New

- **`map.updateBackgroundMap()` toggles the background map (sea/sphere/NUTS geometry) live, without a full `map.build()`.** Previously the only way to show/hide the background map after the initial build was a full rebuild. The new method draws the background layer on demand if it hasn't been built yet, or removes/re-lowers it in place otherwise - useful for a "show background map" toggle on a Dorling cartogram.

Example:

```javascript
const map = eurostatmap.map('ps').dorling(true).backgroundMap(true).stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()

// later, toggling the setting live:
map.backgroundMap(false).updateBackgroundMap()
```

- **`map.worldTopojsonURL()` lets you self-host/proxy the boundaries file used by `geo('WORLD')` maps.** This is a separate, bundled eurostat-map asset (not Nuts2json data), so it was previously hardcoded with no override - unlike `nuts2jsonBaseURL()`, which only ever affected non-`WORLD` geographies.

Example:

```javascript
eurostatmap
    .map('ch')
    .geo('WORLD')
    .worldTopojsonURL('https://my-proxy.example.com/WORLD_4326.json')
    .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
    .build()
```

- **`map.defaultFitZoom()` exposes the auto-fit zoom factor as a public accessor.** Previously a module-private constant controlling how tightly the auto-computed view fits the geometry bbox when `position().z` is left unset (default stayed a 1.27x zoomed-in crop); now it's a regular chainable getter/setter.

Example:

```javascript
eurostatmap.map('ch').defaultFitZoom(1) /* exact bbox fit, no crop */.stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()
```

- **Bivariate choropleth legends can draw arrowheads at both ends of an axis**, via `axisArrowsBidirectional`, for metrics that range from strongly negative to strongly positive (e.g. net migration). Only enable it per-axis for metrics that can actually go negative - a one-sided (always-positive) axis should keep the default single arrow.

Example:

```javascript
eurostatmap
    .map('bivariateChoropleth')
    .legend({ axisArrowsBidirectional: { x: true, y: false } })
    .stat({ ... })
    .build()
```

- **Grouped bar-chart legends (`bar` map type) gain `sizeLegend.valueCount` and `sizeLegend.barGap`.** `valueCount: 2` trims the auto-generated legend to `[min, max]` instead of `[min, mid, max]`; `barGap` lets the legend's example bars use their own spacing independent of the map's real `barSettings.groupGap`. Labels only stagger onto multiple rows when the spacing is too tight for them to sit side by side, so a wider `barGap` keeps them on one line.

Example:

```javascript
eurostatmap
    .map('bar')
    .legend({ sizeLegend: { valueCount: 2, barGap: 16 } })
    .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
    .build()
```

### Improvements

- **The library-wide default no-data fill is now `#ADADAD`.** Previously inconsistent across map types (`#bcbcbc` on the shared map/layer default, `#ccc` hardcoded in the trivariate layer) - now a single shared default everywhere. Set `noDataFillStyle()` explicitly if you relied on the old shade.
- **Insets, world/disputed borders, and Kosovo's border got a visual pass**: the `insets('image')` preset's scale bar text/line color and label darkness now match the RYB styling more closely and no longer clips; the world map's disputed-border stroke width increased slightly and its now-unused halo effect was removed; Kosovo's border is a touch thicker and lighter. All are CSS-only default changes - override the relevant `.em-*` classes (see `src/css/borders.css`, `src/css/world.css`, `src/css/insets.css`) if you need the previous look.
- **The shared tooltip container (`.em-tooltip`) now has rounded corners and a light grey border** by default, for a softer look across all map types.

### Fixes

- **`nuts2jsonBaseURL()` is now typed on `MapConfig`/`MapInstance`.** It always worked at runtime (and was already typed on `InsetConfig`), but TypeScript consumers calling `.nuts2jsonBaseURL(...)` on the top-level map, or passing it in their map config, got a compile error despite the plain-JS call working fine.
- **Insets now actually inherit a custom `nuts2jsonBaseURL()`.** Setting it on the top-level map correctly redirected the main map's geometry fetches, but every inset (default/`'image'`/`'eu'`/`'euEfta'` presets, and custom insets) silently kept fetching from the real Nuts2json host regardless - `buildInset()`'s attribute-copy list was simply missing the field.
- **Trivariate choropleth no-data styling no longer conflates "outside the dataset" with "present but unusable".** Regions absent from the stat data entirely (e.g. the UK) were being force-filled with the same flat no-data grey as regions explicitly present with an unusable value (e.g. `:`), instead of falling back to the standard CSS background fill used elsewhere.
- **Trivariate no-data classification no longer skips background-only countries on mixed-NUTS maps.** `nutsLevel('mixed')` excludes the raw `cntrg` background-country layer from region-feature lookups, even though those regions are rendered and styled - so countries with no NUTS0-equivalent entry (Moldova, Georgia, etc.) never got classified and always fell back to the plain CSS background fill regardless of their actual value.

### Notes

- Published package: `eurostat-map@4.12.0`
- Dist-tag `latest` points to `4.12.0`
- Release tag format used: `4.12.0` (no `v` prefix)

## 4.11.3

### Fixes

- **Geographic label colours (country names, country codes, seas) are now independent of `statLabelTextColor`.** A previous fix made `statLabelTextColor` apply to every geographic label class as well as statistical value labels, despite the name - too broad a scope, since it meant a font-colour change for country names/codes also silently recoloured sea/ocean labels. `statLabelTextColor` now only affects statistical value labels again; country names, country codes and seas each get their own independent colour field.

Example:

```javascript
eurostatmap
    .map('ch')
    .labels({
        labels: eurostatmap.getDefaultLabels().EUR_3035.en,
        countryLabelTextColor: '#111111',
        seaLabelTextColor: '#2a58b3', // independent of country label colour
    })
    .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
    .build()
```

- **Choropleth classification no longer crashes on sparse data.** `setupClassifier`'s `jenks`/`ckmeans` branches called `.slice()` on `jenks()`'s result unconditionally - `jenks()` (from `simple-statistics`) returns `null` rather than throwing when asked for more classes than there are data points, which is a real situation whenever a live re-fetch (e.g. an interactive dropdown) returns fewer distinct values than the map's configured class count. Both branches now clamp the requested class count to the available data and degrade to an empty domain instead of crashing.
- **Spark maps: the `stat({ dates: [...], eurostatDatasetCode: ... })` multi-date config shape works again.** A prior internal refactor moved layer-specific behaviour behind a shared `activeLayer` pattern, which broke sparkline maps' specialized stat config (one dataset per date) - restored via an explicit `handleStatConfig` hook the active layer can implement.
- **Spark map legends read their scale/style properties from the layer again, not the map.** After the same internal refactor, spark legends were reading `sparkYScale_`, `_statDates`, `sparkLineWidth_`/`sparkLineHeight_`/`sparkLineColor_` and region centroids from the shared map object, which no longer holds them - they live on the layer instance now. Legends now read from the layer (falling back to the map where relevant).

### Improvements

- **Insets start hiding behind the insets button at a narrower viewport by default.** `insetsVisibilityBreakpoint()`'s default dropped from 768px to 700px, so insets stay visible over a slightly wider range of tablet/small-desktop widths before switching to the button-triggered mobile layout.

### Notes

- Published package: `eurostat-map@4.11.3`
- Dist-tag `latest` points to `4.11.3`
- Release tag format used: `4.11.3` (no `v` prefix)

## 4.11.2

### Fixes

- **Spike proportional-symbol legend labels no longer overlap.** Item spacing was estimated from a character-count heuristic (`chars * fontSize * 0.45`) that underestimated real glyph widths for some labels. Each label's actual rendered width (`getBBox()`) is now measured after render and items are spaced from that instead.

Example:

```javascript
eurostatmap.map('ps').psShape('spike').sizeLegend({ values: [4200, 50000, 100000, 185100] }).stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()
```

- **Dorling cartograms no longer fetch a full d3 v7 bundle from an external CDN on every toggle.** The simulation's default (non-animated) Web Worker path re-fetched `https://unpkg.com/d3@7/dist/d3.min.js` via `importScripts()` every time, even though only 4 named `d3-force` exports are used - a fresh network round-trip (worker spin-up + fetch + cache revalidation) each time, and the likely cause of Dorling cartograms getting noticeably slower to enable over time. `d3-force` is now bundled directly into the worker at build time; `importScripts` is only used as an explicit opt-in via `dorlingSettings({ workerD3URL })`.

Example:

```javascript
// No network dependency by default:
eurostatmap.map('ps').dorling(true).stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()

// Opt-in override, if you need to pin a specific d3 build in the worker:
eurostatmap.map('ps').dorling(true).dorlingSettings({ workerD3URL: 'https://unpkg.com/d3@7/dist/d3.min.js' }).build()
```

### Notes

- Published package: `eurostat-map@4.11.2`
- Dist-tag `latest` points to `4.11.2`
- Release tag format used: `4.11.2` (no `v` prefix)

## 4.11.1

### New

- **Pie, bar chart, waffle, and coxcomb composition maps now support `categoryFillStyle`/`categoryText` region-level categorical coloring**, matching proportional-symbol maps. On proportional-symbol maps this also corrects 4.11.0's version of the feature, which colored the symbol itself instead of the region's polygon - a region can now have both a sized/composition symbol and an independently-categorized polygon at once (e.g. a sheep-count circle plus a "member of welfare scheme" polygon colour).

Example:

```javascript
eurostatmap
    .map('pie')
    .categoryFillStyle({ Noanimals: '#B19122' })
    .categoryText({ Noanimals: 'No animals' })
    .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
    .build()
```

- **Proportional-symbol stat value labels now respect `statLabelTextColor` and `backgrounds`**, matching choropleth's stat labels. Previously ps stat labels always auto-computed a contrast colour against the symbol's own fill and never drew a background box, ignoring both settings entirely.

Example:

```javascript
eurostatmap.map('ps').labels({ backgrounds: true, backgroundFill: '#B19122', statLabelTextColor: '#ffffff' }).stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()
```

### Fixes

- **`statLabelTextColor` and its halo-contrast adjustment now reliably apply everywhere they're configured.** The color now also applies to geographic labels (country names, country codes, seas), not just statistical value labels - and every one of these overrides is now set as an inline style rather than an SVG attribute, since a CSS class rule (each label class sets its own default `fill`/`stroke`) always wins over a plain attribute regardless of specificity, which was silently discarding the override before.

Example:

```javascript
eurostatmap.map('ch').labels({ labels: eurostatmap.getDefaultLabels().EUR_3035.en, statLabelTextColor: '#ffffff' }).stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()
```

- **Statistical value label text no longer renders with a thick double-stroke outline under `labels({ backgrounds: true })`.** The stroke is now forced off whenever a background box is drawn behind the label - it was only ever needed for contrast against the bare map, not against its own background.
- **Proportional-symbol maps: a `categoryFillStyle`/`categoryText` category added via a live classification change (e.g. an "edit classification" UI) now updates the map and legend correctly.** Previously this only took effect if the category was configured before the map's initial `.build()` - the only re-tagging path invoked on a later change bailed out entirely for size-only ps maps, and the legend had no swatch-drawing path for that case either.
- **Label overlap prevention (`labels({ preventOverlap: true })`) no longer permanently corrupts a label's position after being toggled off and back on.** The force simulation was writing its own nudged screen-pixel coordinates directly onto the label datum's `x`/`y` - geographic coordinates that get re-projected on every rebuild, and that are frequently a reference into eurostat-map's own shared default-labels data. Simulation state now lives on separate wrapper objects, never on the datum itself.

### Notes

- Published package: `eurostat-map@4.11.1`
- Dist-tag `latest` points to `4.11.1`
- Release tag format used: `4.11.1` (no `v` prefix)

## 4.11.0

### New

- **`labels({ preventOverlap: true })`**: nudges geographic labels (country names, codes, seas) apart using a d3-force collision simulation, so neighbouring labels no longer overlap. Doesn't affect statistical value labels, which stay pinned to region centroids.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .labels({ labels: eurostatmap.getDefaultLabels().EUR_3035.en, preventOverlap: true })
    .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
    .build()
```

### Improvements

- **Ranked bar chart / size-legend labels only spell out compact word notation ("15 thousand") for values of 1 million or more.** Smaller values now render as plain space-separated digits ("15 000") instead, which is easier to parse at a glance than a spelled-out word for a short number.
- **Ranked bar chart container opacity now drives its pointer-events.** At full opacity (`boxOpacity: 1`) the container blocks pointer events instead of letting them reach the map underneath - previously it always ignored pointer events, so hovering the (invisible) map behind an opaque chart could still trigger its tooltip.

Example:

```javascript
// At boxOpacity 1 the box now blocks pointer events to whatever's behind it.
eurostatmap.map('ch').rankedBarChart({ boxOpacity: 1 }).stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()
```

### Fixes

- **Seas labels (e.g. "MEDITERRANEAN SEA") no longer get a background treatment under `labels({ backgrounds: true })`.** They don't visually clash with anything else on the map, so they keep their default halo instead - a background box around them was unnecessary chrome.
- **Ranked bar chart: hovering the bar for an inset-only region (e.g. MT, LI) no longer gets stuck highlighted after mouseout.** The region-highlight lookup was a descendant selector against the main map's `<svg>`, which also matched the same region's path inside a nested inset `<svg>` - a second, inset-scoped highlight call then re-saved the already-highlighted color as the "original" to restore, permanently stuck. Highlight/unhighlight now scope their match to each map instance's own `<svg>` subtree.
- **Proportional-symbol maps: a size value matching a `categoryFillStyle`/`categoryText` category (e.g. an "edit classification" categorical override) is now rendered with its configured color, on maps with no separate color encoding.** Previously the size-only classification fallback always tagged these symbols generically, so the category's colour/label never took effect and the map fell back to the default fill.

Example:

```javascript
eurostatmap
    .map('ps')
    .categoryFillStyle({ Noanimals: '#B19122' })
    .categoryText({ Noanimals: 'No animals' })
    .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
    .build()
```

### Notes

- Published package: `eurostat-map@4.11.0`
- Dist-tag `latest` points to `4.11.0`
- Release tag format used: `4.11.0` (no `v` prefix)

## 4.10.12

### Fixes

- **`map.labels()`, `map.stamp()`, and `map.annotations()` (and the matching `MapConfig` properties `labels`/`stamp`) now accept `false` to clear/disable, matching their actual runtime behavior.** All three already treated a falsy config as "remove this element" at runtime, but their TypeScript types didn't declare a `false` overload, forcing consumers into an `as any` cast to compile a perfectly valid clear/disable call - this broke a real build (IMAGE) after `labels`/`stamp`/`annotations` were tightened from loose/`any` types in `4.10.10`.

Example:

```typescript
// Now type-checks without a cast:
map.labels(false)
map.stamp(false)
map.annotations(false)
```

### Notes

- Published package: `eurostat-map@4.10.12`
- Dist-tag `latest` points to `4.10.12`
- Release tag format used: `4.10.12` (no `v` prefix)

## 4.10.11

### Fixes

- **Ranked bar chart bars no longer fall back to flat gray on a proportional-symbol map with no color encoding configured.** A plain (single-color) `ps` map has no color classifier, so `rankedBarChart()` fell back to a hardcoded mid-gray for every bar instead of the map's own flat symbol fill color, making the bars visually disconnected from the map they rank. The no-classifier fallback now mirrors each map type's own flat fill color (`psFill_` for `ps`) instead.

### Notes

- Published package: `eurostat-map@4.10.11`
- Dist-tag `latest` points to `4.10.11`
- Release tag format used: `4.10.11` (no `v` prefix)

## 4.10.10

### New

- **`legendVisibilityBreakpoint` option**: the viewport width (px) at/below which the legend starts hidden behind the legend toggle button, when `legendButton(true)` is set. Previously hardcoded to `768`; now configurable per map. Default remains `768`.

Example:

```javascript
// Legend starts hidden (behind the toggle button) at viewport widths <= 1000px,
// instead of the default 768px.
eurostatmap
    .map('choropleth')
    .legendButton(true)
    .legendVisibilityBreakpoint(1000)
    .stat({ eurostatDatasetCode: 'demo_r_d3dens' })
    .build()
```

- **`tooltip({ decimals })` option** for choropleth maps: fixes the tooltip's displayed value to a set number of decimal places, preserving trailing zeros (e.g. `7` → `"7.0"`) that the default formatter previously dropped. When unset, precision is auto-detected from the max precision seen across the stat dataset's own values.

Example:

```javascript
// Tooltip always shows one decimal place, e.g. "85.0 years" instead of "85 years".
eurostatmap
    .map('choropleth')
    .tooltip({ decimals: 1 })
    .stat({ eurostatDatasetCode: 'demo_r_mlifexp', unitText: ' years' })
    .build()
```

- **`filterGeometriesFunction` now receives the calling map/inset as a 2nd argument**, so a custom filter can tell the main map apart from each inset (via `map.isInset` / `map.geo_`) and, for example, only inject custom point data (like a mushroom map's port locations) into the maps/insets it actually belongs to.

Example:

```javascript
eurostatmap
    .map('mushroom')
    .filterGeometriesFunction((geometries, map) => {
        if (map?.isInset) {
            // e.g. only include this inset's own designated point(s)
        }
        return geometries
    })
    .build()
```

### Breaking Changes

- **Choropleth tooltips no longer insert a space between the value and `unitText` automatically.** Previously the tooltip always rendered `${value} ${unitText}`; now it renders `${value}${unitText}` verbatim, so the space (or lack of one) is controlled entirely by `unitText` itself. Any existing `unitText` that relied on the automatic space (e.g. `unitText: 'years'` expecting `"85 years"`) needs a leading space added (`unitText: ' years'`) to keep the same tooltip text. Unit strings that don't want a space (e.g. `'%'`) are unaffected.

Example:

```javascript
// Before 4.10.10: unitText: 'years' rendered as "85 years" (space auto-inserted).
// From 4.10.10 on: unitText must include its own leading space for the same result.
eurostatmap
    .map('choropleth')
    .stat({ eurostatDatasetCode: 'demo_r_mlifexp', unitText: ' years' }) // was: 'years'
    .build()
```

### Fixes

- **Fixed coxcomb maps with `statCoxcomb({ customData })` never rendering any data.** The custom-data path patched `layer.build` to inject data after building, but since the 4.10.x layers migration, `eurostatmap.map('coxcomb')` returns a facade whose own `.build()` (the one callers actually invoke) never delegated to that patched layer method - so custom data was never injected and no region ever got a coxcomb glyph. Custom stat data is now registered synchronously at `statCoxcomb()` call time instead.
- **Fixed mushroom (dual semi-circle) proportional-symbol maps duplicating every symbol once per inset.** `updateSymbolsDrawOrder()` only ran for the main map, and `applyStyleToMap()` selected centroids via an unscoped `map.svg().selectAll('g.em-centroid')` (matching every map/inset sharing the page's SVG) instead of the properly-scoped centroids group - so every inset redraw duplicated every symbol into every other map/inset's centroids too. Mushroom classification state (size scale, colors) is now also correctly read from the owning layer for insets, which previously had no classification state of their own and so never rendered any symbols at all.
- **Fixed a legend hover bug on trivariate/ternary choropleth legends**: hovering any point in the legend triangle's background colour grid - not just an actual plotted data point - spuriously highlighted/dimmed regions on the map by colour-matching, even over blank areas with no data plotted there. This background-hover behavior is now gated on `colorTarget: 'triangles'`; the default (`colorTarget: 'points'`) only responds to hovering an actual plotted point, as intended.
- `getMaxDomainPrecision` (decimal-precision detection for legend labels) moved from a `legend-bar-chart.js`-local helper to the shared `src/legend/legend-utils.js`, so it can be reused by the new tooltip decimal formatting above. No behavior change for existing bar-chart legends.

### Notes

- Published package: `eurostat-map@4.10.10`
- Dist-tag `latest` points to `4.10.10`
- Release tag format used: `4.10.10` (no `v` prefix)

## 4.10.9

### Fixes

- **Fixed the loading spinner never disappearing on a normal successful load, for maps whose SVG is nested inside another `<svg>`** (e.g. IMAGE, which nests the whole map template in one outer `<svg>` for static export). `wrapMapSvg()` created a brand-new overlay host `<div>` every time the map rebuilt (any settings change, not just the initial build), instead of reusing the one from the previous build - the stale overlay was left orphaned on top of the new map, still in whatever visibility state it was last in when abandoned, while the new overlay (the one `showSpinner`/`hideSpinner` now actually control) sat correctly hidden underneath/behind it. `wrapMapSvg()` now looks for an existing `.em-map-wrapper` overlay host on the shared ancestor and reuses it instead of creating a new one.

### Notes

- Published package: `eurostat-map@4.10.9`
- Dist-tag `latest` points to `4.10.9`
- Release tag format used: `4.10.9` (no `v` prefix)

## 4.10.8

### Fixes

- **Fixed the loading spinner never disappearing after a stat data fetch fails.** `updateEurobase`'s API-error branch and its `.catch`, plus `updateCSV` (which had no `.catch` at all), skipped the completion callback on failure. The caller's loading counter (which drives the spinner overlay) only decrements inside that callback, so any Eurostat API error, network blip, or CSV fetch failure left the counter stuck above zero and the spinner spinning forever - the geo-loading side already had this exact fix, but the stat-data side didn't.
- The SVG-nested overlay host used when the map's SVG sits inside another `<svg>` (e.g. IMAGE's static export layout) now sets `pointer-events: none` on itself, so it doesn't block hover/click on the map underneath while hidden.
- Geo data fetch failures in `updateGeoMapTemplate` now also run the completion callback (same reasoning as the stat-data fix above), so a failed geo fetch for one map/inset no longer leaves the spinner stuck even though other maps/insets loaded fine.

### Notes

- Published package: `eurostat-map@4.10.8`
- Dist-tag `latest` points to `4.10.8`
- Release tag format used: `4.10.8` (no `v` prefix)

## 4.10.7

### Fixes

- **Fixed hover tooltips silently doing nothing across most layer types** - bar, pie, waffle, stripe, coxcomb, sparklines, categorical, choropleth-trivariate, and mushroom proportional symbols. Layer-decorator code read map-level state (`_tooltip`, `_pathFunction`, `_projection`, `_statLabelFormatter`) directly off the layer object, but the layers migration only ever sets those on the top-level facade map, during `build()` - after the layer's own property-forwarding snapshot was already taken. `if (out._tooltip)` then silently evaluated to `false` everywhere it was read this way. Fixed by reading these off the owning facade (`out.map`) instead.
- **Fixed flow maps not rendering at all** (same root cause as above, but flow map code dereferences the missing property immediately - `out._pathFunction.centroid(...)` - so it crashed instead of silently no-oping).
- **Fixed flow map lines rendering off-screen, collapsed on top of each other, when node coordinates come from region centroids.** The centroid fallback used the map's already-projected `pathFunction.centroid()`, then projected those screen coordinates a second time.
- **Fixed a `RangeError: Maximum call stack size exceeded` in multi-layer maps combining a Dorling cartogram with other layers** (e.g. choropleth + proportional-symbol). `stopDorlingSimulation` recursed into `layers_`, but a layer only *inherits* that array from its facade rather than owning it - so every layer saw its sibling layers as children, and two siblings recursed into each other forever.
- **Fixed the coxcomb size legend throwing `sizeScale is not a function`**, and the coxcomb time-segment legend silently never appearing - both read the relevant scale off the map facade instead of the coxcomb layer that actually owns it.
- **Fixed bivariate choropleth tooltips and hover interactions**, including regions staying non-interactive after a map update interrupted an in-progress region-color transition.
- **Fixed the loading spinner never appearing when the map's SVG is nested inside another `<svg>` element** (e.g. static image export).
- Fixed two Statistics Explained business examples (`construction`, `distributive-trade`) whose page referenced the shared library script with a broken relative path.

Example (previously threw, or silently produced no tooltip, depending on layer type):

```javascript
// Tooltips now appear on hover; previously silently did nothing.
eurostatmap.map('bar').gridCartogram(true).stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()

// Flow lines now render at the correct on-screen position; previously
// rendered collapsed together, off-screen.
eurostatmap.map('flow').flowGraph({ nodes: [...], links: [...] }).build()
```

### Notes

- Published package: `eurostat-map@4.10.7`
- Dist-tag `latest` points to `4.10.7`
- Release tag format used: `4.10.7` (no `v` prefix)

## 4.10.6

### Fixes

- **Fixed a `RangeError: Maximum call stack size exceeded` that made every standalone map type (choropleth, proportional-symbol, categorical, etc.) fail to build.** Introduced by the 4.10.5 layers migration: a layer's inherited `mapServices` prototype fell back to reading `map[key]` for any field/method it didn't own itself, while the map's own forwarding accessors read the opposite direction (`map[key]` → `layer[key]`) - for any forwarded field or method a layer never set on itself (e.g. no ranked bar chart configured), this bounced back and forth until the stack overflowed. No API changes; existing code that calls `.build()` on any map type now works again.

Example:

```javascript
// Previously threw "RangeError: Maximum call stack size exceeded" for every
// migrated map type - now builds normally again.
eurostatmap.map('ch').stat({ eurostatDatasetCode: 'demo_r_d3dens' }).build()
```

### Notes

- Published package: `eurostat-map@4.10.6`
- Dist-tag `latest` points to `4.10.6`
- Release tag format used: `4.10.6` (no `v` prefix)

## 4.10.5

### New

- **Proportional-symbol color datasets can now contain categorical exceptions alongside numeric values.** Configure `categoryFillStyle` with the category's symbol fill and `categoryText` with its user-facing legend or tooltip label. Numeric values continue through the configured color classification.

Example:

```javascript
eurostatmap
    .map('ps')
    .stat('size', populationByRegion)
    .stat('color', densityWithExceptions)
    .categoryFillStyle({ confidential: '#777777' })
    .categoryText({ confidential: 'Confidential' })
    .build()
```

- **Statistical value label backgrounds are now fully configurable.** Labels support independent text color and padding, rectangular or circular backgrounds, and rounded rectangle corners.

Example:

```javascript
eurostatmap.map('ch').labels({
    values: true,
    backgrounds: true,
    backgroundFill: '#ffffff',
    statLabelTextColor: '#222222',
    backgroundPadding: { x: 6, y: 3 },
    backgroundShape: 'rect',
    backgroundBorderRadius: 4,
})
```

### Improvements

- **All standalone thematic map types now use the common layer implementation internally.** Their existing fluent APIs remain available through the active layer, while applications can use the same layer architecture consistently across choropleth, categorical, proportional-symbol, composition, flow, spark, and multivariate maps.

Example:

```javascript
const map = eurostatmap.map('ps')
map.encoding('size', { stat: 'population' })
map.psSettings({ sizeMin: 2, sizeMax: 30 })
map.build()
```

## 4.10.4

### Fixes

- **Ranked bar charts crashed on proportional-symbol maps once the region count crossed the histogram-fallback threshold**, throwing "Cannot read properties of undefined (reading 'length')". The histogram fallback assumed the active layer was always a choropleth (reading `thresholds_`/`classToFillStyle()` directly), which isn't true for layers reached via the encoding API such as proportional symbols. It now goes through the map-type-generic `getColorClassifier`/`getNumberOfClasses`/`getClassToFillStyle` accessors instead. Proportional-symbol ranked bar charts now also rank/size bars by the **size** encoding (the value symbol areas are proportional to) rather than the color encoding.

Example (no code changes needed - just upgrade):

```javascript
eurostatmap
    .map('ps')
    .encoding('size', { stat: 'population' })
    .encoding('color', { stat: 'density' })
    .rankedBarChart({ countryGroup: 'eu' }) // no longer crashes past the histogram-fallback threshold
    .build()
```

- **Ranked bar chart hover highlight never cleared on mouseout.** `highlightRegionById()` set the hover color without first stashing the region's original fill into `fill___`, so `unhighlightRegionById()` (which reads `fill___` to restore it) always found it empty and left the region stuck in the hover color.

- **Statistical label backgrounds ignored their configured colour, and left a stray empty rectangle behind for 'data not available' regions.** The `.em-label-background` CSS class hardcoded `fill: #ffffff`, which - being an actual CSS declaration rather than a presentation attribute - always overrode the colour set via `.labels({ backgroundFill })`, no matter what was configured. Background rectangles were also appended even for regions with no label text to show.

Example (no code changes needed - just upgrade):

```javascript
eurostatmap
    .map('ch')
    .labels({ values: true, backgrounds: true, backgroundFill: '#ffcc00' }) // now actually applied
    .build()
```

- **`tooltip.omitRegions` was ignored on pie, bar, and waffle composition maps** - an omitted region still highlighted and showed its tooltip on hover. Choropleth, categorical, coxcomb, and proportional-symbol maps already respected it; the shared composition-map mouseover handlers and each chart type's own glyph-level handler now check it too.

Example:

```javascript
eurostatmap
    .map('pie')
    .tooltip({ omitRegions: ['FR'] }) // FR is now correctly excluded from hover/tooltip
    .build()
```

- **Diverging discrete legends using `pointOfDivergenceLabelsAtExtremes` positioned each label too close to its arrow tip**, most noticeable on the shorter of the two arrows. The reserved margin is widened from 14px to 20px.

- **Proportional-symbol spike legends' title now shares the common `em-size-legend-title` CSS class** used by other legend types, so shared title styling/selectors apply consistently across legend types.

- **`'composition'` is now a recognized `MapType` in TypeScript**, matching what the runtime already accepted as an alias for the pie map type.

```ts
eurostatmap.map('composition') // no longer a type error
```

## 4.10.3

### Fixes

- **Multivariate (size + color) proportional-symbol maps with insets could throw `"... is not a function"` and render no symbols at all in their insets**, while the main map rendered fine. `applyClassificationToMap()` and the draw-order fallback both checked the color classifier on the per-call target object - which for an inset is that inset's own separate map instance, not the shared layer that actually holds the classifier. Insets were treated as if they had no color classifier at all, so their symbols got tagged with a placeholder `'has-data'`/`'nd'` class instead of a numeric one; styling then tried to divide that placeholder to pick a color, producing `NaN` and an "is not a function" error that aborted styling for every inset.

Example (no code changes needed - just upgrade):

```javascript
eurostatmap
    .map('ps')
    .psSettings({ classificationMethod: 'threshold', colors, thresholds })
    .insets('eu')
    .build()
```

## 4.10.2

### Fixes

- **Hovering the max/min stat-value label in a discrete legend now correctly highlights the matching feature on proportional-symbol maps too, not just choropleths.** The mouseover handler isolated a single region by id using choropleth-only region-fill logic (`getLegendRegionsSelector`/`highlightRegions`), and mouseout always called the choropleth-only `unhighlightRegions` - neither worked for PS symbols, which live in a separate centroids group and are highlighted via opacity, not fill.

Example (no code changes needed - just upgrade):

```javascript
eurostatmap
    .map('ps')
    .psSettings({ classificationMethod: 'threshold', colors, thresholds })
    .legend({ maxMin: true, colorLegend: { maxMin: true } }) // hover the max/min labels - now highlights the right circle
    .build()
```

- **`pointOfDivergenceLabelsStacked` + `pointOfDivergenceLabelsAtExtremes` positioned the top diverging label further north than the max stat value label**, and (independently) sat its label almost flush against the arrow tip when `pointOfDivergenceLabelsAtExtremes` was false. Both labels now use consistent vertical offsets that match the max/min value labels' own centering, with a wider, balanced gap from the arrow tip in the non-extremes case.

## 4.10.1

### New

- **Diverging discrete legends (choropleth and proportional-symbol color legends) gained several new styling options**, all optional and backward compatible:
    - `showDivergingLine` - hide the horizontal divergence line/tick and show only the up/down arrows.
    - `divergingLinePadding` - control the gap left after the longest legend label when computing the line's length, instead of a fixed 15px.
    - `pointOfDivergenceLabelsAtExtremes` - position the 2 arrow labels near the top/bottom of the whole scale instead of near the divergence point. Unless `divergingArrowLength` is explicitly set, the arrows stretch to reach near their own label.
    - `pointOfDivergenceLabelsStacked` - position the 2 labels above/below their arrowhead (starting at the arrow's x position) instead of beside it, to save horizontal width.

Example:

```javascript
eurostatmap
    .map('ch')
    .legend({
        pointOfDivergenceLabel: 'Increase|Decrease',
        pointOfDivergence: 3,
        showDivergingLine: false,
        pointOfDivergenceLabelsAtExtremes: true,
        pointOfDivergenceLabelsStacked: true,
    })
    .build()
```

### Fixes

- **Diverging proportional-symbol color legends (`colorLegend.pointOfDivergence`/`pointOfDivergenceLabel`) didn't reliably render.** PS classification called deprecated `psThresholds()`/`psClasses()` wrappers internally (spamming console warnings on every threshold-based classification), and the PS legend never defaulted `pointOfDivergence` when only the label was set - unlike the choropleth legend, whose own default could itself land on a non-integer class index for odd class counts, silently skipping the divergence line since it's matched by strict equality.

Example (no code changes needed - just upgrade):

```javascript
eurostatmap
    .map('ps')
    .psSettings({ classificationMethod: 'threshold', colors, thresholds })
    .legend({ colorLegend: { pointOfDivergenceLabel: 'Increase|Decrease' } }) // pointOfDivergence now defaults correctly
    .build()
```

- **Custom tooltip `textFunction`s reading `map.noDataText_` for `':'` values got `undefined` instead of the configured no-data text**, for both choropleth and proportional-symbol maps. Region hover events call `textFunction(region, layer)` with the internal layer object, not the map - `noDataText_` is map-level state and was never forwarded onto it, unlike `statData`. Now forwarded the same way.

- **The divergence point's own threshold-value label was always relocated (or removed) to avoid overlapping the horizontal divergence line**, even when `showDivergingLine: false` left no line to overlap. It now stays in its normal place next to its own tick in that case.

## 4.10.0

### New

- **Choropleth maps can now mix a small set of categorical exceptions into an otherwise numeric classification**, via `categoryFillStyle`/`categoryText`. Useful when a handful of regions have no meaningful numeric value for a metric (e.g. "no railway lines" on a map of electrification rate) but still deserve their own legend entry and colour, instead of being lumped into the generic "no data" class or forced into a second base layer (mixing two base layers, e.g. a categorical layer on top of a choropleth, is rejected - a region can only be classified by one base layer). Regions whose raw stat value matches a configured key get their own fill colour, legend swatch, and tooltip label instead of numeric classification or default no-data treatment.

Example:

```javascript
eurostatmap
    .map('ch')
    .categoryFillStyle({ '-': '#cccccc' })
    .categoryText({ '-': 'No railway lines' })
    .build()
```

## 4.9.5

### Improvements

- **The ranked bar chart no longer uses any `em-legend-*` CSS classes**, including its own >40-region histogram fallback. It's not a legend and never shared markup with one on purpose - the shared class names were an oversight that let legend-targeted stylesheets accidentally (and often incorrectly) restyle the bar chart too, most notably clobbering the per-bar value label's contrast-computed text color. Its elements now use their own `em-ranked-bar-chart-*` classes with their own default stylesheet. If you had custom CSS targeting the bar chart via `em-legend-*` selectors, update it to the new class names (see `src/core/decoration/ranked-bar-chart.js` and `src/css/decoration/ranked-bar-chart.css`).

## 4.9.4

### New

- **`rankedBarChart()` now works on proportional-symbol maps**, not just choropleth maps. Bars are colored using the map's own color classification (previously only reachable on choropleth layers), falling back to a flat bar color on map/layer types that don't classify regions into colored classes at all.

Example:

```javascript
eurostatmap
    .map('ps')
    .encoding('size', { stat: 'symbolSize' })
    .encoding('color', { stat: 'symbolColor' })
    .rankedBarChart({ countryGroup: 'eu' })
    .build()
```

### Improvements

- **Hovering a bar in the ranked bar chart now highlights only that bar's own region on the map**, instead of highlighting every region that shares its color class. No config changes needed - this is automatic.

## 4.9.3

### Breaking Changes

- **`RankedBarChartConfig` no longer extends `LegendConfig`.** It's a genuinely independent element, not a legend sub-feature, and the inheritance pulled in legend-only concepts (`noData`, `maxMin`/`maxMinLabels`, `titleFontSize`, `titlePadding`, `labelOffsets`, `shapeWidth`, `shapePadding`, `sepLineLength`, etc.) that never did anything for the bar chart. `RankedBarChartConfig` now declares only the fields it actually reads. If you were setting any of those legend-only fields on `rankedBarChart()`, they had no effect before and can simply be removed.

### New

- **`RankedBarChartConfig` gained `height`.** Without it, the bar list grows with region count - all ~35 EU/EFTA/CC countries at the default row height can end up taller than the map itself. When set, bar height and label font size scale down together proportionally so the chart never exceeds that budget.

Example:

```javascript
map.rankedBarChart({
    svgId: 'my-bar-chart-container',
    countryGroup: 'eu',
    height: 300, // bars and labels shrink together to fit this budget
})
```

## 4.9.2

### Fixes

- **`rankedBarChart` never rendered when enabled after the map's initial build** (e.g. a live "show ranked bar chart" toggle switched on after the map had already finished loading). The lazy first-time build only called `.build()` on the new bar-chart object, which just sets up its empty container - the actual bar drawing happens in `.update()`, which is otherwise triggered later by an internal pass tied to stat data resolving, a pass that had already run before the object existed. `.update()` is now called immediately after the lazy build so the bars draw right away.

Example (no code changes needed - just upgrade):

```javascript
// Enabling rankedBarChart after the map is already built and rendered now works correctly.
map.build()
// ...later, in response to a user toggle...
map.rankedBarChart({ svgId: 'my-bar-chart-container', countryGroup: 'eu' })
```

## 4.9.1

### Fixes

- **Legend rendered into a caller-managed external container (`legend({ svgId: ... })`) could jump to a default top-right corner position instead of staying where the caller placed it**, when the map's stat data loaded from a remote source (i.e. wasn't already available synchronously at build time). A deferred internal layout pass could run `applyPosition()` before the legend's "this container is externally positioned, leave it alone" flag had been set - which only happened on the legend's first full content update, itself gated on stat data being ready - so it fell back to positioning the legend itself, permanently overwriting the caller's transform.

Example (no code changes needed - just upgrade):

```javascript
map.legend({ svgId: 'my-legend-container' })
// The legend now reliably stays wherever #my-legend-container is positioned,
// even when statistical data is fetched remotely.
```

## 4.9.0

### New

- **New independent `rankedBarChart` map element** (`map.rankedBarChart(config)`), for choropleth-classified maps - separate from the legend, not a sub-feature of it: one horizontal bar per region, sorted by value, colored by the region's own class color, labeled with its id and value, in the style of statistical-atlas publications. Bars are right-anchored to a common edge and grow leftward as value increases; the value label is drawn inside the bar (automatically switching between black/white for contrast against the bar's own fill) when it fits, otherwise outside to the left of the bar; the region code sits in a bold-italic column that starts right after the bars' shared edge. Above an internal 40-region threshold, automatically falls back to the histogram distribution view instead of drawing one bar per region. Supports `title`/`subtitle` like the legend, and has its own `svgId`/positioning - it can render into a completely separate container/SVG element to the legend's.

Example:

```javascript
map.rankedBarChart({
    svgId: 'my-bar-chart-container',
    title: 'GDP per inhabitant',
    subtitle: 'EU member states only',
    countryGroup: 'eu',
})
```

- **`RankedBarChartConfig` gained `countryGroup`**, to limit which regions appear in the ranked bar chart to a political grouping: `'eu'` (27 member states), `'euEfta'` (+ Iceland, Liechtenstein, Norway, Switzerland), or `'euEftaCc'` (+ current EU candidate countries). Applied before the 40-region histogram-fallback threshold, so filtering a large dataset down to `'eu'` can bring it back within the bar-chart limit.

Example:

```javascript
map.rankedBarChart({ countryGroup: 'euEfta' })
```

## 4.8.6

### Fixes

- **Legend hover-highlight interactions on exported/zoomable maps were unintentionally blocked by `onlyApplyOpacityWhileZoomed` until the user zoomed in.** That setting now purely controls the legend box's own background opacity (its documented purpose) and no longer incidentally blocks the swatch hover-to-highlight interaction via a capture-phase `stopImmediatePropagation()` on legend `mouseover`.

Example (no code changes needed - just upgrade):

```javascript
map.legend({ onlyApplyOpacityWhileZoomed: true })
// Hovering a legend swatch now highlights the map immediately, even before zooming in.
```

## 4.8.5

### New

- **`BivariateLegendConfig` gained `axisTitleFontSize`**, for overriding the axis title font size independently of the legend CSS default.

Example:

```javascript
map.legend({ axisTitleFontSize: 13 })
```

### Improvements

- **The legend background box's conditional opacity (`onlyApplyOpacityWhileZoomed`) now stays synced with the live zoom state** instead of only being applied once, at legend creation.
- **Bivariate legend option changes made via a live `.legend()` call are now correctly honoured** on the next redraw - `annotationOffsets`, `annotationLineEndOffsets` and `noDataYOffset` were previously only checked against the _initial_ config, so a later `.legend({...})` update with these fields could get silently overridden by rotation-dependent defaults.
- **Bivariate legend x-axis break labels no longer sit on top of their tick marks** - label position now accounts for `tickLength`.

### Fixes

- **Overseas inset scalebars (`'image'`, `'eu'`, `'euEfta'` presets) never rendered.** These built-in presets set scalebars via the deprecated flat fields (`showScalebar`, `scalebarPosition`, etc.), but the scalebar renderer only reads the modern nested `scalebar` config - so `scalebar_` stayed unset and nothing drew. Legacy flat scalebar fields on any inset config (built-in presets or your own) are now normalized onto `scalebar` automatically.

Example (no code changes needed - just upgrade):

```javascript
eurostatmap.map('choropleth').insets('image').build()
// Every overseas inset (Guadeloupe, Réunion, Malta, etc.) now shows its scalebar again.
```

### Breaking Changes

- **`BivariateLegendConfig`'s `annotationLineEndOffset` is renamed to `annotationLineEndOffsets`**, for naming consistency with the other per-corner offset options.
- **`BivariateLegendConfig`'s deprecated `annotationPadding` option is removed.** Use `annotationOffsets`/`annotationLineEndOffsets` instead.

Example:

```javascript
map.legend({ annotationLineEndOffsets: { x: 2, y: -2 } })
```

## 4.8.4

The bivariate legend changes of this release were documented together with 4.8.5, below; this is the summary of what 4.8.4 itself contained.

### Improvements

- **Bivariate legend API controls** were added and simplified, and the legend's map width is now capped.
- **Bivariate legend option changes made via a live `.legend()` call are honoured** on the next redraw (`annotationOffsets`, `annotationLineEndOffsets`, `noDataYOffset`).
- **The legend background box's conditional opacity stays in sync with the zoom state.**
- **Bivariate legend x-axis break labels are offset by the tick length**, so they no longer sit on their tick marks.

Example:

```javascript
map.legend({ annotationOffsets: { x: 0, y: -6 }, noDataYOffset: 10 })
```

### Breaking Changes

- **`BivariateLegendConfig`'s deprecated `annotationPadding` option is removed.** Use `annotationOffsets`/`annotationLineEndOffsets` instead.

## 4.8.3

### Improvements

- **`InsetConfig` now types the fields insets actually accept**, instead of an untyped catch-all. Adds `svgId`, `position`, `titlePosition`, `subtitlePosition`, `labels`, `zoomButtons`, `nuts2jsonBaseURL`, `projectionFunction`, `insets` (for nested insets), `insetBoxPosition`, and the scalebar-related fields (`scalebar`, plus the deprecated flat `scalebarPosition`/`scalebarUnits`/etc. still accepted at runtime).

Example:

```typescript
import type { InsetConfig } from 'eurostat-map'

const inset: InsetConfig = {
    geo: 'MT',
    x: 0,
    y: 0,
    width: 90,
    height: 100,
    svgId: 'inset-mt',
    scalebar: { show: true, position: [1, 60] },
}
```

- **`LabelsConfig` and its `Label` entry type are now exported from the package root** (previously only used internally, so consumers had to redeclare the shape themselves).

Example:

```typescript
import type { LabelsConfig, Label } from 'eurostat-map'
```

- **`LocationConfig`'s `LocationLabelStyle` and `LocationShape` types are now exported from the package root**, alongside the already-exported `LocationConfig`.

Example:

```typescript
import type { LocationLabelStyle, LocationShape } from 'eurostat-map'
```

### Fixes

- **`CategoricalMapConfig` was missing `classToText`**, even though `.classToText()` has always been a real, supported categorical-map builder method (used for legend/tooltip labels). The config-object type now matches the builder API.

Example:

```typescript
import type { CategoricalMapConfig } from 'eurostat-map'

const config: CategoricalMapConfig = {
    classToFillStyle: { A: '#1f78b4', B: '#33a02c' },
    classToText: { A: 'Category A', B: 'Category B' },
}
```

## 4.8.2

### Fixes

- **Proportional symbols (and other centroid-based layers) could end up permanently empty in inset maps.** An optimistic first render pass could run before an inset's own async geometry fetch resolved; that premature pass cached an _empty_ centroid list, and since an empty array is still truthy, every later readiness check treated it as "already computed" and skipped recomputing it - even after the real geometry arrived. Symbols now only get cached once the inset's own projection is actually ready, so late-resolving insets pick up their data correctly instead of silently staying blank. Affects every inset style (`'image'`, `'eu'`, `'euEfta'`, and manually-configured insets), and is most visible on proportional-symbol maps, where it previously required manually rebuilding the insets (e.g. toggling the inset style off and back on) to see the circles appear.

Example (no code changes needed - just upgrade):

```javascript
eurostatmap.map('proportionalSymbol').insets('image').build()
// Inset symbols (Guadeloupe, Réunion, Malta, etc.) now render correctly on the first build.
```

## 4.8.1

### New

- **`.insets()` accepts three new named presets alongside `'default'`: `'image'`, `'eu'`, and `'euEfta'`.** `'image'` is a fully hand-tuned overseas-territories layout (Malta, Liechtenstein, and the EU/EFTA overseas and remote territories) with connecting decoration - a background box, separator lines between adjacent insets, and soft blur/fade gradients on a few edges - built in instead of requiring the caller to hand-roll the layout and decoration DOM themselves. `'eu'` and `'euEfta'` are simpler undecorated grid layouts of the same territory sets (the latter adding Liechtenstein and Svalbard), for callers who want the territory selection without the `'image'` chrome.

Example:

```javascript
eurostatmap.map('choropleth').insets('image').insetBoxPosition([545, 81]).build()
```

- **Bivariate legend axis arrows and extreme labels can now be set independently per axis.** `axisArrows` and `showAxisExtremes` accept either a single boolean (both axes) or `{ x, y }` to control each axis separately.

Example:

```javascript
map.legend({
    axisArrows: { x: true, y: false },
    showAxisExtremes: { x: true, y: false },
})
```

- **Bivariate legend axis titles support multiline text**, using the same pilcrow (`¶`) line-break convention as other map text fields.

Example:

```javascript
map.legend({ label1: 'GDP per¶capita', label2: 'Population¶density' })
```

### Fixes

- **The `'image'` inset preset no longer shows a stray grey frame around every inset.** Every map instance (main map and insets alike) gets a `.em-frame` rect from the generic build path regardless of preset; `'image'`'s own separator lines already provide the visual separation this layout wants, so frames are now hidden by default for this preset and re-enabled only on the small zoomed-in detail insets (the Guadeloupe/Açores close-ups) that declare their own `frameStrokeWidth`.

## 4.8.0

### New

- **Geographic labels (country/sea names) now support the same `backgrounds` readability treatment previously only available for statistical value labels** - a solid background rectangle behind each label instead of (or as well as configured) a stroke halo. New `backgroundFill` option controls the rectangle's fill color.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .labels({
        labels: eurostatmap.getDefaultLabels().EUR_3035.en,
        backgrounds: true,
        backgroundFill: '#ffe4b5',
    })
    .build()
```

### Improvements

- **World-map centroid selection no longer depends on incidental state ordering** - `geo_ == 'WORLD'` is now checked before falling back on `centroidsData` presence, so stale or malformed centroid state can't accidentally route a world map through the wrong (NUTS-level-indexed) centroid path.
- **Statistical label halos on mixed-level maps no longer duplicate at the wrong centroid for regions present in more than one geometry collection** (noticeable for Serbia) - halos now bind to the same deduplicated feature set the value-label layer itself uses.
- **Bivariate legend break labels are now opt-in per axis**, drawn only when `breaks1`/`breaks2` arrays are explicitly supplied, instead of an unreliable auto-derive-from-classifier path (`showBreaks`) that has been removed.

### Fixes

- **Continuous (choropleth) legend domain is now correctly forwarded from the active layer to the map facade** - `domain_` was missing from `stat-map.js`'s field-forwarding list (every other classification field was already forwarded), so the continuous legend always read the `[0,1]` fallback instead of the real computed domain, placing tick labels tens of thousands of pixels off-canvas and inflating the legend background box to an enormous height.
- **Proportional-symbol draw-order sorting no longer drops symbols whose centroid id has no directly-matching value** - filtering these out entirely (rather than sorting them last) could wipe out every symbol for a layer or inset whose own centroid ids don't literally match a coarser dataset's ids (e.g. an inset's NUTS2/3-level ids against a country-level dataset). Symbols without a resolvable value already render at `r=0` downstream, so keeping them in the sort only affects z-order, not which regions end up visible.
- **Categorical map tooltips now correctly show the "no data" state for explicit `':'` values**, not just `undefined`/falsy ones, and render it in the same table markup as populated tooltips instead of a bare text node.

## 4.7.1

### Fixes

- **Legends no longer forced into the top-right corner when rendered into a caller-managed external container (`svgId`)** - if you position your own legend `<g>` yourself (e.g. as a sibling of the map's zoom group, so it stays fixed during pan/zoom) and pass its id via `legend({ svgId })` without `x`/`y`/`position`, the legend now renders into your container without eurostat-map overwriting its transform. Previously, an unscoped default-position fallback was applied regardless, and a scoped-vs-unscoped selector mismatch elsewhere could also cause a second, wrongly-positioned duplicate element to be created.

Example:

```javascript
// caller-managed container, positioned externally via its own transform - not by eurostat-map
eurostatmap.map('choropleth').legend({ svgId: 'my-external-legend-container' }).build()
```

- **Proportional-symbol insets no longer show phantom, off-position circles for unrelated countries** - insets were supplementing their centroids from the same unscoped, whole-map country list the main map uses, then projecting those through the inset's own (tiny, zoomed-in) projection - placing symbols for countries far outside the inset's own territory well outside its visible viewBox. Insets now only use their own NUTS-scoped centroids.

Example:

```javascript
eurostatmap
    .map('ps')
    .nutsLevel('mixed')
    .insets(true) // e.g. Malta, Liechtenstein, Açores, Madeira insets
    .encoding('size', { stat: 'population' })
    .build()
```

- **Scalebar config objects built with `a ?? b` style fallback chains no longer clobber defaults with explicit `undefined`** - a partial scalebar config (main map, `.scalebar({...})`, or an inset's `scalebar` config) that included a key present-but-`undefined` (a common byproduct of normalizing legacy option names) previously overwrote a good default via `Object.assign`, which could throw `TypeError: Cannot read properties of undefined (reading '0')` inside `addScalebarToMap`. Merging now skips explicitly-`undefined` keys.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .scalebar({ position: [10, 10] }) // other fields safely fall back to defaults, even if a caller
    // builds this object with `field: a ?? b` where both a and b are undefined
    .build()
```

## 4.7.0

### New

- **Legend hover opacity/highlighting can now be gated to only apply while the map is zoomed in** - `legend({ onlyApplyOpacityWhileZoomed: true })` suppresses hover highlighting at the initial zoom level, and re-enables it automatically once the user zooms in; zooming back out to the initial view disables it again.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .legend({
        onlyApplyOpacityWhileZoomed: true,
    })
    .build()
```

### Fixes

- **Scalebars on insets no longer render with `NaN` coordinates** - the scalebar is now redrawn once the map's position/pixel-size is fully resolved, instead of relying only on a subsequent zoom event. Previously, an inset scalebar drawn before its pixel size was known (e.g. before geo data finished loading) could permanently bake `NaN` into its tick/midline coordinates if that inset was never panned or zoomed afterwards.

Example:

```javascript
eurostatmap.map('choropleth').insets(overseasInsetsWithScalebars).scalebar(true).build()
```

## 4.6.2

### Fixes

- **Choropleth now auto-resolves fill data when no explicit fill encoding is provided** - legacy setups that only define one named stat dataset now render without requiring `encoding('fill', ...)`.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .stat('value', { customData: { FR: 10, DE: 20, ES: 15 } })
    // no explicit encoding('fill', { stat: 'value' }) needed
    .build()
```

- **Inset updates now reliably reuse/reposition external inset SVG containers and clear stale placeholders** - switching inset layouts repeatedly no longer leaves stale external inset scaffolding visible.

Example:

```javascript
map.insets(overseasInsets).build()

// Later switch to a smaller inset set (for example LI/MT-only) and back again.
map.insets(liMtInsets).build()
map.insets(overseasInsets).build()
```

- **Proportional-symbol circles now render again in external inset SVGs after map-type switches** - inset symbol drawing now uses the owning proportional-symbol layer state for size/classifier while still rendering inside inset containers.

Example:

```javascript
const map = eurostatmap.map('ps').stat('population', { customData: values }).encoding('size', { stat: 'population' }).insets(overseasInsets).build()
```

- **Proportional-symbol tooltips now work on external inset symbols** - tooltip handlers now resolve the tooltip host from inset context with fallback to the parent map tooltip instance.

Example:

```javascript
const map = eurostatmap
    .map('ps')
    .tooltip({
        textFunction: (id, name, value) => `<b>${name}</b><br/>${value}`,
    })
    .insets(overseasInsets)
    .build()
```

## 4.6.1

### Fixes

- **Continuous legend hover tolerance now matches configured width** - `highlightTolerance` is now interpreted as the total highlighted value span (not plus/minus each side). For example, `highlightTolerance: 1` highlights a width of exactly 1 unit.

Example:

```javascript
eurostatmap
    .map('ch')
    .colorSchemeType('continuous')
    .legend({
        highlightTolerance: 1, // highlights exactly a 1-unit value band
    })
    .build()
```

- **Removed false proportional-symbol deprecation warnings from internal rendering** - deprecated `ps*` wrappers are no longer called internally during style updates, so deprecation warnings now appear only when user code calls deprecated APIs.

Example:

```javascript
// Preferred API (no deprecation warning):
map.psSettings({
    fillOpacity: 0.9,
    stroke: '#fff',
    strokeWidth: 0.2,
})

// Deprecated API still warns (only when called by user code):
// map.psFillOpacity(0.9)
```

## 4.6.0

### New

- **`sizeLegend.subtitle` and `colorLegend.subtitle`** — proportional-symbol legends now support a subtitle line rendered below the title in both the size and colour sections.

- **Per-level symbol filtering** — `map.nutsLevel(n)` now strictly enforces that only NUTS level _n_ symbols are rendered. Setting `nutsLevel('mixed')` continues to show all levels simultaneously.

- **All centroid levels pre-cached on build** — when switching NUTS levels (`nutsLevel(n).build()`), all four centroid files are fetched and cached on the first build so subsequent level switches are instant and never produce a blank map.

- **Default proportional-symbol colour palette** — the built-in colour sequence for colour-classified PS maps is now `['#b7b9fc', '#898fec', '#5d68ce', '#3145a7', '#00237d']` (a blue ramp) instead of `interpolateOrRd`.

### Improvements

- **Piecewise Lab colour interpolation** — `psColors` arrays are now interpolated through `piecewise(interpolateLab)` so any `numberOfClasses` maps smoothly onto the full palette range, even when the number of classes differs from the number of colours provided.

- **`preprocess` is the sole source of truth for PS size scaling** — when a `preprocess` function is used on the size stat, the size classifier domain is derived exclusively from the post-preprocess values.

- **Country-region tooltips suppressed for NUTS 1–3** — hovering over `em-cntrg` polygons (country outlines) no longer triggers a tooltip when the active level is 1, 2 or 3; tooltips remain active for level 0 and mixed.

- **RS / EL background fixed** — Serbia (`RS`) and Greece (`EL`) `cntrg` polygons no longer inherit the has-data background tint because their polygons intentionally differ from NUTS0 (Kosovo / Mount Athos). They are now always marked `ecl='ni'`.

- **Background CSS reset on level switch** — the dynamic `em-cntrg` CSS fill rule is always explicitly updated when the map renders, preventing a tint set during a previous level from persisting after switching.

### Fixes

- **Level switch blank map** — switching NUTS levels (e.g. level 1 → level 2) no longer produces a blank symbol layer. `updateSymbolsDrawOrder` now reads from the authoritative `target.centroidsFeatures_` (level-filtered) instead of the stale `map.Geometries.centroidsFeatures`.

## 4.5.0

### New

- Encoding visual variables. You can now define named stats and bind them explicitly to visual channels with `encoding(channel, ...)`.

Example:

```javascript
const map = eurostatmap
    .map('bar')
    .stat('degurbaRate', {
        customData: rateData,
        categoryCodes: ['DEG1', 'DEG2', 'DEG3'],
    })
    .stat('totalPop', { customData: totalPopulation })
    .encoding('height', { stat: 'degurbaRate', scale: 'linear', range: [2, 45] })
    .encoding('width', { stat: 'totalPop', scale: 'linear', range: [2, 16] })
    .build()
```

- Added public multi-layer composition support so you can combine layers (for example choropleth + proportional symbols) with explicit layer roles and shared map interactions.

Example:

```javascript
const map = eurostatmap
    .map('choropleth')
    .layers([
        {
            type: 'choropleth',
            role: 'base',
            stat: { eurostatDatasetCode: 'demo_r_d3dens', filters: { TIME: '2024' } },
        },
        {
            type: 'proportional-symbol',
            role: 'overlay',
            stat: { eurostatDatasetCode: 'tps00001', filters: { TIME: '2024' } },
        },
    ])
    .build()
```

- Added `preprocess` support on statistical data loading, executed before `transform`, with access to region id and value.

Example:

```javascript
map.stat('size', {
    eurostatDatasetCode: 'demo_r_pjangrp3',
    filters: { time: '2024', sex: 'T' },
    preprocess: ({ regionId, value }) => (regionId === 'LI' ? null : value),
    transform: (value) => value / 1000,
})
```

### Improvements

- Preserved compatibility during the migration: existing channel-named stats and composition helper methods continue to work while the encoding-first API is the recommended path.

Example:

```javascript
// Legacy style (still supported)
map.stat('size', { eurostatDatasetCode: 'tps00001', filters: { TIME: '2024' } })

// Recommended style
map.stat('population', { eurostatDatasetCode: 'tps00001', filters: { TIME: '2024' } }).encoding('size', { stat: 'population' })
```

- Consolidated many map-type options into grouped settings objects (for example `barSettings(...)`, `psSettings(...)`, and `compositionSettings(...)`) to reduce fragmented prefixed setters and make configuration updates easier.

Example:

```javascript
// Before (legacy style, still supported with deprecation warnings)
map.barGroupGap(1).barGroupMaxHeight(40).barStrokeWidth(0.3)

// After (recommended)
map.barSettings({
    groupGap: 1,
    groupMaxHeight: 40,
    strokeWidth: 0.3,
})
```

- Added legacy-to-grouped compatibility wrappers for these consolidated settings, so existing code keeps working while migrating incrementally.

Example:

```javascript
// Legacy proportional-symbol setters still work:
map.psMaxSize(24).psMinSize(4)

// Recommended equivalent:
map.psSettings({
    maxSize: 24,
    minSize: 4,
})
```

- Improved responsive behavior on mobile/tablet: maps now constrain default height to available viewport/container space, symbols scale down more gracefully on small screens, and responsive typography/button styles reduce overlap.

Example:

```javascript
// Works automatically in 4.5.0 on small screens.
// Keep explicit width and let eurostat-map choose a responsive height.
eurostatmap.map('proportional-symbol').width(720).labels({ scaleOnZoom: true }).build()
```

- Expanded bivariate legend customization with axis endpoint labels and corner annotations, including per-corner callout length/offset controls.

Example:

```javascript
eurostatmap
    .map('bivariate')
    .legend({
        showAxisExtremes: true,
        axisExtremes: {
            x: { low: 'Low unemployment', high: 'High unemployment' },
            y: { low: 'Low population change', high: 'High population change' },
        },
        annotations: {
            topRight: 'High unemployment\nHigh population change',
            bottomLeft: 'Low unemployment\nLow population change',
        },
        annotationLineLength: { topRight: 24, bottomLeft: 20 },
        annotationOffsets: {
            topRight: { x: 8, y: -2 },
            bottomLeft: { x: -8, y: 4 },
        },
    })
    .build()
```

- Added a grouped-bar width legend block (`legend.widthLegend`) when bar width is data-driven, so users can interpret the width channel directly.

Example:

```javascript
map.encoding('width', {
    stat: 'totalPop',
    scale: 'linear',
    range: [2, 16],
}).legend({
    widthLegend: {
        title: 'Population',
    },
})
```

- Improved locations label styling with explicit halo and anchor options (`labelStyle.haloColor`, `labelStyle.haloWidth`, `labelStyle.textAnchor`) and updated default marker/label alignment.

Example:

```javascript
map.addLocation({
    x: 2.35,
    y: 48.85,
    label: 'Paris',
    shape: 'pin',
    labelStyle: {
        haloColor: '#fff',
        haloWidth: 3,
        textAnchor: 'start',
    },
})
```

### Fixes

- Fixed Dorling simulation behavior and interaction consistency across composition and proportional-symbol layers (including tooltip hover reliability and improved collision sizing in radar/halftone composition modes).

Example:

```javascript
eurostatmap
    .map('pie')
    .dorling(true)
    .compositionSettings({
        type: 'radar',
        radarValueMode: 'absolute',
    })
    .build()
```

- Restored expected default inset zoom behavior by using inset-aware default positioning/scaling again.

Example:

```javascript
eurostatmap.map('choropleth').insets('default').build()
```

- Added runtime toast notification for Eurostat API failures to improve error visibility in interactive maps.

Example:

```javascript
eurostatmap
    .map('choropleth')
    .stat({
        eurostatDatasetCode: 'invalid_dataset_code',
        filters: { TIME: '2024' },
    })
    .build()
// Shows a toast when Eurostat API request fails.
```

### Breaking Changes

- The stat/encoding model is now the primary API direction. Integrations that depended on implicit stat-channel coupling should migrate to explicit `stat(name, ...)` + `encoding(channel, { stat: name })` bindings.

Example:

```javascript
// Before
map.stat('color', { eurostatDatasetCode: 'demo_r_d3dens', filters: { TIME: '2024' } })

// After
map.stat('density', { eurostatDatasetCode: 'demo_r_d3dens', filters: { TIME: '2024' } }).encoding('color', { stat: 'density' })
```

- The locations API was normalized: location coordinates now use `x`/`y` (instead of `lon`/`lat`), marker styling uses `radius`/`fill`/`opacity` (instead of `size`/`color`), and label style uses halo fields (`haloColor`, `haloWidth`) instead of text stroke fields.

Example:

```javascript
// Before
map.addLocation({
    lon: 13.4,
    lat: 52.5,
    size: 8,
    color: '#e74c3c',
    labelStyle: { stroke: '#fff', strokeWidth: 3, paintOrder: 'stroke' },
})

// After
map.addLocation({
    x: 13.4,
    y: 52.5,
    radius: 8,
    fill: '#e84040',
    labelStyle: { haloColor: '#fff', haloWidth: 3, textAnchor: 'start' },
})
```

- Layer-oriented architecture is now the primary model for combined visualizations, and layer-specific behavior (classification, style updates, legend interactions) is resolved through active layer context. Existing combined-map integrations that relied on implicit map-level assumptions may require adjustment.

Example:

```javascript
const baseLayer = map.layers()[0]
const overlayLayer = map.layers()[1]

baseLayer.updateClassification()
overlayLayer.updateStyle()
```

### Notes

- Release tag format used: `4.5.0` (no `v` prefix)

### Encoding API summary

#### New

- Expanded encoding-first API support across map types:
    - `stat(name, config)` defines named datasets.
    - `encoding(channel, config)` maps those datasets to visual channels.
    - Added/standardized helpers such as `getEncodingStat*` for channel-aware data lookup.

#### Compatibility

- Preserved legacy API paths:
    - Channel-named stats (`stat('size', ...)`, `stat('color', ...)`, etc.).
    - Composition helpers (`statPie`, `statWaffle`, `statBar`, `statStripe`).
    - Legacy positional composition signatures (including `stat('composition', config, categoryParameter, ...)`).

#### Documentation and Typings

- Updated `docs/reference.md` to document the preferred stat/encoding model and migration guidance.
- Updated TypeScript definitions for:
    - encoding helpers on map instances,
    - `MapConfig.encoding`,
    - broader `MapConfig.stat` composition support,
    - composition helper overload parity.

## 4.4.5

### Fixes

- Fixed inset scalebar rendering when using partial `scalebar` objects in inset configuration by merging with default scalebar settings. This prevents invalid line coordinates (for example `NaN`) and preserves expected label spacing.

Example:

```js
const map = eurostatmap
    .map('choropleth')
    .insets([
        {
            id: 'iceland',
            bbox: [0, 0, 120, 80],
            scalebar: {
                // Partial config now safely merges with defaults
                maxWidth: 18,
                textOffset: [0, 8],
            },
        },
    ])
    .build()
```

### Notes

- Published package: `eurostat-map@4.4.5`
- Dist-tag `latest` points to `4.4.5`
- Release tag format used: `4.4.5` (no `v` prefix)

## 4.4.4

### New

- Added a legend toggle button API so users can show/hide the legend directly on the map (`legendButton`), with mobile-first hidden behavior when enabled.

Example:

```js
const map = eurostatmap.map('choropleth').legend({ title: 'Population density' }).legendButton(true).build()

// Optional custom position
map.legendButtonPosition([10, 50])
```

- Added manual composition category ordering support via `compositionSettings.order` for pie-composition maps.

Example:

```ts
compositionSettings?: {
	type?: 'flag' | 'pie' | 'ring' | 'segment' | 'radar' | 'agepyramid' | 'halftone'
	minSize?: number
	maxSize?: number
	strokeFill?: string
	strokeWidth?: number
	reverseOrder?: boolean
	/** Category code order for composition rendering. */
	order?: string[]
	stripesOrientation?: number
	offsetAngle?: number
	agePyramidHeightFactor?: number
	otherColor?: string
	otherText?: string
}
```

### Improvements

- Generalized composition ordering so `compositionSettings.order` can drive category order consistently across composition chart types.

Example:

```js
eurostatmap
    .map('pie')
    .compositionSettings({
        type: 'radar',
        order: ['EMP', 'WAGE', 'UNITS'],
        reverseOrder: false,
    })
    .build()
```

- Added new business services statistics-explained examples with two dropdown-driven maps (proportional-circle and choropleth).

Example:

```js
// Services example dropdown update wiring
unitSelect.addEventListener('option-selected', (e) => {
    updateMap(e.detail.option.code, naceSelect.selectedOption)
})

naceSelect.addEventListener('option-selected', (e) => {
    updateMap(unitSelect.selectedOption, e.detail.option.code)
})
```

### Fixes

- Improved ring composition legibility by defaulting to an order that keeps smaller shares closer to the center (unless overridden).

Example:

```js
map.compositionSettings({
    type: 'ring',
    // Optional manual override (outer -> inner)
    order: ['TOTAL', 'LARGE_CAT', 'MID_CAT', 'SMALL_CAT'],
})
```

- Fixed dropdown UX so opening one selector closes the other (prevents both dropdowns being open simultaneously).

Example:

```js
document.addEventListener(
    'click',
    (event) => {
        const path = event.composedPath ? event.composedPath() : []
        if (path.includes(unitSelect)) requestAnimationFrame(() => naceSelect.closeDropdownWithoutFocus())
        else if (path.includes(naceSelect)) requestAnimationFrame(() => unitSelect.closeDropdownWithoutFocus())
    },
    true
)
```

- Removed example dependency on internal `/src` formatter utilities so shipped example folders are standalone and zip-portable.
- Enforced space as thousand separator in localized example number formatting.

Example:

```js
const longIntlFormatter = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })

const longFormatter = {
    format(value) {
        return longIntlFormatter.format(value).replace(/,/g, ' ')
    },
}
```

### Notes

- Published package: `eurostat-map@4.4.4`
- Dist-tag `latest` points to `4.4.4`
- Release tag format used: `4.4.4` (no `v` prefix)
