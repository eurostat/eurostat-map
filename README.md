# eurostat-map: Data-Driven Maps

<div align="center">
  <img src="https://img.shields.io/endpoint?url=https%3A%2F%2Feurostat.github.io%2Feurostat-map%2Fbuild%2Fbundle-size.json" alt="Gzipped size of the minified script-tag bundle on GitHub Pages">
  <img src="https://img.shields.io/npm/v/eurostat-map" alt="npm">
  <img src="https://img.shields.io/badge/license-EUPL-success" alt="license">
  <a href="http://www.awesomeofficialstatistics.org"><img src="https://awesome.re/mentioned-badge.svg" alt="Mentioned in Awesome Official Statistics"></a>
</div>

<br>
<div align="center">
  <a href="https://github.com/eurostat/eurostat-map">
    <img src="https://raw.githubusercontent.com/eurostat/eurostat-map/master/docs/img/eurostat-map-logo-cropped.png" alt="Eurostat Map" width="400"/>
  </a>
</div>
<div align="center">
  <em>Build publication-ready statistical maps of Europe in minutes.</em>
</div>

<div align="center">
  D3-based mapping library for Eurostat and custom data - the engine that powers <a href="https://gisco-services.ec.europa.eu/image/" target="_blank"><strong>IMAGE</strong></a>.
</div>

<div align="center">
  <a href="https://eurostat.github.io/eurostat-map/docs/reference.html" target="_blank"><strong>Documentation</strong></a> ·
  <a href="https://eurostat.github.io/eurostat-map/examples/index.html" target="_blank"><strong>Live examples</strong></a> ·
  <a href="https://eurostat.github.io/eurostat-map/docs/tutorial.html" target="_blank"><strong>Tutorial</strong></a>
</div>
<br>
<div align="center">
  <a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=proportional-symbols/population-change.html">
    <img src="docs/img/readme/hero.gif" alt="European population map showing a colour-coded percentage change in the circle tooltip, and a legend swatch that isolates its class" width="700">
  </a>
</div>

## Quick Start

A map of live Eurostat data, in one HTML file. Save this as `map.html` and open it:

```html
<meta charset="utf-8">
<svg id="map"></svg>
<script src="https://unpkg.com/eurostat-map"></script>
<script>
    eurostatmap
        .map('choropleth')
        .stat('density', { eurostatDatasetCode: 'demo_r_d3dens' })
        .encoding('fill', { stat: 'density', scale: 'quantile', classes: 7 })
        .legend({ position: 'top right', title: 'People per km²' })
        .build()
</script>
```

<div align="center">
  <img src="docs/img/readme/quick-start.png" alt="The map this code draws: population density by European region" width="600">
</div>

