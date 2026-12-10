export function adaptiveSimpson(
    fn: (x: number) => number,
    a: number,
    b: number,
    tol = 1e-8,
    maxDepth = 16
): number {
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
        throw new Error('Numerical integration requires finite lower and upper bounds.');
    }
    if (a === b) return 0;

    const sign = a > b ? -1 : 1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);

    const simpson = (x0: number, x2: number, f0: number, f1: number, f2: number): number =>
        ((x2 - x0) / 6) * (f0 + 4 * f1 + f2);

    const recurse = (
        x0: number,
        x2: number,
        f0: number,
        f1: number,
        f2: number,
        whole: number,
        eps: number,
        depth: number
    ): number => {
        const xm = (x0 + x2) / 2;
        const xL = (x0 + xm) / 2;
        const xR = (xm + x2) / 2;
        const fL = fn(xL);
        const fR = fn(xR);
        if (!Number.isFinite(fL) || !Number.isFinite(fR)) {
            throw new Error('Integrand evaluated to a non-finite value inside the integration interval.');
        }
        const left = simpson(x0, xm, f0, fL, f1);
        const right = simpson(xm, x2, f1, fR, f2);
        const delta = left + right - whole;
        if (depth <= 0 || Math.abs(delta) <= 15 * eps) {
            return left + right + delta / 15;
        }
        return (
            recurse(x0, xm, f0, fL, f1, left, eps / 2, depth - 1) +
            recurse(xm, x2, f1, fR, f2, right, eps / 2, depth - 1)
        );
    };

    const mid = (lo + hi) / 2;
    const fa = fn(lo);
    const fm = fn(mid);
    const fb = fn(hi);
    if (!Number.isFinite(fa) || !Number.isFinite(fm) || !Number.isFinite(fb)) {
        throw new Error('Integrand evaluated to a non-finite value on the integration interval.');
    }
    const whole = simpson(lo, hi, fa, fm, fb);
    return sign * recurse(lo, hi, fa, fm, fb, whole, tol, maxDepth);
}

export function brentRoot(
    fn: (x: number) => number,
    lower: number,
    upper: number,
    tol = 1e-9,
    maxIter = 120
): { x: number; y: number; converged: boolean } {
    let a = lower;
    let b = upper;
    let fa = fn(a);
    let fb = fn(b);

    if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
        throw new Error('Function evaluated to non-finite value at bracket endpoints.');
    }
    if (Math.abs(fa) <= tol) return { x: a, y: fa, converged: true };
    if (Math.abs(fb) <= tol) return { x: b, y: fb, converged: true };
    if (fa * fb > 0) {
        throw new Error(`No sign change in [${lower}, ${upper}] (f(${lower})=${fa}, f(${upper})=${fb}).`);
    }

    let c = a;
    let fc = fa;
    let d = b - a;
    let e = d;

    for (let iter = 0; iter < maxIter; iter++) {
        if (fb * fc > 0) {
            c = a;
            fc = fa;
            d = b - a;
            e = d;
        }
        if (Math.abs(fc) < Math.abs(fb)) {
            a = b;
            b = c;
            c = a;
            fa = fb;
            fb = fc;
            fc = fa;
        }

        const tol1 = 2 * Number.EPSILON * Math.abs(b) + 0.5 * tol;
        const xm = 0.5 * (c - b);
        if (Math.abs(xm) <= tol1 || fb === 0) {
            return { x: b, y: fb, converged: true };
        }

        if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
            const s = fb / fa;
            let p: number;
            let q: number;
            if (a === c) {
                p = 2 * xm * s;
                q = 1 - s;
            } else {
                const q1 = fa / fc;
                const r = fb / fc;
                p = s * (2 * xm * q1 * (q1 - r) - (b - a) * (r - 1));
                q = (q1 - 1) * (r - 1) * (s - 1);
            }
            if (p > 0) q = -q;
            p = Math.abs(p);
            const min1 = 3 * xm * q - Math.abs(tol1 * q);
            const min2 = Math.abs(e * q);
            if (2 * p < (min1 < min2 ? min1 : min2)) {
                e = d;
                d = p / q;
            } else {
                d = xm;
                e = d;
            }
        } else {
            d = xm;
            e = d;
        }

        a = b;
        fa = fb;
        b += Math.abs(d) > tol1 ? d : xm >= 0 ? tol1 : -tol1;
        fb = fn(b);
    }

    return { x: b, y: fb, converged: Math.abs(fb) <= tol * 100 };
}

