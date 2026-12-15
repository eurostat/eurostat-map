// Downloads the data of spilhaus-ocean-currents.html from NOAA's public ERDDAP server and writes spilhaus-ocean-data.json:
//   node examples/misc/spilhaus/fetch-data.mjs
// - NASA/JPL OSCAR 1/3 degree surface currents (u: eastward, v: northward, m/s), 5 day composite
// - NOAA OISST v2.1 daily sea surface temperature (deg C), 0.25 degree, sampled at the same places
// Both are thinned to a coarse grid: the example draws one arrow per sample.
import { writeFileSync } from 'node:fs'

const ERDDAP = 'https://coastwatch.pfeg.noaa.gov/erddap/griddap'
const DATE = '2014-09-26' // the last OSCAR composite on this server
const CURRENT_STEP = 4 // degrees between current vectors (and SST samples)

async function grid(dataset, variable, constraint) {
    const url = `${ERDDAP}/${dataset}.csv?${variable}${constraint}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`${url}: ${res.status} ${await res.text()}`)
    const rows = (await res.text()).trim().split('\n').slice(2) // two header lines (names, units)
    return rows.map((r) => r.split(','))
}

// SST: 0.25 degree grid, every 16th sample (4 degrees, as the current vectors below), from -79.875 to 79.875 degrees latitude
const sstRows = await grid('ncdcOisst21Agg_LonPM180', 'sst', `[(${DATE}T12:00:00Z)][(0.0)][(-79.875):16:(79.875)][(-179.875):16:(179.875)]`)
const sst = new Map(sstRows.map(([, , lat, lon, v]) => [`${Math.round((+lat + 79.875) / 4)}/${Math.round((+lon + 179.875) / 4)}`, v === 'NaN' ? null : +(+v).toFixed(1)]))
const sstAt = (lat, lon) => sst.get(`${Math.round((lat + 80) / 4)}/${Math.min(89, Math.round((lon + 180) / 4))}`) ?? null

// OSCAR: 1/3 degree grid, longitudes 20..420, every 12th sample (4 degrees)
const stride = Math.round(CURRENT_STEP * 3)
const c = `[(${DATE}T00:00:00Z)][(15.0)][(-80):${stride}:(80)][(20):${stride}:(420)]`
const [uRows, vRows] = await Promise.all([grid('jplOscar', 'u', c), grid('jplOscar', 'v', c)])
const currents = []
uRows.forEach((r, i) => {
    const u = r[4]
    const v = vRows[i][4]
    if (u === 'NaN' || v === 'NaN') return
    const lon = +r[3] > 180 ? +r[3] - 360 : +r[3]
    const t = sstAt(+r[2], lon)
    if (t !== null) currents.push([+r[2], +lon.toFixed(3), +(+u).toFixed(2), +(+v).toFixed(2), t])
})

writeFileSync(
    new URL('./spilhaus-ocean-data.json', import.meta.url),
    JSON.stringify({
        date: DATE,
        sstSource: 'NOAA OISST v2.1 daily sea surface temperature, degC (ERDDAP ncdcOisst21Agg_LonPM180)',
        currentSource: 'NASA/JPL OSCAR surface currents, m/s, 5 day composite (ERDDAP jplOscar)',
        currents, // [lat, lon, u, v, sst] (sst: degC at the same place)
    })
)
console.log(`${currents.length} current vectors with a temperature`)
