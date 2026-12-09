/* Math engine for the gate-attractor site.
   Pure functions + a small one-hidden-layer ReLU network trained by full-batch GD.
   Works in the browser (window.GA) and in node (module.exports) for testing. */
(function (root) {
  "use strict";
  const GA = {};
  const TAU = 2 * Math.PI;

  /* ---------- random numbers ---------- */
  GA.rng = function (seed) {
    let a = (seed >>> 0) || 1;
    const r = () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.normal = () => {
      let u = 0; while (u === 0) u = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r());
    };
    r.uniform = (lo, hi) => lo + (hi - lo) * r();
    return r;
  };

  const relu = (z) => (z > 0 ? z : 0);
  const tri = (x, c, w) => relu(1 - Math.abs(x - c) / w);
  GA.tri = tri;
  GA.wrap = (a) => { a = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a; };

  /* ---------- 1-D targets (functions of x or t) ---------- */
  GA.targets1D = {
    bumps: { label: "Two bumps (paper)", f: (x) => tri(x, -1.1, 0.55) + 0.18 * tri(x, 1.0, 0.45) },
    sine:  { label: "Sine wave", f: (x) => Math.sin(Math.PI * x) },
    zigzag:{ label: "Zigzag", f: (x) => 0.6 * Math.abs(((x + 2) % 1.333) - 0.667) - 0.2 },
    hat:   { label: "Single hat", f: (x) => tri(x, 0.0, 1.0) },
  };

  /* data on [-2,2]: x ~ N(0, 0.8^2) clipped */
  GA.atoms1D = function (N, seed) {
    const r = GA.rng(seed);
    const xs = [];
    for (let i = 0; i < N; i++) xs.push(Math.max(-2, Math.min(2, 0.8 * r.normal())));
    xs.sort((a, b) => a - b);
    return xs;
  };

  /* ---------- one-hidden-layer network, input dim n ----------
     f(x) = b0 + sum_j v_j relu(w_j.x + b_j); loss = mean (y - f)^2; GD. */
  class Net {
    constructor(o) {
      this.X = o.X; this.Y = o.Y; this.N = o.Y.length; this.n = o.n; this.m = o.m;
      this.lr = o.lr; this.step = 0;
      const r = GA.rng(o.seed * 7919 + 13);
      const n = this.n, m = this.m, s = o.initScale ?? 1;
      this.W = new Float64Array(m * n); this.B = new Float64Array(m);
      this.V = new Float64Array(m); this.b0 = 0;
      // PyTorch nn.Linear default: U(-1/sqrt(fan_in), 1/sqrt(fan_in)); optionally Gaussian (rotation invariant)
      const k1 = 1 / Math.sqrt(n), k2 = 1 / Math.sqrt(m);
      for (let j = 0; j < m; j++) {
        for (let d = 0; d < n; d++)
          this.W[j * n + d] = s * (o.gauss ? k1 * r.normal() / Math.sqrt(3) : r.uniform(-k1, k1));
        this.B[j] = s * r.uniform(-k1, k1);
        this.V[j] = s * r.uniform(-k2, k2);
      }
      this.b0 = s * r.uniform(-k2, k2);
      this.pre = new Float64Array(this.N * m);
      this.e = new Float64Array(this.N);
      this.gW = new Float64Array(m * n); this.gB = new Float64Array(m); this.gV = new Float64Array(m);
      this.forward();
    }
    forward() {
      const { X, Y, N, n, m, W, B, V, pre, e } = this;
      let loss = 0;
      for (let i = 0; i < N; i++) {
        let f = this.b0; const xo = i * n, po = i * m;
        for (let j = 0; j < m; j++) {
          let z = B[j]; const wo = j * n;
          for (let d = 0; d < n; d++) z += W[wo + d] * X[xo + d];
          pre[po + j] = z;
          if (z > 0) f += V[j] * z;
        }
        e[i] = Y[i] - f; loss += e[i] * e[i];
      }
      this.loss = loss / N;
      return this.loss;
    }
    /* one GD step; assumes forward() is current. Leaves forward() current after the update. */
    gd(freezeOut) {
      const { X, N, n, m, W, B, V, pre, e, gW, gB, gV, lr } = this;
      gW.fill(0); gB.fill(0); gV.fill(0);
      let gb0 = 0; const c = -2 / N;
      for (let i = 0; i < N; i++) {
        const ei = e[i]; if (ei === 0) continue;
        gb0 += ei; const xo = i * n, po = i * m;
        for (let j = 0; j < m; j++) {
          const z = pre[po + j];
          if (z > 0) {
            gV[j] += ei * z;
            const a = ei * V[j]; const wo = j * n;
            gB[j] += a;
            for (let d = 0; d < n; d++) gW[wo + d] += a * X[xo + d];
          }
        }
      }
      for (let k = 0; k < m * n; k++) W[k] -= lr * c * gW[k];
      for (let j = 0; j < m; j++) { B[j] -= lr * c * gB[j]; if (!freezeOut) V[j] -= lr * c * gV[j]; }
      if (!freezeOut) this.b0 -= lr * c * gb0;
      this.step++;
      this.forward();
    }
    train(k) { for (let s = 0; s < k; s++) this.gd(); }
    /* affine direction of neuron j: (w, b)/||(w,b)|| */
    dir(j) {
      const n = this.n, u = new Float64Array(n + 1);
      let s = this.B[j] * this.B[j];
      for (let d = 0; d < n; d++) { u[d] = this.W[j * n + d]; s += u[d] * u[d]; }
      u[n] = this.B[j]; s = Math.sqrt(s) || 1;
      for (let d = 0; d <= n; d++) u[d] /= s;
      return { u, rho: s };
    }
    live(j) { for (let i = 0; i < this.N; i++) if (this.pre[i * this.m + j] > 0) return true; return false; }
  }
  GA.Net = Net;

  /* ---------- exact 1-D attractor enumeration (Prop. one-dimensional attractors) ----------
     Gate u = (cos th, sin th) = (w, b); phi(th) = sum_i q_i relu(cos th x_i + sin th).
     Returns positive strict local maxima, interior or pinned. */
  GA.attractors1D = function (xs, q) {
    const N = xs.length;
    let scale = 0; for (let i = 0; i < N; i++) scale += Math.abs(q[i]);
    const tol = 1e-12 * (scale || 1);
    const bs = [];
    for (let i = 0; i < N; i++) {
      const t = -Math.atan(xs[i]);
      bs.push(t, t > 0 ? t - Math.PI : t + Math.PI);
    }
    bs.sort((a, b) => a - b);
    const ub = [];
    for (const b of bs) if (!ub.length || b - ub[ub.length - 1] > 1e-12) ub.push(b);
    const K = ub.length, cells = [];
    for (let k = 0; k < K; k++) {
      const lo = ub[k], hi = k + 1 < K ? ub[k + 1] : ub[0] + TAU, mid = (lo + hi) / 2;
      const c = Math.cos(mid), s = Math.sin(mid);
      let A = 0, B = 0;
      for (let i = 0; i < N; i++) if (c * xs[i] + s > 0) { A += q[i] * xs[i]; B += q[i]; }
      cells.push({ lo, hi, A, B });
    }
    const out = [];
    for (let k = 0; k < K; k++) {
      const { lo, hi, A, B } = cells[k];
      const R = Math.hypot(A, B);
      if (R > tol) {
        let th = Math.atan2(B, A);
        while (th < lo) th += TAU;
        while (th >= lo + TAU) th -= TAU;
        if (th > lo + 1e-12 && th < hi - 1e-12) out.push(GA.mkAtt(GA.wrap(th), R, "interior"));
      }
      const L = cells[(k - 1 + K) % K], th = ub[k];
      const dL = -L.A * Math.sin(th) + L.B * Math.cos(th);
      const dR = -A * Math.sin(th) + B * Math.cos(th);
      const val = A * Math.cos(th) + B * Math.sin(th);
      if (dL > tol && dR < -tol && val > tol) out.push(GA.mkAtt(GA.wrap(th), val, "pinned"));
    }
    return out;
  };
  GA.mkAtt = (th, value, kind) => ({ th, value, kind, facing: Math.cos(th) > 0 ? 1 : -1, c: -Math.tan(th) });

  /* potential over threshold c for one facing: sum q_i relu(facing*(x_i-c))/sqrt(1+c^2) */
  GA.phiC = function (xs, q, c, facing) {
    let s = 0;
    for (let i = 0; i < xs.length; i++) { const z = facing * (xs[i] - c); if (z > 0) s += q[i] * z; }
    return s / Math.sqrt(1 + c * c);
  };
  GA.phiTh = function (xs, q, th) {
    const c = Math.cos(th), s = Math.sin(th); let p = 0;
    for (let i = 0; i < xs.length; i++) { const z = c * xs[i] + s; if (z > 0) p += q[i] * z; }
    return p;
  };
  /* field F(u) = sum_{active} q_i (x_i, 1) */
  GA.field1D = function (xs, q, th) {
    const c = Math.cos(th), s = Math.sin(th); let A = 0, B = 0;
    for (let i = 0; i < xs.length; i++) if (c * xs[i] + s > 0) { A += q[i] * xs[i]; B += q[i]; }
    return [A, B];
  };

  /* ---------- sphere ascent on a frozen demand (any dimension) ----------
     Z: Float64Array N*d of augmented atoms, q: signed masses. Monotone ascent with adaptive step. */
  GA.phiND = function (Z, q, d, u) {
    let p = 0; const N = q.length;
    for (let i = 0; i < N; i++) {
      let z = 0; const o = i * d;
      for (let k = 0; k < d; k++) z += u[k] * Z[o + k];
      if (z > 0) p += q[i] * z;
    }
    return p;
  };
  GA.fieldND = function (Z, q, d, u, F) {
    F.fill(0); const N = q.length;
    for (let i = 0; i < N; i++) {
      let z = 0; const o = i * d;
      for (let k = 0; k < d; k++) z += u[k] * Z[o + k];
      if (z > 0) for (let k = 0; k < d; k++) F[k] += q[i] * Z[o + k];
    }
    return F;
  };
  GA.ascend = function (Z, q, d, u0, maxEval) {
    let u = Float64Array.from(u0); normalize(u);
    let p = GA.phiND(Z, q, d, u), eta = 0.25;
    const F = new Float64Array(d), v = new Float64Array(d);
    for (let it = 0; it < (maxEval || 400) && eta > 2e-5; it++) {
      GA.fieldND(Z, q, d, u, F);
      let uf = 0; for (let k = 0; k < d; k++) uf += u[k] * F[k];
      let gn = 0; for (let k = 0; k < d; k++) { F[k] -= uf * u[k]; gn += F[k] * F[k]; }
      gn = Math.sqrt(gn); if (gn < 1e-14) break;
      for (;;) {
        const c = Math.cos(eta), s = Math.sin(eta);
        for (let k = 0; k < d; k++) v[k] = c * u[k] + s * F[k] / gn;
        const pv = GA.phiND(Z, q, d, v); it++;
        if (pv >= p) { u.set(v); p = pv; eta = Math.min(eta * 1.3, 0.4); break; }
        eta *= 0.5; if (eta < 2e-5 || it > (maxEval || 400)) break;
      }
    }
    return { u, value: p };
  };
  function normalize(u) { let s = 0; for (const a of u) s += a * a; s = Math.sqrt(s) || 1; for (let k = 0; k < u.length; k++) u[k] /= s; return u; }
  GA.normalize = normalize;
  GA.angle = function (a, b) { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return Math.acos(Math.max(-1, Math.min(1, s))); };

  /* run ascent from many starts, keep positive endpoints, merge within tolDeg */
  GA.attractorsND = function (Z, q, d, starts, tolDeg) {
    const tol = (tolDeg || 2) * Math.PI / 180, out = [];
    const ends = starts.map((s) => GA.ascend(Z, q, d, s, 300));
    let scale = 0; for (const a of q) scale += Math.abs(a);
    ends.forEach((e, idx) => {
      if (e.value <= 1e-4 * scale) { e.id = -1; return; }
      let hit = out.findIndex((a) => GA.angle(a.u, e.u) < tol);
      if (hit < 0) { out.push({ u: e.u, value: e.value, n: 0 }); hit = out.length - 1; }
      out[hit].n++; e.id = hit;
    });
    return { atts: out, ends };
  };

  /* ---------- symmetric eigen (Jacobi), for PCA of small matrices ---------- */
  GA.eigSym = function (A, n) {
    const a = Float64Array.from(A), V = new Float64Array(n * n);
    for (let i = 0; i < n; i++) V[i * n + i] = 1;
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let r = p + 1; r < n; r++) off += a[p * n + r] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let r = p + 1; r < n; r++) {
        const apr = a[p * n + r]; if (Math.abs(apr) < 1e-300) continue;
        const th = (a[r * n + r] - a[p * n + p]) / (2 * apr);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k * n + p], akr = a[k * n + r];
          a[k * n + p] = c * akp - s * akr; a[k * n + r] = s * akp + c * akr;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p * n + k], ark = a[r * n + k];
          a[p * n + k] = c * apk - s * ark; a[r * n + k] = s * apk + c * ark;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k * n + p], vkr = V[k * n + r];
          V[k * n + p] = c * vkp - s * vkr; V[k * n + r] = s * vkp + c * vkr;
        }
      }
    }
    const idx = [...Array(n).keys()].sort((i, j) => a[j * n + j] - a[i * n + i]);
    return { vals: idx.map((i) => a[i * n + i]), vecs: idx.map((i) => Array.from({ length: n }, (_, k) => V[k * n + i])) };
  };

  /* ---------- curves (Finding 3) ---------- */
  /* unit-speed curve of length 4 on t in [-2,2], turning angle deg (0 = line), in the plane */
  GA.curvePoint = function (t, deg) {
    if (deg < 0.5) return [t, 0];
    const th = deg * Math.PI / 180, R = 4 / th;
    return [R * Math.sin(t / R), R * (1 - Math.cos(t / R))];
  };
  GA.targetsT = {
    ramp:   { label: "Monotone  y = t", f: (t) => t },
    bumps:  { label: "Two bumps", f: (t) => GA.targets1D.bumps.f(t) },
    wave:   { label: "Periodic  y = sin(πk(t+2)/4)", f: null },
  };
  GA.makeCurveData = function (o) {
    const r = GA.rng(o.dataSeed || 5), n = o.n, N = o.N;
    const ts = [], X = new Float64Array(N * n), Y = new Float64Array(N);
    for (let i = 0; i < N; i++) ts.push(Math.max(-2, Math.min(2, 0.8 * r.normal())));
    const P = ts.map((t) => GA.curvePoint(t, o.deg));
    const mx = P.reduce((s, p) => s + p[0], 0) / N, my = P.reduce((s, p) => s + p[1], 0) / N;
    const noise = []; for (let i = 0; i < N * n; i++) noise.push(r.normal());
    for (let i = 0; i < N; i++) {
      for (let d = 0; d < n; d++) X[i * n + d] = o.sigma * noise[i * n + d];
      X[i * n] += P[i][0] - mx; X[i * n + 1] += P[i][1] - my;
    }
    const f = GA.curveTarget(o.target, o.k);
    let ys = ts.map(f), mu = ys.reduce((a, b) => a + b, 0) / N;
    let sd = Math.sqrt(ys.reduce((a, b) => a + (b - mu) ** 2, 0) / N) || 1;
    ys.forEach((y, i) => (Y[i] = (y - mu) / sd));
    return { X, Y, ts, n, N, center: [mx, my], f, mu, sd };
  };
  GA.curveTarget = (name, k) => name === "wave" ? (t) => Math.sin(Math.PI * k * (t + 2) / 4) : GA.targetsT[name].f;

  /* gate shape on the noiseless curve: 'dead' | 'always' | 'ramp' | 'window' | 'two' */
  GA.gateShape = function (s) {
    const T = s.length; let runs = 0, prev = false, cnt = 0;
    for (let k = 0; k < T; k++) { const a = s[k] > 0; if (a) cnt++; if (a && !prev) runs++; prev = a; }
    if (cnt === 0) return "dead";
    if (cnt === T) return "always";
    const a0 = s[0] > 0, a1 = s[T - 1] > 0;
    if (runs === 1) return a0 || a1 ? "ramp" : "window";
    if (runs === 2 && a0 && a1) return "two";
    return "window";
  };

  /* representation stats: H is T x m (rows = t grid), wts = density weights over t */
  GA.repStats = function (H, T, m, wts, ts) {
    let W = 0; for (const w of wts) W += w;
    const mean = new Float64Array(m);
    for (let k = 0; k < T; k++) for (let j = 0; j < m; j++) mean[j] += wts[k] * H[k * m + j] / W;
    const C = new Float64Array(m * m);
    for (let k = 0; k < T; k++) {
      const w = wts[k] / W;
      for (let a = 0; a < m; a++) {
        const da = H[k * m + a] - mean[a]; if (da === 0) continue;
        for (let b = a; b < m; b++) C[a * m + b] += w * da * (H[k * m + b] - mean[b]);
      }
    }
    for (let a = 0; a < m; a++) for (let b = 0; b < a; b++) C[a * m + b] = C[b * m + a];
    const { vals, vecs } = GA.eigSym(C, m);
    let s1 = 0, s2 = 0; for (const v of vals) { const p = Math.max(v, 0); s1 += p; s2 += p * p; }
    const PR = s2 > 0 ? s1 * s1 / s2 : 0;
    // linearity: variance explained by affine fit in t
    let tm = 0; for (let k = 0; k < T; k++) tm += wts[k] * ts[k] / W;
    let tv = 0; for (let k = 0; k < T; k++) tv += wts[k] * (ts[k] - tm) ** 2 / W;
    let expl = 0;
    for (let j = 0; j < m; j++) {
      let cov = 0; for (let k = 0; k < T; k++) cov += wts[k] * (ts[k] - tm) * (H[k * m + j] - mean[j]) / W;
      expl += cov * cov / (tv || 1);
    }
    const lin = s1 > 0 ? expl / s1 : 1;
    const pcs = [0, 1].map((p) => {
      const v = vecs[p] || new Array(m).fill(0), out = new Float64Array(T);
      for (let k = 0; k < T; k++) { let z = 0; for (let j = 0; j < m; j++) z += v[j] * (H[k * m + j] - mean[j]); out[k] = z; }
      return out;
    });
    return { PR, lin, pcs, vals };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = GA;
  else root.GA = GA;
})(typeof window !== "undefined" ? window : globalThis);