export function goldenSectionExtrema(
    fn: (x: number) => number,
    lower: number,
    upper: number,
    maximize = false,
    tol = 1e-9,
    maxIter = 150
): { x: number; y: number; converged: boolean } {
    const invPhi = (Math.sqrt(5) - 1) / 2;
    let a = Math.min(lower, upper);
    let b = Math.max(lower, upper);
    const evalFn = (x: number) => (maximize ? -fn(x) : fn(x));

    let c = b - invPhi * (b - a);
    let d = a + invPhi * (b - a);
    let fc = evalFn(c);
    let fd = evalFn(d);

    for (let i = 0; i < maxIter && Math.abs(b - a) > tol; i++) {
        if (fc < fd) {
            b = d;
            d = c;
            fd = fc;
            c = b - invPhi * (b - a);
            fc = evalFn(c);
        } else {
            a = c;
            c = d;
            fc = fd;
            d = a + invPhi * (b - a);
            fd = evalFn(d);
        }
    }

    const x = 0.5 * (a + b);
    return { x, y: fn(x), converged: Math.abs(b - a) <= tol * 10 };
}

export function rk4Solve(
    fn: (x: number, y: number) => number,
    x0: number,
    y0: number,
    xEnd: number,
    steps: number
): { x: number[]; y: number[] } {
    const n = Math.max(1, Math.floor(steps));
    const h = (xEnd - x0) / n;
    const xs = new Array<number>(n + 1);
    const ys = new Array<number>(n + 1);
    xs[0] = x0;
    ys[0] = y0;

    let x = x0;
    let y = y0;
    for (let i = 0; i < n; i++) {
        const k1 = fn(x, y);
        const k2 = fn(x + 0.5 * h, y + 0.5 * h * k1);
        const k3 = fn(x + 0.5 * h, y + 0.5 * h * k2);
        const k4 = fn(x + h, y + h * k3);
        y = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        x = i === n - 1 ? xEnd : x0 + (i + 1) * h;
        if (!Number.isFinite(y)) {
            throw new Error(`ODE solution diverged to non-finite value at step ${i + 1} (x=${x}).`);
        }
        xs[i + 1] = x;
        ys[i + 1] = y;
    }

    return { x: xs, y: ys };
}

export function buildCubicSpline(xs: number[], ys: number[]): (xq: number) => number {
    const n = xs.length;
    if (n < 2) {
        throw new Error('Cubic spline requires at least 2 data points.');
    }
    if (n === 2) {
        const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]);
        return (xq: number) => ys[0] + slope * (xq - xs[0]);
    }

    const h = new Array<number>(n - 1);
    for (let i = 0; i < n - 1; i++) {
        h[i] = xs[i + 1] - xs[i];
        if (h[i] <= 0) {
            throw new Error('Interpolation X values must be strictly increasing.');
        }
    }

    const alpha = new Array<number>(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
        alpha[i] = (3 / h[i]) * (ys[i + 1] - ys[i]) - (3 / h[i - 1]) * (ys[i] - ys[i - 1]);
    }

    const l = new Array<number>(n).fill(1);
    const mu = new Array<number>(n).fill(0);
    const z = new Array<number>(n).fill(0);

    for (let i = 1; i < n - 1; i++) {
        l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
        mu[i] = h[i] / l[i];
        z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
    }

    const c = new Array<number>(n).fill(0);
    const b = new Array<number>(n - 1).fill(0);
    const d = new Array<number>(n - 1).fill(0);

    for (let j = n - 2; j >= 0; j--) {
        c[j] = z[j] - mu[j] * c[j + 1];
        b[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
        d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
    }

    return (xq: number): number => {
        let idx = n - 2;
        if (xq <= xs[0]) {
            idx = 0;
        } else if (xq >= xs[n - 1]) {
            idx = n - 2;
        } else {
            let lo = 0;
            let hi = n - 2;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                if (xq >= xs[mid] && xq <= xs[mid + 1]) {
                    idx = mid;
                    break;
                }
                if (xq < xs[mid]) hi = mid - 1;
                else lo = mid + 1;
            }
        }
        const dx = xq - xs[idx];
        return ys[idx] + b[idx] * dx + c[idx] * dx * dx + d[idx] * dx * dx * dx;
    };
}
