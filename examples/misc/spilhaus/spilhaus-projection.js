// The Spilhaus world ocean map as a D3 projection: Adams' "world in a square II" (conformal, the poles in two opposite corners)
// turned to centre on the Southern Ocean, so that the oceans form one connected body and the land is cut at the edges.
// Adapted from Tomasz Jarmuz's notebooks https://observablehq.com/@toja/spilhaus-world-ocean-map-in-a-square and
// https://observablehq.com/@toja/adams-world-in-a-square-i-ii (algorithm of Bulirsch for the elliptic integrals).
// Needs the global `d3` with d3-geo (d3.geoProjection). Defines `spilhausSquare()`, which returns a d3 projection.
;(function (root) {
    const { abs, min, max, sin, cos, asin, acos, tan, sqrt, atan, log, PI } = Math
    const halfPi = PI / 2

    // incomplete elliptic integral of the first kind (Bulirsch)
    function ellipticF(phi, m) {
        const C1 = 10e-4, C2 = 10e-10, TOL = 10e-6
        const sp = sin(phi)
        let k = sqrt(1 - m)
        let h = sp * sp
        if (h >= 1 || abs(phi) === halfPi) {
            if (k <= TOL) return sp < 0 ? -Infinity : Infinity
            m = 1
            h = m
            m += k
            while (abs(h - k) > C1 * m) {
                k = sqrt(h * k)
                m /= 2
                h = m
                m += k
            }
            return sp < 0 ? -PI / m : PI / m
        }
        if (k <= TOL) return log((1 + sp) / (1 - sp)) / 2
        let g, n, p, r, y
        m = 1
        n = 0
        g = m
        p = m * k
        m += k
        y = sqrt((1 - h) / h)
        if (abs((y -= p / y)) <= 0) y = C2 * sqrt(p)
        while (abs(g - k) > C1 * g) {
            k = 2 * sqrt(p)
            n += n
            if (y < 0) n += 1
            p = m * k
            g = m
            m += k
            if (abs((y -= p / y)) <= 0) y = C2 * sqrt(p)
        }
        if (y < 0) n += 1
        r = (atan(m / y) + PI * n) / m
        return sp < 0 ? -r : r
    }

    function ellipticFactory(a, b, sm, sn) {
        let m = asin(sqrt(1 + min(0, cos(a + b))))
        if (sm) m = -m
        let n = asin(sqrt(abs(1 - max(0, cos(a - b)))))
        if (sn) n = -n
        return [ellipticF(m, 0.5), ellipticF(n, 0.5)]
    }

    // numerical inverse (Newton iterations)
    function inverse(x, y, lam, phi, proj) {
        let dLamX = 0, dLamY = 0, dPhiX = 0, dPhiY = 0
        for (let i = 0; i < 15; ++i) {
            const [xAppr, yAppr] = proj(lam, phi)
            const dX = xAppr - x
            const dY = yAppr - y
            if (abs(dX) < 1e-10 && abs(dY) < 1e-10) return [lam, phi]
            if (abs(dX) > 1e-6 || abs(dY) > 1e-6) {
                const dLam = lam > 0 ? -1e-6 : 1e-6
                const [x2, y2] = proj(lam + dLam, phi)
                const dXLam = (x2 - xAppr) / dLam
                const dYLam = (y2 - yAppr) / dLam
                const dPhi = phi > 0 ? -1e-6 : 1e-6
                const [x3, y3] = proj(lam, phi + dPhi)
                const dXPhi = (x3 - xAppr) / dPhi
                const dYPhi = (y3 - yAppr) / dPhi
                const det = dXLam * dYPhi - dXPhi * dYLam
                if (det != 0) {
                    dLamX = dYPhi / det
                    dLamY = -dXPhi / det
                    dPhiX = -dYLam / det
                    dPhiY = dXLam / det
                }
            }
            if (x != 0) lam = max(-PI, min(PI, lam - max(min(dX * dLamX + dY * dLamY, 0.3), -0.3)))
            if (y != 0) phi = max(-halfPi, min(halfPi, phi - max(min(dX * dPhiX + dY * dPhiY, 0.3), -0.3)))
        }
        return [lam, phi]
    }

    function spilhausSquareRaw(lambda, phi) {
        const sp = tan(0.5 * phi)
        let a = cos(asin(sp)) * sin(0.5 * lambda)
        const sm = sp + a < 0
        const sn = sp - a < 0
        const b = acos(sp)
        a = acos(a)
        return ellipticFactory(a, b, sm, sn)
    }
    spilhausSquareRaw.invert = (x, y) => {
        const phi = max(min(y / 1.8540746957596883, 1), -1) * halfPi
        const lam = max(min(x / 1.854074716833181, 1), -1) * PI
        return inverse(x, y, lam, phi, spilhausSquareRaw)
    }

    root.spilhausSquare = () => root.d3.geoProjection(spilhausSquareRaw).rotate([-66.94970198, 49.56371678, 40.17823482]).scale(134.838125)
})(window)
