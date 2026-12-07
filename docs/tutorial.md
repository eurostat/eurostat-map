---
title: Tutorial
---

# Tutorial: your first map in six steps

Every eurostat-map map is described in the same way:

1. choose a **map** (choropleth, proportional symbols, flows...);
2. name one or more **datasets** with `stat(name, ...)`;
3. **encode** each dataset into a visual variable with `encoding(channel, ...)`: `fill`, `size`, `width`...;
4. `build()`.

## 1. A page with a map

Save this as `map.html` and open it in a browser. It needs no build tools and no server.

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <title>My first map</title>
    </head>
    <body>
        <svg id="map"></svg>
        <script src="https://unpkg.com/eurostat-map"></script>
        <script>
            eurostatmap
                .map('choropleth')
                .title('Population density')
                .stat('density', { eurostatDatasetCode: 'demo_r_d3dens', unitText: 'people/km²' })
                .encoding('fill', { stat: 'density' })
                .build()
        </script>
    </body>
</html>
```

The data come from the Eurostat API and the boundaries from
[Nuts2json](https://github.com/eurostat/Nuts2json), so the browser needs to be online.

The steps below only show the script. Replace the one in your page with it.

## 2. Choose the data

`eurostatDatasetCode` is the code of any regional table in the
[Eurostat data browser](https://ec.europa.eu/eurostat/databrowser/explore/all/all_themes). `filters` picks one value of
each of its other dimensions, and `nutsLevel` the size of the regions (0 is countries, 3 the smallest).

```javascript
eurostatmap
    .map('choropleth')
    .title('GDP per inhabitant, 2022')
    .nutsLevel(2)
    .stat('gdp', { eurostatDatasetCode: 'nama_10r_2gdp', filters: { unit: 'EUR_HAB', time: '2022' }, unitText: 'EUR' })
    .encoding('fill', { stat: 'gdp' })
    .build()
```

## 3. Classes, colours and the legend

How numbers become colours is part of the encoding: `scale` is the classification method (`'quantile'`, `'jenks'`,
`'equinter'`, `'ckmeans'`), `classes` the number of classes, `range` a list of colours or a palette name, and
`thresholds` sets the class boundaries yourself.

```javascript
eurostatmap
    .map('choropleth')
    .title('GDP per inhabitant, 2022')
    .nutsLevel(2)
    .stat('gdp', { eurostatDatasetCode: 'nama_10r_2gdp', filters: { unit: 'EUR_HAB', time: '2022' }, unitText: 'EUR' })
    .encoding('fill', { stat: 'gdp', thresholds: [15000, 25000, 35000, 50000], range: 'teal' })
    .legend({ position: 'top right', title: 'EUR per inhabitant' })
    .zoomExtent([1, 8])
    .build()
```

## 4. Your own data

Give values by region code in `customData`, or point `csvURL` at a CSV file (`geoCol` and `valueCol` name its columns).

```javascript
eurostatmap
    .map('choropleth')
    .title('Visits to our offices')
    .nutsLevel(0)
    .stat('visits', { customData: { FR: 120, DE: 340, IT: 90, ES: 210, PL: 60, SE: 45 }, unitText: 'visits' })
    .encoding('fill', { stat: 'visits', classes: 4 })
    .legend({ position: 'top right' })
    .build()
```

## 5. Two variables at once

Name a second dataset and encode it into another channel. Here the area of each circle is a quantity (inhabitants) and
its colour a rate (GDP per inhabitant).

```javascript
eurostatmap
    .map('proportionalSymbol')
    .title('Population and GDP per inhabitant, 2022')
    .nutsLevel(2)
    .stat('population', {
        eurostatDatasetCode: 'demo_r_pjangrp3',
        filters: { age: 'TOTAL', sex: 'T', unit: 'NR', time: '2022' },
        unitText: 'inhabitants',
    })
    .stat('gdp', { eurostatDatasetCode: 'nama_10r_2gdp', filters: { unit: 'EUR_HAB', time: '2022' }, unitText: 'EUR' })
    .encoding('size', { stat: 'population', scale: 'sqrt', range: [2, 22] })
    .encoding('color', { stat: 'gdp', classes: 5 })
    .legend({ position: 'top right' })
    .build()
```

## 6. Finish the map

Add the overseas regions as insets, say where the data come from, and let readers download the picture.

```javascript
const map = eurostatmap
    .map('choropleth')
    .title('Population density')
    .stat('density', { eurostatDatasetCode: 'demo_r_d3dens', unitText: 'people/km²' })
    .encoding('fill', { stat: 'density', classes: 6 })
    .legend({ x: 5, y: 170, title: 'People per km²' }) // over the sea: the insets take the top right
    .footnote('Source: Eurostat (demo_r_d3dens)')
    .insets('default')
    .build()

// later, for example from a button:
// map.exportMapToPNG()
```

## Where next

- [Live examples](https://eurostat.github.io/eurostat-map/examples/index.html), each with its code.
- [Documentation](https://eurostat.github.io/eurostat-map/docs/reference.html) of every method and option.
- Prefer not to write code? [IMAGE](https://gisco-services.ec.europa.eu/image/), Eurostat's map generator, is built on
  this library and can export a map as HTML.
