# eurostat-map documentation

Browse the <a href="https://eurostat.github.io/eurostat-map/examples/index.html" target="_blank">examples gallery</a> to see live maps with their source code. Check out <a href="https://observablehq.com/collection/@eurostat-ws/eurostatmap-js" target="_blank">this observable notebook</a> for a quickstart guide.

This document is the narrative usage guide. For generated, signature-accurate API docs from TypeScript/JSDoc, see [the API docs](https://eurostat.github.io/eurostat-map/docs/api/index.html).

## Contents

- [eurostat-map documentation](#eurostat-map-documentation)
    - [Contents](#contents)
    - [Map creation](#map-creation)
        - [Map definition](#map-definition)
        - [Map geography](#map-geography)
            - [World maps](#world-maps)
            - [Custom geometries](#custom-geometries)
        - [Statistical data](#statistical-data)
            - [Stat and encoding model](#stat-and-encoding-model)
            - [Eurostat database](#eurostat-database)
            - [CSV](#csv)
            - [Custom JS](#custom-js)
    - [Map types](#map-types)
        - [Choropleth map](#choropleth-map)
        - [Proportional symbol map](#proportional-symbol-map)
        - [Proportional pie chart map](#proportional-pie-chart-map)
        - [Categorical map](#categorical-map)
        - [Bivariate choropleth map](#bivariate-choropleth-map)
        - [Trivariate choropleth map](#trivariate-choropleth-map)
        - [Venn choropleth](#venn-choropleth)
        - [Nested circles](#nested-circles)
        - [Stripe composition map](#stripe-composition-map)
        - [Sparkline map](#sparkline-map)
        - [Flow map](#flow-map)
        - [Coxcomb map](#coxcomb-map)
        - [Mushroom map](#mushroom-map)
        - [Waffle map](#waffle-map)
        - [Bar chart map](#bar-chart-map)
        - [Cartograms](#cartograms)
            - [Grid Cartograms](#grid-cartograms)
            - [Dorling Cartograms](#dorling-cartograms)
    - [Map texts](#map-texts)
        - [Map title \& subtitle](#map-title--subtitle)
        - [Labelling](#labelling)
        - [Locations](#locations)
        - [Annotations](#annotations)
        - [Stamps](#stamps)
        - [Footnotes](#footnotes)
        - [Eurostat logo and ribbon](#eurostat-logo-and-ribbon)
    - [Map legend](#map-legend)
        - [Choropleth legends](#choropleth-legends)
        - [Bivariate choropleth legends](#bivariate-choropleth-legends)
        - [Trivariate choropleth legends](#trivariate-choropleth-legends)
        - [Venn legends](#venn-legends)
        - [Proportional symbol legends](#proportional-symbol-legends)
        - [Pie chart legends](#pie-chart-legends)
        - [Categorical legends](#categorical-legends)
        - [Pattern fill legends](#pattern-fill-legends)
        - [Stripe composition legends](#stripe-composition-legends)
        - [Sparkline legends](#sparkline-legends)
        - [Flow map legends](#flow-map-legends)
        - [Coxcomb legends](#coxcomb-legends)
        - [Mushroom legends](#mushroom-legends)
        - [Waffle chart legends](#waffle-chart-legends)
        - [Bar chart legends](#bar-chart-legends)
    - [Ranked bar chart](#ranked-bar-chart)
    - [Scalebar](#scalebar)
    - [Tooltip](#tooltip)
    - [Events](#events)
    - [Styling](#styling)
    - [Insets](#insets)
    - [Minimap](#minimap)
    - [Buttons](#buttons)
    - [Accessibility](#accessibility)
    - [Errors](#errors)
    - [Export](#export)
    - [Miscellaneous](#miscellaneous)
    - [Build and update](#build-and-update)
    - [Version migration](#version-migration)

## Map creation

Create a map with `let map = eurostatmap.map( mapType )`. Set the parameter `mapType` to a value corresponding with the desired map type:

- `"choropleth"` for a [choropleth map](#choropleth-map),
- `"bivariateChoropleth"` for a [bivariate choropleth map](#bivariate-choropleth-map).
- `"trivariateChoropleth"` for a [ternary choropleth map](#trivariate-choropleth-map).
- "proportionalSymbol" (or `ps`) for a [proportional symbol map](#proportional-symbol-map),
- "pie" (or `pieChart`) for a [proportional pie chart map](#proportional-pie-chart-map),
- `"categorical"` for a [categorical map](#categorical-map).
- "stripe" (or `stripeComposition`) for a [stripe composition map](#stripe-composition-map).
- `"sparkline"` for a [spark line map](#sparkline-map).
- `"flow"` for a [flow map](#flow-map).
- `"coxcomb"` for a [coxcomb map](#coxcomb-map).
- `"mushroom"` for a [mushroom map](#mushroom-map).
- `"waffle"` for a [waffle map](#waffle-map).
- "bar" for a [bar chart map](#bar-chart-map).

The `map` can then be customised with the methods listed in the tables below. Most of the map methods follow the pattern _map_.**myMethod**([*value*]): If a _value_ is specified, the method sets the parameter value and returns the _map_ object itself. If no _value_ is specified, the method returns the current value of the parameter.

It is also possible to specify the map parameters as an object: `let map = eurostatmap.map( mapType, { param1: v1, param2: v2} );`. This is equivalent to: `let map = eurostatmap.map( mapType ).param1(v1).param2(v2);`

For multi-layer stacks, call `eurostatmap.map()` **without** a map type and define thematic layers with `.layers([...])` (or `.addLayer(...)`). See [Multi-layer guide](multi-layer-guide.md).

### Map definition

Specify the map SVG element.

| Method                           | Type     | Default value                 | Description                                                                                                                                                                                                                                            |
| -------------------------------- | -------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _map_.**svgId**([*value*])       | String   | _"map"_                       | The id of the SVG element of the HTML page where to draw the map.                                                                                                                                                                                      |
| _map_.**containerId**([*value*]) | String   | _same as svgId_               | Optional container element used for tooltip bounds and (when explicitly set) height constraints.                                                                                                                                                       |
| _map_.**width**([*value*])       | int      | _min(795, container width)_   | The width of the map, in pixel.                                                                                                                                                                                                                        |
| _map_.**height**([*value*])      | int      | _auto_                        | The height of the map, in pixel. A function `(map) => px` is asked at every build, e.g. `height(() => window.innerHeight - 60)` to fill the window, or `height((m) => m.width())` for a square map at any width. If not specified, the height is set automatically as 85% of the width.                                                                                                                                                |
| _map_.**responsive**([*value*])  | boolean  | _true_                        | Scale a standalone root SVG down to fit its container while preserving aspect ratio and its original coordinate viewBox; it never grows beyond its configured width. Nested SVG/group maps such as IMAGE are not altered. |
| _map_.**layout**([*value*])      | string   | _'auto'_                      | How the layout adapts to the room the map has: `'auto'` follows the width of the map's container (not the device) and rebuilds the map when it is resized across the 768 px breakpoint; `'desktop'` and `'compact'` fix the profile. The compact layout draws the map at its real size, puts the legends under the map and lets a finger scroll the page. See [responsive.md](responsive.md). |
| _map_.**legendCompactPosition**([*value*]) | string | _'below'_ | Where the legends go in the compact layout: `'below'` the map; `'above'` it, as a compact key under the titles with the items side by side (size legends stay below); or `'keep'` where `legend()` puts them. |
| _map_.**legendCompactLines**([*value*]) | number | _undefined_ | A key above the map shows only so many lines of items, followed by a "+n more" which shows the rest. Exported images are written with the whole key. |
| _map_.**legendCompactText**([*value*]) | object | _undefined_ | The words of that toggle: `{ more: '+{n} more', less: 'Show less' }`. |
| _map_.**layers**([*value*])      | Array    | _[]_                          | Multi-layer stack declaration. Use only when `map()` is created without a map type. Each item is a layer config object (for example `{ type: 'choropleth', encoding: { fill: { stat: 'density' } } }`). See [Multi-layer guide](multi-layer-guide.md). |
| _map_.**addLayer**([*value*])    | Function | _undefined_                   | Add one layer to a multi-layer map and return the layer instance for chaining. Example: `map.addLayer('choropleth').encoding('fill', { stat: 'density' })`. See [Multi-layer guide](multi-layer-guide.md).                                             |
| _map_.**layer**([*ref*])         | Layer    | -                             | Returns a layer of a multi-layer map by index or id (the active layer if omitted).                                                                                                                                                                     |
| _map_.**removeLayer**(_ref_)     | _this_   | -                             | Remove a layer from a multi-layer map, by index or id.                                                                                                                                                                                                 |
| _map_.**activeLayer**()          | Layer    | -                             | Returns the active layer of a multi-layer map.                                                                                                                                                                                                         |
| _map_.**activeLayerIndex**()     | number   | -                             | Returns the index of the active layer.                                                                                                                                                                                                                 |
| _map_.**updateAllLayers**()      | _this_   | -                             | Update every layer of a multi-layer map.                                                                                                                                                                                                               |

With responsive sizing enabled by default, `width` and `height` remain the logical
internal dimensions; the displayed SVG scales down to fit its container but does
not grow beyond those dimensions. Set `responsive: false` (or
`.responsive(false)`) to keep a standalone SVG at its configured dimensions.

Height note:

- If `height` is not set, eurostat-map computes it from viewport availability.
- `containerId` should be set only when you want the map to be constrained by a specific container's height.
- If your parent wrapper uses auto height (common with flex wrappers), avoid setting `containerId` unless that container has an explicit CSS height.

### Map geography

Specify the NUTS geometries and the geographical extent of the map.

| Method                                | Type           | Default value                  | Description                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------- | -------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**nutsLevel**([*value*])        | int/string     | _3_                            | The nuts level to show on the map, from 0 (national level) to 3 (more local level). Note that not all NUTS levels are always available for Eurostat databases. When using custom data sources and mixing different NUTS levels, set this option to "mixed" to show the different levels at once.                                          |
| _map_.**nutsYear**([*value*])         | int            | _2024_                         | The version of the NUTS dataset to use. Possible values are given in [Nuts2json](https://github.com/eurostat/Nuts2json/#api). Note that the default value will be adjusted in the future depending on the [NUTS legislation in force](https://ec.europa.eu/eurostat/web/nuts/legislation).                                                |
| _map_.**geo**([*value*])              | String         | _"EUR"_                        | The map geographical territory, by default the entire European territory _"EUR"_. For world maps use "WORLD" and set proj to 54030. Note that world templates are currently only available for choropleth maps. Other possible values are given in [Nuts2json](https://github.com/eurostat/Nuts2json/#overseas-territories---map-insets). |
| _map_.**proj**([*value*])             | String         | _"3035"_                       | The map projection EPSG code. For world maps: use 54030. Possible values are given in [Nuts2json](https://github.com/eurostat/Nuts2json/#api). Note that these values depend on the geographical territory.                                                                                                                               |
| _map_.**scale**([*value*])            | String         | _"20M"_                        | The simplification level of the map, among _"03M"_, _"10M"_, _"20M"_, _"60M"_ (for Europe). The most simplified version is _"60M"_. The level _"01M"_ is also available for some geographical territories: For more information on possible values by geographical territory, see [Nuts2json](https://github.com/eurostat/Nuts2json/).    |
| _map_.**resolution**([*value*]) | | | The same as `scale`. |
| _map_.**nuts2jsonBaseURL**([*value*]) | String         | _Nuts2json `pub/v2` on GitHub_ | Base URL of the Nuts2json geometries. Set on the top-level map, it also applies to insets.                                                                                                                                                                                                                                                |
| _map_.**position**([*value*])         | Object {x,y,z} | _auto_                         | The geographical coordinates of the position where to center the map view. These coordinates are expected to be expressed in the map projection. If not specified, a position is computed automatically.                                                                                                                                  |
| _map_.**zoomTo**(*position*, [*options*]) | Object {x,y,z} \| null, Object {duration, ease, onEnd} | _-_                | Animates the map view to a position (same `{x,y,z}` as `position()`, omitted values keep their current value) with a smooth glide zoom. `null` glides back to the initial view. `options.duration` is in ms (default 1500, 0 jumps), `options.ease` an easing function, `options.onEnd(map)` a callback run when the glide completes (not if it is interrupted). Requires zoom to be enabled (`zoomExtent` or `zoomButtons`). Useful for scrollytelling (see `examples/misc/story-map`). |
| _map_.**defaultFitZoom**([*value*])   | Number         | _1.27_                         | Divides the exact bbox-fit pixel size used to compute the default `position().z` when it is left unset, so the default view is zoomed in tighter than an exact fit. Higher = more zoomed in by default; 1 = exact fit.                                                                                                                    |
| _map_.**zoomExtent**([*value*])       | Array          | _undefined_                    | The zoom extent. The first value within [0,1] defines the maximum zoom out factor - the second value within [1,infinity] defines the maximum zoom in factor. Set to _[1,1]_ to forbid zooming and allow panning. Set to _null_ to forbid both.                                                                                            |
| _map_.**translateExtent**([*value*])  | Array          | _undefined_                    | The pan boundaries, as a D3 zoom translate extent `[[x0, y0], [x1, y1]]`, in pixels.                                                                                                                                                                                                                                                      |
| _map_.**lockPanUntilZoom**([*value*]) | boolean        | _true_                         | If true, panning is disabled until the user has zoomed at least once.                                                                                                                                                                                                                                                                     |
| _map_.**regionCentroids**()           | Map            | -                              | Returns a `Map` of region id -> projected `[x, y]` centroid coordinate pair.                                                                                                                                                                                                                                                              |
| _map_.**filterGeometriesFunction**    | Function       | _(geometries) => geometries_   | You can manipulate the default geometries using your own custom function. For example to omit certain regions.                                                                                                                                                                                                                            |

#### World maps

It is also possible to build thematic world maps using eurostat-map. Simply pass "WORLD" to the map.geo() method. See [this example](https://github.com/eurostat/eurostat-map/blob/master/examples/choropleth/world.html) for how to configure a world map.

| Method                                  | Type          | Default value                         | Description                                                                                                                                                    |
| --------------------------------------- | ------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**projectionFunction**([*value*]) | d3 projection | _d3.geoRobinson()_                    | Here you can define your own custom projection function for world maps                                                                                         |

World maps use the Robinson projection, which exaggerates areas far from the equator. For an equal-area world map, give d3's Equal Earth projection, fitted to your map:

```javascript
map.geo('WORLD').width(800).height(400)
    .projectionFunction(d3.geoEqualEarth().fitSize([800, 400], { type: 'Sphere' }))
```

| _map_.**worldTopojsonURL**([*value*])   | String        | _the bundled `WORLD_4326.json` asset_ | URL of the world boundaries topojson file used by `geo('WORLD')` maps. Independent of `nuts2jsonBaseURL`. Set on the top-level map, it also applies to insets. |

#### Custom geometries

If you wish to make maps using your own custom geometries instead of NUTS regions, then you can specify them using:

```javascript
.geometries([
    {
        id: 'regions',
        class: 'regions',
        statisticalRegions: true, // this is how eurostat-map knows what regions the statistical values belong to.
        features: myRegionsGeoJSON.features, // stats are linked via feature.properties.id
        onEach: (elements) => {
            // Add any D3 custom styling or behavior here
        },
    },
    {
        id: 'borders',
        features: myBordersGeoJSON.features,
        class: 'borders',
    },
])

```

| Method                          | Type     | Default value | Description                                                            |
| ------------------------------- | -------- | ------------- | ---------------------------------------------------------------------- |
| _map_.**geometries**([*value*]) | Object[] | NUTS regions  | Here you can define your own custom geometries to be used in your maps |

Mark a layer of land with `coastalMargin: true` and `drawCoastalMargin(true)` draws a soft margin around its shapes, below the map, such as a faded shadow round a country: `coastalMarginSettings({ standardDeviation: 5, opacity: 0.35 })`. The margin keeps its width on screen when the map is zoomed.

You can find a [live example here](https://eurostat.github.io/eurostat-map/examples/misc/custom-geometries.html) (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/misc/custom-geometries.html))

### Statistical data

The map statistical data can be accessed with the _map_.**statData**() method, which returns an object with the following methods:

| Method                   | Description                                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **get**([*nutsId*])      | Return the stat value {value,status} from a nuts id. If no argument is specified, returns the entire index.                                                                  |
| **getValue**([*nutsId*]) | Return the stat value from a nuts id.                                                                                                                                        |
| **set**([*nutsId,stat*]) | Set a stat value from a nuts id. The new statistical data format can be either {value:34.324,status:"e"} or just the value only.                                             |
| **setData**([*index*])   | Set statistical data, already indexed by nutsId. The index has a structure like: { "PT":0.2, "LU":0.6, ...}, or with status: { "PT": {value:0.2, status:"e"}, "LU":0.6, ...} |
| **getArray**()           | Return all stat values as an array. This can be used to classify the values.                                                                                                 |
| **getUniqueValues**()    | Return stat unique values. This can be used for categorical maps.                                                                                                            |
| **getMin**()             | Get minimum value.                                                                                                                                                           |
| **getMax**()             | Get maximum value.                                                                                                                                                           |
| **getMaxRegionId**()     | Get the NUTS id of the region with the highest value.                                                                                                                        |
| **getMinRegionId**()     | Get the NUTS id of the region with the lowest value.                                                                                                                         |
| **hasData**()            | Return true if data has been loaded.                                                                                                                                         |
| **isReady**()            | Return true if the data is ready to be used for rendering.                                                                                                                   |
| **getTime**()            | Return the time stamp of the loaded Eurostat dataset (reflects the 'time' filter if set).                                                                                    |
| **unitText**([*value*])  | The text of the unit of measurement, to show in the tooltip. _undefined_ by default.                                                                                         |

The map statistical data source can be accessed with the _map_.**stat**([*value*]) method. Several types of data sources are supported (see sections below).

#### Stat and encoding model

The preferred API separates dataset registration from visual mapping:

- Use `stat(...)` to define named datasets.
- Use `encoding(...)` to bind those datasets to channels (`fill`, `color`, `size`, `composition`, `x`, `y`, `opacity`, etc.).

Example:

```javascript
eurostatmap
    .map('proportionalSymbol')
    .stat('population', {
        eurostatDatasetCode: 'demo_r_pjangrp3',
        filters: { age: 'TOTAL', sex: 'T', unit: 'NR', time: '2023' },
        unitText: 'inhabitants',
    })
    .stat('gdpPerCapita', {
        eurostatDatasetCode: 'nama_10r_3gdp',
        filters: { unit: 'EUR_HAB', time: '2023' },
        unitText: 'EUR/inhabitant',
    })
    .encoding('size', { stat: 'population', scale: 'sqrt', range: [5, 30] })
    .encoding('color', { stat: 'gdpPerCapita', scale: 'quantile', classes: 5 })
```

Backward-compatible forms are still supported, including channel-named stats such as `.stat('size', ...)` and legacy positional composition signatures.

Marked `@deprecated` in the typings (they still work; `flowGraph`, `statPie`, `statBar`, `statWaffle`, an unnamed `stat({...})` and a dataset named after a channel without an encoding print a console warning, and the others do not, since the IMAGE tool and exported maps use them): `categoryStat`, `categoryFillStyle`, `categoryText`, `categoryOnSymbols` (use a `fill` encoding with `categories`), `flowGraph` (a network dataset with `width`), `statPie`, `statBar`, `statWaffle`, `statStripe`, `statCoxcomb` (a `stat` with `categoryParameter`/`times`, bound with `composition`) and `statSpark` (a `stat` with `dates`, bound with `series`).

Colour by a **category** (a text value per region, such as the euro area or not) with `categories` on the `fill` encoding (`color` is the same channel on proportional symbol maps). The dataset can come from `customData` or any other source; on proportional symbol maps the symbols take the colour, on choropleths the regions of a category keep their number and also get the category colour and a legend entry:

```javascript
    .stat('currency', { customData: { DE: 'euro', FR: 'euro', PL: 'other' } })
    .encoding('fill', { stat: 'currency', categories: { euro: { fill: '#2166ac', label: 'Euro area' }, other: { fill: '#d6604d', label: 'Own currency' } } })
```

On a choropleth, put the category in `overrides` of the numeric `fill` (`encoding('fill', { stat: 'density', overrides: { stat: 'currency', categories } })`): the number colours every region and the regions of a category take its colour on top. Leave `stat` out of `overrides` when the categories are values of the same dataset (a `'-'` among the numbers).

On a proportional symbol map the categories of `overrides` colour the symbols; add `on: 'regions'` to colour the regions under them instead.

This replaces the older `categoryStat` + `categoryFillStyle` + `categoryText` (+ `categoryOnSymbols`), which still work.

Helpers to read the stat bound to an encoding channel (useful in custom tooltips and legends):

| Method                                                                            | Description                                                      |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| _map_.**getEncodingStat**(_channel_, _fallback_)                                  | The stat name bound to a channel, or `fallback` if unset.        |
| _map_.**getEncodingStats**(_channel_, _fallback_)                                 | The stat names bound to a channel (`stats`, or a single `stat`). |
| _map_.**getEncodingStatKey**(_channel_, _categoryCode_, _fallbackStat_)           | The concrete statData key for a channel/category combination.    |
| _map_.**getEncodingStatData**(_channel_, _categoryCode_, _fallbackStat_)          | The StatData source bound to a channel/category.                 |
| _map_.**getEncodingValue**(_channel_, _regionId_, _categoryCode_, _fallbackStat_) | A region's value, through the encoding lookup.                   |
| _map_.**getEncodingUnitText**(_channel_, _categoryCode_, _fallbackStat_)          | The unit text, through the encoding lookup.                      |

#### Eurostat database

Specify statistical data to be retrieved on-the-fly from [Eurostat database](https://ec.europa.eu/eurostat/web/main/data/database). The query parameters can be retrieved from [this page](https://ec.europa.eu/eurostat/web/query-builder).

Example:

```javascript
map = eurostatmap.map('choropleth');
map.stat( {
	eurostatDatasetCode: "lfst_r_lfu3rt",
	filters:{
		age: "Y20-64",
		sex: "T",
		unit: "PC",
		time: "2019"
	}
});
```

| Parameter               | Type   | Default value            | Description                                                                                                                                                                                                                                                   |
| ----------------------- | ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **eurostatDatasetCode** | String | _"demo_r_d3dens"_        | The Eurostat database code of the statistical variable. See [here](https://ec.europa.eu/eurostat/data/database) to find them.                                                                                                                                 |
| **filters**             | Object | _{ lastTimePeriod : 1 }_ | The Eurostat dimension codes to filter/select the chosen statistical variable. See [here](https://ec.europa.eu/eurostat/data/database) or [here](https://ec.europa.eu/eurostat/web/query-builder) to find them. |
| **precision**           | int    | _2_                      | The precision of the statistical variable to retrieve (number of decimal places).                                                                                                                                                                             |

A map shows one value per region, so give a filter for every dimension except `geo`. If the response has several values per region, the map uses the latest time period, or the first category of any other dimension, and a console warning names each choice.

Give a statistic a `label` to name it in legends with several variables (bivariate, trivariate, mushroom); without one they use the Eurostat dataset title, or the statistic's name.

Values must be numbers on numeric maps (use a dot as the decimal separator). Other values show as unavailable and are reported through `onError`, as is a filter that matches no value. When ties, or fewer distinct values than classes, would leave classes that no value can fall into, the map draws fewer classes.

#### CSV

Specify statistical data to be retrieved from CSV data.

Example:

```javascript
map = eurostatmap.map('choropleth');
map.stat( {
	csvURL: "https://raw.githubusercontent.com/eurostat/eurostat-map/master/examples/urb_rur_typo.csv",
	geoCol: "NUTS_ID_2013",
	valueCol: "urban_rural"
});
```

| Parameter    | Type   | Default value | Description                             |
| ------------ | ------ | ------------- | --------------------------------------- |
| **csvURL**   | String | _undefined_   | The CSV file URL.                       |
| **geoCol**   | String | _"geo"_       | The column with the NUTS ids.           |
| **valueCol** | String | _"value"_     | The column with the statistical values. |

#### Custom JS

Specify statistical data region by region, from JavaScript code, or any kind of JSON data source.

Example:

```javascript
map = eurostatmap.map('choropleth');

//specify values region by region
map.statData().set("LU",500).set("DE",400).set("FR",100).set("IT",600)

//or in one time. Note that the 'status' can be specified but is not mandatory.
map.statData().setData({
	"FR": 10,
	"DE": {value:7,status:"e"},
	"UK": 12,
})
```

## Map types

There are many different types of thematic maps that you can create using eurostat-map. Here you will find documentation on how to build them.

### Choropleth map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/ch_ex.png)](https://eurostat.github.io/eurostat-map/examples/choropleth/population-density.html)
[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/pp_ex.png)](https://eurostat.github.io/eurostat-map/examples/dot-density/population-dot-density.html)
[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/dv_ex.png)](https://eurostat.github.io/eurostat-map/examples/choropleth/population-change.html)

A [choropleth map](https://en.wikipedia.org/wiki/Choropleth_map) shows areas **colored or patterned** in proportion to a statistical variable. These maps should be used to show _intensive_ statistical variables such as proportions, ratios, densities, rates of change, percentages, etc.

Here is [an example](https://eurostat.github.io/eurostat-map/examples/choropleth/population-density.html) with color value (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/choropleth/population-density.html)), [another](https://eurostat.github.io/eurostat-map/examples/choropleth/population-change.html) with a diverging color scheme (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/choropleth/population-change.html)), and [a last one](https://eurostat.github.io/eurostat-map/examples/dot-density/population-dot-density.html) with a texture pattern (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/dot-density/population-dot-density.html)).

Example:

```javascript
eurostatmap
    .map('choropleth')
    .title('Population in Europe')
    .stat({ eurostatDatasetCode: 'demo_r_d3dens', unitText: 'inhab./km²' })
    .classificationMethod('threshold')
    .thresholds([50, 75, 100, 150, 300, 850])
    .tooltipShowFlags(false)
    .legend({ noData: false, decimals: 0, x: 15, y: 160 })
    .build()
```

| Method                                    | Type        | Default value                 | Description                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------- | ----------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**numberOfClasses**([*value*])      | int         | _7_                           | The number of classes. When _classificationMethod == "threshold"_, this parameter is inferred from the number of breaks specified.                                                                                                                                                                                                                                                                   |
| _map_.**classificationMethod**([*value*]) | String      | _"quantile"_                  | The classification method. Possible values are _"ckmeans"\_\_"jenks"_,_"quantile"_, _"equinter"_ for equal intervals, and _"threshold"_ for user defined threshol (see threshold method).                                                                                                                                                                                                            |
| _map_.**colors**([*value*])               | Array or string | _null_                    | The colours to use for the classes, or the name of a Eurostat palette generated light to dark for the number of classes. Single hues: `'cornflower'`, `'cobalt'`, `'darkOrchid'`, `'fuchsia'`, `'berry'`, `'sunsetRed'`, `'sienna'`, `'darkGold'`, `'forestGreen'`, `'teal'`, `'plum'` (e.g. `map.colors('teal')`). Diverging schemes join two different single hues, e.g. `'plum-cobalt'` (plum for low values, cobalt for high, a light neutral between), centred on `pointOfDivergence()` (0 if unset); `'plum-cobalt'`, `'sienna-teal'` and others work well; put the blue hue second so that it marks the high values. `eurostatmap.singleHuePalette()`, `divergingPalette()` and `divergingInterpolator()` return the same colours for use outside a map. A named palette also sets `colorFunction()` for continuous schemes. If unspecified, default colorFun is used. |
| _map_.**thresholds**([*value*])           | Array       | _[0]_                         | If _classificationMethod = "threshold"_, the breaks of the classification.                                                                                                                                                                                                                                                                                                                           |
| _map_.**makeClassifNice**([*value*])      | _boolean_   | false                         | Make nice break values. Works only for _classificationMethod = "equinter"_.                                                                                                                                                                                                                                                                                                                          |
| _map_.**colorFunction**([*value*])        | Function    | _built-in blue palette blend_ | The color function `t => color` (t in [0,1]). Can be a [d3-scale-chromatic](https://github.com/d3/d3-scale-chromatic/) interpolator, or your own function.                                                                                                                                                                                                                                           |
| _map_.**classToFillStyle**([*value*])     | Function    | See description               | A function returning a fill style for each class number. The default values is the function returned by `eurostatmap.getColorFunction(colorFun())`.                                                                                                                                                                                                                                                  |
| _map_.**classFills**([*value*]) | | | The same as `classToFillStyle`. |
| _map_.**noDataFillStyle**([*value*])      | String      | _"lightgray"_                 | The fill style to be used for regions where no data is available.                                                                                                                                                                                                                                                                                                                                    |
| _map_.**noDataFill**([*value*]) | | | The same as `noDataFillStyle`. |
| _map_.**categoryFillStyle**([*value*])    | Object      | _undefined_                   | Fill style for extra categorical values mixed into this choropleth's classification, keyed by the raw data value (e.g. `{ '-': '#cccccc' }`). Matching regions get their own legend/tooltip entry instead of being classified numerically or treated as generic "no data". See [Multi-Layer Stack Guide](./multi-layer-guide.md) for why this exists instead of layering a categorical layer on top. |
| _map_.**categoryText**([*value*])         | Object      | _undefined_                   | Legend/tooltip text for each extra category, keyed by the same raw data value as `categoryFillStyle`. Ex.: `{ '-': 'No railway lines' }`                                                                                                                                                                                                                                                             |
| _map_.**categoryStat**([*value*])         | String      | _undefined_                   | Name of the statistic whose values pick the category of each region, instead of the map's main one. A region then keeps its number (its colour class, or its symbol) and also gets the colour and legend entry of its category, as on proportional symbol, pie, bar, waffle and coxcomb maps. Ex.: `.statData('flipped').setData({ ES11: 'pp' }).categoryStat('flipped').categoryFillStyle({ pp: '#9cc3e8' })` |
| _map_.**categoryOnSymbols**([*value*])    | Boolean     | _false_                       | Proportional symbol maps with `categoryFillStyle`: colour the symbols of the regions of a category (such as arrows), instead of the regions themselves. The legend entry and the hover remain. |
| _map_.**colorSchemeType**([*value*])      | String      | _"discrete"_                  | Discrete or continuous. A continuous legend shows "Low" and "High": `legend({ ticks: 5 })` writes values along it.                                                                                                                                                                                                                                                                                                                                                                               |
| _map_.**colorStretch**([*value*])          | String      | _null_                        | Named stretching of the colour distribution of a continuous scheme: `'linear'`, `'sqrt'` (square root), `'cbrt'` (cube root) or `'log'`. Applied to the distance from `pointOfDivergence()` (or from the lowest value), so it works with negative values; it sets `valueTransform` and `valueUntransform` for you. |
| _map_.**valueTransform**([*value*])       | Function    | _"(val)=>val"_                | Transform your data for distribution stretching when using continuous colour schemes.                                                                                                                                                                                                                                                                                                                |
| _map_.**valueUntransform**([*value*])     | Function    | _"(val)=>val"_                | Unransform your data when distribution stretching when using continuous colour schemes to show true values in .                                                                                                                                                                                                                                                                                      |
| _map_.**pointOfDivergence**([*value*])    | number/null | _null_                        | The point of divergence of a diverging colour scheme: the value that takes the neutral colour. Used by continuous schemes, and by classed maps with a diverging palette name such as `colors('plum-cobalt')`, where the classes below and above it step towards each hue. |
| _map_.**divergingBreak**([*value*])       | boolean     | _false_                       | Move the class boundary nearest to the point of divergence onto it, so values below and above it never share a class. The number of classes stays the same, so they no longer hold equal numbers of regions. Not applied to your own `thresholds`. |
| _map_.**skipNormalization**([*value*])    | boolean     | _false_                       | Skip normalization in continuous colour mode (useful when values are already normalized).                                                                                                                                                                                                                                                                                                            |

### Proportional symbol map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/pc_ex.png)](https://eurostat.github.io/eurostat-map/examples/proportional-symbols/prop-circles.html)
[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/ps_ex.png)](https://eurostat.github.io/eurostat-map/examples/proportional-symbols/prop-circles.html)

A proportional symbol map shows symbols (typically circles) **sized** in proportion to a statistical variable. These maps should be used to show statistical _extensive_ variables such as quantities, populations, numbers, etc. Here is [an example](https://eurostat.github.io/eurostat-map/examples/proportional-symbols/prop-circles.html) (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/proportional-symbols/prop-circles.html)).

Example:

```javascript
eurostatmap
    .map('proportionalSymbol')
    .nutsLevel(1)
    .stat({
        eurostatDatasetCode: 'demo_r_pjangrp3',
        filters: { age: 'TOTAL', sex: 'T', unit: 'NR', time: 2016 },
        unitText: 'inhabitants',
    })
    .psSettings({ maxSize: 25, stroke: '#fff', strokeWidth: 0.2, sizeScale: 'linear' })
    .psSettings({ fill: 'red' })
    .build()
```

Along with data-driven sizing, it is possible to colour symbols according to another variable. The preferred approach is to define named datasets and connect them through `encoding(...)`:

```javascript
    .stat('gdpPerInhabitant', { eurostatDatasetCode: 'nama_10r_3gdp', unitText: 'EUR/inhabitant', filters: { unit: 'EUR_HAB', time: '2018' } })
    .stat('totalGdp', { eurostatDatasetCode: 'nama_10r_3gdp', unitText: 'Million EUR', filters: { unit: 'MIO_EUR', time: '2018' } })
    .encoding('color', { stat: 'gdpPerInhabitant' })
    .encoding('size', { stat: 'totalGdp' })
```

Legacy channel-named datasets are still supported for backward compatibility:

```javascript
    //GDP per inhabitant (colour of symbol)
    .stat("color", { eurostatDatasetCode: "nama_10r_3gdp", unitText: "EUR/inhabitant", filters: { unit: "EUR_HAB", time: "2018" } })
    // Total GDP (size of symbol)
    .stat("size", { eurostatDatasetCode: "nama_10r_3gdp", unitText: "Million EUR", filters: { unit: "MIO_EUR", time: "2018" } })
```

or with custom data:

```javascript
map.statData('size').setData({ ES: 5, FR: 2, DE: 3 })
map.statData('color').setData({ ES: 2, FR: 7, DE: 5 })
```

#### Percentage rings

On proportional circles, bind a second dataset to the `ring` encoding to draw a clockwise arc around each circle. The circle size still represents the `size` dataset. Ring values are percentages in the range 0–100. Zero shows only the track, 100 fills the ring, and missing or out-of-range values leave the circle without a ring.

```javascript
const map = eurostatmap.map('proportionalSymbol')
map.statData('population').setData({ ES: 48_620_000, FR: 68_467_000 })
map.statData('share65Plus').setData({ ES: 20.4, FR: 21.5 })
map.nutsLevel(0)
    .encoding('size', { stat: 'population' })
    .encoding('ring', { stat: 'share65Plus' })
    .psSettings({ ringWidth: 4, ringColor: '#d95f02', ringTrackColor: '#00000026' })
    .build()
```

`ringWidth` is uniform across symbols and defaults to 3 SVG pixels. Set it to 0 to hide the ring. Set `ringTrackColor` to `'none'` to hide the track. The default tooltip includes the percentage.

The size legend shows a half-filled ring on the largest circle. Set `sizeLegend.ringLabel` to describe the share, for example `map.legend({ sizeLegend: { ringLabel: 'Share of the population aged 65 and over' } })`.

#### Negative values

Proportional symbols suit totals. When a total can be negative (net migration, a trade balance), the size shows the amount whatever its sign, on one scale, and the size legend adds a key for the two signs. Zero has no symbol. Data without negative values is drawn as usual.

| Your settings                      | Positive values                | Negative values                  |
| ---------------------------------- | ------------------------------ | -------------------------------- |
| No symbol colour                   | Blue (`#2c7bb6`)               | Red (`#d7191c`)                  |
| `psSettings({ fill })`             | Solid, in that colour          | Outline, in that colour          |
| `positiveFill` and `negativeFill`   | Your positive colour           | Your negative colour             |
| Colour shows a second variable     | Solid, in the class colour     | Outline, in the class colour     |

```javascript
map.psSettings({ positiveFill: '#1b7837', negativeFill: '#762a83' })
    .legend({ sizeLegend: { positiveText: 'More arrivals', negativeText: 'More departures' } })
```

To take a choice back on a built map, pass `null`: `psSettings({ fill: null, positiveFill: null, negativeFill: null })` returns to the default colours.

It is also possible to prevent overlapping via the 'dorling' method:

```javascript
   .dorling(true)
```

and customise it with:

```javascript
    .dorlingSettings({
        strength: { x: 1, y: 1 }, // forces applied during dorling simulation
        iterations: 1, // iterations of d3-force forceCollide
        worker: true, // run non-animated dorling cartograms in a web worker (embedded, started from a Blob URL) so they don't block the page; falls back to the main thread if workers can't run
        onProgress: undefined, // track dorling progress when using web workers
        progressText: undefined, // (percent) => text of the progress indicator, e.g. to translate it
    })
```

Proportional symbol style options can be configured in one call:

```javascript
    .psSettings({
        stroke: '#fff',
        strokeWidth: 0.5,
        sizeScale: 'linear',
        minSize: 10,
        maxSize: 60,
        codeLabels: true,
    })
```

Please be aware that by using this method you will essentially be turning the map into a Cartogram. If deformation is high, please consider hiding the background elements/basemap.

| Method                                      | Type             | Default value                                                      | Description                                                                                                                                                                                                                |
| ------------------------------------------- | ---------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**psSettings**([*value*])             | object           | Varies by setting | Grouped proportional-symbol settings, including `ringWidth`, `ringColor`, and `ringTrackColor` for percentage rings, and `positiveFill` and `negativeFill` for [negative values](#negative-values). `hoverRing: true` circles the symbol under the pointer. `nested` draws [nested circles](#nested-circles) for two or three statistics. |
| _map_.**psShape**([*value*])                | string           | _circle_                                                           | The shape of the symbol. Accepted values: circle, spike, bar, square, star, cross, diamond, triangle, wye, arrow or custom                                                                                                        |
| _map_.**psCustomShape**([*value*])          | Object           | null                                                               | A custom symbol to be used with d3.symbol when psShape is set to "custom". See http://using-d3js.com/05_10_symbols.html#h_66iIQ5sJIT                                                                                       |
| _map_.**psCustomSVG**([*value*])            | Template Literal | null                                                               | Use this method for defining a custom SVG, which will be used as the proportional symbol. E.g. map.psSettings({ customSVG: `<svg width="100" height="100"><rect width="100" height="100" /></svg>` }).                     |
| _map_.**psOffset**([*value*])               | Object           | {x:0,y:0}                                                          | Defines the offsets to apply to the symbols on the map. Only applicable to symbols where custom svgs are specified ( through psCustomSVG)                                                                                  |
| _map_.**psMaxSize**([*value*])              | number           | _30_                                                               | Deprecated alias of `psSettings({ maxSize })`. The maximum size of the symbol. For shapes and vertical bars, this value is in pixels, but for psCustomSVG() it represents the scale factor of the transform applied to it. |
| _map_.**psMinSize**([*value*])              | number           | _5_                                                                | Deprecated alias of `psSettings({ minSize })`. The minimum size / scale of the symbol.                                                                                                                                     |
| _map_.**psMaxValue**([*value*])             | number           | _dataset's maximum value_                                          | Manually set the maximum value of the data, for example to ensure different maps use the same size scale.                                                                                                                  |
| _map_.**psMinValue**([*value*])             | number           | _dataset's minimum value_                                          | Manually set the minimum value of the data, for example to ensure different maps use the same size scale.                                                                                                                  |
| _map_.**psBarWidth**([*value*])             | number           | _10_                                                               | Width in pixels of the vertical bars. Only to be used with a psShape of type "bar"                                                                                                                                         |
| _map_.**psFill**([*value*])                 | String           | _"#009569"_                                                        | The fill color or pattern of the symbol, for when a colour scheme is not defined.                                                                                                                                          |
| _map_.**psFillOpacity**([*value*])          | number           | _1_                                                                | The opacity of the symbol, from 0 to 1.                                                                                                                                                                                    |
| _map_.**psStrokeOpacity**([*value*])        | number           | _1_                                                                | The opacity of the symbol stroke, from 0 to 1.                                                                                                                                                                             |
| _map_.**psStroke**([*value*])               | String           | _"#fff"_                                                           | Deprecated alias of `psSettings({ stroke })`. The stroke color of the symbol.                                                                                                                                              |
| _map_.**psStrokeWidth**([*value*])          | number           | _0.2_                                                              | Deprecated alias of `psSettings({ strokeWidth })`. The width of the stroke.                                                                                                                                                |
| _map_.**psClasses**([*value*])              | number           | _5_                                                                | The number of classes to use when applying data-driven colour for the symbols. Similar to numberOfClasses() for choropleth maps.                                                                                           |
| _map_.**psColorFun**([*value*])             | function         | _d3.interpolateOrRd_                                               | The color function, as defined in [d3-scale-chromatic](https://github.com/d3/d3-scale-chromatic/)                                                                                                                          |
| _map_.**psSizeScale**([*value*])            | string           | 'sqrt' or 'linear'                                                 | Deprecated alias of `psSettings({ sizeScale })`. The D3 scale function used to define symbol sizes.                                                                                                                        |
| _map_.**psClassificationMethod**([*value*]) | String           | _"quantile"_                                                       | The classification method. Possible values are _"quantile"_, _"equinter"_ for equal intervals, and _"threshold"_ for user defined threshold (see threshold method).                                                        |
| _map_.**psThresholds**([*value*])           | Array            | _[0]_                                                              | If _psClassificationMethod = "threshold"_, the breaks of the classification.                                                                                                                                               |
| _map_.**psColors**([*value*])               | Array            | null                                                               | The colours to be using data-driven colour. The number of colours specified in the array should match the number of classes (specified using psClasses())                                                                  |
| _map_.**psSpikeWidth**([*value*])           | number           | _7_                                                                | Width of spike symbols when `psShape("spike")` is used.                                                                                                                                                                    |
| _map_.**psArrowSettings**([*value*])        | object           | _up and down_                                                      | With `psShape('arrow')`: `positiveAngle` (0) and `negativeAngle` (180), in degrees clockwise from pointing up, and `width` (3), `headWidth` (9), `headLength` (7). Arrow length shows the amount, colour and direction the sign (see [negative values](#negative-values)). For a swing between two sides, use e.g. 45 and -45. The proportions of the arrows only: a second dataset sets their width with `encoding('width', { stat, min, max, scale })` (drawn from `min` 0.5 to `max` 12 px, `scale` `'sqrt'` or `'linear'`; `headRatio` (1.6) and `headElongation` (0.8) shape the heads, and are options of that `width` encoding (`psArrowSettings` still takes them); the legend then has a key of widths: `sizeLegend` `widthTitle`, `widthValues`, `widthLabelFormatter`), and a third turns them with `encoding('rotation', { stat, max, sweep })` (a swingometer: straight down at zero, to the right above it and to the left below, by `sweep` 75 degrees at `max`, default the largest magnitude; colours follow its sign, and the legend has a dial: `sizeLegend` `angleTitle`, `angleLabelFormatter`). With `psSettings({ sizeScale: 'sqrt' })` lengths grow with the square root of the values. |
| _map_.**psCodeLabels**([*value*])           | boolean          | _false_                                                            | Deprecated alias of `psSettings({ codeLabels })`. Show region codes inside proportional symbols.                                                                                                                           |
| _map_.**psBrightenFactor**([*value*])       | number           | _0.9_                                                              | Brightening factor used for region background color beneath symbols.                                                                                                                                                       |
| _map_.**noDataFillStyle**([*value*])        | String           | _"lightgray"_                                                      | The fill style to be used for regions where no data is available.                                                                                                                                                          |

### Proportional pie chart map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/pie_ex.png)](https://eurostat.github.io/eurostat-map/examples/pie-charts/prop-piecharts.html)

A proportional pie chart map shows pie charts **sized** in proportion to a statistical variable. The slices of the pie chart are made up of the different categories of that statistical variable. Here is [an example](https://eurostat.github.io/eurostat-map/examples/pie-charts/prop-piecharts.html) (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/pie-charts/prop-piecharts.html)).

Example:

```javascript
// Population composition by age
eurostatmap
    .map('pie')
    .nutsLevel(3)
    .nutsYear(2016)
    .stat('composition', {
        eurostatDatasetCode: 'demo_r_pjanaggr3',
        filters: { sex: 'T', unit: 'NR', time: '2019' },
        unitText: 'people',
        categoryParameter: 'age',
        categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'],
        categoryLabels: ['< 15', '15 to 64', '> 65'],
        categoryColors: ['#33a02c', '#cab2d6', '#ff7f00'],
    })
    .encoding('composition', { stat: 'composition' })
    .legend({ x: 550, y: 200, sizeLegend: { title: 'Total Population' }, colorLegend: { title: 'Population by Age' } })
    .build()
```

The parts can also be several datasets, one for each part, with their colours and legend texts in the encoding:

```javascript
    .stat('young', { customData: young })
    .stat('adult', { customData: adult })
    .stat('old', { customData: old })
    .encoding('composition', { stats: ['young', 'adult', 'old'], fill: ['#33a02c', '#cab2d6', '#ff7f00'], labels: ['< 15', '15 to 64', '65 +'] })
```

Equivalent helper API:

```javascript
//population composition by age
eurostatmap
    .map('pie')
    .nutsLevel(3)
    .nutsYear(2016)
    .statPie({
        eurostatDatasetCode: 'demo_r_pjanaggr3',
        filters: { sex: 'T', unit: 'NR', time: '2019' },
        unitText: 'people',
        categoryParameter: 'age',
        categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'],
        categoryLabels: ['< 15', '15 to 64', '> 65'],
        categoryColors: ['#33a02c', '#cab2d6', '#ff7f00'],
        preprocess: (regionId, value) => (regionId.endsWith('ZZ') ? null : value), // optional: filter/edit by region id and value
        transform: (v) => v / 1000, // optional: transform values after load
    })
    .legend({ x: 550, y: 200, sizeLegend: { title: 'Total Population' }, colorLegend: { title: 'Population by Age' } })
```

If the sum of the chosen categories does not represent the complete total, set `totalCode` in the same config object. For example, for causes of death, selected categories such as "Respiratory", "Cancer", and "Circulatory" do not cover all causes. In this case, set `totalCode: 'A-R_V-Y'`. The remaining share is then shown as "other" (configurable via `compositionSettings({ otherText, otherColor })`).

The same `preprocess` and `transform` options available in `map.stat({...})` are also available in composition helpers (`statPie`, `statWaffle`, `statBar`, `statStripe`) and are applied to each generated category dataset (and total dataset when `totalCode` is used). `preprocess` runs first and receives `(regionId, value)`.

All composition helpers also accept a `customData` option as an alternative to `eurostatDatasetCode`:

```javascript
// Works the same for statBar, statWaffle and statStripe
.statPie({
    customData: {
        DE: { cat1: 45, cat2: 30, cat3: 25 },
        FR: { cat1: 60, cat2: 20, cat3: 20 },
        // etc.
    },
    categoryCodes: ['cat1', 'cat2', 'cat3'],
    categoryLabels: ['Category A', 'Category B', 'Category C'],
    categoryColors: ['#e41a1c', '#377eb8', '#4daf4a'],
    unitText: 'units',
})
```

Legacy positional helper signatures remain supported for backward compatibility.

To supply custom data directly without fetching from the Eurostat API, use the `customData` option in `statPie`:

```javascript
eurostatmap
    .map('pie')
    .nutsLevel(0)
    .statPie({
        customData: {
            DE: { cereals: 45, oilseeds: 20, roots: 12, other: 23 },
            FR: { cereals: 60, oilseeds: 15, roots: 8, other: 17 },
            ES: { cereals: 38, oilseeds: 22, roots: 18, other: 22 },
            // etc.
        },
        categoryCodes: ['cereals', 'oilseeds', 'roots', 'other'],
        categoryLabels: ['Cereals', 'Oilseeds', 'Root crops', 'Other'],
        categoryColors: ['#e6c619', '#8DB600', '#a05d2b', '#aaaaaa'],
        unitText: '1 000 tonnes',
    })
    .build()
```

When `customData` is supplied, `eurostatDatasetCode` and `categoryParameter` are not required. An optional `totalCode` key inside each region object can be provided for the "other" wedge calculation; if omitted the total is auto-computed from the sum of `categoryCodes`.

| Method                                    | Type    | Default value | Description                                                                                                                                                                                                                                  |
| ----------------------------------------- | ------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**compositionSettings**([*value*])  | object  | _auto_        | Composition-level settings for chart symbols: `type`, `radarValueMode` (`share` or `absolute`), `minSize`, `maxSize`, `strokeFill`, `strokeWidth`, `hoverOutline` (default `true`; turn it off to keep hovering quick on maps with thousands of symbols), `hoverRing` (default `false`; circle the symbol under the pointer, which stays quick with thousands of symbols), `stripedCircleMinRadius` (default `0`; striped circles smaller than this radius are one disc in the colour of the largest share, much quicker with thousands of them), `stripesOrientation`, `offsetAngle`, `agePyramidHeightFactor`, `otherColor`, `otherText`. `type` is one of `pie` (default), `ring`, `flag`, `segment`, `radar`, `agepyramid`, `halftone` or `stripedCircle` (see below). |
| _map_.**pieSettings**([*value*])          | object  | _auto_        | Pie-specific settings. Currently supports `innerRadius` to render donut charts.                                                                                                                                                              |
| _map_.**catColors**([*value*])            | object  | _auto_        | The colors of the slices, indexed by category code. If not specified, different colors are proposed.                                                                                                                                         |
| _map_.**catLabels**([*value*])            | object  | _auto_        | The colors of the slices, indexed by category code.                                                                                                                                                                                          |
| _map_.**showOnlyWhenComplete**([*value*]) | boolean | _false_       | Draw a region only when data is available for all categories. If one is missing, the region is considered as with 'no data'. If not, the value of missing data is set to 0.                                                                  |
| _map_.**noDataFillStyle**([*value*])      | string  | _"darkgray"_  | The fill style to be used for regions where no data is available.                                                                                                                                                                            |

#### Striped circles

`compositionSettings({ type: 'stripedCircle' })` draws each region as a circle (area scaled between `minSize` and `maxSize` by the region total) cut into parallel stripes, one per category. Everything else (statistics, `compositionTotalCode`, legend, tooltip, `dorling`) works as for pie charts.

- `order`: category codes from left to right.
- `stripesOrientation`: rotation of the stripes in degrees. `0` (default) gives vertical stripes.
- `stripedCircleProportion`: `'area'` (default) makes each stripe's area proportional to its share; `'width'` makes its width proportional, which is easier to compare by eye but under-represents the outer stripes.

```javascript
eurostatmap
    .map('pie')
    .statPie({ customData, categoryCodes: ['A', 'B', 'C'], categoryColors: ['#e30613', '#1d84ce', '#63be21'] })
    .compositionSettings({ type: 'stripedCircle', order: ['A', 'B', 'C'], minSize: 3, maxSize: 25 })
    .build()
```

The stripe geometry comes from [StripedCircle](https://github.com/jgaffuri/StripedCircle) by Julien Gaffuri.

Symbol maps (pie, proportional symbols, bar...) also work with [custom geometries](#custom-geometries): each symbol is placed on the largest part of its statistical region.

In addition to [the default legend parameters](#map-legend), proportional pie chart maps have the [these specific legend parameters](#pie-chart-legends):

### Categorical map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/ct_ex.png)](https://eurostat.github.io/eurostat-map/examples/categorical/categorical.html)

A categorical map shows areas according to categories (or discrete values). Here is [an example](https://eurostat.github.io/eurostat-map/examples/categorical/categorical.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/categorical/categorical.html)).

Example:

```javascript
eurostatmap
    .map('categorical')
    .nutsYear(2013)
    .nutsLevel(3)
    .stat({
        csvURL: 'https://raw.githubusercontent.com/eurostat/eurostat-map/dev/examples/urb_rur_typo.csv',
        geoCol: 'NUTS_ID_2013',
        valueCol: 'urban_rural',
    })
    .classToFillStyle({ urb: '#fdb462', int: '#ffffb3', rur: '#ccebc5' })
    .classToText({ urb: 'Urban', int: 'Intermediate', rur: 'Rural' })
    .legend({ x: 10, y: 170, order: ['urb', 'int', 'rur'] })
    .build()
```

| Method                                | Type   | Default value | Description                                                                                               |
| ------------------------------------- | ------ | ------------- | --------------------------------------------------------------------------------------------------------- |
| _map_.**classToFillStyle**([*value*]) | Object | _auto_        | An object giving the fill style depending on the class code. If not specify, use default colors.          |
| _map_.**classToText**([*value*])      | Object | _auto_        | An object giving the legend label text depending on the class code. If not specified, use the class code. |
| _map_.**noDataFillStyle**([*value*])  | String | _"lightgray"_ | The fill style to be used for regions where no data is available.                                         |

#### Category shading

A category `fill` can be shaded by a second, numeric dataset: each category keeps its colour, light for low values and dark for high ones. A typical use is the winner of an election, shaded by its share of the vote. The legend becomes one row of shades per category.

```javascript
const map = eurostatmap
    .map('categorical')
    .stat('winner', { customData: winners }) // { regionId: 'a' | 'b' }
    .stat('share', { customData: winnerShares }) // { regionId: percentage }
    .encoding('fill', {
        stat: 'winner',
        categories: { a: { fill: '#e30613', label: 'Party A' }, b: { fill: '#1d84ce', label: 'Party B' } },
        shade: { stat: 'share', thresholds: [30, 40, 50, 60], title: 'Share of vote (%)' },
    })
    .build()
```

On a [proportional symbol map](#proportional-symbol-map) the same `fill` encoding colours the symbols, and `size` gives their area:

```javascript
const map = eurostatmap
    .map('proportionalSymbol')
    .stat('votes', { customData: votes })
    .stat('winner', { customData: winners })
    .stat('share', { customData: winnerShares })
    .encoding('size', { stat: 'votes' })
    .encoding('fill', {
        stat: 'winner',
        categories: { a: { fill: '#e30613', label: 'Party A' }, b: { fill: '#1d84ce', label: 'Party B' } },
        shade: { stat: 'share', thresholds: [30, 40, 50, 60], title: 'Share of vote (%)' },
    })
    .build()
```

The `shade` options:

| Option            | Type     | Default | Description                                                                                          |
| ----------------- | -------- | ------- | ---------------------------------------------------------------------------------------------------- |
| **stat**          | string   |         | The numeric dataset which shades the colours.                                                        |
| **thresholds**    | number[] |         | Ascending class boundaries of the `shade` statistic: n thresholds give n + 1 shades.                 |
| **title**         | string   |         | What the shades measure, written above the legend swatches.                                          |
| **shades**        | Function | _auto_  | `(color, count) => colors`: your own shades of a category colour, from light to dark.                |
| **labelFormatter** | Function | _none_  | Formats the thresholds in the legend.                                                                |
| **swatchWidth**, **swatchHeight** | number | _22, 16_ | Size of the legend swatches.                                                      |
| **order**         | string[] | _all_   | Proportional symbol maps: categories shown in the legend, in order (on categorical maps, `legend({ order })`). |

A region or symbol with a category but no `shade` value takes the no data style.

In addition to [the default legend parameters](#map-legend), categorical maps have [these specific legend parameters](#categorical-legends):

### Bivariate choropleth map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/chbi_ex.png)](https://eurostat.github.io/eurostat-map/examples/bivariate/pop-unemploy-bivariate.html)

A bivariate choropleth map is a choropleth map showing the combination of two statistical variables. It shows how the correlation between these variables varies across space. Here is [an example](https://eurostat.github.io/eurostat-map/examples/bivariate/pop-unemploy-bivariate.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/bivariate/pop-unemploy-bivariate.html)).

Example:

```javascript
eurostatmap
    .map('bivariateChoropleth')
    .nutsLevel(2)
    .nutsYear(2016)
    .stat('populationDensity', { eurostatDatasetCode: 'demo_r_d3dens', unitText: 'inh./km²' })
    .stat('unemploymentRate', {
        eurostatDatasetCode: 'lfst_r_lfu3rt',
        filters: { age: 'Y20-64', sex: 'T', unit: 'PC', time: 2017 },
        unitText: '%',
    })
    .encoding('fill', { stats: ['populationDensity', 'unemploymentRate'] })
    .numberOfClasses(4)
    .build()
```

| Method                                | Type     | Default value | Description                                                                                                                                            |
| ------------------------------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _map_.**numberOfClasses**([*value*])  | int      | _3_           | The number of classes for the classification. The same value is used for both variables.                                                               |
| _map_.**startColor**([*value*])       | color    | _undefined_   | The color for lowest values of both variables. Set all four corner colors together to use a custom palette instead of the default oranges/blues blend. |
| _map_.**color1**([*value*])           | color    | _undefined_   | The color for the highest values of variable 1, and lowest of variable 2.                                                                              |
| _map_.**color2**([*value*])           | color    | _undefined_   | The color for the highest values of variable 2, and lowest of variable 1.                                                                              |
| _map_.**endColor**([*value*])         | color    | _undefined_   | The color for highest values of both variables.                                                                                                        |
| _map_.**classifier1**([*value*])      | Function | _auto_        | A function which returns a class number from a stat value. This allows you to set the class thresholds manually.                                       |
| _map_.**classifier2**([*value*])      | Function | _auto_        | A function which returns a class number from a stat value. This allows you to set the class thresholds manually.                                       |
| _map_.**breaks1**([*value*])          | Array    | _undefined_   | Manual class breaks for variable 1 (used instead of quantiles).                                                                                        |
| _map_.**breaks2**([*value*])          | Array    | _undefined_   | Manual class breaks for variable 2 (used instead of quantiles).                                                                                        |
| _map_.**classToFillStyle**([*value*]) | Function | _auto_        | A function returning the colors for each pair of classes i,j.                                                                                          |
| _map_.**noDataFillStyle**([*value*])  | color    | _"lightgray"_ | The fill style to be used for regions where no data is available.                                                                                      |

By default, bivariate maps read datasets `v1` and `v2`. Bind your own with the `fill` encoding, which takes the two datasets that together set the colour (`encoding('x', ...)` and `encoding('y', ...)` still work, with a console hint):

```javascript
.encoding('fill', { stats: ['myFirstDataset', 'mySecondDataset'] })
```

### Venn choropleth

Venn classification fills each region by the combination of variables that meet their thresholds. A region that meets two or three thresholds takes the multiplied colour of those variables. A region below all thresholds takes the neutral fill. When a value is unavailable, the region uses the layer's no-data treatment.

```javascript
const map = eurostatmap.map()
    .stat('young', youngPopulationStat)
    .stat('middle', middlePopulationStat)
    .stat('older', olderPopulationStat)

map.addLayer('trivariateChoropleth')
    .encoding('fill', { stats: ['young', 'middle', 'older'] })
    .vennSettings({})
    .legend({ title: 'Population shares', labels: ['15–29', '45–64', '65+'] })

map.build()
```

Venn mode uses independent thresholds. The default ternary mode uses the three values as parts of a composition. Set `vennSettings(false)` to switch back to ternary mode.

To show *how much* of each thing a region has, and not only whether it has it, use [nested circles](#nested-circles) instead.

### Nested circles

Proportional circles can show two or three quantities at once: several datasets on the `size` encoding (`encoding('size', { stats: [...] })`, with their colours in `encoding('color', { values, labels, blendMode, opacity })`; the older `psSettings({ nested })` does the same) draw one circle per statistic at each region, all on the same area scale, centred on the same point and blended by multiplication, so that the overlaps have the colours of a Venn diagram. A region with fruit trees and vineyards but no olives shows the mix of the two colours; a region with all three has the dark centre. The size legend is the usual grey circles, and the colour legend a Venn diagram: hover a circle or an overlap to show only the regions which have exactly those statistics, hover a label to show the regions which have that one.

```javascript
const map = eurostatmap
    .map('proportionalSymbol')
    .nutsLevel(2)
    .stat('fruit', { label: 'Fruit trees', eurostatDatasetCode: 'ef_lus_allcrops', filters: { crops: 'F0000', unit: 'HA', uaarea: 'TOTAL', so_eur: 'TOTAL', statinfo: 'TOTAL', time: 2020 }, unitText: 'ha' })
    .stat('olives', { label: 'Olive groves', eurostatDatasetCode: 'ef_lus_allcrops', filters: { crops: 'O1000', unit: 'HA', uaarea: 'TOTAL', so_eur: 'TOTAL', statinfo: 'TOTAL', time: 2020 }, unitText: 'ha' })
    .stat('vines', { label: 'Vineyards', eurostatDatasetCode: 'ef_lus_allcrops', filters: { crops: 'W1000', unit: 'HA', uaarea: 'TOTAL', so_eur: 'TOTAL', statinfo: 'TOTAL', time: 2020 }, unitText: 'ha' })
    .encoding('size', { stats: ['fruit', 'olives', 'vines'] })
    .encoding('color', { values: ['#00ffff', '#f5d200', '#ff1493'] })
    .psSettings({ maxSize: 28 })
    .legend({ position: 'top right', sizeLegend: { title: 'Area (hectares)', values: [1000000, 100000, 10000] }, colorLegend: { title: 'Crop' } })
    .build()
```

| `nested` property | Default | Description |
| --- | --- | --- |
| **stats** | | Two or three statistic names, one circle each. Required. |
| **colors** | `['#00ffff', '#f5d200', '#ff1493']` | One colour per statistic. Light, saturated primaries multiply to distinct overlaps. |
| **labels** | label of each statistic | Names in the legend and the tooltip. |
| **blendMode** | `'multiply'` | CSS `mix-blend-mode` of the circles. |
| **opacity** | 0.85 | Opacity of the circles. |

The size scale is shared by all statistics, from the largest value of any region, so areas compare across crops. Regions where every statistic is missing or zero have no symbol. The Venn diagram's size is `colorLegend.vennRadius` (26 pixels). `psSettings({ nested: false })` goes back to one symbol per region. See `examples/proportional-symbols/nested-circles.html`.

| Setting | Default | Description |
| --- | --- | --- |
| **colors** | `['#00c7dd', '#f4cf18', '#e94398']` | Base colours in the order of the encoding. |
| **thresholds** | Regional medians | Three thresholds in encoding order. Equality counts as meeting a threshold. |
| **belowColor** | `'#eeeeee'` | Fill for regions below all three thresholds. |

### Trivariate choropleth map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/chtri_ex.png)](https://eurostat.github.io/eurostat-map/examples/trivariate/trivariate.html)

A trivariate choropleth map is a choropleth map showing the combination of three statistical variables. It shows how the correlation between these variables varies across space. Here is [an example](https://eurostat.github.io/eurostat-map/examples/trivariate/trivariate.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/trivariate/trivariate.html)).

Example:

```javascript
const map = eurostatmap
    .map('trivariateChoropleth')
    .title('Age Structure')
    .subtitle('Population distribution by age groups, 2023')
    .nutsLevel(3)
    .stat('v1', {
        label: 'Population 15–29',
        eurostatDatasetCode: 'demo_r_pjanind3',
        filters: { indic_de: 'PC_Y15_29', time: 2023, unit: 'PC' },
        unitText: '%',
    })
    .stat('v2', {
        label: 'Population 45–64',
        eurostatDatasetCode: 'demo_r_pjanind3',
        filters: { indic_de: 'PC_Y45_64', time: 2023, unit: 'PC' },
        unitText: '%',
    })
    .stat('v3', {
        label: 'Population 75+',
        eurostatDatasetCode: 'demo_r_pjanind3',
        filters: { indic_de: 'PC_Y65_MAX', time: 2023, unit: 'PC' },
        unitText: '%',
    })
    .ternarySettings({
        hue: 160,
        chroma: 130,
        lightness: 40,
        contrast: 0,
        spread: 1.5,
        breaks: 5,
        meanCentering: true,
    })
    .legend({
        title: 'Age Structure',
        subtitle: `
            <tspan x="8" dy="0">Areas with more <tspan fill="#007b00" class='subtitle-color'>green</tspan> have a higher %</tspan>
            <tspan x="8" dy="1.2em"> of 15–29 year olds. Areas with more <tspan fill="#df0000" class='subtitle-color'>red</tspan> have </tspan>
            <tspan x="8" dy="1.2em">a higher % of 75+ year olds and areas with 
            <tspan x="8" dy="1.2em">more <tspan fill="#0067ff" class='subtitle-color'>blue</tspan> have a higher</tspan> % of 45–64 year olds.</tspan>
            <tspan x="8" dy="1.2em">Hover your mouse over the legend to explore it.</tspan>
        `,
        x: 500,
        y: 3,
        boxOpacity: 0.99,
        width: 250,
        height: 280,
        labels: ['← 15–29 ', '← 45–64', '75+ →'],
        labelPosition: 'edge',
        padding: { top: 45, right: 30, bottom: 10, left: 30 },
        showLines: true,
        showCenter: true,
        centerLabel: 'Average',
        showData: true,
        colorTarget: 'triangles', // 'points' | 'triangles'
        centerAnnotationOffsets: { labelX: -70, labelY: 20, curveX: -20, curveY: 0 },
    })
    .build()
```

`ternarySettings(...)` supports two colour modes:

- Continuous/discrete `tricolore` mode (default), using `hue`, `chroma`, `lightness`, `contrast`, `spread` and `breaks`.
- `tricoloreSextant` mode, enabled with `sextant: true`, which classifies each region into one of six sextants around the ternary centre.

Example using sextant mode:

```javascript
eurostatmap
    .map('trivariateChoropleth')
    .stat('bachelor', { label: 'Bachelor', unitText: '%' })
    .stat('master', { label: 'Master', unitText: '%' })
    .stat('phd', { label: 'PhD', unitText: '%' })
    .encoding('fill', { stats: ['bachelor', 'master', 'phd'] })
    .ternarySettings({
        sextant: true,
        meanCentering: true,
        sextantColors: ['#FFFF00', '#B3DCC3', '#01A0C6', '#B8B3D8', '#F11D8C', '#FFB3B3'],
    })
    .build()
```

When `sextant: true` is enabled, `hue`, `chroma`, `lightness`, `contrast`, `spread` and `breaks` are ignored for polygon colouring, but the legend still uses the current ternary centre.

| Method                               | Type     | Default value                  | Description                                          |
| ------------------------------------ | -------- | ------------------------------ | ---------------------------------------------------- |
| _map_.**ternaryCodes**([*value*])    | string[] | _['v1', 'v2', 'v3']_           | Dataset keys used for ternary composition.           |
| _map_.**noDataFillStyle**([*value*]) | string   | _"#ccc"_                       | Fill style for regions with missing trivariate data. |
| _map_.**ternarySettings**([*value*]) | object   | _see defaults in example/code_ | Ternary colour settings object.                      |

`ternarySettings` keys: `sextant`, `sextantColors`, `hue`, `chroma`, `lightness`, `contrast`, `spread`, `breaks`, `meanCentering`, `colors`, `neutralColor`.

Set `colors` to give each corner of the triangle a colour of your own (in the order of `ternaryCodes`), for example the colours of three political parties. A composition dominated by one variable takes exactly its colour, mixtures blend the colours, and compositions close to the centre fade to `neutralColor` (default `#dddddd`). `hue`, `chroma`, `lightness` and `contrast` are then ignored.

```javascript
.ternarySettings({ colors: ['#e30613', '#63be21', '#1d84ce'], breaks: 5 })
```

By default, trivariate maps read datasets from `ternaryCodes` (`['v1','v2','v3']`). You can also bind them through:

```javascript
.encoding('fill', { stats: ['datasetA', 'datasetB', 'datasetC'] })
```

### Value-by-alpha map

A choropleth with a second variable as opacity: colour shows the value of a region, and the opacity how much it should count, usually its population or population density, so that large and nearly empty regions do not dominate the map.

[<img src="../examples/img/previews/value-by-alpha/unemployment.png" width="350" alt="Value-by-alpha map" />](https://eurostat.github.io/eurostat-map/examples/view.html?example=value-by-alpha/unemployment.html)

```javascript
eurostatmap
    .map('valueByAlpha')
    .stat('unemployment', { eurostatDatasetCode: 'lfst_r_lfu3rt', filters: { age: 'Y20-64', sex: 'T', unit: 'PC', isced11: 'TOTAL' }, unitText: '% unemployed' })
    .stat('density', { eurostatDatasetCode: 'demo_r_d3dens', unitText: 'inhabitants per km²' })
    .encoding('fill', { stat: 'unemployment' })
    .encoding('opacity', { stat: 'density' })
    .opacityScale((density) => 0.15 + 0.85 * Math.sqrt(Math.min(density, 300) / 300))
    .legend({ title: '% unemployed', alphaLegend: { title: 'People per km²', values: [0, 300], labels: ['0', '300+'] } })
    .build()
```

It has the options of the [choropleth map](#choropleth-map), and:

| Method | Description |
| ------ | ----------- |
| _map_.**opacityScale**(_fn_) | A function from a value of the opacity dataset to an opacity between 0 and 1. By default linear from 0.1 for the lowest value to 1 for the highest, which outliers can flatten: cap or root them in your own function. |

The legend of the opacity is set with [`alphaLegend`](#choropleth-legends). Regions with no value in the opacity dataset are shown as having no data.

### Stripe composition map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/comp1.png)](https://eurostat.github.io/eurostat-map/examples/stripe/livestock_composition.html)
[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/comp2.png)](https://eurostat.github.io/eurostat-map/examples/stripe/farm_size.html)

A stripe composition map is a choropleth map showing the composition of a statistical variable using a pattern of stripes of different colors and widths. The color of a stripe corresponds to its category, and its width is proportional to the share of this category in the total. A stripe composition map shows how proportions vary across space.

Here is [an example](https://eurostat.github.io/eurostat-map/examples/stripe/livestock_composition.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/stripe/livestock_composition.html)), and [another one](https://eurostat.github.io/eurostat-map/examples/stripe/farm_size.html) (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/stripe/farm_size.html))

Example:

```javascript
// Population composition by age
eurostatmap
    .map('stripe')
    .nutsLevel(3)
    .nutsYear(2016)
    .stripeSettings({ width: 10, orientation: 45 })
    .stat('composition', {
        eurostatDatasetCode: 'demo_r_pjanaggr3',
        filters: { sex: 'T', unit: 'NR', time: '2019' },
        unitText: 'people',
        categoryParameter: 'age',
        categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'],
        categoryLabels: ['< 15', '15 to 64', '> 65'],
        categoryColors: ['#33a02c', '#cab2d6', '#ff7f00'],
    })
    .encoding('composition', { stat: 'composition' })
    .legend({ x: 550, y: 10, title: 'Population by age' })
    .build()
```

Or simply:

```javascript
// Population composition by age
eurostatmap
    .map('stripe')
    .nutsLevel(3)
    .nutsYear(2016)
    .stripeSettings({ width: 10, orientation: 45 })
    .statStripe({
        eurostatDatasetCode: 'demo_r_pjanaggr3',
        filters: { sex: 'T', unit: 'NR', time: '2019' },
        unitText: 'people',
        categoryParameter: 'age',
        categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'],
        categoryLabels: ['< 15', '15 to 64', '> 65'],
        categoryColors: ['#33a02c', '#cab2d6', '#ff7f00'],
    })
    .legend({ x: 550, y: 10, title: 'Population by age' })
```

| Method                                    | Type     | Default value | Description                                                                                                                                                                 |
| ----------------------------------------- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**stripeSettings**([*value*])       | object   | _auto_        | Grouped stripe settings object with keys: `width` (of one full cycle of stripes, in pixels), `orientation`, `otherColor`, `otherText`, and `fixedWidth` (default false: true keeps the stripes as wide on screen at every zoom, so that zooming in shows more of them), and `gradient` (default false: true draws the stripes with repeating gradients instead of patterns, which is much faster to pan and zoom on maps of thousands of regions, with no transition of the stripes).                                                                                |
| _map_.**stripeWidth**([*value*])          | number   | _50_          | Deprecated alias of `stripeSettings({ width })`.                                                                                                                            |
| _map_.**stripeOrientation**([*value*])    | number   | _0_           | Deprecated alias of `stripeSettings({ orientation })`.                                                                                                                      |
| _map_.**catColors**([*value*])            | object   | _auto_        | The colors of the stripes, indexed by category code. If not specified, different colors are proposed.                                                                       |
| _map_.**catLabels**([*value*])            | object   | _auto_        | The labels of the stripes, indexed by category code.                                                                                                                        |
| _map_.**showOnlyWhenComplete**([*value*]) | boolean  | _false_       | Draw a region only when data is available for all categories. If one is missing, the region is considered as with 'no data'. If not, the value of missing data is set to 0. |
| _map_.**noDataFillStyle**([*value*])      | string   | _"lightgray"_ | The fill style to be used for regions where no data is available.                                                                                                           |
| _map_.**pieChartRadius**([*value*])       | number   | _40_          | Radius of the pie chart to show in the tooltip.                                                                                                                             |
| _map_.**pieChartInnerRadius**([*value*])  | number   | _15_          | Inner radius of the pie chart to show in the tooltip.                                                                                                                       |
| _map_.**stripeOtherColor**([*value*])     | string   | _auto_        | Deprecated alias of `stripeSettings({ otherColor })`.                                                                                                                       |
| _map_.**stripeOtherText**([*value*])      | string   | _"other"_     | Deprecated alias of `stripeSettings({ otherText })`.                                                                                                                        |
| _map_.**stripeTotalCode**([*value*])      | string   | _undefined_   | Category code used as the total reference when computing shares/other.                                                                                                      |
| _map_.**statCodes**([*value*])            | string[] | _undefined_   | Explicit stat code order used by composition rendering/legends.                                                                                                             |

In addition to [the default legend parameters](#map-legend), stripe composition maps have [these specific legend parameters](#stripe-composition-legends).

### Sparkline map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/sparklines_ex.png)](https://eurostat.github.io/eurostat-map/examples/sparklines/sparklines.html)

A sparkline is a very small line chart, typically drawn without axes or coordinates. It presents the general shape of the variation (typically over time) in some measurement, such as temperature, in a simple and highly condensed way. A chart is drawn for each region showing the temporal variations of each.

Here is [an example](https://eurostat.github.io/eurostat-map/examples/sparklines/sparklines.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/sparklines/sparklines.html))

Example:

```javascript
eurostatmap
    .map('sparkline')
    .nutsLevel(1)
    .stat('population', {
        eurostatDatasetCode: 'demo_r_pjanaggr3',
        filters: { sex: 'T', unit: 'NR' },
        unitText: 'people',
        preprocess: (regionId, value) => (regionId.startsWith('FRY') ? null : value), // optional: filter/edit by region id and value
        transform: (v) => v / 1000, // optional: transform values after load
        dates: ['2009', '2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017', '2018', '2019'],
        labels: ['2009', '2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017', '2018', '2019'],
    })
    .encoding('series', { stat: 'population' }) // the dataset is a time series: one line for each region
    .sparkSettings({
        type: 'area',
        lineWidth: 70,
        lineHeight: 20,
        lineOpacity: 0.9,
    })
    .build()
```

`statSpark({...})` also supports `preprocess` and `transform`, identical to `map.stat({...})`. `preprocess` runs first and receives `(regionId, value)`.

`stat({...})` also supports `customData` for sparklines. When using `stat({...})`, provide an explicit `dates` array so the sparkline engine can register one series per date:

```javascript
.stat({
    customData: {
        DE: { '2020': 200, '2021': 190, '2022': 210, '2023': 205 },
        FR: { '2020': 150, '2021': 160, '2022': 155, '2023': 170 },
        // etc.
    },
    dates: ['2020', '2021', '2022', '2023'],
    labels: ['2020', '2021', '2022', '2023'], // optional display labels
    unitText: 'people',
})
```

`statSpark({...})` remains supported for backward compatibility and can infer dates from `customData` when `dates` is omitted.

| Method                                      | Type              | Default                                                                                                                                                                                                                                                                      | Description                                                                                                                                                                                                        |
| ------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _map_.**sparkSettings**([*value*])          | object            | _{ type:'line', lineOffsets:{x:0,y:0}, lineWidth:30, lineHeight:20, lineStrokeWidth:0.4, lineOpacity:0.6, lineColor:'black', areaColor:'#41afaa', lineCircleRadius:0, tooltipChart:{ width:150, height:80, margin:{left:40,right:20,top:10,bottom:40}, circleRadius:1.5 } }_ | Grouped sparkline settings. Supported keys: `type`, `lineOffsets`, `lineWidth`, `lineHeight`, `lineStrokeWidth`, `lineOpacity`, `lineColor`, `areaColor`, `lineCircleRadius`, `tooltipChart`, `lineChartFunction`. |
| _map_.**sparkType**([*value*])              | string            | "line"                                                                                                                                                                                                                                                                       | Deprecated alias of `sparkSettings({ type })`. Type of chart to use (`line`, `area`, `bar`).                                                                                                                       |
| _map_.**sparkLineColor**([*value*])         | string / Function | "black"                                                                                                                                                                                                                                                                      | Deprecated alias of `sparkSettings({ lineColor })`. Also accepts an accessor function.                                                                                                                             |
| _map_.**sparkLineAreaColor**([*value*])     | string / Function | "#41afaa"                                                                                                                                                                                                                                                                    | Deprecated alias of `sparkSettings({ areaColor })`. Also accepts an accessor function.                                                                                                                             |
| _map_.**sparkLineWidth**([*value*])         | number            | 30                                                                                                                                                                                                                                                                           | Deprecated alias of `sparkSettings({ lineWidth })`.                                                                                                                                                                |
| _map_.**sparkLineHeight**([*value*])        | number            | 20                                                                                                                                                                                                                                                                           | Deprecated alias of `sparkSettings({ lineHeight })`.                                                                                                                                                               |
| _map_.**sparkLineStrokeWidth**([*value*])   | number            | 0.4                                                                                                                                                                                                                                                                          | Deprecated alias of `sparkSettings({ lineStrokeWidth })`.                                                                                                                                                          |
| _map_.**sparkLineOpacity**([*value*])       | number            | 0.6                                                                                                                                                                                                                                                                          | Deprecated alias of `sparkSettings({ lineOpacity })`.                                                                                                                                                              |
| _map_.**sparkLineCircleRadius**([*value*])  | number            | 0                                                                                                                                                                                                                                                                            | Deprecated alias of `sparkSettings({ lineCircleRadius })`.                                                                                                                                                         |
| _map_.**sparkTooltipChart**([*value*])      | object            | { width:150, height:80, margin:{ left:40, right:20, top:10, bottom:40 }, circleRadius:1.5 }                                                                                                                                                                                  | Deprecated alias of `sparkSettings({ tooltipChart })`.                                                                                                                                                             |
| _map_.**sparkLineChartFunction**([*value*]) | function          | undefined                                                                                                                                                                                                                                                                    | Deprecated alias of `sparkSettings({ lineChartFunction })`. Custom renderer signature: `(node, data, width, height, isForTooltip)`.                                                                                |
| _map_.**sparkLineOffsets**([*value*])       | object {x,y}      | _{x:0,y:0}_                                                                                                                                                                                                                                                                  | Deprecated alias of `sparkSettings({ lineOffsets })`.                                                                                                                                                              |
| _map_.**showOnlyWhenComplete**([*value*])   | boolean           | _false_                                                                                                                                                                                                                                                                      | Draw region charts only when data is complete for all expected records.                                                                                                                                            |
| _map_.**sparklineData**([*value*])          | object            | _undefined_                                                                                                                                                                                                                                                                  | Provide sparkline data directly instead of fetching via Eurostat.                                                                                                                                                  |

### Flow map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/flow_ex.png)](https://eurostat.github.io/eurostat-map/test/manual/map-types/flow-map/flights/flights.html)

Here is [an example](https://eurostat.github.io/eurostat-map/examples/flow/flowmap.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/flow/flowmap.html))

Like the other maps, a flow map defines a dataset and links it to visual variables: a **network dataset** (`stat(name, { nodes, links })`, the graph below, with an optional `unitText` for the tooltips), whose link values set the line `width` (`encoding('width', { stat, min, max })`), and a colour for the lines with `encoding('stroke', { color })`. Define the dataset before its encoding. Calling `stat(name, newGraph)` again on a built map swaps the network; call `updateStyle()` (or `legend(cfg)`) to redraw the flows. `flowGraph()` and `flowSettings({ color, minWidth, maxWidth })` still work.

```javascript
eurostatmap
    .map('flow')
    .stat('exports', { nodes, links })
    .encoding('width', { stat: 'exports', max: 40 })
    .encoding('stroke', { color: '#72bb6f' })
    .encoding('size', { stat: 'exports', by: 'total', max: 20 }) // circles at the nodes, as large as the flows through them
    .encoding('fill', { categories: { exporter: { fill: '#bbd7ee', label: 'Exporter' }, importer: { fill: '#c7e3c6', label: 'Importer' } } }) // regions
    .build()
```

`size` takes `by` (`'total'` or `'internal'`, the flows within a node), `min` and `max` (radius in pixels) and a `scale` function; `fill` colours the regions of the net exporters and importers and names them in the legend.

```javascript
const exampleGraph = {
    nodes: [
        // the ids of the nodes and links correspond with the ids of the map's statistical regions (e.g. NUTS id)
        { id: 'FR' },
        { id: 'DE' },
        { id: 'IT' },
        { id: 'ES' },
        { id: 'BE' },
        // alternatively, specify custom nodes with their own x/y
        { id: 'Custom', x: 420000, y: 320000 },
    ],
    links: [
        { source: 'FR', target: 'DE', value: 8201 },
        { source: 'FR', target: 'IT', value: 4969 },
        { source: 'FR', target: 'ES', value: 4542 },
        { source: 'FR', target: 'BE', value: 4303 },
        { source: 'FR', target: 'Custom', value: 3445 },
    ],
}

const map = eurostatmap
    .map('flow')
    .flowGraph(exampleGraph)
    .nutsLevel(0)
    .flowSettings({ color: '#72bb6f' }) // can be a function
    .flowSettings({ regionColors: ['#bbd7ee', '#c7e3c6'] }) // origins, destinations
    .flowSettings({
        regionLabels: ['importer', 'exporter'],
        arrows: false,
        outlines: true,
        outlineWidth: 1,
        outlineColor: 'white',
        colorGradient: true,
        maxWidth: 40,
        minWidth: 1,
    })

    .build()
```

| Method                                         | Type            | Default                                                                                            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**flowGraph**([*value*])                 | Object          | _undefined_                                                                                        | Graph object with `nodes` and `links` defining flow data.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| _map_.**flowSettings**([*value*])              | object          | _auto_                                                                                             | Grouped flow settings object. Keys: `color`, `regionColors`, `regionLabels`, `arrows`, `arrowScale`, `maxWidth`, `minWidth`, `widthDomain`, `outlines`, `outlineWidth`, `outlineColor`, `colorGradient`, `opacityGradient`, `widthGradient`, `stack`, `nodes`, `nodeType`, `nodeSizeBy`, `nodeLabels`, `nodeLabelPosition`, `labelOffsets`, `lineType`, `lineGeometry`, `nodeSizeScale`, `opacity`, `internal`, `topLocations`, `topLocationsType`, `curvatureSettings`, `order`, `widthGradientSettings`, `bidirectional`, `bidirectionalLayout`, `edgeBundling`, `bundleSettings`. |
| _map_.**updateFlowWidths**()                  |                 |                                                                                                    | Applies a changed `maxWidth`/`minWidth` to a built map and updates its legend. Edge-bundled routes keep their shape; other layouts are redrawn. After changing other flow settings or the `flowGraph`, call `updateStyle()` to redraw only the flows. |
| _map_.**flowColor**([*value*])                 | string/function | `'#848484ff'`                                                                                      | Deprecated alias of `flowSettings({ color })`.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| _map_.**flowArrows**([*value*])                | boolean         | _false_                                                                                            | Deprecated alias of `flowSettings({ arrows })`.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| _map_.**flowOutlines**([*value*])              | boolean         | _true_                                                                                             | Deprecated alias of `flowSettings({ outlines })`.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| _map_.**flowColorGradient**([*value*])         | boolean         | _false_                                                                                            | Deprecated alias of `flowSettings({ colorGradient })`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| _map_.**flowOpacityGradient**([*value*])       | boolean         | _false_                                                                                            | Deprecated alias of `flowSettings({ opacityGradient })`.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| _map_.**flowWidthGradient**([*value*])         | boolean         | _false_                                                                                            | Deprecated alias of `flowSettings({ widthGradient })`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| _map_.**flowMaxWidth**([*value*])              | number          | _30_                                                                                               | Deprecated alias of `flowSettings({ maxWidth })`.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| _map_.**flowMinWidth**([*value*])              | number          | _1_                                                                                                | Deprecated alias of `flowSettings({ minWidth })`.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| _map_.**flowLineType**([*value*])              | string          | _'curved'_                                                                                         | Deprecated alias of `flowSettings({ lineType })`.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| _map_.**flowStack**([*value*])                 | boolean         | _true_                                                                                             | Deprecated alias of `flowSettings({ stack })`.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| _map_.**flowLabelOffsets**([*value*])          | object {x,y}    | _{ x: 3, y: 0 }_                                                                                   | Deprecated alias of `flowSettings({ labelOffsets })`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| _map_.**flowRegionColors**([*value*])          | array           | _['#bbd7ee', '#c7e3c6']_                                                                           | Deprecated alias of `flowSettings({ regionColors })`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| _map_.**flowRegionLabels**([*value*])          | array           | _['Exporter', 'Importer']_                                                                         | Deprecated alias of `flowSettings({ regionLabels })`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| _map_.**flowOpacity**([*value*])               | number          | _0.9_                                                                                              | Deprecated alias of `flowSettings({ opacity })`.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| _map_.**flowArrowScale**([*value*])            | number          | _0.7_                                                                                              | Deprecated alias of `flowSettings({ arrowScale })`.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| _map_.**flowNodes**([*value*])                 | boolean         | _false_                                                                                            | Deprecated alias of `flowSettings({ nodes })`.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| _map_.**flowNodeType**([*value*])              | string          | _'circle'_                                                                                         | Deprecated alias of `flowSettings({ nodeType })`.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| _map_.**flowTopLocations**([*value*])          | number          | _0_                                                                                                | Deprecated alias of `flowSettings({ topLocations })`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| _map_.**flowTopLocationsType**([*value*])      | string          | _'destination'_                                                                                    | Deprecated alias of `flowSettings({ topLocationsType })`.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| _map_.**flowCurvatureSettings**([*value*])     | object          | _{ gapX: 10, padX: 2, padY: 2, bumpY: 1, curvature: 0.5 }_                                         | Deprecated alias of `flowSettings({ curvatureSettings })`.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| _map_.**flowOrder**([*value*])                 | function        | `(a,b) => a.otherY - b.otherY`                                                                     | Deprecated alias of `flowSettings({ order })`.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| _map_.**flowWidthGradientSettings**([*value*]) | object          | _{ startRatio: 0.25, samples: 48, minStartWidth: 1.5, capEnd: true, curvatureFollow: true }_       | Deprecated alias of `flowSettings({ widthGradientSettings })`.                                                                                                                                                                                                                                                                                                                                                                                                                |
| _map_.**flowBidirectional**([*value*])         | boolean         | _true_                                                                                             | Deprecated alias of `flowSettings({ bidirectional })`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| _map_.**flowEdgeBundling**([*value*])          | boolean         | _false_                                                                                            | Deprecated alias of `flowSettings({ edgeBundling })`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| _map_.**flowBundleSettings**([*value*])        | object          | _{ alphaDecay: 0.1, chargeStrength: 10, distanceMax: null, linkStrength: 0.7, linkIterations: 1 }_ | Deprecated alias of `flowSettings({ bundleSettings })`.                                                                                                                                                                                                                                                                                                                                                                                                                       |

`flowDonuts()` remains available as a deprecated alias. Prefer `flowSettings({ nodes: true, nodeType: 'donut' })`.

For reciprocal routes, use `flowSettings({ lineType: 'straight', bidirectional: true, bidirectionalLayout: 'parallel', arrows: true })`. Each direction occupies one side of the shared corridor, and its width represents its own value. The default `'midpoint'` layout splits reciprocal routes at their midpoint. Parallel routes support colour and opacity gradients and use uniform shaft widths. Edge bundling uses its own layout.

**Great-circle routes.** `flowSettings({ lineType: 'straight', lineGeometry: 'greatCircle' })` draws each route along the shortest path on the globe instead of a line in the map projection. It matters on world and other small-scale maps, where routes curve (on the default European projection the difference is barely visible). Arrows, colours, gradients, tooltips and the two halves of a `'midpoint'` reciprocal route follow the arc. Tapered (`widthGradient`) and `'parallel'` routes are built from straight segments, so they stay straight (a warning is logged once). With `edgeBundling` the arcs are the starting shape of the bundling (routes that cross the antimeridian start straight, since a bundled route cannot be cut at the map edge). Nodes need coordinates (or a matching region centroid), as for any flow map.

**Comparable widths (small multiples).** Line widths are scaled to the smallest and largest flow of each map, so the same value is drawn at different widths in two maps. `flowSettings({ widthDomain: [min, max] })` fixes the domain (and the width legend with it): give every map the same one, for example `[0, largestFlowOfAllMaps]`. The flow legend's parts are switched off individually with `false` (`legend({ nodeSizeLegend: false, regionColorLegend: false })`); `examples/flow/flights/capital-airports.html` draws one shared legend, from the first of eighteen small maps, into its own svg with `legend({ svgId })`.

**Bundling and un-bundling.** `bundleSettings.chargeStrength` is the strength of the force between routes: positive values pull routes together (bundling, the default is `10`), negative values push them apart, so routes fan out into arcs and hubs stop forming dense clumps (try `-10` to `-40`; `0` leaves them straight). A partial `bundleSettings` object (only `chargeStrength`, say) is merged with the defaults. Turn `edgeBundling` on to use it. `distanceMax` limits how far apart two points can be and still repel each other.

Set `flowSettings({ color: (link) => ... })` to colour each direction. For parallel routes, the callback gets the summed value and the custom properties of the first input link in that direction.

Use `flowSettings({ nodes: true, nodeType: 'circle', nodeSizeBy: 'internal' })` to size circles by within-location traffic. Pass that traffic as self-links with the same `source` and `target`. The default `nodeSizeBy: 'total'` counts incoming and outgoing traffic and includes self-links once when `internal: true`.

```js
// Example values for a corridor with traffic in both directions.
eurostatmap
    .map('flow')
    .nutsLevel(0)
    .insets(false)
    .flowGraph({
        nodes: [{ id: 'FR' }, { id: 'BE' }],
        links: [
            { source: 'FR', target: 'BE', value: 8000 },
            { source: 'BE', target: 'FR', value: 3500 },
            { source: 'FR', target: 'FR', value: 49000 },
            { source: 'BE', target: 'BE', value: 22000 },
        ],
    })
    .flowSettings({
        lineType: 'straight',
        bidirectionalLayout: 'parallel',
        arrows: true,
        nodes: true,
        nodeType: 'circle',
        nodeSizeBy: 'internal',
    })
    .legend({
        flowWidthLegend: { title: 'Between locations' },
        nodeSizeLegend: { title: 'Within each location' },
    })
    .build()
```

### Coxcomb map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/coxcomb_ex.png)](https://eurostat.github.io/eurostat-map/examples/coxcomb/coxcomb.html)

Example:

```javascript
const map = eurostatmap
    .map('coxcomb')
    .dorling(true)
    .title('Tourism')
    .subtitle('Total nights spent, 2022')
    .scale('60M')
    .nutsLevel(1)
    .statCoxcomb({
        stat: {
            //data/tour_occ_nin2m?format=JSON&unit=NR&c_resid=TOTAL&nace_r2=I551-I553&month=M01&lang=EN
            eurostatDatasetCode: 'tour_occ_nin2m',
            filters: { unit: 'NR', nace_r2: 'I551-I553', TIME: 2022 }, // shared filters
            unitText: 'Nights spent',
        },
        timeParameter: 'month',
        times: ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M12'],
        timeLabels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        categoryParameter: 'c_resid',
        categoryCodes: ['DOM', 'FOR'],
        categoryLabels: ['Domestic', 'Foreign'],
        categoryColors: ['#1b9e77', '#d95f02'],
        totalCode: 'TOTAL',
    })
    .coxcombSettings({ minRadius: 5, maxRadius: 37 })
    .legend({
        svgId: 'legend',
        title: 'Nights spent',
        x: 50,
        y: 120,
        colorLegend: { title: 'Type', marginTop: 50, noData: false },
        timeLegend: { title: 'Month', marginTop: -30 },
    })
    .build()
```

| Method                                  | Type         | Default value | Description                                                                                                           |
| --------------------------------------- | ------------ | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| _map_.**coxcombSettings**([*value*])    | object       | _auto_        | Grouped coxcomb settings object with keys: `minRadius`, `maxRadius`, `strokeFill`, `strokeWidth`, `rings`, `offsets`. |
| _map_.**coxcombMinRadius**([*value*])   | number       | _auto_        | Deprecated alias of `coxcombSettings({ minRadius })`.                                                                 |
| _map_.**coxcombMaxRadius**([*value*])   | number       | _auto_        | Deprecated alias of `coxcombSettings({ maxRadius })`.                                                                 |
| _map_.**coxcombStrokeFill**([*value*])  | string       | _auto_        | Deprecated alias of `coxcombSettings({ strokeFill })`.                                                                |
| _map_.**coxcombStrokeWidth**([*value*]) | number       | _auto_        | Deprecated alias of `coxcombSettings({ strokeWidth })`.                                                               |
| _map_.**coxcombRings**([*value*])       | boolean      | _auto_        | Deprecated alias of `coxcombSettings({ rings })`.                                                                     |
| _map_.**coxcombOffsets**([*value*])     | object {x,y} | _{x:0,y:0}_   | Deprecated alias of `coxcombSettings({ offsets })`.                                                                   |
| _map_.**hoverColor**([*value*])         | string       | _auto_        | Hover fill color for highlighted regions/symbols.                                                                     |
| _map_.**classifierSize**([*value*])     | function     | _auto_        | Override size classifier function for symbol sizing.                                                                  |
| _map_.**catColors**([*value*])          | object       | _auto_        | Category colors used in the coxcomb chart wedges.                                                                     |
| _map_.**catLabels**([*value*])          | object       | _auto_        | Category labels used in legends/tooltips.                                                                             |
| _map_.**noDataFillStyle**([*value*])    | string       | _"lightgray"_ | Fill style for regions with no data.                                                                                  |

### Mushroom map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/mushroom_ex.png)](https://eurostat.github.io/eurostat-map/examples/mushroom/mushroom.html)

Example:

```javascript
const map = eurostatmap
    .map('mushroom')
    .dorling(true) // prevents overlapping using d3-force
    .mushroomSettings({ orientation: 'vertical' })
    .nutsLevel(2)
    .stat('v1', {
        eurostatDatasetCode: 'demo_r_pjangrp3',
        filters: { age: 'TOTAL', sex: 'T', unit: 'NR', time: '2023' },
        unitText: 'inhabitants',
    })
    .stat('v2', {
        eurostatDatasetCode: 'nama_10r_3gdp',
        unitText: 'Euro per inhabitant',
        filters: { unit: 'EUR_HAB', time: '2022' },
    })
    // you can define independent sizing functions for each semi-circle like so:
    .mushroomSettings({
        sizeScaleFunctionV1: function (value) {
            // custom size scale function for v1 side
            return Math.sqrt(value) * 0.02
        },
        sizeScaleFunctionV2: function (value) {
            // custom size scale function for v2 side
            return Math.cbrt(value) * 0.08
        },
    })
    .build()
```

| Method                                           | Type            | Default value | Description                                                                                                                                                            |
| ------------------------------------------------ | --------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**mushroomSettings**([*value*])            | object          | _auto_        | Grouped mushroom settings object with keys: `codes`, `minSize`, `maxSize`, `colors`, `orientation`, `sizeScaleFunction`, `sizeScaleFunctionV1`, `sizeScaleFunctionV2`. |
| _map_.**mushroomCodes**([*value*])               | [string,string] | _['v1','v2']_ | Deprecated alias of `mushroomSettings({ codes })`.                                                                                                                     |
| _map_.**mushroomMinSize**([*value*])             | number          | _auto_        | Deprecated alias of `mushroomSettings({ minSize })`.                                                                                                                   |
| _map_.**mushroomMaxSize**([*value*])             | number          | _auto_        | Deprecated alias of `mushroomSettings({ maxSize })`.                                                                                                                   |
| _map_.**mushroomColors**([*value*])              | [string,string] | _auto_        | Deprecated alias of `mushroomSettings({ colors })`.                                                                                                                    |
| _map_.**mushroomOrientation**([*value*])         | string          | _"vertical"_  | Deprecated alias of `mushroomSettings({ orientation })`.                                                                                                               |
| _map_.**mushroomSizeScaleFunction**([*value*])   | function        | _auto_        | Deprecated alias of `mushroomSettings({ sizeScaleFunction })`.                                                                                                         |
| _map_.**mushroomSizeScaleFunctionV1**([*value*]) | function        | _auto_        | Deprecated alias of `mushroomSettings({ sizeScaleFunctionV1 })`.                                                                                                       |
| _map_.**mushroomSizeScaleFunctionV2**([*value*]) | function        | _auto_        | Deprecated alias of `mushroomSettings({ sizeScaleFunctionV2 })`.                                                                                                       |

### Waffle map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/waffle_ex.png)](https://eurostat.github.io/eurostat-map/examples/waffle/waffle.html)

```javascript
const map = eurostatmap
    .map('waffle')
    .title('Tourism')
    .subtitle('Nights spent in tourist accommodation, 2022')

    // waffle settings
    .waffleSettings({
        minSize: 10,
        maxSize: 40,
        gridSize: 10, // cells per row
        cellPadding: 0,
        strokeFill: 'white',
        strokeWidth: 0,
        roundedCorners: 0,
        tooltipSize: 100, // tooltip chart size
        otherColor: '#FFCC80',
        otherText: 'Other',
    })

    .nutsLevel(0)
    .statWaffle({
        eurostatDatasetCode: 'tour_occ_nin2',
        filters: { unit: 'NR', time: '2022', nace_r2: 'I551-I553' },
        unitText: 'nights spent',
        categoryParameter: 'c_resid',
        categoryCodes: ['FOR', 'DOM'],
        categoryLabels: ['Foreign', 'Domestic'],
        categoryColors: ['#7fc97f', '#beaed4', '#666666'], //colours,
        //totalCode: 'TOTAL',
    })

    .legend({
        x: 10,
        y: 150,
        boxOpacity: 0.8,
        sizeLegend: { title: 'Nights spent', titlePadding: 15 },
        colorLegend: { title: 'Tourist origin', noData: false },
    })

    .build()
```

Legacy waffle-prefixed setters (for example, `.waffleMinSize()` and `.waffleGridSize()`) are still supported for backward compatibility but are deprecated. Use `.waffleSettings({...})` instead.

| Method                                    | Type     | Default value | Description                                                                                                                                                                 |
| ----------------------------------------- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**waffleSettings**([*value*])       | object   | _auto_        | Waffle settings object with keys: `minSize`, `maxSize`, `gridSize`, `cellPadding`, `strokeFill`, `strokeWidth`, `roundedCorners`, `tooltipSize`, `otherColor`, `otherText`. |
| _map_.**catColors**([*value*])            | object   | _auto_        | Category colors for waffle cells.                                                                                                                                           |
| _map_.**catLabels**([*value*])            | object   | _auto_        | Category labels for legends/tooltips.                                                                                                                                       |
| _map_.**showOnlyWhenComplete**([*value*]) | boolean  | _false_       | Draw region only when all category values are available.                                                                                                                    |
| _map_.**noDataFillStyle**([*value*])      | string   | _"#bcbcbc"_   | Fill style for regions where no data is available.                                                                                                                          |
| _map_.**dorling**([*value*])              | boolean  | _false_       | Apply dorling collision handling to waffle symbols.                                                                                                                         |
| _map_.**waffleTotalCode**([*value*])      | string   | _undefined_   | Total code used to compute optional "other" share.                                                                                                                          |
| _map_.**statCodes**([*value*])            | string[] | _undefined_   | Explicit stat code order used by composition rendering/legends.                                                                                                             |

### Bar chart map

[![Example](https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/bar_ex.png)](https://eurostat.github.io/eurostat-map/examples/bar-chart/bar-chart.html)

A bar chart map shows proportional bar charts positioned at region centroids. The library supports two layout modes:

- **Stacked bars** (horizontal): Bar width scales with the region total; colored segments represent category shares left-to-right. Good for comparing totals and composition simultaneously.
- **Grouped bars** (vertical): Each category gets its own vertical bar; bar height scales with the individual category value. Good for comparing absolute category values across regions.

Here is [an example](https://eurostat.github.io/eurostat-map/examples/bar-chart/bar-chart.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/bar-chart/bar-chart.html)).

Example (stacked horizontal bars):

```javascript
const map = eurostatmap
    .map('bar')
    .title('Tourism')
    .subtitle('Nights spent in tourist accommodation, 2022')
    .nutsLevel(0)
    .statBar({
        eurostatDatasetCode: 'tour_occ_nin2',
        filters: { unit: 'NR', time: '2022', nace_r2: 'I551-I553' },
        unitText: 'nights spent',
        categoryParameter: 'c_resid',
        categoryCodes: ['FOR', 'DOM'],
        categoryLabels: ['Foreign', 'Domestic'],
        categoryColors: ['#7fc97f', '#beaed4'],
        totalCode: 'TOTAL',
    })
    .barSettings({
        type: 'stacked',
        maxWidth: 40,
        minWidth: 10,
        height: 8,
    })
    .legend({
        x: 10,
        y: 150,
        colorLegend: { title: 'Tourist origin', noData: false },
    })
    .build()
```

Example (grouped vertical bars):

```javascript
const map = eurostatmap
    .map('bar')
    .barSettings({
        type: 'grouped',
        groupWidth: 6,
        groupMaxHeight: 40,
    })
    .statBar({
        eurostatDatasetCode: 'demo_r_pjanaggr3',
        filters: { sex: 'T', unit: 'NR', time: '2019' },
        unitText: 'people',
        categoryParameter: 'age',
        categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'],
        categoryLabels: ['< 15', '15 to 64', '> 65'],
        categoryColors: ['#33a02c', '#cab2d6', '#ff7f00'],
    })
    .build()
```

The `statBar` helper also supports `customData` and `transform` options, identical to `statPie` and `statWaffle`:

```javascript
.statBar({
    customData: {
        DE: { cat1: 45, cat2: 30, cat3: 25 },
        FR: { cat1: 60, cat2: 20, cat3: 20 },
        // etc.
    },
    categoryCodes: ['cat1', 'cat2', 'cat3'],
    categoryLabels: ['Category A', 'Category B', 'Category C'],
    categoryColors: ['#e41a1c', '#377eb8', '#4daf4a'],
    unitText: 'units',
    transform: (v) => v / 1000, // optional: transform values after load
})
```

| Method                                    | Type     | Default value                                                                                                                                                                                                                                           | Description                                                                                      |
| ----------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| _map_.**barSettings**([*value*])          | object   | `{type:'grouped', minWidth:10, maxWidth:40, height:8, groupWidth:6, groupGap:0, groupMinHeight:2, groupMaxHeight:40, strokeFill:'white', strokeWidth:0.3, cornerRadius:1, otherColor:'#FFCC80', otherText:'Other', tooltipWidth:150, tooltipHeight:20}` | Bar chart settings object. Use this to configure all bar-related visual properties in one place. |
| _map_.**catColors**([*value*])            | object   | _auto_                                                                                                                                                                                                                                                  | Category colors indexed by category code.                                                        |
| _map_.**catLabels**([*value*])            | object   | _auto_                                                                                                                                                                                                                                                  | Category labels indexed by category code.                                                        |
| _map_.**showOnlyWhenComplete**([*value*]) | boolean  | _false_                                                                                                                                                                                                                                                 | Draw region only when all category values are available.                                         |
| _map_.**noDataFillStyle**([*value*])      | string   | _"lightgray"_                                                                                                                                                                                                                                           | Fill style for regions where no data is available.                                               |
| _map_.**dorling**([*value*])              | boolean  | _false_                                                                                                                                                                                                                                                 | Apply dorling collision handling to bar chart symbols.                                           |
| _map_.**barTotalCode**([*value*])         | string   | _undefined_                                                                                                                                                                                                                                             | Total code used to compute optional "other" share (similar to waffle/pie totalCode).             |
| _map_.**statCodes**([*value*])            | string[] | _undefined_                                                                                                                                                                                                                                             | Explicit stat code order used by composition rendering/legends.                                  |

Legacy individual setters (e.g., `barType()`, `barMaxWidth()`, etc.) are still supported for backward compatibility but deprecated. Use `barSettings({...})` instead.

### Cartograms

As of version 4.1.0 you can now create grid cartograms and dorling cartograms by using the following functions:

#### Grid Cartograms

```javascript
map.gridCartogram(true)
```

Configure shape, margins, cell spacing and optional custom positions with a single settings object:

```javascript
map.gridCartogramSettings({
    shape: 'hexagon', // or 'square'
    margins: { top: 100, right: 10, bottom: 10, left: 10 },
    cellPadding: 5,
    chartOffset: { x: 0, y: 0 }, // optional offset for chart-based cartograms in each cell
})
```

If you wish, you can define custom grid positions using `positions`:

```javascript
map.gridCartogramSettings({
    positions: `,IS,  ,  ,  ,NO,SE,FI,  ,  ,  ,  ,
    ,  ,  ,  ,  ,  ,  ,  ,EE,  ,  ,  ,
    ,  ,  ,  ,  ,  ,  ,  ,LV,  ,  ,  ,
    ,IE,UK,  ,  ,DK,  ,LT,  ,  ,  ,  ,
    ,  ,  ,  ,NL,DE,PL,  ,  ,  ,  ,  ,
    ,  ,  ,BE,LU,CZ,SK,UA,  ,  ,  ,  ,
    ,  ,FR,CH,LI,AT,HU,RO,MD,  ,  ,  ,
    ,PT,ES,  ,IT,SI,HR,RS,BG,  ,  ,  ,
    ,  ,  ,  ,  ,  ,BA,ME,MK,  ,  ,  ,
    ,  ,  ,  ,  ,  ,  ,AL,EL,TR,  ,  ,
    ,  ,  ,  ,MT,  ,  ,  ,  ,CY,  ,  ,`,
})
```

Legacy setters such as `gridCartogramShape`, `gridCartogramMargins`, `gridCartogramCellPadding` and `gridCartogramPositions` are still available for backward compatibility but are deprecated.

Here is [an example](https://eurostat.github.io/eurostat-map/examples/cartogram/grid/grid-cartogram.html) of such map (see [the code](https://github.com/eurostat/eurostat-map/blob/master/examples/cartogram/grid/grid-cartogram.html))

#### Contiguous, cell and Demers cartograms

These functions compute cartogram geometries from **projected** (planar) GeoJSON or positions. Draw the result with [custom geometries](#custom-geometries) and `projectionFunction(d3.geoIdentity())`.

```javascript
// regions stretched until their areas follow a value, staying joined to their neighbours
const stretched = eurostatmap.contiguousCartogram(features, (f) => population[f.properties.id], { iterations: 8 })

// each region made of equal cells near where it is, e.g. one hexagon per parliamentary seat
const { cells, outlines, centers } = eurostatmap.cellCartogram(
    [{ id: 'A', x: 100, y: 120, count: 12 }],
    { size: 14, shape: 'hexagon', extent: [[0, 0], [800, 600]] }
)
```

With `gap`, a strip that wide is left empty between the cells of different regions, so that neighbouring groups stay easy to tell apart.

A Demers cartogram makes each region a square whose area follows a value, placed near where it is without overlaps:

```javascript
const { squares, centers, sides } = eurostatmap.demersCartogram(
    [{ id: 'A', x: 100, y: 120, value: 4200000 }],
    { largest: 80, padding: 2, extent: [[0, 0], [800, 600]] }
)
```

`squares` are polygon features with the property `id`. On a categorical map, `hoverColor(false)` keeps their colours on hovering.

`cells` are polygon features with the properties `id` (`region-index`), `region` and `index`; `outlines` is a line feature with the borders between regions; `centers` gives the middle of each region's cells, for labels. Use `shape: 'square'` and a count of 1 for a tile map.

Options (defaults in brackets):

| Function | Option | Description |
| --- | --- | --- |
| `contiguousCartogram` | `iterations` (8) | More iterations follow the values more closely and distort shapes more |
| `cellCartogram` | `size` | Width of a cell (required) |
| | `shape` (`'hexagon'`) | `'hexagon'` or `'square'` |
| | `extent` | `[[minX, minY], [maxX, maxY]]` the cells have to stay in |
| | `gap` (0) | Empty strip between the cells of different regions |
| `demersCartogram` | `largest` | Side of the square of the largest value (required) |
| | `padding` (1) | Gap kept between squares |
| | `extent` | `[[minX, minY], [maxX, maxY]]` the squares have to stay in |
| | `iterations` (300) | Placement iterations |

#### Non-contiguous cartograms

`nonContiguousCartogram(features, value, { reference })` (Olson, 1976) keeps each region's shape and place and scales it, about the middle of its largest part, until its area follows `value`. It returns new polygon features with the same properties, the largest first, so that small ones are drawn on top. Regions without a positive value are left out. Pass the features in planar (projected) coordinates, such as the EPSG:3035 Nuts2json files.

| Argument | Description |
| --- | --- |
| `features` | GeoJSON polygon features in planar coordinates |
| `value` | `(feature) => number`: the quantity the areas should follow, for example the population |
| `options.reference` | A number from 0 to 1 (default `1`): the quantile of the densities (value per area) whose regions keep their real size. Regions denser than that grow beyond their outlines and sparser ones shrink. At `1` the densest region keeps its size, so nothing grows and nothing overlaps, but most regions become small. Lower values (for example `0.8`) give a bigger, more legible map at the cost of some overlap among the densest regions |

```javascript
const shapes = eurostatmap.nonContiguousCartogram(features, (f) => population[f.properties.id], { reference: 0.8 })
const map = eurostatmap
    .map('choropleth')
    .geometries([{ id: 'regions', class: 'regions', statisticalRegions: true, features: shapes }])
    .projectionFunction(d3.geoIdentity().reflectY(true).fitSize([width, height], { type: 'FeatureCollection', features }))
```

Colour the regions by a density rather than by the value that sets the area, so that the two channels carry different facts. To let users compare the cartogram with the real geography, add the original `features` as a second, outline-only geometry, hidden until a checkbox turns it on (see `examples/cartogram/area/non-contiguous.html`):

```javascript
.geometries([
    { id: 'regions', class: 'regions', statisticalRegions: true, features: shapes },
    { id: 'true-borders', class: 'true-borders', features }, // CSS: fill none, pointer-events none, display none until toggled
])
```

#### Dot density

`dotDensity` scatters dots standing for equal amounts within planar polygons, in one or several categories:

```javascript
const { features, dots } = eurostatmap.dotDensity(municipalities, (f) => votes[f.properties.id], { perDot: 1000 })
// draw them as a custom geometry layer; a stroke with round caps makes each line of no length a dot
// .dot-layer path { stroke-width: 1.5px; stroke-linecap: round; fill: none }
```

Where it is known whereabouts in an area the amounts are, `places: (feature) => [{ x, y, weight, size }]` puts the dots there: each goes to a place in proportion to its weight, within a square of `size` around it and inside the area. With the cells of a population grid this gives a dasymetric dot map, which shows towns where they are.

Amounts smaller than a dot are carried to the next area, so the dots of each category add up to its total. Each feature has `properties.category`; each category is split into several features listed in turn (`batches`), so that no category is painted wholly over another. The same data and `seed` always give the same dots. The positions are random within each area: they do not show where anyone is, and are best read at the scale the areas were drawn for.

#### Dorling Cartograms

Can be used like so for maps with proportional symbols and charts:

```javascript
map.dorling(true)
```

and customised like so:

```javascript
.dorlingSettings({
    strength: { x: 1, y: 1 }, // forces applied during dorling simulation
    iterations: 1, // iterations of d3-force forceCollide
    worker: true, // run non-animated dorling cartograms in a web worker (embedded, started from a Blob URL) so they don't block the page; falls back to the main thread if workers can't run
    onProgress: undefined, // track dorling progress when using web workers
})
```

removing the background map is optional but recommended:

```javascript
map.backgroundMap(false)
```

you can toggle the region code being shown inside the proportional symbols with:

```javascript
map.psSettings({ codeLabels: true })
```

## Map texts

Here you can find all the different texts you can add to the map.

### Map title & subtitle

Specify the map title, its style and position.

| Method                                | Type          | Default value | Description                                                                                            |
| ------------------------------------- | ------------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| _map_.**title**([*value*])            | String        | ""            | The title text.                                                                                        |
| _map_.**titlePosition**([*value*])    | Array ([x,y]) | auto          | The title position. If not specified, a position is automatically computed, on the top left corner.    |
| _map_.**subtitle**([*value*])         | String        | ""            | The subtitle text.                                                                                     |
| _map_.**subtitlePosition**([*value*]) | Array ([x,y]) | auto          | The subtitle position. If not specified, a position is automatically computed, on the top left corner. |
| _map_.**subtitleGap**([*value*]) | Number | 5 | The space in pixels between the title and the subtitle, when the subtitle is placed automatically. Less is closer; it may be negative. |
| _map_.**header**([*value*])           | Boolean       | -             | Use a separate header section for the title and subtitle.                                              |
| _map_.**headerPadding**([*value*])    | Number        | auto          | Padding between the header and the map, in pixels.                                                     |

### Labelling

You can customise the labels shown on the map using the following settings:

```javascript
map = eurostatmap.map('choropleth')
	.labels({
        labels: [
            { text: 'Test label', x: 3500000, y: 4260000, class: 'test' },
            { text: 'MEDITERRANEAN SEA', x: 5472000, y: 1250000, class: 'ocean', letterSpacing: 7 },
            { text: 'ATLANTIC OCEAN', x: 2700000, y: 2650000, class: 'ocean', letterSpacing: 2 },
            { text: 'NORTH SEA', x: 3915000, y: 3700000, class: 'ocean' },
            { text: 'BALTIC SEA', x: 4840000, y: 3600000, class: 'ocean', rotate: -30 },
            { text: 'NORWEGIAN SEA', x: 3850000, y: 4800000, class: 'ocean', letterSpacing: 1 },
            { text: 'BLACK SEA', x: 6300000, y: 2500000, class: 'ocean', letterSpacing: 4 },
        ],
        values: true, // label statistical values directly
        // Choose one readability treatment for all geographic and value labels:
        backgrounds: true,
        halos: false,
        avoidValueOverlap: true, // default: value labels stay on their anchors; one that would overlap another moves to the nearest free spot, with a leader line and a dot on its anchor. false keeps every label on its anchor
        leaderColor: '#6b7280', // colour of the leader lines of moved value labels (default: the label halo colour)
        hideOverlapping: true, // hide labels that collide with each other, the legend/title/scale bar or the map edge; re-checked on zoom/pan. Also applies to flow node labels
        processValueLabelCentroids: (region, centroid) => {
            // (optional) adjust NUTS1 label positions manually to avoid overlapping
            if (region.properties.id == 'ES4') {
                return [centroid[0] - 10, centroid[1] + 19]
            } else if (region.properties.id == 'DE4') {
                return [centroid[0] + 4, centroid[1] + 8]
            }
            return centroid
        },
        statLabelsFilterFunction: (region, map) => {
            // filter the statistical value labels
            // the dataset whose values are labelled: use the name given to stat(name, ...)
            const data = map.statData('population')
            const statValue = data.get(region.properties.id)
            if (!statValue || (!statValue.value && statValue.value !== 0)) {
                return false
            } else {
                return true
            }
        }
    })
```

A label can be placed beside its point rather than on it, with a dot on the point. It keeps that distance when the map is zoomed.

```javascript
map.labels({ labels: [{ text: 'Madrid', x: 560, y: 380, dx: 4, dy: -3, anchor: 'start', marker: true }] })
```

A label can follow a line instead of sitting on a point, so that a continent, a river or a sea is named along its shape. Give `path`, the points of the line in the same coordinates as `x` and `y` (which should be a point on it), and optionally `fontSize` in pixels and `letterSpacing` in em. The text is centred on the line and, unlike other labels, scales with the map when it is zoomed. With `halos: true` the halo follows the line too. The [Spilhaus example](../examples/misc/spilhaus-ocean-currents.html) computes such lines along the middle of each continent.

```javascript
map.labels({ labels: [{ text: 'AFRICA', x: 20, y: 5, path: [[10, 20], [20, 5], [28, -10]], fontSize: 14, letterSpacing: 0.3 }], halos: true })
```

On a Dorling cartogram, `follow` ties a label to the symbol of a region, so that it moves with it: `{ text: 'Madrid', x: 560, y: 380, follow: 'ES30', anchor: 'start' }`.

You can use the 'class' attribute to customise the labels accordingly (e.g. class: 'ocean' can be styled with .em-label-ocean).

These are the default classes used to style the labels:

```css
#em-labels
.em-stat-label
.em-stat-label-shadow
.em-label-cc
.em-label-shadow-cc
.em-label-countries
.em-label-shadow-countries
.em-label-seas
.em-label-shadow-seas
.em-flow-labels
.em-flow-label
.em-flow-label-shadow
```

### Locations

You can add locations as points with labels to your map like so:

![alt text](img/locations.png)

```javascript
const capitals = [
    { lon: 2.35, lat: 48.85, label: 'Paris' },
    { lon: 13.41, lat: 52.52, label: 'Berlin' },
    { lon: -0.12, lat: 51.5, label: 'London' },
    { lon: 12.5, lat: 41.9, label: 'Rome' },
    { lon: -3.7, lat: 40.42, label: 'Madrid' },
    { lon: 4.35, lat: 50.85, label: 'Brussels' },
    { lon: 18.91, lat: 47.49, label: 'Budapest' },
    { lon: 21.01, lat: 52.23, label: 'Warsaw' },
    { lon: 14.42, lat: 50.09, label: 'Prague' },
    { lon: 16.37, lat: 48.21, label: 'Vienna' },
]

const map = eurostatmap
    .map('choropleth')
    .nutsLevel(2)
    .title('Population density, 2023')
    .stat({ eurostatDatasetCode: 'demo_r_d3dens', unitText: 'people/km²', filters: { TIME: '2023' } })
    .zoomExtent([1, 1000])
    .build()

map.onBuild(() => {
    capitals.forEach(({ lon, lat, label }) => {
        const [x, y] = eurostatmap.projectToMap(map, lon, lat)
        map.addLocation({
            // Required
            x,
            y,
            // Optional core settings
            id: `capital-${label.toLowerCase()}`, // Auto-generated if omitted
            label,
            shape: 'star', // 'circle'|'square'|'pin'|'diamond'|'cross'|'star'
            radius: 7,
            fill: '#FFD700',
            opacity: 0.9,
            stroke: '#333',
            strokeWidth: 1,
            // Label positioning and styling
            labelOffset: [7, -6], // [dx, dy] from point in px
            labelStyle: {
                fontSize: '12px',
                fontFamily: 'inherit',
                fontWeight: 'normal',
                fill: '#222',
                opacity: 1,
                haloColor: '#fff',
                haloWidth: 3,
                textAnchor: 'start',
            },
        })
    })
}).build()
```

Custom point locations can be read or replaced with _map_.**locations**([*value*]), and managed after the map is built with _map_.**removeLocation**(_id_) (remove one marker by id), _map_.**clearLocations**() (remove all markers) and _map_.**updateLocations**() (redraw the markers).

### Annotations

You can add annotations to the map using d3-svg-annotation objects like so:

```javascript
// see d3-svg-annotation for how to define them:
const annotations = [
    {
        note: {
            label: 'This is an annotation',
            title: 'annotationLabel',
            wrap: 150,
        },
        connector: {
            end: 'dot',
            type: 'curve',
            points: [
                [120, 14],
                [190, 52],
            ],
        },
        x: 370,
        y: 100,
        dy: 120,
        dx: 240,
    },
]

const map = eurostatmap
    .map('choropleth')
    .annotations({
        editMode: false,
        annotations: annotations,
    })
    .build()
```

Besides the d3-svg-annotation note options, a note accepts `textAlign` (`'left'` by default, `'middle'` or `'right'`) to align the title and label lines inside the note box. d3-svg-annotation's own `align` only decides which side of the anchor point the box sits on, so for a note to the left of its point use `align: 'right', textAlign: 'right'` to get a right-aligned block ending at the point.

### Stamps

Stamps are intended to be used to highlight a particular value, usually the EU average:

```javascript
// You can use a pilcrow (¶) as a line break and a tilde(~) as a non-breaking space:
const map = eurostatmap
    .map('choropleth')
    .title('stamp test')
    .stamp({
        x: 230,
        y: 100,
        size: 60,
        text: 'Hello~world¶New~Line¶Another~Line',
        stampColor: '#3792B6',
        textColor: '#3792B6',
        strokeWidth: 2,
    })
    .build()
```

### Footnotes

Specify the text to be shown at the bottom of the map.

By default, hover over or focus **Credits** to see the boundary attribution and disclaimer.
`map.footnoteTooltipText(false)` leaves only the attribution in the Credits tooltip.
`map.footnote(false)` hides the label entirely.

| Method                                    | Type            | Default value                   | Description                                                                                                                         |
| ----------------------------------------- | --------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**footnote**([*value*])             | String or false | Credits                         | The footer label. Hover over or focus Credits to reveal the administrative boundary attribution. Set to false to hide the footnote. |
| _map_ .**footnoteTooltipText**([*value*]) | String or false | The default disclaimer message. | Tooltip content for the footnote. The default Credits also shows boundary attribution. Set to false to omit the configured text.   |
| _map_ .**showSourceLink**([*value*])      | Boolean         | true                            | Shows a link to the source dataset in the bottom right corner. (uses eurostatdatasetcode specified when using the stat() function). Left out when your footnote contains "Source:", unless you call showSourceLink(true). |
| _map_ .**exportAttribution**([*value*]) | String or false | boundary copyright | Notice written in a line below exported PNG and SVG images, in place of "Credits". Not added by default with geometries you supply, or where your own text already names EuroGeographics. |
| _map_.**footnoteWrap**([*value*])         | Number or false | false                           | Wrap the footnote text at this many characters.                                                                                     |
| _map_.**footnotePosition**([*value*])     | Array ([x,y])   | auto                            | Position adjustment of the footnote text.                                                                                           |
| _map_.**footerPadding**([*value*])        | Number          | auto                            | Padding between the map and the footer, in pixels.                                                                                  |
| _map_.**footer**([*value*])               | Boolean         | -                               | Use a separate footer section for the footnote.                                                                                     |

### Eurostat logo and ribbon

| Method                               | Type          | Default value | Description                        |
| ------------------------------------ | ------------- | ------------- | ---------------------------------- |
| _map_.**showEstatLogo**([*value*])   | Boolean       | -             | Show the Eurostat logo.            |
| _map_.**logoWidth**([*value*])       | Number        | _200_         | Width of the logo, in pixels.      |
| _map_.**logoHeight**([*value*])      | Number        | _40_          | Height of the logo, in pixels.     |
| _map_.**logoPosition**([*value*])    | Array ([x,y]) | auto          | Position adjustment of the logo.   |
| _map_.**showEstatRibbon**([*value*]) | Boolean       | -             | Show the Eurostat ribbon banner.   |
| _map_.**ribbonWidth**([*value*])     | Number        | _200_         | Width of the ribbon, in pixels.    |
| _map_.**ribbonHeight**([*value*])    | Number        | _40_          | Height of the ribbon, in pixels.   |
| _map_.**ribbonPosition**([*value*])  | Array ([x,y]) | auto          | Position adjustment of the ribbon. |

## Map legend

Specify the style of the map legend with _map_.**legend**({_parameters_}).

Example:

```javascript
map = eurostatmap.map('choropleth')
	.legend({
		title: "Legend (%)",
		x: 10, y: 120,
		boxOpacity: 1,
        boxPadding: 10
	});
```

| Parameter                       | Type     | Default value    | Description                                                                                                                                                                                                                      |
| ------------------------------- | -------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **svgId**                       | String   | _auto_           | The SVG element where to draw the legend. If not specified, an element is automatically built within the map.                                                                                                                    |
| **title**                       | Text     | _""_             | The legend title.                                                                                                                                                                                                                |
| **position**                    | String   | _auto_           | Corner-based auto-placement. Supported values: `top right`, `top left`, `bottom right`, `bottom left`. When set for top corners and `header(false)` is used, the legend moves down only if it would overlap title/subtitle text. |
| **x**                           | number   | _auto_           | The legend element X position, in case it is embeded within the map. If not specified, an automatic value is computed.                                                                                                           |
| **y**                           | number   | _auto_           | The legend element Y position, in case it is embeded within the map. If not specified, an automatic value is computed.                                                                                                           |
| **subtitle**                    | Text     | _""_             | The legend subtitle.                                                                                                                                                                                                             |
| **width**                       | number   | _150_            | The legend width, in pixels.                                                                                                                                                                                                     |
| **titleFontSize**               | number   | _from CSS_       | The legend title font size (defaults to the `.em-legend-title` CSS class).                                                                                                                                                       |
| **titlePadding**                | number   | _5_              | The padding between the legend title and the legend body.                                                                                                                                                                        |
| **boxOpacity**                  | number   | _0.9_            | The legend box opacity, from 0 to 1. Sets opacity of em-legend-background                                                                                                                                                        |
| **boxPadding**                  | number   | _7_              | The legend box padding. Sets padding of em-legend-background                                                                                                                                                                     |
| **onlyApplyOpacityWhileZoomed** | boolean  | _false_          | Apply `boxOpacity` only while the map is zoomed in. The box is transparent at the initial view. Does not affect hover interactions in the legend.                                                                                |
| **shapeWidth**                  | number   | _25_             | The width of the legend box elements.                                                                                                                                                                                            |
| **shapeHeight**                 | number   | _20_             | The height of the legend box elements.                                                                                                                                                                                           |
| **shapePadding**                | number   | _5_              | The distance between consecutive legend shape elements.                                                                                                                                                                          |
| **labelFontSize**               | number   | _from CSS_       | The legend label font size (defaults to the `.em-legend-label` CSS class).                                                                                                                                                       |
| **labelOffsets**                | Object   | _{x:5,y:5}_      | The distance between the legend box elements and their text label.                                                                                                                                                               |
| **labelFormatter**              | Function | _null_           | A function used to format the values of the legend labels.                                                                                                                                                                       |
| **decimals**                    | number   | _auto_           | The number of decimal places for the legend labels. If undefined, determined from the data.                                                                                                                                      |
| **ascending**                   | boolean  | _true_           | The order of the legend elements. Set to false to invert.                                                                                                                                                                        |
| **noData**                      | boolean  | _true_           | Show the 'no data' legend item.                                                                                                                                                                                                  |
| **noDataText**                  | Text     | _map noDataText_ | The 'no data' label (defaults to the map's `noDataText`).                                                                                                                                                                        |
| **noDataPadding**               | number   | _5_              | The gap between the legend and the 'no data' item.                                                                                                                                                                               |
| **noDataShapeWidth**            | number   | _25_             | The width of the 'no data' legend shape.                                                                                                                                                                                         |
| **noDataShapeHeight**           | number   | _20_             | The height of the 'no data' legend shape.                                                                                                                                                                                        |
| **maxMin**                      | boolean  | _true_           | Show max/min values in legends where applicable.                                                                                                                                                                                 |
| **maxMinLabels**                | string[] | _['','']_        | Labels for the max and min values, when `maxMin` is true.                                                                                                                                                                        |

Not every parameter applies to every legend type: the type-specific sections below list the ones that do, with their own defaults where these differ from the table above.

Maps with several visual variables (proportional symbols, pies, coxcombs, waffles, bar charts, mushrooms, flows, sparklines, stripes) group their legend settings into sub-legend objects (`sizeLegend`, `colorLegend`, ...). Where a sub-legend supports it, set it to `false` to hide it.

For legends of specific map types please refer to their own sections:

- [Choropleth legends](#choropleth-legends)
- [Bivariate choropleth legends](#bivariate-choropleth-legends)
- [Trivariate choropleth legends](#trivariate-choropleth-legends)
- [Venn legends](#venn-legends)
- [Proportional symbol legends](#proportional-symbol-legends)
- [Pie chart legends](#pie-chart-legends)
- [Categorical legends](#categorical-legends)
- [Pattern fill legends](#pattern-fill-legends)
- [Stripe composition legends](#stripe-composition-legends)
- [Sparkline legends](#sparkline-legends)
- [Flow map legends](#flow-map-legends)
- [Coxcomb legends](#coxcomb-legends)
- [Mushroom legends](#mushroom-legends)
- [Waffle chart legends](#waffle-chart-legends)
- [Bar chart legends](#bar-chart-legends)

**Rules every legend follows.** Parts of a legend (titles, size and colour legends, no-data and pattern items) never overlap: a part that would is moved below the one before it, so a small `marginTop` or `titlePadding`, a long title or a large symbol cannot make them collide. Swatches are never closer than their label text is tall, and labels that would touch move onto another row. Any sub-legend (`sizeLegend`, `colorLegend`, `flowWidthLegend`, ...) is left out with `false`.

### Choropleth legends

In addition to [the default legend parameters](#map-legend), choropleth maps have the following specific legend parameters:

| Parameter                             | Type                     | Default value                     | Description                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | ------------------------ | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ascending**                         | String                   | _true_                            | The legend cells order. Set to false to invert.                                                                                                                                                                                                                                                                                                                                                                              |
| **shapeWidth**                        | Number                   | _25_                              | The cell width.                                                                                                                                                                                                                                                                                                                                                                                                              |
| **shapeHeight**                       | Number                   | _20_                              | The cell height.                                                                                                                                                                                                                                                                                                                                                                                                             |
| **sepLineLength**                     | Number                   | _25 (defaults to shapeWidth)_     | The separation line length.                                                                                                                                                                                                                                                                                                                                                                                                  |
| **decimals**                          | String                   | _0_                               | The number of decimal places for the legend labels.                                                                                                                                                                                                                                                                                                                                                                          |
| **labelType**                         | 'ranges' or 'thresholds' | _thresholds_                      | The type of legend labels to be generated.                                                                                                                                                                                                                                                                                                                                                                                   |
| **labelOffsets**                      | Object                   | _{x:3,y:0}_                       | The distance between the legend box elements to the corresponding text label.                                                                                                                                                                                                                                                                                                                                                |
| **labelFormatter**                    | Function                 | _d3.format("." + decimals + "f")_ | A function used to format the values of the legend labels.                                                                                                                                                                                                                                                                                                                                                                   |
| **labels**                            | String[]                 | _null_                            | Manually define the labels to be used in the legend as an array.                                                                                                                                                                                                                                                                                                                                                             |
| **extraItems**                        | Object[]                 | _undefined_                       | Extra rows below the legend for marks the colour legend does not explain, such as the width of custom geometry: `[{ label: '1 m/s', draw: (swatch, { width, height }) => ... }]`, where `swatch` is a d3 selection of a `<g>` one swatch big. |
| **extraTitle**                        | String                   | _undefined_                       | Title above the `extraItems`.                                                                                                                                                                                                  |
| **compareColors**                     | String[]                 | _none_                            | The colours of a second map compared with this one (e.g. by `swipeCompare`), from the lowest class: a second column (or bar) of swatches before the labels, for both vertical 'ranges' and horizontal legends. |
| **alphaLegend**                       | Object or false          | _{}_                              | Value-by-alpha maps: the legend of the opacity, with `title`, `values` (at the faint and the strong end), `labels`, `width` and `color`. `false` leaves it out. |
| **noData**                            | Boolean                  | _true_                            | Show 'no data' style.                                                                                                                                                                                                                                                                                                                                                                                                        |
| **noDataText**                        | String                   | _"No data"_                       | 'No data' text label.                                                                                                                                                                                                                                                                                                                                                                                                        |
| **histogram**                         | Object                   | _undefined_                       | When specified, the legend is shown as a histogram using these settings. See example below.                                                                                                                                                                                                                                                                                                                                  |
| **orientation**                       | String                   | 'vertical'                        | `'vertical'` or `'horizontal'`. Continuous color legend orientation. For discrete (classed) choropleth and proportional-symbol colour legends, `'horizontal'` draws one contiguous low-to-high bar of `width` pixels with threshold labels under the seams (or range labels under each swatch); no-data/category items sit to the right of the bar. `maxMin`/`maxMinLabels` bounds sit at the two ends of the bar, and `pointOfDivergence`/`pointOfDivergenceLabel` draw a vertical line with left/right arrows (see `test/horizontal-legend.html`). |
| **maxMin**                            | Boolean or 'max' or 'min' | _false_                          | When labelType is set to 'thresholds', show a tick for max and min values; `'max'` or `'min'` shows only that bound.                                                                                                                                                                                                                                                                                                                                            |
| **maxMinTickLength**                  | Boolean                  | _this.sepLineLength_              | Tick length for max and min values.                                                                                                                                                                                                                                                                                                                                                                                          |
| **maxMinRegionLabels**                | Array                    | _false_                           | Show the corresponding region names to the max/min values.values.                                                                                                                                                                                                                                                                                                                                                            |
| **maxMinLabels**                      | Array                    | _['','']_                         | Custom labels to show next to max min values.values.                                                                                                                                                                                                                                                                                                                                                                         |
| **ticks**                             | Array                    | _0_                               | Number of tick marks on continuous color legend (set to 0 to disable and just show low/high labels).                                                                                                                                                                                                                                                                                                                         |
| **tickValues**                        | Array                    | _undefined_                       | Values to show next to the ticks.                                                                                                                                                                                                                                                                                                                                                                                            |
| **tickLabels**                        | Array                    | _undefined_                       | Labels to show next to the ticks.                                                                                                                                                                                                                                                                                                                                                                                            |
| **lowLabel**                          | String                   | 'Low'                             | Label for 'low'.                                                                                                                                                                                                                                                                                                                                                                                                             |
| **highLabel**                         | String                   | 'High'                            | Label for 'high'.                                                                                                                                                                                                                                                                                                                                                                                                            |
| **pointOfDivergence**                 | Number                   | undefined                         | The point at which your diverging colour scheme diverges.                                                                                                                                                                                                                                                                                                                                                                    |
| **divergenceValue**                   | Number                   | _undefined_                       | The value the classes diverge from, such as 0, used instead of `pointOfDivergence`: the legend finds where it falls, however the classes are ordered or trimmed. At a class limit the line is drawn there. Inside a class, that class is the middle: no line crosses the legend, its limits are labelled like any other, and the two arrows start from its edges.                                                            |
| **pointOfDivergenceLabel**            | String                   | undefined                         | The label to show at the point of divergence (e.g. 'policy target'). To show two arrows pointing in opposite directions with labels, use the pipe symbol like so: 'Increase \| Decrease'.                                                                                                                                                                                                                                    |
| **divergingLineLength**               | Number                   | undefined                         | Manually override the length of the divergence line.                                                                                                                                                                                                                                                                                                                                                                         |
| **divergingArrowLength**              | Number                   | undefined                         | Manually override the length of the divergence arrows (when using the pipe symbol in your pointOfDivergenceLabel).                                                                                                                                                                                                                                                                                                           |
| **pointOfDivergencePadding**          | Number                   | 7                                 | The amount of padding in pixels between the line of divergence and the other legend elements.                                                                                                                                                                                                                                                                                                                                |
| **showDivergingLine**                 | Boolean                  | _true_                            | Set to false to hide the horizontal divergence line/tick and show only the up/down arrows (when pointOfDivergenceLabel has 2 parts separated by `\|`).                                                                                                                                                                                                                                                                       |
| **divergingLinePadding**              | Number                   | 15                                | Extra gap in pixels added after the longest legend label when computing the diverging line's length, if divergingLineLength isn't explicitly set.                                                                                                                                                                                                                                                                            |
| **pointOfDivergenceLabelsAtExtremes** | Boolean                  | _false_                           | Position the 2 diverging labels near the top/bottom of the whole scale instead of near the divergence point. Unless divergingArrowLength is explicitly set, the arrows stretch to reach near their own label.                                                                                                                                                                                                                |
| **subtitle**                          | String                   | _""_                              | The legend subtitle.                                                                                                                                                                                                                                                                                                                                                                                                         |
| **titlePadding**                      | Number                   | _5_                               | Padding between the legend title and legend body.                                                                                                                                                                                                                                                                                                                                                                            |
| **tickLength**                        | Number                   | _undefined_                       | Length of the threshold ticks.                                                                                                                                                                                                                                                                                                                                                                                               |
| **highlightTolerance**                | Number                   | _undefined_                       | Tolerance used when highlighting the regions that correspond to a hovered legend value.                                                                                                                                                                                                                                                                                                                                      |
| **pointOfDivergenceLabelsStacked**    | Boolean                  | _false_                           | Position the 2 diverging labels above/below their arrowhead (starting at the arrow's x position) instead of beside it, to save horizontal width.                                                                                                                                                                                                                                                                             |

For histogram legends you can use the following settings:

```javascript
.legend({
    title: 'histogram',
    x: 580,
    labelType: 'ranges',
    histogram: {
        height: 150,
        width: 200,
        orientation: 'horizontal',
        showCounts: false,
        showPercentages: true,
        labelRotation: 70,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
    },
})
```

### Bivariate choropleth legends

In addition to [the default legend parameters](#map-legend), bivariate choropleth maps have the following specific legend parameters:

| Parameter                    | Type              | Default value                                                          | Description                                                                                                                                                                           |
| ---------------------------- | ----------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **squareSize**               | number            | _80_                                                                   | The size, in pixel, of the legend square.                                                                                                                                             |
| **rotation**                 | number            | _0_                                                                    | The rotation to apply to the main legend. Recommended values are either 0 or -45                                                                                                      |
| **label1**                   | string            | _"Variable 1"_                                                         | X-axis title. Supports explicit line breaks using `\\n` or `<br>`.                                                                                                                    |
| **label2**                   | string            | _"Variable 2"_                                                         | Y-axis title. Supports explicit line breaks using `\\n` or `<br>`.                                                                                                                    |
| **breaks1**                  | string[]          | _undefined_                                                            | An array of strings shown as axis labels for variable 1                                                                                                                               |
| **breaks2**                  | string[]          | _undefined_                                                            | An array of strings shown as axis labels for variable 2                                                                                                                               |
| **labelFontSize**            | int               | _12_                                                                   | The font size of the legend label.                                                                                                                                                    |
| **noData**                   | boolean           | _true_                                                                 | Show/hide 'no data' style in the legend.                                                                                                                                              |
| **noDataShapeHeight**        | number            | _20_                                                                   | The height, in pixel, of the 'No data' legend shape.                                                                                                                                  |
| **noDataShapeWidth**         | number            | _25_                                                                   | The width, in pixel, of the 'No data' legend shape.                                                                                                                                   |
| **noDataText**               | Text              | _"No data"_                                                            | 'No data' text label.                                                                                                                                                                 |
| **noDataYOffset**            | number            | _15 (45 at rotation -45)_                                              | Add distance between the main legend and the 'no data' item in pixels                                                                                                                 |
| **yAxisLabelsOffset**        | Object            | _{ x: 0, y: 0 }_                                                       | Offset the axis labels that correspond with breaks1                                                                                                                                   |
| **xAxisLabelsOffset**        | Object            | _{ x: 0, y: 0 }_                                                       | Offset the axis labels that correspond with breaks2                                                                                                                                   |
| **yAxisTitleOffset**         | Object            | _{ x: 0, y: 0 }_                                                       | Offset the axis titles                                                                                                                                                                |
| **xAxisTitleOffset**         | Object            | _{ x: 0, y: 0 }_                                                       | Offset the axis titles                                                                                                                                                                |
| **axisArrows**               | boolean or Object | _true_                                                                 | Show both axis arrows, or select axes with `{ x: boolean, y: boolean }`.                                                                                                              |
| **axisArrowsBidirectional**  | boolean or Object | _false_                                                                | Draw arrowheads at both ends of the axis arrows, for both axes or select axes with `{ x: boolean, y: boolean }`.                                                                      |
| **arrowHeight**              | number            | _5_                                                                    | Height of axis arrows                                                                                                                                                                 |
| **arrowWidth**               | number            | _5_                                                                    | Width of axis arrows                                                                                                                                                                  |
| **arrowPadding**             | number            | _12_                                                                   | Padding between arrow and axis label                                                                                                                                                  |
| **tickLength**               | number            | _5_                                                                    | Length of the axis tick marks, in pixels.                                                                                                                                             |
| **axisTitleFontSize**        | number            | _from CSS_                                                             | Font size of the axis titles (defaults to the `.em-bivariate-axis-title` CSS class).                                                                                                  |
| **showAxisExtremes**         | boolean or Object | _true_                                                                 | Show low/high labels on both axes, or select axes with `{ x: boolean, y: boolean }`.                                                                                                  |
| **axisExtremes**             | Object            | _{ x: { low: "Low", high: "High" }, y: { low: "Low", high: "High" } }_ | Labels shown at low/high ends of x and y axes.                                                                                                                                        |
| **annotations**              | Object            | _undefined_                                                            | Optional corner annotation text: topLeft, topRight, bottomLeft, bottomRight. Supports line breaks with `<br>`/`<br/>` or a newline.                                                   |
| **annotationLineLength**     | number or Object  | _18_                                                                   | Length of corner annotation callout lines (pixels). Use a number for all corners or an object with topLeft, topRight, bottomLeft, bottomRight.                                        |
| **annotationOffsets**        | Object            | _auto_                                                                 | Annotation label offsets. Use `{ x, y }` for all corners or per-corner objects: `topLeft`, `topRight`, `bottomLeft`, `bottomRight`, each with `{ x, y }`.                             |
| **annotationLineEndOffsets** | Object            | _{ x: 0, y: 0 }_                                                       | Extra offset applied to where each leader line meets its annotation label. Supports global `{ x, y }` or per-corner `{ topLeft, topRight, bottomLeft, bottomRight }` with `{ x, y }`. |

### Trivariate choropleth legends

In addition to [the default legend parameters](#map-legend), trivariate choropleth maps have the following specific legend parameters:

| Parameter                   | Type                       | Default value                                  | Description                                                            |
| --------------------------- | -------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------- |
| **width**                   | number                     | _160_                                          | Width of the legend in pixels.                                         |
| **height**                  | number                     | _160_                                          | Height of the legend in pixels.                                        |
| **padding**                 | Object                     | _{ top: 50, right: 50, bottom: 10, left: 50 }_ | Padding around the ternary plot.                                       |
| **type**                    | 'continuous' or 'discrete' | _'continuous'_                                 | Ternary plot type.                                                     |
| **labels**                  | string[3]                  | _['Variable 1', 'Variable 2', 'Variable 3']_   | Axis corner labels.                                                    |
| **labelPosition**           | 'corner' or 'edge'         | _'edge'_                                       | Where the axis labels are placed.                                      |
| **showCenter**              | boolean                    | _true_                                         | Show the center point and guide lines.                                 |
| **centerLabel**             | string or false            | _'Average'_                                    | Label of the center annotation; false for none.                        |
| **centerAnnotationOffsets** | Object                     | _undefined_                                    | Offsets `{ labelX, labelY, curveX, curveY }` of the center annotation. |
| **showLines**               | boolean                    | _false_                                        | Show grid lines.                                                       |
| **gridBreaks**              | number                     | _5_                                            | Number of major grid breaks.                                           |
| **minorSubdivisions**       | number                     | _5_                                            | Number of minor grid subdivisions between major grid lines.            |
| **colorTarget**             | 'triangles' or 'points'    | _'points'_                                     | Whether colour is applied to the triangles or to the data points.      |
| **showData**                | boolean                    | _true_                                         | Render the data points.                                                |
| **triangleTooltipFunction** | Function or false          | _built in_                                     | With `colorTarget: 'triangles'`, the tooltip of a colour of the triangle: `(info, map) => html`, where `info` has `color`, `ids`, `count`, `shares` (average composition of those regions), `average` (the centre) and `labels`. By default it counts the regions and compares their composition with the centre. `false` for no tooltip. |

#### Venn legends

The diagram labels each variable with its threshold. Hover over a circle segment or intersection to highlight regions in that exact class. Hover over or focus a variable label to highlight all regions that meet its threshold.

| Option | Default | Description |
| --- | --- | --- |
| **labels** | Stat labels or keys | Override the visible labels in encoding order. |
| **vennRadius** | 26 | Radius of the Venn diagram circles in SVG pixels. |

### Proportional symbol legends

In addition to [the default legend parameters](#map-legend), proportional symbol maps have the following specific legend parameters:
Use `sizeLegend` for symbol size and the percentage-ring callout, and `colorLegend` for symbol colour.

| Parameter               | Type    | Default value | Description                                                                                     |
| ----------------------- | ------- | ------------- | ----------------------------------------------------------------------------------------------- |
| _map_.**ascending**     | Boolean | _false_       | The order of the legend elements. Set to true to invert.                                        |
| _map_.**labelFontSize** | Number  | _12_          | The font size of the legend labels                                                              |
| _map_.**sizeLegend**    | Object  | see below     | The configuration object of the legend which illustrates the values of different symbol sizes   |
| _map_.**colorLegend**   | Object  | see below     | The configuration object of the legend which illustrates the values of different symbol colours |

**sizeLegend**

The following parameters are properties of the sizeLegend object:

| Parameter            | Type     | Default value                     | Description                                                                                   |
| -------------------- | -------- | --------------------------------- | --------------------------------------------------------------------------------------------- |
| **title**            | String   | _null_                            | Title of the size legend                                                                      |
| **titlePadding**     | Number   | _15_                              | Padding between the legend title and legend body                                              |
| **values**           | Number   | _undefined_                       | Manually set the raw data values to be used in the legend                                     |
| **cellNb**           | Number   | _3_                               | Number of symbols to be shown in the legend (when values are not set manually)                |
| **shapePadding**     | Number   | _15_                              | The padding between consecutive legend shape elements                                         |
| **shapeOffsets**     | Object   | _{x:0, y:0}_                      | The offset applied to the shape elements in the legend. Applicable for use with psCustomSVG() |
| **shapeFill**        | String   | _white_                           | The colour of the symbols in the size legend. If unspecified, the colour of psFill() is used. |
| **labelOffsets**     | Object   | _{x:10, y:0}_                     | The distance between the legend box elements to the corresponding text label.                 |
| **decimals**         | Number   | _0_                               | The number of decimals for each label.                                                        |
| **labelFormatter**   | Function | _d3.format("." + decimals + "f")_ | A function used to format the values of the legend labels.                                    |
| **subtitle**         | String   | _null_                            | Subtitle displayed below the title.                                                           |
| **shapeStroke**      | String   | _undefined_                       | The stroke colour of the symbols in the size legend.                                          |
| **shapeStrokeWidth** | Number   | _undefined_                       | The stroke width of the symbols in the size legend.                                           |
| **labels**           | String[] | _null_                            | User-defined labels, one for each size.                                                       |
| **ringLabel**        | String or false | _'Share (%)'_                 | Label for the half-filled ring on the largest circle when `ring` is encoded. Set to false to hide the callout and sample. |
| **signKey**          | Boolean  | _true_                            | Explain the two signs when the data has negative values.                                      |
| **positiveText**     | String   | _'Positive'_                      | Label of positive values in that key.                                                         |
| **negativeText**     | String   | _'Negative'_                      | Label of negative values in that key.                                                         |
| **followZoom** | Boolean | _false_ | Spikes and arrows: after a zoom the key shows them as large as they now are on the map, labelled with the smaller values which look that large. |
| **shaftWidth** | Number | _as on the map_ | Arrows: the width of the shafts in the key of lengths, where those of the map are too thin to read. |
| **angleTitle**, **angleLabelFormatter** | String, Function | _none_ | Arrows with the `rotation` encoding: the title and number format of the dial of directions. |
| **dialFill**, **angleEndLabels**, **angleSideLabels** | String, Array | _none_ | The dial of directions in one colour (where the colours of the arrows mean something else than the direction), the words under its two ends (`angleEndLabels`) and, in muted text, above them (`angleSideLabels`), `[lowest, highest]`. |
| **widthTitle**, **widthValues**, **widthLabelFormatter** | String, Array, Function | _none_ | Arrows with the `width` encoding: the title, values and number format of the key of widths. |
| **noData**           | Boolean  | _false_                           | Show a 'no data' legend item in the size legend.                                              |
| **noDataText**       | String   | _'No data'_                       | Text shown in the 'no data' legend item in the size legend.                                   |

**colorLegend**

The following parameters are properties of the colorLegend object:

| Parameter                             | Type     | Default value                     | Description                                                                                                                                                                                                   |
| ------------------------------------- | -------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **title**                             | String   | _null_                            | Title of the size legend                                                                                                                                                                                      |
| **titlePadding**                      | Number   | _10_                              | Padding between the legend title and legend body                                                                                                                                                              |
| **marginTop**                         | Number   | _30_                              | Margin top in pixels. Distance between size and color legends                                                                                                                                                 |
| **vennRadius**                        | Number   | _26_                              | [Nested circles](#nested-circles) only: radius of the circles of the Venn diagram of the colours, in pixels. |
| **shapeWidth**                        | Number   | _25 (base shapeWidth)_            | The width of the legend box elements                                                                                                                                                                          |
| **shapeHeight**                       | Number   | _20 (base shapeHeight)_           | The height of the legend box elements                                                                                                                                                                         |
| **shapePadding**                      | Number   | _1_                               | The padding between consecutive legend shape elements                                                                                                                                                         |
| **labelOffsets**                      | Object   | _{x:3,y:0}_                       | The distance between the legend box elements to the corresponding text label.                                                                                                                                 |
| **decimals**                          | Number   | _0_                               | The number of decimals for each label.                                                                                                                                                                        |
| **labelFormatter**                    | Function | _d3.format("." + decimals + "f")_ | A function used to format the values of the legend labels.                                                                                                                                                    |
| **labels**                            | Array    | _undefined_                       | Specify your own legend labels as an array of strings.                                                                                                                                                        |
| **noData**                            | Boolean  | _true_                            | Show a legend element that represents "no data" values.                                                                                                                                                       |
| **noDataText**                        | String   | _No data_                         | No data element label text.                                                                                                                                                                                   |
| **sepLineLength**                     | Number   | _25 (base shapeWidth)_            | The length of the separation line between classes.                                                                                                                                                            |
| **subtitle**                          | String   | _null_                            | Subtitle displayed below the title.                                                                                                                                                                           |
| **labelType**                         | String   | _thresholds_                      | `'thresholds'` or `'ranges'` labels.                                                                                                                                                                          |
| **tickLength**                        | Number   | _5_                               | Length of the threshold ticks.                                                                                                                                                                                |
| **sepLineStroke**                     | String   | _black_                           | The colour of the separation line between classes.                                                                                                                                                            |
| **sepLineStrokeWidth**                | Number   | _1_                               | The width of the separation line between classes.                                                                                                                                                             |
| **maxMin**                            | Boolean  | _false_                           | When labelType is 'thresholds', show a hoverable tick for the max/min values - hovering highlights the matching symbol on the map.                                                                            |
| **maxMin** values `'max'`, `'min'`; **maxMinLabels**, **maxMinRegionLabels**, **maxMinTickLength** | | | With `maxMin`, `'max'` or `'min'` shows only that bound; `maxMinLabels` (`[lower, upper]` text such as units), `maxMinRegionLabels` (add the region's name) and `maxMinTickLength` work as in the choropleth legend. |
| **pointOfDivergence**                 | Number   | _undefined_                       | For a diverging classificationMethod (e.g. on multivariate/bivariate proportional-symbol maps), the class index at which your diverging colour scheme diverges.                                               |
| **divergenceValue**                   | Number   | _undefined_                       | The value the classes diverge from, such as 0, used instead of `pointOfDivergence`: the legend finds where it falls, however the classes are ordered or trimmed. At a class limit the line is drawn there. Inside a class, that class is the middle: no line crosses the legend, its limits are labelled like any other, and the two arrows start from its edges. |
| **pointOfDivergenceLabel**            | String   | _undefined_                       | The label to show at the point of divergence. Use the pipe symbol for two arrows pointing in opposite directions, e.g. `'Increase \| Decrease'`.                                                              |
| **divergingLineLength**               | Number   | _undefined_                       | Manually override the length of the divergence line.                                                                                                                                                          |
| **divergingArrowLength**              | Number   | _undefined_                       | Manually override the length of the divergence arrows (when using the pipe symbol in pointOfDivergenceLabel).                                                                                                 |
| **pointOfDivergencePadding**          | Number   | _7_                               | Padding in pixels between the line of divergence and the other legend elements.                                                                                                                               |
| **showDivergingLine**                 | Boolean  | _true_                            | Set to false to hide the horizontal divergence line/tick and show only the up/down arrows.                                                                                                                    |
| **divergingLinePadding**              | Number   | _15_                              | Extra gap in pixels added after the longest legend label when computing the diverging line's length, if divergingLineLength isn't explicitly set.                                                             |
| **pointOfDivergenceLabelsAtExtremes** | Boolean  | _false_                           | Position the 2 diverging labels near the top/bottom of the whole scale instead of near the divergence point. Unless divergingArrowLength is explicitly set, the arrows stretch to reach near their own label. |
| **pointOfDivergenceLabelsStacked**    | Boolean  | _false_                           | Position the 2 diverging labels above/below their arrowhead instead of beside it, to save horizontal width.                                                                                                   |

### Pie chart legends

| Method                             | Type   | Default value | Description                                                                                   |
| ---------------------------------- | ------ | ------------- | --------------------------------------------------------------------------------------------- |
| _map_.**labelFontSize**([*value*]) | int    | _12_          | Font size of the legend label.                                                                |
| _map_.**sizeLegend**               | Object | see below     | The configuration object of the legend which illustrates the values of different pie sizes.   |
| _map_.**colorLegend**              | Object | see below     | The configuration object of the legend which illustrates the values of different pie colours. |

**sizeLegend**

The following parameters are properties of the **sizeLegend** object:

| Parameter          | Type     | Default value             | Description                                                                                                                    |
| ------------------ | -------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **title**          | String   | _null_                    | Title of the size legend.                                                                                                      |
| **titlePadding**   | Number   | _14_                      | Padding between the legend title and legend body.                                                                              |
| **values**         | Array    | auto (max and min radius) | The values used to size the pie charts in the legend. If unspecified, the highest and lowest values shown on the map are used. |
| **labelFormatter** | Function | _undefined_               | A function used to format the legend labels.                                                                                   |
| **noData**         | Boolean  | _false_                   | Show a 'no data' item in the size legend.                                                                                      |
| **noDataText**     | String   | _'No data'_               | 'No data' label text.                                                                                                          |

**colorLegend**

The following parameters are properties of the **colorLegend** object:

| Parameter        | Type    | Default value | Description                                                               |
| ---------------- | ------- | ------------- | ------------------------------------------------------------------------- |
| **title**        | String  | _null_        | Title of the colour legend.                                               |
| **titlePadding** | Number  | _10_          | Padding between the legend title and legend body.                         |
| **marginTop**    | Number  | _33_          | Margin top (distance from the size legend), in pixels.                    |
| **shapeWidth**   | number  | _25_          | Width of the legend box elements.                                         |
| **shapeHeight**  | number  | _20_          | Height of the legend box elements.                                        |
| **shapePadding** | number  | _1_           | Distance between consecutive legend box elements.                         |
| **labelOffsets** | Object  | _{x:5,y:5}_   | Distance between the legend box elements to the corresponding text label. |
| **order** | Array | all | Category codes to list, in this order, e.g. only those which can be seen on the map. |
| **noData**       | boolean | _true_        | Show/hide 'no data' legend box element.                                   |
| **noDataText**   | string  | _"No data"_   | 'No data' label text.                                                     |

Both `sizeLegend` and `colorLegend` can be set to `false` to hide them.

### Categorical legends

| Parameter         | Type    | Default value | Description                                                                                                                                           |
| ----------------- | ------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **shapeWidth**    | int     | _25_          | The cell width.                                                                                                                                       |
| **shapeHeight**   | int     | _20_          | The cell height.                                                                                                                                      |
| **shapePadding**  | number  | _5_           | The distance between consecutive legend elements                                                                                                      |
| **labelFontSize** | int     | _14_          | The label font size (from the `.em-legend-label` CSS class).                                                                                          |
| **labelOffsets**  | Object  | _{x:5,y:5}_   | The distance between the legend box elements to the corresponding text label.                                                                         |
| **noData**        | boolean | _true_        | Show 'no data' style.                                                                                                                                 |
| **noDataText**    | Text    | _"No data"_   | 'No data' text label.                                                                                                                                 |
| **order**         | array   | _"undefined"_ | The order in which the legend classes should be drawn. E.g. ['urb','int','rur']. If left undefined, eurostatmap will order the classes automatically. |

### Pattern fill legends

Maps using _map_.**patternFill**(_config_) to hatch, cross-hatch or dot specific regions (e.g. to flag missing or estimated data) get an extra legend item for each pattern that has a `legendLabel`, appended below the main legend. Hovering an item highlights the matching regions. The item size follows the base `shapeWidth`, `shapeHeight` and `shapePadding` legend parameters; there are no pattern-specific legend parameters.

_map_.**patternFill**([*value*]) accepts one object or an array of objects with the following properties:

| Parameter         | Type     | Default value | Description                                                                                                            |
| ----------------- | -------- | ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **regionIds**     | String[] | _undefined_   | The ids of the regions to apply the pattern to.                                                                        |
| **pattern**       | String   | _'hatching'_  | `'hatching'`, `'crosshatch'`, `'dots'`, or the id of a `customPattern`.                                                |
| **color**         | String   | _'#000'_      | Stroke/dot colour of the pattern.                                                                                      |
| **strokeWidth**   | Number   | _1_           | Stroke width (hatching/crosshatch) or dot radius (dots).                                                               |
| **spacing**       | Number   | _8_           | Distance between repeated pattern elements, in pixels.                                                                 |
| **customPattern** | String   | _undefined_   | Raw SVG markup of a custom `<pattern>` element, which must have an `id` attribute. Used instead of a built-in pattern. |
| **legendLabel**   | String   | _undefined_   | Label of the pattern in the legend. Patterns without a label are left out of the legend.                               |
| **legendBackground** | String | _undefined_ | Fill drawn behind the pattern in the legend swatch; set it to the patterned regions' fill so the swatch matches the map. |

```javascript
map.patternFill([{ pattern: 'hatching', regionIds: ['DE', 'FR'], color: '#333', legendLabel: 'Estimated' }])
```

### Stripe composition legends

In addition to [the default legend parameters](#map-legend), stripe composition maps have a **colorLegend** object (set it to `false` to hide it) with the following parameters:

| Parameter        | Type    | Default value      | Description                                                           |
| ---------------- | ------- | ------------------ | --------------------------------------------------------------------- |
| **title**        | String  | _null_             | Title of the colour legend.                                           |
| **titlePadding** | Number  | _10_               | Padding between the legend title and legend body.                     |
| **marginTop**    | Number  | _33_               | Margin top in pixels.                                                 |
| **labelOffsets** | Object  | _{x:5,y:5}_        | Distance between the legend box elements and the corresponding label. |
| **shapeWidth**   | Number  | _25_               | Width of the legend box elements.                                     |
| **shapeHeight**  | Number  | _20_               | Height of the legend box elements.                                    |
| **shapePadding** | Number  | _1_                | Distance between consecutive legend box elements.                     |
| **order** | Array | all | Category codes to list, in this order, e.g. only those which can be seen on the map. |
| **noData**       | Boolean | _true_             | Show/hide the 'no data' legend box element.                           |
| **noDataText**   | String  | _map.noDataText()_ | 'No data' label text.                                                 |

### Sparkline legends

In addition to [the default legend parameters](#map-legend), sparkline maps have the following legend objects:

**scaleLegend**

Illustrates the Y-axis scale of the sparklines.

| Parameter            | Type     | Default value                | Description                                                                |
| -------------------- | -------- | ---------------------------- | -------------------------------------------------------------------------- |
| **title**            | String   | _null_                       | Title of the scale legend.                                                 |
| **titlePadding**     | Number   | _5_                          | Padding between the title and the chart.                                   |
| **showExampleChart** | Boolean  | _false_                      | Show an example sparkline built from averaged data.                        |
| **showAllSeries**    | Boolean  | _false_                      | Plot every region's series with axes. By default the legend is a key: one example line between the lowest and highest values, with the first and last date. |
| **showMaxRegion**    | Boolean  | _true_                       | Show the region with the maximum value.                                    |
| **exampleData**      | Number[] | _null_                       | Custom example data for the sparkline. If null, averaged data is used.     |
| **tickCount**        | Number   | _5_                          | Number of ticks on the Y axis.                                             |
| **tickFormat**       | Function | _null_                       | Custom format function for the Y axis tick values.                         |
| **showXAxis**        | Boolean  | _true_                       | Show the X axis with date labels.                                          |
| **xAxisRotation**    | Number   | _-45_                        | Rotation angle of the X axis labels, in degrees.                           |
| **xAxisTickStep**    | Number   | _1_                          | Step for showing X axis ticks (1 = every tick, 2 = every other tick, ...). |
| **margin**           | Object   | _the map's sparkline margin_ | Margins `{ top, right, bottom, left }` around the sparkline cell.          |
| **lineOpacity**      | Number   | _0.5_                        | Opacity of the sparkline.                                                  |
| **lineStrokeWidth**  | Number   | _1_                          | Stroke width of the sparkline.                                             |

**colorLegend**

An optional categorical legend explaining the sparkline line/area colour rules. Set to `false` to hide.

| Parameter        | Type    | Default value | Description                                                  |
| ---------------- | ------- | ------------- | ------------------------------------------------------------ |
| **show**         | Boolean | _false_       | Show the colour legend.                                      |
| **title**        | String  | _null_        | Title of the colour legend.                                  |
| **titlePadding** | Number  | _10_          | Padding between the title and legend body.                   |
| **marginTop**    | Number  | _8_           | Margin top in pixels.                                        |
| **itemGap**      | Number  | _2_           | Gap between legend items.                                    |
| **swatchWidth**  | Number  | _auto_        | Width of the colour swatches.                                |
| **swatchHeight** | Number  | _auto_        | Height of the colour swatches.                               |
| **labelOffsetX** | Number  | _auto_        | Horizontal offset of the labels.                             |
| **items**        | Array   | _[]_          | The legend items, as `[{ color: '#hex', label: '>= 12%' }]`. |

**noDataLegend**

| Parameter | Type    | Default value | Description                                                    |
| --------- | ------- | ------------- | -------------------------------------------------------------- |
| **show**  | Boolean | _true_        | Show the 'no data' legend item. Or `false` to hide the legend. |
| **text**  | String  | _'No data'_   | 'No data' label text.                                          |

### Flow map legends

In addition to [the default legend parameters](#map-legend), flow maps can show up to four legends, each configured with its own object: **flowWidthLegend**, **nodeSizeLegend**, **flowColorLegend** and **regionColorLegend**.

**flowWidthLegend**

| Parameter          | Type                       | Default value  | Description                                                |
| ------------------ | -------------------------- | -------------- | ---------------------------------------------------------- |
| **title**          | String                     | _null_         | Title of the flow width legend.                            |
| **titlePadding**   | Number                     | _8_            | Gap between the title and the labels below it.            |
| **marginTop**      | Number                     | _15_           | Margin top in pixels.                                      |
| **values**         | Number[]                   | _null_         | Values to show. If null, they are generated automatically. |
| **labels**         | String[]                   | _null_         | Manually override the labels.                              |
| **labelFormatter** | Function                   | _undefined_    | A function used to format the labels.                      |
| **color**          | String                     | _'#616161'_    | Colour of the flow lines in the legend.                    |
| **orientation**    | 'horizontal' or 'vertical' | _'horizontal'_ | Orientation of the legend.                                 |
| **segments**       | Number                     | _3_            | Number of segments to display.                             |
| **width**          | Number                     | _150_          | Width of the legend in pixels.                             |
| **lineLength**     | Number                     | _40_           | Length in pixels of each sample line of a vertical legend. |
| **maxMin**         | Boolean                    | _false_        | Show max/min labels.                                       |

**nodeSizeLegend**

| Parameter          | Type     | Default value | Description                                                |
| ------------------ | -------- | ------------- | ---------------------------------------------------------- |
| **title**          | String   | _null_        | Title of the node size legend.                             |
| **titlePadding**   | Number   | _25_          | Padding between the title and legend body.                 |
| **marginTop**      | Number   | _20_          | Margin top in pixels.                                      |
| **values**         | Number[] | _null_        | Values to show. If null, they are generated automatically. |
| **labels**         | String[] | _null_        | Manually override the labels.                              |
| **labelFormatter** | Function | _undefined_   | A function used to format the labels.                      |

**flowColorLegend**

| Parameter        | Type    | Default value | Description                                                            |
| ---------------- | ------- | ------------- | ---------------------------------------------------------------------- |
| **title**        | String  | _null_        | Title of the flow colour legend.                                       |
| **titlePadding** | Number  | _0_           | Padding between the title and legend body.                             |
| **marginTop**    | Number  | _50_          | Margin top in pixels.                                                  |
| **shapePadding** | Number  | _0_           | Vertical gap between swatches (0 = contiguous, like the choropleth legend). |
| **items**        | Array   | _undefined_   | Entries `[{ label, color, key? }]` for a custom colour function. Hover highlights routes on this map by destination ID when a key is supplied, or by route colour otherwise. |
| **ticks**        | Boolean | _false_       | Use the labels as ticks.                                               |
| **orientation**  | 'vertical' or 'horizontal' | _'vertical'_ | `'horizontal'` draws one bar of contiguous swatches, low to high, like the horizontal choropleth legend. |
| **width**        | Number  | _the legend width_ | Width of the bar of a horizontal legend, in pixels.                |
| **labels**       | Array   | _null_        | A threshold scale, as in the choropleth legend: labels at the boundaries between the classes, one fewer than the `items` (the item labels are then not shown). |
| **maxMin**       | Boolean | _false_       | Show the lower and upper bound under the two ends of a horizontal bar. |
| **maxMinLabels** | String[] | _null_       | `[lower bound, upper bound]` labels, shown when `maxMin` is true.      |

The legend parts never overlap: the title, the labels and the lines are stacked from measured sizes, and labels that would touch move onto a second row.

**regionColorLegend**

| Parameter        | Type     | Default value              | Description                                |
| ---------------- | -------- | -------------------------- | ------------------------------------------ |
| **title**        | String   | _null_                     | Title of the region colour legend.         |
| **titlePadding** | Number   | _15_                       | Padding between the title and legend body. |
| **marginTop**    | Number   | _40_                       | Margin top in pixels.                      |
| **labels**       | String[] | _['Exporter', 'Importer']_ | Labels of the region types.                |

### Coxcomb legends

In addition to [the default legend parameters](#map-legend), coxcomb maps have a **sizeLegend**, a **colorLegend** and a **timeLegend** object.

**sizeLegend**

| Parameter          | Type     | Default value | Description                                                |
| ------------------ | -------- | ------------- | ---------------------------------------------------------- |
| **title**          | String   | _null_        | Title of the size legend.                                  |
| **titlePadding**   | Number   | _15_          | Padding between the title and legend body.                 |
| **values**         | Number[] | _null_        | Values to show. If null, they are generated automatically. |
| **labels**         | String[] | _null_        | Custom labels for the values.                              |
| **labelFormatter** | Function | _null_        | A function used to format the labels.                      |

**colorLegend**

| Parameter        | Type    | Default value | Description                                                           |
| ---------------- | ------- | ------------- | --------------------------------------------------------------------- |
| **title**        | String  | _null_        | Title of the colour legend.                                           |
| **titlePadding** | Number  | _15_          | Padding between the title and legend body.                            |
| **marginTop**    | Number  | _23_          | Margin top in pixels.                                                 |
| **labelOffsets** | Object  | _{x:5,y:5}_   | Distance between the legend box elements and the corresponding label. |
| **shapeWidth**   | Number  | _25_          | Width of the colour swatches.                                         |
| **shapeHeight**  | Number  | _20_          | Height of the colour swatches.                                        |
| **shapePadding** | Number  | _1_           | Distance between consecutive swatches.                                |
| **noData**       | Boolean | _true_        | Show a 'no data' item.                                                |
| **noDataText**   | String  | _'No data'_   | 'No data' label text.                                                 |

**timeLegend**

| Parameter        | Type   | Default value | Description                                  |
| ---------------- | ------ | ------------- | -------------------------------------------- |
| **title**        | String | _null_        | Title of the time legend.                    |
| **titlePadding** | Number | _15_          | Padding between the title and legend body.   |
| **marginTop**    | Number | _20_          | Margin top in pixels.                        |
| **radius**       | Number | _35_          | Radius of the time legend circle, in pixels. |

### Mushroom legends

In addition to [the default legend parameters](#map-legend), mushroom maps have a **sizeLegend** and a **colorLegend** object.

**sizeLegend**

| Parameter        | Type     | Default value | Description                                                              |
| ---------------- | -------- | ------------- | ------------------------------------------------------------------------ |
| **title**        | String   | _''_          | Title of the size legend.                                                |
| **titlePadding** | Number   | _5_           | Padding between the title and legend body.                               |
| **marginTop**    | Number   | _15_          | Margin top in pixels.                                                    |
| **values**       | Number[] | _undefined_   | Raw data values to show (when using a single scale).                     |
| **valuesV1**     | Number[] | _undefined_   | Raw data values for the variable 1 side (when using independent scales). |
| **valuesV2**     | Number[] | _undefined_   | Raw data values for the variable 2 side (when using independent scales). |
| **labels**       | String[] | _null_        | Custom labels for the values.                                            |
| **labelsV1**     | String[] | _null_        | Custom labels for the variable 1 side.                                   |
| **labelsV2**     | String[] | _null_        | Custom labels for the variable 2 side.                                   |
| **shapePadding** | Number   | _2_           | Vertical spacing between legend items.                                   |
| **labelOffsets** | Object   | _{x:5,y:0}_   | Distance between the legend elements and the corresponding label.        |

**colorLegend**

| Parameter        | Type      | Default value               | Description                                                        |
| ---------------- | --------- | --------------------------- | ------------------------------------------------------------------ |
| **title**        | String    | _''_                        | Title of the colour legend.                                        |
| **titlePadding** | Number    | _5_                         | Padding between the title and legend body.                         |
| **marginTop**    | Number    | _5_                         | Margin top in pixels.                                              |
| **labelOffsets** | Object    | _{x:5,y:5}_                 | Distance between the legend elements and the corresponding label.  |
| **labels**       | String[2] | _the stat datasets' labels_ | Custom labels of the two colour swatches (variable 1, variable 2). |

### Waffle chart legends

In addition to [the default legend parameters](#map-legend), waffle chart maps have a **sizeLegend** and a **colorLegend** object (set the colour legend to `false` to hide it).

**sizeLegend**

| Parameter          | Type     | Default value | Description                                                |
| ------------------ | -------- | ------------- | ---------------------------------------------------------- |
| **title**          | String   | _null_        | Title of the size legend.                                  |
| **titlePadding**   | Number   | _10_          | Padding between the title and legend body.                 |
| **values**         | Number[] | _null_        | Values to show. If null, they are generated automatically. |
| **labelFormatter** | Function | _undefined_   | A function used to format the labels.                      |
| **gridSize**       | Number   | _5_           | Grid size of the example waffles (5 means 5x5 = 25 cells). |
| **cellPadding**    | Number   | _0.5_         | Padding between cells of the example waffles, in pixels.   |
| **noData**         | Boolean  | _false_       | Show a 'no data' item.                                     |
| **noDataText**     | String   | _'No data'_   | 'No data' label text.                                      |

**colorLegend**

| Parameter        | Type    | Default value | Description                                                           |
| ---------------- | ------- | ------------- | --------------------------------------------------------------------- |
| **title**        | String  | _null_        | Title of the colour legend.                                           |
| **titlePadding** | Number  | _10_          | Padding between the title and legend body.                            |
| **marginTop**    | Number  | _33_          | Margin top (distance from the size legend), in pixels.                |
| **labelOffsets** | Object  | _{x:5,y:5}_   | Distance between the legend box elements and the corresponding label. |
| **shapeWidth**   | Number  | _25_          | Width of the colour swatches.                                         |
| **shapeHeight**  | Number  | _20_          | Height of the colour swatches.                                        |
| **shapePadding** | Number  | _1_           | Distance between consecutive swatches.                                |
| **noData**       | Boolean | _true_        | Show a 'no data' item.                                                |
| **noDataText**   | String  | _'No data'_   | 'No data' label text.                                                 |

### Bar chart legends

In addition to [the default legend parameters](#map-legend), bar chart maps have a **sizeLegend**, a **widthLegend** (grouped bars with data-driven width only) and a **colorLegend** object. The size and colour legends can be set to `false` to hide them. The legend adapts to the map's bar type (stacked or grouped).

**sizeLegend**

| Parameter          | Type     | Default value | Description                                         |
| ------------------ | -------- | ------------- | --------------------------------------------------- |
| **title**          | String   | _null_        | Title of the size legend.                           |
| **titlePadding**   | Number   | _10_          | Padding between the title and legend body.          |
| **values**         | Number[] | _null_        | Values to show. If null, `[min, mid, max]` is used. |
| **labelFormatter** | Function | _undefined_   | A function used to format the labels.               |
| **noData**         | Boolean  | _false_       | Show a 'no data' item.                              |
| **noDataText**     | String   | _'No data'_   | 'No data' label text.                               |
| **offsetX**        | Number   | _10_          | Horizontal offset of the legend content, in pixels. |

**widthLegend**

| Parameter          | Type     | Default value | Description                                                |
| ------------------ | -------- | ------------- | ---------------------------------------------------------- |
| **title**          | String   | _'Bar width'_ | Title of the width legend.                                 |
| **titlePadding**   | Number   | _10_          | Padding between the title and legend body.                 |
| **marginTop**      | Number   | _20_          | Margin top (distance from the size legend), in pixels.     |
| **barHeight**      | Number   | _8_           | Height of the example bars, in pixels.                     |
| **offsetX**        | Number   | _10_          | Horizontal offset of the legend content, in pixels.        |
| **values**         | Number[] | _null_        | Values to show. If null, `[max, mid, 10% of max]` is used. |
| **labelFormatter** | Function | _undefined_   | A function used to format the labels.                      |

**colorLegend**

| Parameter        | Type    | Default value | Description                                                           |
| ---------------- | ------- | ------------- | --------------------------------------------------------------------- |
| **title**        | String  | _null_        | Title of the colour legend.                                           |
| **titlePadding** | Number  | _10_          | Padding between the title and legend body.                            |
| **marginTop**    | Number  | _20_          | Margin top (distance from the size legend), in pixels.                |
| **labelOffsets** | Object  | _{x:5,y:5}_   | Distance between the legend box elements and the corresponding label. |
| **shapeWidth**   | Number  | _25_          | Width of the colour swatches.                                         |
| **shapeHeight**  | Number  | _20_          | Height of the colour swatches.                                        |
| **shapePadding** | Number  | _1_           | Distance between consecutive swatches.                                |
| **noData**       | Boolean | _true_        | Show a 'no data' item.                                                |
| **noDataText**   | String  | _'No data'_   | 'No data' label text.                                                 |

## Ranked bar chart

Choropleth-classified maps (choropleth, and proportional symbols with a colour encoding) can show a ranked bar chart: one horizontal bar per region, sorted by value and labelled with the region id and value. Bars use the region's class colour. Above an internal region-count threshold, a histogram distribution view is shown instead. The chart is separate from the legend, with its own position, and can be rendered into a different container or SVG: set it with _map_.**rankedBarChart**({_parameters_}) (or `false` to remove it), and refresh it with _map_.**updateRankedBarChart**().

```javascript
map.rankedBarChart({ position: 'bottom left', title: 'Ranking', countryGroup: 'eu', height: 400 })
```

| Parameter                       | Type                               | Default value | Description                                                                                                                                |
| ------------------------------- | ---------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **svgId**                       | String                             | _auto_        | The SVG element where to draw the chart. Can be completely different from the legend's.                                                    |
| **x**, **y**                    | number                             | _auto_        | The chart position.                                                                                                                        |
| **position**                    | String                             | _auto_        | Corner-based auto-placement: `top right`, `top left`, `bottom right`, `bottom left`. Manual x/y take precedence.                           |
| **width**                       | number                             | _150_         | Approximate box width, used only as a fallback for corner auto-placement without x/y.                                                      |
| **height**                      | number                             | _undefined_   | Maximum total height. If the bars would be taller, bar height and font size are scaled down. If unset, the chart grows to fit its content. |
| **title**, **subtitle**         | String                             | _undefined_   | The chart title and subtitle.                                                                                                              |
| **boxPadding**                  | number                             | _7_           | Inner padding of the chart box.                                                                                                            |
| **boxOpacity**                  | number                             | _0.9_         | Background opacity of the chart box.                                                                                                       |
| **onlyApplyOpacityWhileZoomed** | boolean                            | _false_       | Apply `boxOpacity` only while the map is zoomed in.                                                                                        |
| **shapeHeight**                 | number                             | _20_          | Bar height, before any height-based scaling.                                                                                               |
| **labelFontSize**               | number                             | _from CSS_    | Label font size, before any height-based scaling (defaults to the `.em-legend-label` CSS class).                                           |
| **labelFormatter**              | Function                           | _null_        | Custom formatter of each region's value label.                                                                                             |
| **decimals**                    | number                             | _auto_        | Number of decimals of the value labels.                                                                                                    |
| **ascending**                   | boolean                            | _true_        | Sort bars in ascending order of value. Set to false for descending.                                                                        |
| **countryGroup**                | `'eu'`, `'euEfta'` or `'euEftaCc'` | _undefined_   | Restrict the regions to EU member states, EU + EFTA, or EU + EFTA + candidate countries. If unset, every region with a value is shown.     |

## Scalebar

Scalebar is configured via `map.scalebar({...})`. The `show` and `position` properties are also available as the shorthands _map_.**showScalebar**([*value*]) and _map_.**scalebarPosition**([*value*]).

| Property          | Type            | Default value | Description                                   |
| ----------------- | --------------- | ------------- | --------------------------------------------- |
| **show**          | boolean         | _false_       | Show/hide scalebar.                           |
| **position**      | [number,number] | _auto_        | Scalebar anchor position in SVG pixels.       |
| **units**         | string          | _" km"_       | Unit suffix displayed on the scalebar labels. |
| **textOffset**    | [number,number] | _[4,8]_       | Label offset from tick position.              |
| **maxWidth**      | number          | _auto_        | Maximum scalebar width in pixels.             |
| **height**        | number          | _auto_        | Total height reserved for the scalebar group. |
| **strokeWidth**   | number          | _auto_        | Stroke width used by scalebar lines.          |
| **segmentHeight** | number          | _auto_        | Height of the horizontal middle segment line. |
| **tickHeight**    | number          | _auto_        | Height of vertical tick marks.                |

Legacy setters such as `showScalebar`, `scalebarPosition`, `scalebarUnits`, `scalebarTextOffset` and `scalebarMaxWidth` are deprecated.

## Tooltip

The tooltip is the little rectangle showing information on the map feature under the mouse/finger pointer.

You can configure the style and content of the tooltip.

Example:

```javascript
map = eurostatmap.map('choropleth')
	.tooltip({
        id: 'em-tooltip', // id to give the tooltip element
        containerId: 'map-container', // eurostat-map ensures that the tooltip doesnt leave the bounds of this container
		transitionDuration: 200,
		xOffset: 30,
		yOffset: 20,
		textFunction: (region, map) => region.properties.na,
		showFlags: false
	});
```

use `.em-tooltip` for styling the tooltip container.

| Property               | Type     | Default value                            | Description                                                                                                                                                                                                                                                                                                                    |
| ---------------------- | -------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **id**                 | String   | `` `em-tooltip-${containerId}` ``        | ID to give the tooltip DOM element.                                                                                                                                                                                                                                                                                            |
| **containerId**        | String   | _map.svgId_ (default `'map'`)            | The ID of the tooltip’s “prison” element. Eurostat-map will ensure that the tooltip does not leave the bounds of this element.                                                                                                                                                                                                 |
| **transitionDuration** | Number   | _0_ (managed internally)                 | The transition time (in ms) applied to the tooltip.                                                                                                                                                                                                                                                                            |
| **xOffset**            | Number   | _30_                                     | The x offset between the tooltip and the cursor. Superseded by `offset.x` when set.                                                                                                                                                                                                                                            |
| **yOffset**            | Number   | _20_                                     | The y offset between the tooltip and the cursor. Superseded by `offset.y` when set.                                                                                                                                                                                                                                            |
| **offset**             | Object   | _{ x: xOffset ?? 30, y: yOffset ?? 20 }_ | Pixel offset `{x, y}` of the tooltip from the pointer.                                                                                                                                                                                                                                                                         |
| **opacity**            | Number   | _1_                                      | Opacity of the tooltip when shown.                                                                                                                                                                                                                                                                                             |
| **textFunction**       | Function | _see example above_                      | A function returning the HTML to show in a tooltip, triggered when hovering over map features. The signature is `function(rg, map)` where `rg` is the selected region and `map` is the map. Set to _null_ if no tooltip is needed.                                                                                             |
| **decimals**           | Number   | _auto (max precision in dataset)_        | Fixed decimal places for the tooltip's displayed value, preserving trailing zeros (choropleth maps).                                                                                                                                                                                                                           |
| **showFlags**          | String   | _false_                                  | Set to _null_, _0_, or _false_ if no [flag](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Tutorial:Symbols_and_abbreviations#Statistical_symbols.2C_abbreviations_and_units_of_measurement) should be shown in the tooltip. Use _"short"_ to show a single letter or _"long"_ to show the full flag text. |
| **omitRegions**        | Array    | _[]_                                     | If specified, the tooltip will not show for these regions. For example: ['RU', 'BY', 'IL', 'PS']                                                                                                                                                                                                                               |

## Events

Callbacks can be registered to react to user interaction with the map.

| Method                                 | Type     | Description                                                                      |
| -------------------------------------- | -------- | -------------------------------------------------------------------------------- |
| _map_.**onRegionClick**([*value*])     | Function | Called when a region is clicked: `function(event, regionId, props)`.             |
| _map_.**onRegionMouseOver**([*value*]) | Function | Called when the pointer enters a region: `function(event, regionId, props)`.     |
| _map_.**onRegionMouseMove**([*value*]) | Function | Called when the pointer moves over a region: `function(event, regionId, props)`. |
| _map_.**onRegionMouseOut**([*value*])  | Function | Called when the pointer leaves a region: `function(event, regionId, props)`.     |
| _map_.**onZoom**([*value*])            | Function | Called continuously while the user is zooming: `function(event)`.                |
| _map_.**onZoomEnd**([*value*])         | Function | Called when the user finishes a zoom gesture: `function(event)`.                 |

## Styling

Specify specific map styles. As of V4, styles have been moved to CSS classes. See [css.md](./css.md) for a list of CSS rules.
See deprecated.js for deprecated style functions and their successors. (or check the developer console for warnings when using deprecated functions)

| Method                                     | Type    | Default value                                                                                                                            | Description                                                                                                                                              |
| ------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**hoverColor**([*value*])            | String  | _"red"_                                                                                                                                  | The fill style of the selected NUTS regions.                                                                                                             |
| _map_.**drawCoastalMargin**([*value*])     | boolean | _false_                                                                                                                                  | Set to true to show a coastal blurry margin. False otherwise.                                                                                            |
| _map_.**showCoastalMargin**([*value*]) | | | The same as `drawCoastalMargin`. |
| _map_.**coastalMarginSettings**([*value*]) | object  | _{ standardDeviation: 0.8, x: '-50%', y: '-50%', width: '150%', height: '150%', strokeWidth: 0.6, color: 'rgb(0, 0, 0)', opacity: 0.1 }_ | The settings for the coastal margin.                                                                                                                     |
| \_map\_.**drawGraticule**([*value*])       | boolean | _false_                                                                                                                                  | Set to true to show the graticule (meridian and parallel lines). False otherwise. Calls to this method after the map is built will update the graticule. |
| _map_.**showGraticule**([*value*]) | | | The same as `drawGraticule`. |
| _map_.**lightBorders**([*value*])          | boolean | _false_                                                                                                                                  | Set to true for light (white) borders: national, Kosovo, regional and disputed borders are drawn white, and national borders lose their white halo. Disputed borders stay dashed. Applies to insets too, and can be switched after the map is built. See [border modes](#border-modes). |
| _map_.**darkMode**([*value*])              | boolean | _false_                                                                                                                                  | Set to true for a dark sea and land, with regional borders, coastlines and the Kosovo border adjusted to keep their hierarchy on the dark land. Titles, legends, labels and tooltips are not restyled. Combines with `lightBorders`. Applies to insets too, and can be switched after the map is built. See [border modes](#border-modes). |

### Border modes

`lightBorders()` and `darkMode()` add the `em--borders-light` and `em--dark` classes to the map's `<svg>` (and every inset's). The styles live in eurostat-map's own CSS (`css/border-modes.css`), so they also work in standalone pages that only load the library. In every combination, and on every map type and NUTS level, the Kosovo border stays less prominent than national borders and more prominent than regional ones. Values per mode and map type: see the border modes in [css.md](./css.md#border-modes).

```javascript
const map = eurostatmap
    .map('choropleth')
    .nutsLevel(2)
    .stat({ eurostatDatasetCode: 'demo_r_d3dens', filters: { time: '2021' } })
    .lightBorders(true) // white borders, no halo
    .darkMode(true) // dark sea and land
    .build()

// later, e.g. from a UI toggle: no rebuild needed
map.lightBorders(false)
```

## Insets

To add map insets, use the _map_.**insets**([*values*]) method.

For default map insets showing European overseas territories and small countries, use:

```javascript
eurostatmap.map('choropleth')
	.insets("default");
```

`map.insets(true)` is equivalent to `map.insets("default")`.

To specify more precisely which insets to show, their geographical extent, scale, position, etc., specify the list of insets such as:

```javascript
eurostatmap.map('choropleth')
	.insets(
		{ geo:"MQ", scale:"01M", position: { z: 1000 }, title:"Martinique", width:200, height:90, x:0, y:0 },
		{ geo:"GF", scale:"03M", position: { z: 9000 }, title:"French Guyana", width:200, height:90, x:210, y:0 }
	)
	.insetBoxPosition([335,345]);
```

See also [this example with a focus on Spain](https://eurostat.github.io/eurostat-map/examples/choropleth/spain.html) (see [the code](../examples/choropleth/spain.html)).

Note that a map inset is built as a proper map within a map: It has all properties of a map, and share most of them with its parent map. It is thus possible to define map insets within map insets, following a recursive structure.

| Method                                | Type   | Default value | Description                                                                                                                                                                                                                                                  |
| ------------------------------------- | ------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _map_.**insets**([*values*])          | List   | _[]_          | The list of insets, or `true`/a preset name (`'default'`) to draw them: `insets()` without a value only reads the setting. Each map inset is described as an object with the map inset attributes.                                                                                                                                                                  |
| _map_.**insetBoxPosition**([*value*]) | number | _auto_        | The position of the insets box element within the map.                                                                                                                                                                                                       |
| _map_.**insetBoxPadding**([*value*])  | number | _5_           | When several insets are specified within the map, the distance between the different insets.                                                                                                                                                                 |
| _map_.**insetBoxWidth**([*value*])    | number | _210_         | The default width of the insets box, which are squared by default.                                                                                                                                                                                           |
| _map_.**insetZoomExtent**([*value*])  | Array  | _null_        | The zoom extent of inset maps. The first value within [0,1] defines the maximum zoom out factor - the second value within [1,infinity] defines the maximum zoom in factor. Set to _[1,1]_ to forbid zooming and allow panning. Set to _null_ to forbid both. |
| _map_.**insetScale**([*value*])       | String | _"03M"_       | The default scale of the insets.                                                                                                                                                                                                                             |
| _map_.**insetsBoxPosition**([*value*]) | | | The same as `insetBoxPosition`. |
| _map_.**insetsBoxPadding**([*value*]) | | | The same as `insetBoxPadding`. |
| _map_.**insetsBoxWidth**([*value*]) | | | The same as `insetBoxWidth`. |
| _map_.**insetsScale**([*value*]) | | | The same as `insetScale`. |
| _map_.**insetsZoomExtent**([*value*]) | | | The same as `insetZoomExtent`. |

## Minimap

You can add minimaps to your map like so:

```
map.minimap({
    x: 705,
    y: 90,
    z: 200, // orthographic projection scale (globe zoom level)
    color: '#929292ff', // outer ring / highlight color
    highlightIds: ['DE'], // highlight one or more countries by id
    size: 160, // diameter in pixels
    debounce: 3, // debounce time in ms for zoom/pan updates
})
```

## Buttons

You can add zoom buttons with `map.zoomButtons(true)` and an inset toggle with `map.insetsButton(true)`. If `insetsButton(true)` is set and no insets were configured, eurostat-map automatically applies `map.insets('default')`. See ui.css for their styling.

| Method                                          | Type          | Default value | Description                                                                                                                   |
| ----------------------------------------------- | ------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| _map_.**zoomButtons**([*value*])                | Boolean       | -             | Show the zoom buttons.                                                                                                        |
| _map_.**zoomButtonsPosition**([*value*])        | Array ([x,y]) | auto          | Position adjustment of the zoom buttons.                                                                                      |
| _map_.**zoomButtonsReset**([*value*])           | boolean or string | false     | A third button under the zoom buttons, back to the first view. A string is its label (default "Reset view"). |
| _map_.**cooperativeZoom**([*value*])            | boolean or string | false     | The mouse wheel scrolls the page, and zooms the map only with Ctrl or ⌘ held (as a trackpad pinch does). A string is the hint shown over the map, in which `{key}` stands for the key. |
| _map_.**resetViewButton**([*value*])            | boolean or string | false     | Shows a button while the map is zoomed which takes it back to its first view. A string is its text (default "Reset view"). It is an HTML element with the class `em-reset-view`. |
| _map_.**insetsButton**([*value*])               | Boolean       | -             | Show the insets toggle button.                                                                                                |
| _map_.**insetsButtonPosition**([*value*])       | Array ([x,y]) | auto          | Position adjustment of the insets button.                                                                                     |
| _map_.**insetsVisibilityBreakpoint**([*value*]) | number        | _480_         | Container width (px) at or below which insets start hidden behind the insets button, unless `insetsButton` was set explicitly. |
| _map_.**legendButton**([*value*])               | Boolean       | -             | Show a button to show/hide the legend.                                                                                        |
| _map_.**legendButtonPosition**([*value*])       | Array ([x,y]) | auto          | Position adjustment of the legend button.                                                                                     |
| _map_.**legendVisibilityBreakpoint**([*value*]) | number        | _480_         | Container width (px) at or below which the legend starts hidden when `legendButton` is enabled.                                |

## Accessibility

A built map is a named group for screen readers, its buttons work from the keyboard, and its regions can be explored with
the keyboard: one tab stop on the map, then the arrow keys move from region to region (in the order of their codes), Page
Up and Page Down change country, Home and End go to the first and last region, and Escape leaves. Each move shows the
region's tooltip and highlight, and the tooltip's text is announced. On a flow map the arrow keys move through the
places and then the flows, largest first, and Page Up and Page Down switch between the two.

A legend whose items highlight the map on hover is a tab stop too: the arrow keys run the same highlight item by item
(eleven points along a continuous colour bar). Readers who ask their system for reduced motion get no transitions,
unless `transitionDuration()` is set.

The library is checked automatically with the keyboard and with axe-core, which finds only some accessibility problems:
test your published page with a screen reader (see `test/manual/accessibility-screen-reader.md`).

| Method                                  | Type    | Default value              | Description |
| --------------------------------------- | ------- | -------------------------- | ----------- |
| _map_.**ariaLabel**([*value*])          | String  | the title and subtitle     | The accessible name of the map. A `role` or `aria-label` you put on the SVG element yourself is left alone. |
| _map_.**ariaDescription**([*value*])    | String  | _undefined_                | A longer description (what the map shows, the main finding), written as the SVG's `<desc>`. |
| _map_.**keyboardNavigation**([*value*]) | Boolean | _true_                     | Set to false to leave the map regions and the legend out of the tab order. |

```javascript
eurostatmap
    .map('choropleth')
    .title('Population density in 2024')
    .ariaDescription('Density is highest in the Benelux countries and lowest in the north of Scandinavia.')
    .build()
```

A description of the main finding is the part only you can write: colour maps are otherwise silent to a screen reader.

## Errors

| Method                       | Type     | Default value | Description |
| ---------------------------- | -------- | ------------- | ----------- |
| _map_.**onError**([*value*]) | Function | _undefined_   | Called as `function(error, map)` when part of the map fails. `error.type` is `'geometry'` (boundary data could not be loaded; the map also shows a message), `'data'` (statistics could not be loaded; `error.statKey` names the dataset) or `'render'`. `error.message` can be shown to the reader. `onBuild` is not called for a map whose data failed. |

```javascript
map.onError((error) => {
    document.querySelector('#status').textContent = error.message
})
```

The console also warns about an unknown classification method (the map then uses `quantile`), about legend options that
look misspelt, and when no element has the map's `svgId` (a new `<svg>` is then added at the end of the page).

## Export

Export the map as a PNG image or a SVG file.

| Method                     | Type   | Default value                  | Description |
| -------------------------- | ------ | ------------------------------ | ----------- |
| _map_.**exportMapToPNG**() | _this_ | Export the map as a PNG image in HD: twice its size, and at least 1920 px wide. On-screen controls such as the zoom buttons are left out of exported images. `exportMapToPNG(width, height, filename)` sets another size. |
| _map_.**exportMapToSVG**() | _this_ | Export the map as a SVG image. |

`eurostatmap.exportSvgToPNG(svg, { scale, width, height, filename, background, download })` renders any SVG element in the page to a PNG and downloads it, with the computed CSS inlined. Use it when the picture is not a single map: a composite SVG that nests several map SVGs, captions and a legend (see `examples/flow/flights/capital-airports.html`, a "Download PNG" button for sharing on social media). The PNG is HD by default (twice the SVG's size, and at least 1920 px wide); `scale: 3` triples the SVG's size instead. It resolves to the PNG as a `Blob`; with `download: false` it only does that, for example to hand the image to `navigator.share()`.

## Miscellaneous

| Method                                         | Type         | Default value        | Description                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------- | ------------ | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _map_.**noDataText**([*value*])                | String       | _"Data unavailable"_ | The text to show for regions where no data is available.                                                                                                                                                                                                                                                                                                         |
| _map_.**language**([*value*])                  | String       | _"en"_               | The language code, for multilingual maps.                                                                                                                                                                                                                                                                                                                        |
| _map_.**transitionDuration**([*value*])        | int          | _500_                | When updating statistical figures, the map style changes progressively. This parameter sets the duration of this transition, in ms. 0 for readers who ask for reduced motion, unless set.                                                                                                                                                                                                                              |
| _map_.**filtersDefinitionFunction**([*value*]) | Function     | _function() {}_      | A function defining SVG filter elements. To be used to defined fill patterns.                                                                                                                                                                                                                                                                                    |
| _map_.**onBuild**([*value*])                   | Function     | _undefined_          | A function to execute after the map build is complete. It runs again after the rebuild which follows a change of the container's width. If it throws, `ready()` rejects and `onError` reports a `'render'` error.                                                                                                                                          |
| _map_.**ready**()                              | Promise      | -                    | Resolves with the map when the build has finished (like `onBuild`), and rejects when the boundaries or statistics cannot be loaded (like `onError`): `await map.build().ready()`. |
| _map_.**svg**([*value*])                       | d3 selection | -                    | Returns the D3 selection of the map SVG element.                                                                                                                                                                                                                                                                                                                 |
| _map_.**placenames**([*value*])                | Boolean      | -                    | Show/hide the placename labels loaded from the placenames layer.                                                                                                                                                                                                                                                                                                 |
| _map_.**placenamesFilter**([*value*])          | Function     | _undefined_          | Filter function for placename labels: `function(name) => boolean`.                                                                                                                                                                                                                                                                                               |
| _map_.**placenamesSource**([*value*]) | string | euronym | URL of a CSV of place names with the columns `name`, `lon`, `lat`, `rs` and `r1`, as Eurostat's [euronym](https://github.com/eurostat/euronym). |
| _map_.**placenamesProjection**([*value*]) | function | _undefined_ | From `[longitude, latitude]` to the map, for custom geometries which the page projected itself: names then appear as the map is zoomed, without colliding. |
| _map_.**placenamesMinZoom**([*value*]) | number | _undefined_ | Place names appear from this zoom factor on. |
| _map_.**placenamesFontSize**([*value*]) | number | _13_ | Font size of the place names. |
| _map_.**placenamesMarker**([*value*]) | boolean | _false_ | A dot on each place, its name to the top right. |
| _map_.**getTime**()                            | String       | -                    | Return the _time_ parameter of the statistical data. When a filter such as _{ lastTimePeriod : 1 }_ is used, this method allows a retrieval of the map timestamp.                                                                                                                                                                                                |
| _map_.**setFromURL**()                         | _this_       | -                    | Set some map parameters based on URL parameters: "w" for width, "h" for height, "x" for xGeoCenter, "y" for yGeoCenter, "z" for pixGeoSize, "s" for scale, "lvl" for nuts level, "time" for time, "proj" for the CRS, "geo" for the geographical territory, "ny" for the NUTS version, "language" for the language, "numberOfClasses" for the number of classes. |

## Build and update

After changing some parameters, one of the following methods need to be executed:

| Method                           | Type   | Default value                                                                                                                           | Description |
| -------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| _map_.**build**()                | _this_ | Build (or rebuild) the entire map.                                                                                                      |
| _map_.**updateGeoData**()        | _this_ | Get new geometrical data. It should be used to update the map when parameters on the map geometries have changed.                       |
| _map_.**updateStatData**()       | _this_ | Get new statistical data. It should be used to update the map when parameters on the statistical data sources have changed.             |
| _map_.**updateStatValues**()     | _this_ | Update client side information related to statistical values. It should be used to update the map when statistical values have changed. |
| _map_.**updateClassification**() | _this_ | Update the map when parameters on the classification have changed.                                                                      |
| _map_.**updateStyle**()          | _this_ | Update the map when parameters on the styling have changed.                                                                             |
| _map_.**recalculateLayout**()    | void   | Recalculate map/header/footer layout after structural changes.                                                                          |
| _map_.**updateLegend**()         | _this_ | Force-update the legend after data or style changes.                                                                                    |
| _map_.**restyle**()              | _this_ | Applies colour and style settings changed after `build()` (e.g. a changed `encoding`, or `psSettings` fills and strokes) without resizing, recreating or rearranging symbols, so Dorling cartograms stay as they are. |
| _map_.**zoomToRegion**(_ids_, _options_) | Promise  | Glides to a region (or several) and points it out, on its symbol where there is one. For a search box, say. Options: `duration` (ms), `fill` (share of the map the region should take) and `tooltip` (show its tooltip on arriving). Resolves to `false` if there is no such region. |
| _map_.**zoomBy**(_factor_) | _this_ | Zooms in (factor above 1) or out about the middle of the map, for zoom buttons of a page's own. |
| _map_.**zoomTransform**([*value*]) | Object {k, x, y} | _{k: 1, x: 0, y: 0}_ | The current zoom and pan: the map is drawn scaled by `k` and moved by `x`, `y` pixels. Setting it moves the view at once, e.g. to carry the view of a map over to another drawn in its place. |
| _map_.**resetView**()          | _this_ | Glides back to the first view. |
| _map_.**swipeCompare**(_options_) | _this_ | On a built map, shows other colours of the regions left of a divider which the reader drags, or moves with the arrow keys: `{ fill: (id) => colour, labels: ['2023', '2026'], position: 0.5, label, onChange, leftLayers, rightLayers }`. `leftLayers` and `rightLayers` are CSS selectors of drawn layers (such as the seats of each election) shown only left or right of the divider. `false` removes it. |
| _map_.**updateRankedBarChart**() | _this_ | Force-update the [ranked bar chart](#ranked-bar-chart) after data or style changes.                                                     |
| _map_.**updateLocations**()      | _this_ | Redraw the custom point location markers.                                                                                               |
| _map_.**updateBackgroundMap**()  | _this_ | Show or hide the background map on an already-built map to match the current `backgroundMap()` value, without a full rebuild.           |

Anything unclear or missing? Feel free to [ask](https://github.com/eurostat/eurostat-map/issues/new) !

## Version migration

See https://github.com/eurostat/eurostat-map/blob/master/docs/release-notes.md for any major changes.

### Encoding API migration notes

The library is migrating toward a clearer split between dataset definition and visual mapping:

- Define datasets with `stat(name, config)`.
- Connect datasets to channels with `encoding(channel, config)`.

Recommended pattern:

```javascript
map
    .stat('population', { /* ... */ })
    .stat('growthRate', { /* ... */ })
    .encoding('size', { stat: 'population' })
    .encoding('color', { stat: 'growthRate' })
```

Composition maps follow the same model:

```javascript
map
    .stat('composition', {
        categoryParameter: 'age',
        categoryCodes: ['Y_LT15', 'Y15-64', 'Y_GE65'],
        // ...
    })
    .encoding('composition', { stat: 'composition' })
```

Backward compatibility remains in place for existing code:

- Channel-named stats such as `.stat('size', ...)` and `.stat('color', ...)`.
- Legacy composition helpers (`statPie`, `statWaffle`, `statBar`, `statStripe`).
- Legacy positional composition signatures (for example `.stat('composition', config, categoryParameter, categoryCodes, ...)`).
