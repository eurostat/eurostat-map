---
title: API audit
---

# API audit (December 2026)

A review of the public API for consistency, done before the next release. What was fixed, and what is left for a major
version (renaming is breaking: IMAGE, exported HTML and most users still call the old names).

## Fixed

- **Documented but ignored encoding options.** The reference and the skill taught `encoding('fill', { scale, classes })` and
  `encoding('size', { scale, range })`, but nothing read them. They now work: on `fill`/`color`, `classes`, `scale` (the
  classification method), `thresholds` and `range` (the colours of the classes, or a palette name); on `size`, `scale`
  (`'sqrt'`/`'linear'`) and `range` (the smallest and the largest symbol). `type` and `scheme` were never read: they are
  `@deprecated` and ignored.
- **Channels nobody reads.** `shape`, `pattern` and `alpha` were accepted as encoding channels and did nothing: they are now
  reported as unknown channels, like any other misspelling.
- **One way to bind the datasets of a bivariate or trivariate colour:** `encoding('fill', { stats: [...] })`. `x`/`y` (and
  `color` for trivariate maps) still work; `x`/`y` print a console hint.
- **Console warnings** (once per map) for the forms that have a replacement: `flowGraph`, `statPie`/`statBar`/`statWaffle`, an
  unnamed `stat({...})`, and a dataset named after a channel (`stat('size', ...)`) that no encoding binds.
- **Categories among the numbers** (a `'-'` in a numeric dataset): `encoding('fill', { stat, overrides: { categories } })`, with
  `stat` optional in `overrides`.
- **Flow width legend** repeated its minimum and maximum under the line.

## Left for a major version

| What | Why it is inconsistent | Suggested |
| --- | --- | --- |
| `showEstatLogo`, `showEstatRibbon`, `showScalebar`, `showSourceLink` vs `drawGraticule`, `drawCoastalMargin` | two verbs for "turn a decoration on" | `show*` everywhere |
| `insetBoxPadding/Position/Width`, `insetScale`, `insetZoomExtent` vs `insets`, `insetsButton`, `insetsVisibilityBreakpoint` | `inset` and `insets` prefixes | `insets*` |
| `resetViewButton` vs `zoomButtonsReset` | two ways to add a reset button | keep one |
| `noDataFillStyle`, `classToFillStyle`, `categoryFillStyle` | "Style" suffix where SVG says `fill` | `noDataFill`, `classFills`... |
| `scale()` | the geometry resolution (`'60M'`), while `scale` also means a value scale in encodings and `scalebar` is the scale bar | `resolution()` |
| `psX`, `flowX`, `sparkLineX` setters next to `psSettings`, `flowSettings`, `sparkSettings` | the same option in two forms (about 35 `flow*` methods) | settings objects only |
| `getEncodingStat/Stats/StatKey/StatData/Value/UnitText` on `MapInstance` | helpers for layer authors, typed as public | mark `@internal` |
| `v1`/`v2`/`v3`, `color`, `size` as dataset names read by convention | replaced by named datasets and encodings; warns now | remove the convention |
| `categoryStat`, `categoryFillStyle`, `categoryText`, `categoryOnSymbols`, `psArrowSettings` | replaced by `fill` categories and `rotation`/`width` encodings | remove once IMAGE has moved |