Next: the [tutorial](https://eurostat.github.io/eurostat-map/docs/tutorial.html), or [more than 80 live examples](https://eurostat.github.io/eurostat-map/examples/index.html) with their code.

## What you get

- **Eurostat data by dataset code**, or your own figures from a CSV file or an object.
- **Boundaries included**: NUTS regions and countries, with insets for the outermost regions. World maps and your own shapes too.
- **14 kinds of thematic layer**, which can be stacked: choropleth, proportional symbols, flows, cartograms, pie and waffle
  charts, sparklines and more.
- **Publication-ready**: legends, tooltips, zoom, annotations, layouts which adapt to phones, and PNG or SVG export.
- **Accessible**: keyboard navigation and screen reader descriptions.
- **Plain SVG drawn with D3**, with TypeScript typings.

## Examples

<table>
  <tr>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=choropleth/population-density.html"><img src="examples/img/previews/choropleth/population-density.png" alt="Choropleth map" /></a><br>Choropleth</td>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=proportional-symbols/prop-circles.html"><img src="examples/img/previews/proportional-symbols/prop-circles.png" alt="Proportional symbols map" /></a><br>Proportional symbols</td>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=flow/flowmap.html"><img src="examples/img/previews/flow/flowmap.png" alt="Flows map" /></a><br>Flows</td>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=mushroom/mushroom.html"><img src="examples/img/previews/mushroom/mushroom.png" alt="Mushrooms map" /></a><br>Mushrooms</td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=sparklines/sparklines-grid-cartogram.html"><img src="examples/img/previews/sparklines/sparklines-grid-cartogram.png" alt="Sparklines map" /></a><br>Sparklines</td>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=bivariate/pop-unemploy-bivariate.html"><img src="examples/img/previews/bivariate/pop-unemploy-bivariate.png" alt="Bivariate map" /></a><br>Bivariate</td>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=trivariate/trivariate.html"><img src="examples/img/previews/trivariate/trivariate.png" alt="Trivariate map" /></a><br>Trivariate</td>
    <td align="center" width="25%"><a href="https://eurostat.github.io/eurostat-map/examples/view.html?example=stripe/livestock_composition.html"><img src="examples/img/previews/stripe/livestock_composition.png" alt="Stripes map" /></a><br>Stripes</td>
  </tr>
</table>

## Made with eurostat-map

Here are some public projects and publications built with eurostat-map:

- [IMAGE](https://gisco-services.ec.europa.eu/image/) - Eurostat's interactive map generator.
- [Regions in Europe 2025](https://ec.europa.eu/eurostat/web/interactive-publications/regions-2025) - interactive publication.
- [Eurostat Regional Yearbook](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Eurostat_regional_yearbook) - interactive publication.
- [Women make up 53% of science & technology ranks](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20260529-2)
- [Average work week nearly 36 hours in the EU in 2025](https://ec.europa.eu/eurostat/en/web/products-eurostat-news/w/ddn-20260527-1)
- [Tourism nights booked via platforms hit nearly 1 billion](https://ec.europa.eu/eurostat/en/web/products-eurostat-news/w/ddn-20260401-1)
- [EU rail passengers made 8.7 billion trips in 2024](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20260514-1)
- [EU life expectancy increases again and hits 81.5 years](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20260313-3)
- [Statistics Explained - Businesses in Manufacturing](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Businesses_in_the_manufacturing_sector#Regional_data:_Manufacturing)

## Install

```bash
npm install eurostat-map
```

```javascript
import eurostatmap from 'eurostat-map'
// or: const eurostatmap = require('eurostat-map')
```

Bundlers (webpack, Vite, Angular, Rollup) get an ES module build that imports D3 and most other dependencies instead of
containing them, so an application that already uses D3 includes it once. `require()` and the script tag get a
self-contained bundle.

For multivariate maps, you can use data-driven visual variables like so:

```javascript
const map = eurostatmap
    .map('proportionalSymbol')
    .nutsLevel(1)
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
    .build()
```

## Documentation

For detailed documentation on what eurostat-map can do, see the **[documentation page](docs/reference.md)**.

For generated, signature-accurate API docs from TypeScript/JSDoc, see [the API docs](https://eurostat.github.io/eurostat-map/docs/api/index.html).

Anything unclear or missing? Feel free to [ask](https://github.com/eurostat/eurostat-map/issues/new)!

## About

eurostat-map is an open-source JavaScript library for building interactive, publication-ready statistical maps focused on Europe. It combines D3-based SVG rendering with direct support for Eurostat datasets (JSON-stat), NUTS geographies from Nuts2json, and custom data workflows, and includes layers such as choropleth, proportional symbols, cartograms, flow maps, and composition charts. The project is designed for analysts, journalists, and institutions that need reproducible, configurable map visualizations for both exploratory analysis and official communication.

|                |                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _contributors_ | [<img src="https://github.com/jgaffuri.png" height="40" />](https://github.com/jgaffuri) [<img src="https://github.com/JoeWDavies.png" height="40" />](https://github.com/JoeWDavies) |
| _version_      | See [npm](https://www.npmjs.com/package/eurostat-map?activeTab=versions)                                                                                                              |
| _status_       | Since 2018                                                                                                                                                                            |
| _license_      | [EUPL 1.2](LICENSE)                                                                                                                 |

## Copyright

The [Eurostat NUTS dataset](http://ec.europa.eu/eurostat/web/nuts/overview) is copyrighted. There are [specific provisions](https://ec.europa.eu/eurostat/web/gisco/geodata/statistical-units) for the usage of this dataset which must be respected. The usage of these data is subject to their acceptance. See the [Eurostat-GISCO website](https://ec.europa.eu/eurostat/web/gisco/geodata/statistical-units) for more information.

## Disclaimer

The designations employed and the presentation of material on these maps do not imply the expression of any opinion whatsoever on the part of the European Union concerning the legal status of any country, territory, city or area or of its authorities, or concerning the delimitation of its frontiers or boundaries. Kosovo*: This designation is without prejudice to positions on status, and is in line with UNSCR 1244/1999 and the ICJ Opinion on the Kosovo declaration of independence. Palestine*: This designation shall not be construed as recognition of a State of Palestine and is without prejudice to the individual positions of the Member States on this issue.

## Contribute

[Ask a question or report a problem](https://github.com/eurostat/eurostat-map/issues/new), or send a pull request.

**If eurostat-map saves you time, please [give it a star](https://github.com/eurostat/eurostat-map): it helps others find it.** ⭐
