/* Simulations (wrapping GA) and the drawings for each view. */
(function () {
  "use strict";
  const { Fig, col, alpha, groups, tcol } = window.P;
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const med = (a) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  const now = () => performance.now();

  /* ---------- scheduler: one rAF loop, visible + playing sims only ---------- */
  const Loop = {
    list: [],
    add(s) { this.list.push(s); return s; },
    start() {
      const frame = () => {
        const act = this.list.filter((s) => s.visible && s.playing && !s.done);
        const budget = Math.max(3, 10 / Math.max(1, act.length));
        for (const s of act) { try { s.tick(budget); } catch (e) { report(e); s.playing = false; } }
        for (const s of this.list) {
          if (!s.visible) continue;
          if (s.dirty || s.figs.some((f) => f.dirty)) {
            try { s.draw(); } catch (e) { report(e); }
            s.dirty = false; s.figs.forEach((f) => (f.dirty = false));
          }
          if (s.ui) s.ui();
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },
  };
  function report(e) { const el = document.getElementById("err"); if (el) { el.hidden = false; el.textContent += (e && e.stack || e) + "\n"; } }

  /* geometric pacing: early steps one per frame, later a growing fraction, capped by a time budget */
  function advance(net, rate, maxStep, budget, extra) {
    const t0 = now(), goal = Math.min(maxStep, Math.max(net.step + 1, Math.floor(net.step * (1 + rate)) + 1));
    while (net.step < goal && now() - t0 < budget) { net.gd(); if (extra) extra(); }
  }

  /* clip the line a1 x + a2 y + b = 0 to a box; returns [[x,y],[x,y]] or null */
  function clipLine(a1, a2, b, x0, x1, y0, y1) {
    const pts = [];
    if (Math.abs(a2) > 1e-12) for (const x of [x0, x1]) { const y = -(a1 * x + b) / a2; if (y >= y0 && y <= y1) pts.push([x, y]); }
    if (Math.abs(a1) > 1e-12) for (const y of [y0, y1]) { const x = -(a2 * y + b) / a1; if (x >= x0 && x <= x1) pts.push([x, y]); }
    if (pts.length < 2) return null;
    let best = null, bd = -1;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const d = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2; if (d > bd) { bd = d; best = [pts[i], pts[j]]; }
    }
    return bd > 1e-9 ? best : null;
  }
  const mixAngle = (a, b) => { a = Math.abs(a); b = Math.abs(b); return Math.atan2(Math.min(a, b), Math.max(a, b)) * R2D; };

  /* =====================================================================
     Sim1D: one-hidden-layer net on 1-D atoms (Finding 1, teaser 1)
     ===================================================================== */
  class Sim1D {
    constructor(o) {
      this.o = Object.assign({ m: 32, target: "bumps", seed: 0, steps: 6000, lr: 0.05, rate: 0.016 }, o);
      this.xs = GA.atoms1D(61, 3); this.figs = []; this.playing = false; this.visible = true;
      this.reset();
    }
    reset() {
      const { m, target, seed, lr } = this.o, f = GA.targets1D[target].f;
      this.ys = this.xs.map(f);
      this.net = new GA.Net({ X: Float64Array.from(this.xs), Y: Float64Array.from(this.ys), n: 1, m, lr, seed });
      this.snaps = []; this.done = false; this.analyze(); this.snap(); this.dirty = true;
    }
    tick(budget) {
      advance(this.net, this.o.rate, this.o.steps, budget);
      this.analyze(); this.snap(); this.dirty = true;
      if (this.net.step >= this.o.steps) { this.done = true; this.onDone && this.onDone(); }
    }
    analyze() {
      const net = this.net, xs = this.xs, N = xs.length, m = net.m;
      const q = new Float64Array(N); for (let i = 0; i < N; i++) q[i] = net.e[i] / N;
      this.q = q; this.qm = q.map((a) => -a);
      this.Ap = GA.attractors1D(xs, q); this.Am = GA.attractors1D(xs, this.qm);
      const neu = [], occ = new Map(), angs = [];
      for (let j = 0; j < m; j++) {
        const w = net.W[j], b = net.B[j], v = net.V[j], th = Math.atan2(b, w), sgn = v >= 0 ? 1 : -1, live = net.live(j);
        const A = sgn > 0 ? this.Ap : this.Am;
        let ang = 180, ai = -1;
        A.forEach((a, i) => { const d = Math.abs(GA.wrap(th - a.th)) * R2D; if (d < ang) { ang = d; ai = i; } });
        const cap = live && ang < 3, key = cap ? (sgn > 0 ? "+" : "-") + ai : null;
        if (live) angs.push(ang);
        if (cap) { if (!occ.has(key)) occ.set(key, { att: A[ai], sgn, js: [] }); occ.get(key).js.push(j); }
        neu.push({ th, c: w !== 0 ? -b / w : (b > 0 ? Infinity : -Infinity), facing: w >= 0 ? 1 : -1, sgn, live, ang, cap, key });
      }
      for (const g of occ.values()) g.color = this.attColor(g.att, g.sgn);
      this.neu = neu; this.occ = occ; this.medAng = med(angs); this.nLive = angs.length;
      this.nCap = neu.filter((n) => n.cap).length;
    }
    attColor(a, sgn) {
      let k = 0, best = 9; this.xs.forEach((x, i) => { const d = Math.abs(x - a.c); if (d < best) { best = d; k = i; } });
      return groups[(k * 3 + (sgn > 0 ? 0 : 5) + (a.facing > 0 ? 0 : 2)) % groups.length];
    }
    snap() {
      const s = this.net.step; if (this.snaps.length && this.snaps[this.snaps.length - 1].step === s) return;
      this.snaps.push({ step: s, c: this.neu.map((n) => (n.live && Math.abs(n.c) < 2.3 ? n.c : NaN)), sgn: this.neu.map((n) => n.sgn) });
    }
    draw() { for (const v of this.views) v(); }
  }

  function drawKymo(f, S) {
    const C = col(), ctx = f.ctx, W = f.W, H = f.H; f.clear(C.plate);
    f.m = { l: 14, r: 14, t: 0, b: 30 }; f.dom(-2.3, 2.3, 0, 1);
    const tb = Math.round(H * 0.2), y0 = tb + 10, y1 = H - f.m.b - 6;
    // target strip
    const xs = [], ys = [];
    for (let k = 0; k <= 160; k++) { const x = -2.3 + 4.6 * k / 160; xs.push(x); ys.push(GA.targets1D[S.o.target].f(x)); }
    const ymin = Math.min(...ys), ymax = Math.max(...ys), ty = (y) => tb - 4 - (y - ymin) / (ymax - ymin || 1) * (tb - 12);
    ctx.beginPath(); ctx.moveTo(f.X(xs[0]), tb - 4);
    xs.forEach((x, i) => ctx.lineTo(f.X(x), ty(ys[i]))); ctx.lineTo(f.X(xs[xs.length - 1]), tb - 4); ctx.closePath();
    ctx.fillStyle = alpha(C.muted, 0.18); ctx.fill();
    ctx.beginPath(); xs.forEach((x, i) => (i ? ctx.lineTo(f.X(x), ty(ys[i])) : ctx.moveTo(f.X(x), ty(ys[i]))));
    ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5; ctx.stroke();
    f.text("target", f.m.l + 2, 16, { col: C.muted, haloCol: C.plate });
    // kymograph
    const L = Math.log10(S.o.steps + 1), Yt = (s) => y0 + Math.log10(s + 1) / L * (y1 - y0);
    f.line(f.m.l, tb + 4, W - f.m.r, tb + 4, C.rule, 1);
    const n = S.net.m;
    for (let j = 0; j < n; j++) {
      ctx.beginPath(); let pen = false;
      for (const sn of S.snaps) {
        const c = sn.c[j]; if (!isFinite(c)) { pen = false; continue; }
        const px = f.X(c), py = Yt(sn.step);
        if (pen) ctx.lineTo(px, py); else { ctx.moveTo(px, py); pen = true; }
      }
      ctx.strokeStyle = alpha(S.neu[j].sgn > 0 ? C.pos : C.neg, 0.75); ctx.lineWidth = 1.2; ctx.stroke();
    }
    const yc = Yt(S.net.step); f.line(f.m.l, yc, W - f.m.r, yc, alpha(C.muted, 0.5), 1, [3, 3]);
    if (S.done) {
      for (const g of S.occ.values()) {
        if (Math.abs(g.att.c) > 2.3) continue;
        const px = f.X(g.att.c); f.star(px, y1 + 2, 6.5, C.star, C.plate);
      }
    }
    f.text("time ↓ (log scale)", f.m.l + 2, y0 + 12, { col: C.muted, haloCol: C.plate });
    f.text("where each neuron switches on", W / 2, H - 9, { align: "center", col: C.muted, haloCol: C.plate });
    const nb = S.occ.size;
    if (S.done && nb) f.text(`${S.nCap} captured neurons on ${nb} gates`, W - f.m.r, y0 + 12, { align: "right", weight: 600, haloCol: C.plate });
  }

  function drawPot1D(f, S, sgn) {
    const C = col(); f.clear(); f.m = { l: 14, r: 12, t: 10, b: 30 };
    const q = sgn > 0 ? S.q : S.qm, xs = S.xs, K = 241, cg = [], pr = [], pl = [];
    for (let k = 0; k < K; k++) { const c = -2.4 + 4.8 * k / (K - 1); cg.push(c); pr.push(GA.phiC(xs, q, c, 1)); pl.push(GA.phiC(xs, q, c, -1)); }
    let ym = 1e-12, yl = 0; for (let k = 0; k < K; k++) { ym = Math.max(ym, pr[k], pl[k]); yl = Math.min(yl, pr[k], pl[k]); }
    f._ym = f._ym ? Math.max(ym, f._ym * 0.94) : ym;
    const hi = 1.18 * f._ym, lo = Math.max(yl * 1.05, -0.6 * f._ym) - 0.08 * f._ym;
    f.dom(-2.4, 2.4, lo, hi);
    f.axes({ xt: [-2, -1, 0, 1, 2], xl: "threshold c", yaxis: false });
    f.line(f.m.l, f.Y(0), f.W - f.m.r, f.Y(0), alpha(C.muted, 0.6), 1, [2, 3]);
    const cc = sgn > 0 ? C.pos : C.neg;
    f.clip();
    f.curve(cg, pr, cc, 2); f.curve(cg, pl, cc, 1.6, [5, 4]);
    for (const n of S.neu) {
      if (!n.live || n.sgn !== sgn) continue;
      const c = Math.max(-2.4, Math.min(2.4, n.c)), y = GA.phiC(xs, q, c, n.facing);
      f.tri(f.X(c), f.Y(y), n.facing, 6, alpha(n.cap ? C.ink : cc, n.cap ? 0.85 : 0.75), C.panel);
    }
    for (const a of sgn > 0 ? S.Ap : S.Am) if (Math.abs(a.c) <= 2.4) f.star(f.X(a.c), f.Y(a.value), 8, C.star, C.panel);
    f.unclip();
  }

  function drawOut(f, S) {
    const C = col(); f.clear(); f.m = { l: 34, r: 12, t: 12, b: 30 };
    const ys = S.ys, lo = Math.min(...ys), hi = Math.max(...ys), pad = 0.25 * (hi - lo || 1);
    f.dom(-2.3, 2.3, lo - pad * 1.3, hi + pad);
    f.axes({ xt: [-2, -1, 0, 1, 2], yt: [lo, hi].map((v) => Math.round(v * 10) / 10), xl: "input x" });
    const K = 161, gx = [...Array(K)].map((_, k) => -2.3 + 4.6 * k / (K - 1));
    const T = GA.targets1D[S.o.target].f;
    f.clip();
    f.curve(gx, gx.map(T), alpha(C.muted, 0.35), 7);
    const net = S.net, order = S.neu.map((n, j) => j).sort((a, b) => (S.neu[a].cap ? 1 : 0) - (S.neu[b].cap ? 1 : 0));
    for (const j of order) {
      const n = S.neu[j]; if (!n.live) continue;
      const g = n.cap ? S.occ.get(n.key).color : alpha(C.muted, 0.35);
      f.curve(gx, gx.map((x) => net.V[j] * Math.max(0, net.W[j] * x + net.B[j]) ), g, n.cap ? 1.8 : 1);
    }
    f.curve(gx, gx.map((x) => { let s = net.b0; for (let j = 0; j < net.m; j++) s += net.V[j] * Math.max(0, net.W[j] * x + net.B[j]); return s; }), C.ink, 1.6);
    S.xs.forEach((x, i) => f.dot(f.X(x), f.Y(ys[i]), 1.8, C.muted));
    f.unclip();
  }

  function drawOcc(f, S) {
    const C = col(); f.clear(); f.m = { l: 12, r: 12, t: 22, b: 40 };
    const gs = [...S.occ.values()].sort((a, b) => b.sgn - a.sgn || a.att.c - b.att.c);
    const unc = S.neu.filter((n) => n.live && !n.cap).length;
    const cols = gs.length + 1, cw = Math.min(54, f.iw / cols), x0 = f.m.l + (f.iw - cw * cols) / 2;
    const maxN = Math.max(1, unc, ...gs.map((g) => g.js.length));
    const r = Math.max(1.6, Math.min(cw * 0.3, 6, f.ih / (maxN * 2.25))), base = f.H - f.m.b;
    f.line(f.m.l, base + 0.5, f.W - f.m.r, base + 0.5, C.rule, 1);
    const sm = cw < 34;
    gs.forEach((g, i) => {
      const cx = x0 + cw * (i + 0.5);
      for (let k = 0; k < g.js.length; k++) f.dot(cx, base - r - k * r * 2.2, r, g.color);
      f.text(String(g.js.length), cx, base - g.js.length * r * 2.2 - 6, { align: "center", size: 13, weight: 600 });
      f.text((g.att.facing > 0 ? "▸" : "◂"), cx, base + 15, { align: "center", col: g.sgn > 0 ? C.pos : C.neg, halo: false });
      if (!sm || i % 2 === 0) f.text(window.P.fmt(Math.round(g.att.c * 10) / 10), cx, base + 31, { align: "center", col: C.muted, halo: false });
    });
    const cx = x0 + cw * (gs.length + 0.5);
    for (let k = 0; k < unc; k++) f.dot(cx, base - r - k * r * 2.2, r, alpha(C.muted, 0.45));
    f.text(sm ? "free" : "not yet", cx, base + 31, { align: "center", col: C.muted, halo: false });
    f.text("threshold c and facing of each occupied attractor", f.m.l, 14, { col: C.muted });
  }

  /* =====================================================================
     SimPhases: the paper's 1-D run (width 16, 61 samples, two-bump target, lr 0.05, 6000 steps),
     trained once and replayed; any step can be shown (mechanism playground: the three phases)
     ===================================================================== */
  const PHASES = [{ a: 0, b: 100, name: "Readout" }, { a: 100, b: 3000, name: "Capture" }, { a: 3000, b: 6000, name: "Marginality" }];
  class SimPhases extends Sim1D {
    constructor(o) { super(Object.assign({ m: 16, seed: 1, steps: 6000 }, o)); }
    reset() {
      const { m, target, seed, lr, steps } = this.o, f = GA.targets1D[target].f;
      this.ys = this.xs.map(f);
      const mk = () => new GA.Net({ X: Float64Array.from(this.xs), Y: Float64Array.from(this.ys), n: 1, m, lr, seed });
      const run = mk(), K = 3 * m + 1; this.rec = new Float64Array((steps + 1) * K);
      for (let t = 0; t <= steps; t++) {
        const o = t * K; this.rec.set(run.W, o); this.rec.set(run.B, o + m); this.rec.set(run.V, o + 2 * m); this.rec[o + 3 * m] = run.b0;
        if (t < steps) run.gd();
      }
      this.net = mk(); this.snaps = []; this.anim = null; this.done = false; this.hx = null;
      this.show(0); this.q0 = Math.max(...this.q.map(Math.abs));
    }
    show(t) {
      const m = this.o.m, K = 3 * m + 1, o = t * K, net = this.net;
      net.W.set(this.rec.subarray(o, o + m)); net.B.set(this.rec.subarray(o + m, o + 2 * m)); net.V.set(this.rec.subarray(o + 2 * m, o + 3 * m));
      net.b0 = this.rec[o + 3 * m]; net.step = t; net.forward(); this.analyze();
      const qn = Math.hypot(...this.q), vals = [];
      for (const n of this.neu) if (n.cap) vals.push(this.occ.get(n.key).att.value / qn);
      this.qn = qn; this.marg = med(vals); this.dirty = true;
    }
    /* play from step a to b in T seconds on a log clock */
    play(a, b, T) { this.anim = { a: Math.max(a, 1), b, T: T || 5, tau: 0, from0: a === 0 }; this.show(a); this.playing = true; this.done = false; this.lt = 0; }
    tick() {
      const A = this.anim; if (!A) { this.playing = false; return; }
      const t = now(), dt = this.lt ? Math.min(0.05, (t - this.lt) / 1000) : 1 / 60; this.lt = t;
      A.tau = Math.min(A.T, A.tau + dt);
      const u = A.tau / A.T, s = A.from0 && u < 0.08 ? 0 : A.a * Math.pow(A.b / A.a, A.from0 ? (u - 0.08) / 0.92 : u);
      const st = Math.min(this.o.steps, Math.round(s)); if (st !== this.net.step) this.show(st);
      if (A.tau >= A.T) { this.anim = null; this.playing = false; this.done = true; this.onDone && this.onDone(); }
    }
    set playing(v) { this._p = v; if (!v) this.lt = 0; }
    get playing() { return this._p; }
    phase() { const t = this.net.step; return t < 100 ? 0 : t < 3000 ? 1 : 2; }
    hot() { // the neuron nearest the hover position
      if (this.hx === null) return -1; let best = 0.12, jb = -1;
      this.neu.forEach((n, j) => { if (n.live && Math.abs(n.c - this.hx) < best) { best = Math.abs(n.c - this.hx); jb = j; } });
      return jb;
    }
  }
  const PH_M = { l: 16, r: 14 }, PH_X = [-2.4, 2.4];
  function phHover(f, S, C) {
    if (S.hx === null) return;
    const px = f.X(S.hx); f.line(px, 4, px, f.H - 4, alpha(C.ink, 0.35), 1, [3, 3]);
  }
  function drawPhFun(f, S) {
    const C = col(); f.clear(); f.m = { l: PH_M.l, r: PH_M.r, t: 26, b: 8 };
    const ys = S.ys, lo = Math.min(...ys), hi = Math.max(...ys), pad = 0.3 * (hi - lo || 1);
    f.dom(PH_X[0], PH_X[1], lo - pad, hi + pad);
    f.line(f.m.l, f.Y(0), f.W - f.m.r, f.Y(0), C.rule, 1);
    const K = 241, gx = [...Array(K)].map((_, k) => PH_X[0] + (PH_X[1] - PH_X[0]) * k / (K - 1));
    const T = GA.targets1D[S.o.target].f, net = S.net, hot = S.hot();
    f.clip();
    f.curve(gx, gx.map(T), alpha(C.muted, 0.35), 7);
    for (let j = 0; j < net.m; j++) {
      const n = S.neu[j]; if (!n.live) continue;
      f.curve(gx, gx.map((x) => net.V[j] * Math.max(0, net.W[j] * x + net.B[j])), alpha(n.sgn > 0 ? C.pos : C.neg, j === hot ? 1 : 0.6), j === hot ? 3 : 1.2);
    }
    f.curve(gx, gx.map((x) => { let s = net.b0; for (let j = 0; j < net.m; j++) s += net.V[j] * Math.max(0, net.W[j] * x + net.B[j]); return s; }), C.ink, 2);
    S.xs.forEach((x, i) => f.dot(f.X(x), f.Y(ys[i]), 1.8, C.muted));
    f.unclip();
    phHover(f, S, C);
    f.text("network output (black), target (grey), and each neuron's output v·ReLU(wx + b)", f.m.l, 16, { col: C.muted, size: 12.5 });
    if (hot >= 0) {
      const n = S.neu[hot], facing = n.facing > 0 ? "x > c" : "x < c";
      f.text(`neuron ${hot + 1}: v ${n.sgn > 0 ? "> 0" : "< 0"}, on for ${facing}, ${n.cap ? "captured" : `${n.ang.toFixed(0)}° from its attractor`}`, f.W - f.m.r, f.H - 12, { align: "right", size: 12.5, weight: 600 });
    }
  }
  function drawPhDem(f, S) {
    const C = col(); f.clear(); f.m = { l: PH_M.l, r: PH_M.r, t: 26, b: 8 };
    const q = S.q, mx = Math.max(1e-12, ...q.map(Math.abs));
    f.dom(PH_X[0], PH_X[1], -1.1 * mx, 1.1 * mx);
    const z = f.Y(0), bw = Math.max(2, Math.min(5, f.iw / 160));
    S.xs.forEach((x, i) => { const y = f.Y(q[i]); f.ctx.fillStyle = q[i] > 0 ? C.pos : C.neg; f.ctx.fillRect(f.X(x) - bw / 2, Math.min(y, z), bw, Math.abs(y - z)); });
    f.line(f.m.l, z, f.W - f.m.r, z, C.rule, 1);
    phHover(f, S, C);
    f.text("demand on each sample: the residual e(x)/N (red pushes the output up, blue down)", f.m.l, 16, { col: C.muted, size: 12.5 });
    f.text(`zoom ×${(S.q0 / mx).toFixed(S.q0 / mx < 10 ? 1 : 0)}`, f.W - f.m.r, f.m.t + 8, { align: "right", size: 12.5, weight: 600 });
  }
  function drawPhPot(f, S, sgn, bottom) {
    const C = col(); f.clear(); f.m = { l: PH_M.l, r: PH_M.r, t: 26, b: bottom ? 30 : 8 };
    const q = sgn > 0 ? S.q : S.qm, xs = S.xs, K = 241, cg = [], pr = [], pl = [];
    for (let k = 0; k < K; k++) { const c = PH_X[0] + (PH_X[1] - PH_X[0]) * k / (K - 1); cg.push(c); pr.push(GA.phiC(xs, q, c, 1)); pl.push(GA.phiC(xs, q, c, -1)); }
    let ym = 1e-12, yl = 0; for (let k = 0; k < K; k++) { ym = Math.max(ym, pr[k], pl[k]); yl = Math.min(yl, pr[k], pl[k]); }
    f.dom(PH_X[0], PH_X[1], Math.max(yl * 1.05, -0.7 * ym) - 0.08 * ym, 1.2 * ym);
    if (bottom) f.axes({ xt: [-2, -1, 0, 1, 2], xl: "input x  =  gate threshold c", yaxis: false });
    f.line(f.m.l, f.Y(0), f.W - f.m.r, f.Y(0), alpha(C.muted, 0.6), 1, [2, 3]);
    const cc = sgn > 0 ? C.pos : C.neg, hot = S.hot();
    f.clip();
    f.curve(cg, pr, cc, 2); f.curve(cg, pl, cc, 1.6, [5, 4]);
    for (const a of sgn > 0 ? S.Ap : S.Am) if (Math.abs(a.c) <= 2.4) f.star(f.X(a.c), f.Y(a.value), 8, C.star, C.panel);
    S.neu.forEach((n, j) => {
      if (!n.live || n.sgn !== sgn) return;
      const c = Math.max(-2.4, Math.min(2.4, n.c)), y = GA.phiC(xs, q, c, n.facing);
      f.tri(f.X(c), f.Y(y), n.facing, j === hot ? 9 : 6, n.cap ? alpha(C.ink, 0.85) : alpha(cc, 0.8), C.panel);
    });
    f.unclip();
    phHover(f, S, C);
    if (bottom) f.text("input x  =  gate threshold c", f.W - f.m.r, f.H - f.m.b - 6, { align: "right", col: C.muted });
    f.text(sgn > 0 ? "potential φ of the residual, climbed by neurons with v > 0" : "potential −φ, climbed by neurons with v < 0", f.m.l, 16, { col: C.muted, size: 12.5 });
  }

  /* =====================================================================
     SimRidge: additive ridge target in R^n (Finding 2, teaser 2)
     ===================================================================== */
  class SimRidge {
    constructor(o) {
      this.o = Object.assign({ n: 8, N: 800, m: 32, c1: 0.6, c2: -0.6, lr: 0.02, steps: 3000, seed: 0, rate: 0.02 }, o);
      this.figs = []; this.playing = false; this.visible = true; this.reset();
    }
    reset() {
      const { n, N, m, c1, c2, lr, seed } = this.o, r = GA.rng(4);
      const X = new Float64Array(N * n), Y = new Float64Array(N);
      for (let i = 0; i < N * n; i++) X[i] = r.normal();
      for (let i = 0; i < N; i++) Y[i] = GA.tri(X[i * n], c1, 1) - GA.tri(X[i * n + 1], c2, 1);
      const mu = Y.reduce((a, b) => a + b) / N, sd = Math.sqrt(Y.reduce((a, b) => a + (b - mu) ** 2, 0) / N) || 1;
      for (let i = 0; i < N; i++) Y[i] = (Y[i] - mu) / sd;
      const Z = new Float64Array(N * 3);
      for (let i = 0; i < N; i++) { Z[i * 3] = X[i * n]; Z[i * 3 + 1] = X[i * n + 1]; Z[i * 3 + 2] = 1; }
      this.X = X; this.Z = Z;
      this.net = new GA.Net({ X, Y, n, m, lr, seed, initScale: 0.1, gauss: true });
      const rs = GA.rng(99); this.starts = [...Array(24)].map(() => GA.normalize(Float64Array.from([rs.normal(), rs.normal(), rs.normal()])));
      this.hist = []; this.done = false; this.lastA = -1e9; this.analyze(); this.dirty = true;
    }
    tick(budget) {
      advance(this.net, this.o.rate, this.o.steps, budget);
      if (now() - this.lastA > 280 || this.net.step >= this.o.steps) this.analyze();
      this.dirty = true;
      if (this.net.step >= this.o.steps) { this.done = true; this.onDone && this.onDone(); }
    }
    analyze() {
      this.lastA = now();
      const net = this.net, N = net.N, n = net.n, m = net.m, X = this.X;
      const q = new Float64Array(N); for (let i = 0; i < N; i++) q[i] = net.e[i] / N;
      let a1 = 0, a2 = 0; for (let i = 0; i < N; i++) { a1 += net.e[i] * X[i * n] / N; a2 += net.e[i] * X[i * n + 1] / N; }
      this.slope = [a1, a2];
      const neu = [];
      for (let j = 0; j < m; j++) {
        let t = 0; for (let d = 0; d < n; d++) t += net.W[j * n + d] ** 2;
        const w1 = net.W[j * n], w2 = net.W[j * n + 1], s = Math.hypot(w1, w2);
        neu.push({ w1, w2, b: net.B[j], frac: Math.sqrt(s * s / (t || 1)), mix: mixAngle(w1, w2), sgn: net.V[j] >= 0 ? 1 : -1, live: net.live(j) });
      }
      this.neu = neu;
      const atts = [];
      for (const sg of [1, -1]) {
        const qs = q.map((v) => sg * v);
        const st = this.starts.concat(neu.filter((u) => u.sgn === sg && u.live).map((u) => GA.normalize(Float64Array.from([u.w1, u.w2, u.b]))));
        const { atts: A } = GA.attractorsND(this.Z, qs, 3, st, 2);
        const vmax = Math.max(1e-12, ...A.map((a) => a.value));
        for (const a of A) if (a.value >= 0.03 * vmax) atts.push({ u: a.u, value: a.value, sgn: sg, mix: mixAngle(a.u[0], a.u[1]), rel: a.value / vmax });
      }
      atts.sort((a, b) => b.sgn - a.sgn || b.value - a.value);
      this.atts = atts;
      const live = neu.filter((u) => u.live);
      const h = { step: net.step, span: med(live.map((u) => u.frac)), nmix: med(live.map((u) => u.mix)), amix: med(atts.map((a) => a.mix)) };
      if (this.hist.length && this.hist[this.hist.length - 1].step === h.step) this.hist.pop();
      this.hist.push(h);
    }
    draw() { for (const v of this.views) v(); }
  }

  function drawPlane(f, S, o) {
    o = o || {}; const C = col(); f.clear(o.bg ? C.plate : null);
    f.m = { l: 10, r: 10, t: 10, b: 10 }; f.domEq(-3.1, 3.1, -3.1, 3.1);
    const ctx = f.ctx, bx = [f.x0, f.x1, f.y0, f.y1], hb = o.bg ? C.plate : C.panel;
    // axes = pure directions
    f.line(f.X(f.x0), f.Y(0), f.X(f.x1), f.Y(0), alpha(C.muted, 0.7), 1, [2, 4]);
    f.line(f.X(0), f.Y(f.y0), f.X(0), f.Y(f.y1), alpha(C.muted, 0.7), 1, [2, 4]);
    // atoms by demand
    const net = S.net, N = net.N, n = net.n; let em = 1e-12; for (let i = 0; i < N; i++) em = Math.max(em, Math.abs(net.e[i]));
    for (let i = 0; i < N; i++) {
      const e = net.e[i]; f.dot(f.X(S.X[i * n]), f.Y(S.X[i * n + 1]), o.small ? 1.6 : 2.1, alpha(e >= 0 ? C.pos : C.neg, 0.08 + 0.55 * Math.abs(e) / em));
    }
    // neurons
    for (const u of S.neu) {
      if (!u.live) continue;
      const seg = clipLine(u.w1, u.w2, u.b, ...bx); if (!seg) continue;
      f.line(f.X(seg[0][0]), f.Y(seg[0][1]), f.X(seg[1][0]), f.Y(seg[1][1]), alpha(u.sgn > 0 ? C.pos : C.neg, 0.06 + 0.6 * u.frac ** 4), 1);
    }
    // attractors
    const shown = o.small ? [1, -1].flatMap((sg) => S.atts.filter((a) => a.sgn === sg).slice(0, 2)) : S.atts;
    for (const a of shown) {
      const [a1, a2, b] = a.u, seg = clipLine(a1, a2, b, ...bx); if (!seg) continue;
      const cc = a.sgn > 0 ? C.pos : C.neg;
      f.line(f.X(seg[0][0]), f.Y(seg[0][1]), f.X(seg[1][0]), f.Y(seg[1][1]), alpha(C.star, 0.85), o.small ? 5 : 6);
      f.line(f.X(seg[0][0]), f.Y(seg[0][1]), f.X(seg[1][0]), f.Y(seg[1][1]), cc, 2);
      const nn = Math.hypot(a1, a2) || 1, fx = -b * a1 / nn / nn, fy = -b * a2 / nn / nn;
      const tx = fx + 0.45 * a1 / nn, ty = fy + 0.45 * a2 / nn;
      if (Math.abs(fx) < 3 && Math.abs(fy) < 3) {
        f.arrow(f.X(fx), f.Y(fy), f.X(tx), f.Y(ty), cc, 1.6);
        if (!o.small) f.text(a.mix.toFixed(0) + "°", f.X(fx + 0.75 * a1 / nn), f.Y(fy + 0.75 * a2 / nn) + 4, { align: "center", weight: 600, col: cc, haloCol: hb });
      }
    }
    // mean slope
    const [s1, s2] = S.slope, k = 4.5;
    if (Math.hypot(s1, s2) > 0.01) {
      f.arrow(f.X(0), f.Y(0), f.X(k * s1), f.Y(k * s2), C.ink, 2.2);
      if (!o.small) f.text("mean slope", f.X(k * s1), f.Y(k * s2) + (s2 > 0 ? -10 : 18), { align: "center", haloCol: hb });
    }
    f.text("x₁ (bump 1)", f.X(f.x1) - 4, f.Y(0) - 8, { align: "right", col: C.muted, haloCol: hb });
    f.text("x₂ (bump 2)", f.X(0) + 8, f.m.t + 14, { col: C.muted, haloCol: hb });
    if (o.small) {
      const am = med(shown.map((a) => a.mix));
      f.text(`attractors lean ${isFinite(am) ? am.toFixed(0) : "–"}° off the axes`, f.m.l + 4, f.H - 14, { weight: 600, haloCol: hb });
    }
  }

  function drawBars(f, S) {
    const C = col(); f.clear(); f.m = { l: 44, r: 44, t: 10, b: 30 };
    const A = S.atts.slice(0, 9), rows = Math.max(A.length, 1), rh = Math.min(28, f.ih / rows);
    f.dom(0, 45, 0, 1);
    f.axes({ xt: [0, 15, 30, 45], xf: (v) => v + "°", yaxis: false });
    const xr = f.X(22.5);
    f.line(xr, f.m.t, xr, f.H - f.m.b, alpha(C.muted, 0.6), 1, [2, 3]);
    f.text("random", xr + 4, f.H - f.m.b - 6, { col: C.muted });
    A.forEach((a, i) => {
      const y = f.m.t + rh * (i + 0.5), cc = a.sgn > 0 ? C.pos : C.neg;
      f.ctx.fillStyle = alpha(cc, 0.85); f.ctx.fillRect(f.X(0), y - rh * 0.3, Math.max(2, f.X(a.mix) - f.X(0)), rh * 0.6);
      f.text(a.sgn > 0 ? "+φ" : "−φ", f.m.l - 8, y + 4, { align: "right", col: cc, halo: false });
      f.text(a.mix.toFixed(0) + "°", Math.max(f.X(a.mix), f.X(0)) + 6, y + 4, { weight: 600 });
    });
    if (!A.length) f.text("no attractors", f.W / 2, f.H / 2, { align: "center", col: C.muted });
  }

  function drawRidgeHist(f, S) {
    const C = col(); f.clear(); f.m = { l: 36, r: 40, t: 26, b: 30 };
    const H = S.hist, sMax = Math.max(S.o.steps, 1);
    f.dom(0, sMax, 0, 1.02);
    f.axes({ xt: [0, sMax / 2, sMax].map(Math.round), xf: (v) => v.toLocaleString("en-US"), yt: [0, 0.5, 1] });
    [["0°", 0], ["22.5°", 0.5], ["45°", 1]].forEach(([s, v]) => f.text(s, f.W - f.m.r + 4, f.Y(v) + 4, { col: C.star, halo: false }));
    const xs = H.map((h) => h.step);
    f.curve(xs, H.map((h) => h.span), C.ink, 2);
    f.curve(xs, H.map((h) => h.amix / 45), C.star, 2.2);
    f.curve(xs, H.map((h) => h.nmix / 45), alpha(C.muted, 0.9), 1.6, [4, 3]);
    const last = H[H.length - 1];
    if (last) {
      const L = [[`neurons' weight in plane ${last.span.toFixed(2)}`, last.span, C.ink],
                 [`attractor mix ${isFinite(last.amix) ? last.amix.toFixed(0) : "–"}°`, (last.amix || 0) / 45, C.star],
                 [`neuron mix ${last.nmix.toFixed(0)}°`, last.nmix / 45, C.muted]].sort((a, b) => b[1] - a[1]);
      const ys = []; let yPrev = -1e9;
      for (const l of L) { const yl = f.Y(l[1]) - 6; yPrev = Math.max(yl < f.m.t + 8 ? yl + 22 : yl, yPrev + 17); ys.push(yPrev); }
      let lim = f.H - f.m.b - 12; for (let i = ys.length - 1; i >= 0; i--) { ys[i] = Math.min(ys[i], lim); lim = ys[i] - 17; }
      L.forEach(([s, v, c], i) => f.text(s, f.W - f.m.r - 8, ys[i], { align: "right", col: c, weight: c === C.muted ? 400 : 600 }));
    }
  }

  /* =====================================================================
     SimCurve: inputs near a curve in R^16, target of position t (Finding 3, teaser 3)
     ===================================================================== */
  class SimCurve {
    constructor(o) {
      this.o = Object.assign({ deg: 324, target: "wave", k: 4, n: 16, N: 800, m: 32, lr: 0.05, steps: 4000, seed: 0, rate: 0.02 }, o);
      this.figs = []; this.playing = false; this.visible = true; this.reset();
    }
    reset() {
      const o = this.o;
      this.D = GA.makeCurveData({ n: o.n, N: o.N, deg: o.deg, sigma: 0.1, target: o.target, k: o.k, dataSeed: 5 });
      this.net = new GA.Net({ X: this.D.X, Y: this.D.Y, n: o.n, m: o.m, lr: o.lr, seed: o.seed, initScale: 0.1, gauss: true });
      const T = 121; this.T = T; this.ts = []; this.wts = []; this.pts = []; this.yt = [];
      for (let k = 0; k < T; k++) {
        const t = -2 + 4 * k / (T - 1), p = GA.curvePoint(t, o.deg);
        this.ts.push(t); this.wts.push(Math.exp(-t * t / 1.28)); this.pts.push([p[0] - this.D.center[0], p[1] - this.D.center[1]]);
        this.yt.push((this.D.f(t) - this.D.mu) / this.D.sd);
      }
      this.prev = null; this.done = false; this.lastA = -1e9; this.bounds = null; this.analyze(); this.dirty = true;
    }
    tick(budget) {
      advance(this.net, this.o.rate, this.o.steps, budget);
      if (now() - this.lastA > 120 || this.net.step >= this.o.steps) this.analyze();
      this.dirty = true;
      if (this.net.step >= this.o.steps) { this.done = true; this.onDone && this.onDone(); }
    }
    analyze() {
      this.lastA = now();
      const net = this.net, n = net.n, m = net.m, T = this.T, H = new Float64Array(T * m), S = new Float64Array(T * m);
      for (let k = 0; k < T; k++) {
        const [px, py] = this.pts[k];
        for (let j = 0; j < m; j++) { const s = net.W[j * n] * px + net.W[j * n + 1] * py + net.B[j]; S[k * m + j] = s; H[k * m + j] = s > 0 ? s : 0; }
      }
      const neu = []; let wsum = 0; const share = { window: 0, two: 0, ramp: 0 };
      for (let j = 0; j < m; j++) {
        const s = []; for (let k = 0; k < T; k++) s.push(S[k * m + j]);
        const shape = GA.gateShape(s); let r = net.B[j] ** 2; for (let d = 0; d < n; d++) r += net.W[j * n + d] ** 2;
        const wt = Math.abs(net.V[j]) * Math.sqrt(r);
        let hm = 0; for (let k = 0; k < T; k++) hm = Math.max(hm, H[k * m + j]);
        neu.push({ shape, wt, hm, sgn: net.V[j] >= 0 ? 1 : -1, w1: net.W[j * n], w2: net.W[j * n + 1], b: net.B[j] });
        if (shape !== "dead") { wsum += wt; share[shape === "always" ? "ramp" : shape] += wt; }
      }
      for (const k in share) share[k] = wsum ? share[k] / wsum : 0;
      this.neu = neu; this.share = share; this.H = H;
      const R = GA.repStats(H, T, m, this.wts, this.ts);
      if (this.prev) for (let p = 0; p < 2; p++) {
        let d = 0; for (let k = 0; k < T; k++) d += R.pcs[p][k] * this.prev[p][k];
        if (d < 0) for (let k = 0; k < T; k++) R.pcs[p][k] *= -1;
      }
      this.prev = R.pcs; this.rep = R;
    }
    draw() { for (const v of this.views) v(); }
  }
  const shapeCol = (C, s) => (s === "window" ? C.pos : s === "two" ? C.star : C.neg);

  function drawCurveIn(f, S) {
    const C = col(); f.clear(); f.m = { l: 10, r: 10, t: 26, b: 10 };
    const D = S.D, n = D.n, N = D.N;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < N; i++) { const x = D.X[i * n], y = D.X[i * n + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = 0.18 * Math.max(x1 - x0, y1 - y0, 1); f.domEq(x0 - pad, x1 + pad, y0 - pad, y1 + pad);
    const bx = [f.x0, f.x1, f.y0, f.y1];
    for (let i = 0; i < N; i++) f.dot(f.X(D.X[i * n]), f.Y(D.X[i * n + 1]), 1.8, tcol((D.ts[i] + 2) / 4));
    const top = S.neu.map((u, j) => j).filter((j) => S.neu[j].shape !== "dead").sort((a, b) => S.neu[b].wt - S.neu[a].wt).slice(0, 12);
    const wmax = Math.max(1e-12, ...top.map((j) => S.neu[j].wt));
    f.clip();
    for (const j of top) {
      const u = S.neu[j], seg = clipLine(u.w1, u.w2, u.b, ...bx); if (!seg) continue;
      f.line(f.X(seg[0][0]), f.Y(seg[0][1]), f.X(seg[1][0]), f.Y(seg[1][1]), alpha(shapeCol(C, u.shape), 0.3 + 0.6 * u.wt / wmax), 1.6);
    }
    f.unclip();
    const p = S.pts, e = p[p.length - 1], b = p[p.length - 6];
    f.arrow(f.X(b[0]), f.Y(b[1]), f.X(e[0] + (e[0] - b[0]) * 0.6), f.Y(e[1] + (e[1] - b[1]) * 0.6), C.ink, 1.8);
    let x = f.m.l; const lab = [["ramp", C.neg], ["window", C.pos], ["two-ended", C.star]];
    f.ctx.font = window.P.font(13);
    for (const [s, c] of lab) { f.text(s, x, 15, { col: c, weight: 600 }); x += f.ctx.measureText(s).width + 14; }
  }

  function drawTune(f, S) {
    const C = col(); f.clear(); f.m = { l: 14, r: 10, t: 22, b: 30 }; f.dom(-2, 2, -1.15, 1.15);
    f.axes({ xt: [-2, -1, 0, 1, 2], xl: "position t", yaxis: false });
    const ctx = f.ctx, ym = Math.max(...S.yt.map(Math.abs)) || 1;
    ctx.beginPath(); ctx.moveTo(f.X(-2), f.Y(0));
    S.ts.forEach((t, k) => ctx.lineTo(f.X(t), f.Y(S.yt[k] / ym))); ctx.lineTo(f.X(2), f.Y(0)); ctx.closePath();
    ctx.fillStyle = alpha(C.muted, 0.2); ctx.fill();
    f.line(f.m.l, f.Y(0), f.W - f.m.r, f.Y(0), C.rule, 1);
    const m = S.net.m, wmax = Math.max(1e-12, ...S.neu.map((u) => (u.shape === "dead" ? 0 : u.wt)));
    const order = S.neu.map((u, j) => j).sort((a, b) => S.neu[a].wt - S.neu[b].wt);
    for (const j of order) {
      const u = S.neu[j]; if (u.shape === "dead" || u.hm <= 0) continue;
      f.curve(S.ts, S.ts.map((t, k) => u.sgn * S.H[k * m + j] / u.hm), alpha(shapeCol(C, u.shape), 0.85), 0.6 + 2.4 * u.wt / wmax);
    }
    f.text("v > 0", f.m.l + 2, f.m.t + 2, { col: C.muted });
    f.text("v < 0", f.m.l + 2, f.H - f.m.b - 8, { col: C.muted });
    f.text("grey: target", f.W - f.m.r, f.m.t + 2, { align: "right", col: C.muted });
  }

  function drawRep(f, S, o) {
    o = o || {}; const C = col(); const hb = o.bg ? C.plate : C.panel;
    if (!o.noclear) { f.clear(o.bg ? C.plate : null); f.m = { l: 16, r: 16, t: o.bg ? 16 : 26, b: 16 }; }
    const [a, b] = S.rep.pcs, T = S.T;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let k = 0; k < T; k++) { x0 = Math.min(x0, a[k]); x1 = Math.max(x1, a[k]); y0 = Math.min(y0, b[k]); y1 = Math.max(y1, b[k]); }
    const nb = [x0, x1, y0, y1];
    if (!S.bounds) S.bounds = nb; else S.bounds = S.bounds.map((v, i) => v + 0.25 * (nb[i] - v));
    const [bx0, bx1, by0, by1] = S.bounds, sp = Math.max(bx1 - bx0, by1 - by0, 1e-9), pd = 0.12 * sp;
    f.domEq(Math.min(bx0, x0) - pd, Math.max(bx1, x1) + pd, Math.min(by0, y0) - pd, Math.max(by1, y1) + pd);
    const ctx = f.ctx; ctx.lineCap = "round";
    for (let k = 0; k < T - 1; k++) {
      ctx.beginPath(); ctx.moveTo(f.X(a[k]), f.Y(b[k])); ctx.lineTo(f.X(a[k + 1]), f.Y(b[k + 1]));
      ctx.strokeStyle = tcol(k / (T - 1)); ctx.lineWidth = o.bg ? 4 : 3.5; ctx.stroke();
    }
    f.dot(f.X(a[0]), f.Y(b[0]), 5, C.ink);
    const e = T - 1; ctx.fillStyle = C.ink; ctx.fillRect(f.X(a[e]) - 4.5, f.Y(b[e]) - 4.5, 9, 9);
    // put each end label on the side away from where the curve leaves that end
    const endLabel = (s, k, k2) => {
      let dx = f.X(a[k2]) - f.X(a[k]), dy = f.Y(b[k2]) - f.Y(b[k]); const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const px = f.X(a[k]) - 13 * dx, py = f.Y(b[k]) - 13 * dy;
      f.text(s, px, py + 4, { haloCol: hb, align: Math.abs(dx) < 0.3 ? "center" : dx > 0 ? "right" : "left" });
    };
    if (Math.hypot(f.X(a[0]) - f.X(a[e]), f.Y(b[0]) - f.Y(b[e])) < 40) { endLabel("t = −2", 0, e); endLabel("+2", e, 0); } // closed loop: push apart across the gap
    else { endLabel("t = −2", 0, Math.min(T - 1, 6)); endLabel("+2", e, Math.max(0, e - 6)); }
    if (!o.bg) f.text("PC 1 →", f.W - f.m.r, f.H - 4, { align: "right", col: C.muted });
    if (o.inset) {
      // the input arc, small, top-right
      const w = Math.min(96, f.W * 0.26), cx = f.W - w / 2 - 10, cy = 14 + w / 2, P0 = S.pts;
      let mx = 1e-9; for (const p of P0) mx = Math.max(mx, Math.abs(p[0]), Math.abs(p[1]));
      ctx.beginPath(); ctx.arc(cx, cy, w / 2 + 4, 0, 2 * Math.PI); ctx.fillStyle = alpha(C.muted, 0.08); ctx.fill();
      for (let k = 0; k < P0.length - 1; k++) {
        ctx.beginPath(); ctx.moveTo(cx + P0[k][0] / mx * w / 2.3, cy - P0[k][1] / mx * w / 2.3); ctx.lineTo(cx + P0[k + 1][0] / mx * w / 2.3, cy - P0[k + 1][1] / mx * w / 2.3);
        ctx.strokeStyle = tcol(k / (P0.length - 1)); ctx.lineWidth = 3; ctx.stroke();
      }
      f.text("input curve", cx, cy + w / 2 + 18, { align: "center", col: C.muted, haloCol: hb });
      f.text(`hidden layer · PR ${S.rep.PR.toFixed(1)}`, 14, f.H - 14, { weight: 600, haloCol: hb });
    }
  }

  /* two SimCurves on the same input, trained in lock-step (teaser 3) */
  class CurvePair {
    constructor(a, b) {
      this.a = new SimCurve(a); this.b = new SimCurve(b);
      this.o = { steps: this.a.o.steps, rate: this.a.o.rate };
      this.figs = []; this.playing = false; this.visible = true; this.done = false; this.lastA = -1e9;
    }
    get net() { return this.a.net; }
    reset() { this.a.reset(); this.b.reset(); this.done = false; this.dirty = true; }
    analyze() { this.a.analyze(); this.b.analyze(); }
    tick(budget) {
      const t0 = now(), A = this.a.net, B = this.b.net;
      const goal = Math.min(this.o.steps, Math.max(A.step + 1, Math.floor(A.step * (1 + this.o.rate)) + 1));
      while (A.step < goal && now() - t0 < budget) { A.gd(); B.gd(); }
      if (now() - this.lastA > 120 || A.step >= this.o.steps) { this.lastA = now(); this.analyze(); }
      this.dirty = true;
      if (A.step >= this.o.steps) { this.done = true; this.onDone && this.onDone(); }
    }
    draw() { for (const v of this.views) v(); }
  }
  function drawRepPair(f, S) {
    const C = col(), W = f.W, half = W / 2; f.clear(C.plate);
    f.line(half, 30, half, f.H - 30, C.rule, 1);
    [[S.a, 0, "target y = t"], [S.b, half, "target y = sin πt"]].forEach(([s, x0, title]) => {
      f.m = { l: x0 + 14, r: W - (x0 + half) + 14, t: 40, b: 44 };
      drawRep(f, s, { bg: true, noclear: true });
      f.text(title, x0 + half / 2, 22, { align: "center", weight: 600, haloCol: C.plate });
      f.text(`linearity ${s.rep.lin.toFixed(2)}`, x0 + half / 2, f.H - 26, { align: "center", col: C.muted, haloCol: C.plate });
      f.text(`PR ${s.rep.PR.toFixed(1)}`, x0 + half / 2, f.H - 9, { align: "center", col: C.muted, haloCol: C.plate });
    });
  }

  /* =====================================================================
     Ascent2D: gates in the input plane climbing a fixed demand (hero panels a-c, as in the paper's teaser).
     Same update as diag_teaser2d.ascend_paths: u <- normalize(u + eta (I - uu^T) mean_i q_i [u.xbar_i > 0] xbar_i).
     The whole path is computed once (it is deterministic and cheap) and played back with smooth interpolation.
     ===================================================================== */
  function clusterData(seed, sd, n) {
    const r = GA.rng(seed), X = [], q = [], signs = [1, -1, 1, -1, 1, -1];
    signs.forEach((s, k) => {
      const a = 2 * Math.PI * k / 6 + Math.PI / 2;
      for (let i = 0; i < n; i++) { X.push([1.6 * Math.cos(a) + sd * r.normal(), 1.6 * Math.sin(a) + sd * r.normal()]); q.push(s); }
    });
    for (let i = 0; i < n; i++) { X.push([sd * r.normal(), sd * r.normal()]); q.push(-2); }
    return { X, q };
  }
  function mixData(seed, N) {
    const r = GA.rng(seed), X = [], h1 = [], h2 = [];
    for (let i = 0; i < N; i++) { const x = [r.normal(), r.normal()]; X.push(x); h1.push(Math.max(x[0] - 0.3, 0)); h2.push(0.8 * Math.max(-x[1] - 0.5, 0)); }
    const m1 = h1.reduce((a, b) => a + b) / N, m2 = h2.reduce((a, b) => a + b) / N;
    return { X, h1: h1.map((v) => v - m1), h2: h2.map((v) => v - m2) };
  }
  const cache2D = {};
  class Ascent2D {
    constructor(o) {
      this.o = Object.assign({ kind: "clusters", m: 24, eta: 0.15, steps: 400, seed: 4, dataSeed: 4, dur: 6.5, pow: 2.4 }, o);
      this.figs = []; this.playing = false; this.visible = true; this.net = { step: 0 };
      const key = JSON.stringify(this.o);
      Object.assign(this, cache2D[key] || (cache2D[key] = this.build()));
      this.reset();
    }
    build() {
      const o = this.o;
      let X, q, comps = [];
      if (o.kind === "mix") { const d = mixData(o.dataSeed, 800); X = d.X; q = d.h1.map((v, i) => v + d.h2[i]); comps = [d.h1, d.h2]; }
      else { const d = clusterData(o.dataSeed, 0.16, 50); X = d.X; q = d.q; }
      const N = X.length, Z = new Float64Array(3 * N);
      X.forEach((x, i) => { Z[3 * i] = x[0]; Z[3 * i + 1] = x[1]; Z[3 * i + 2] = 1; });
      const qn = Float64Array.from(q, (v) => v / N), r = GA.rng(o.seed), m = o.m, F = new Float64Array(3);
      let U = []; for (let j = 0; j < m; j++) U.push(GA.normalize([r.normal(), r.normal(), r.normal()]));
      const path = [U.map((u) => u.slice())];
      for (let t = 1; t <= o.steps; t++) {
        U = U.map((u) => {
          GA.fieldND(Z, qn, 3, u, F); let uf = 0; for (let k = 0; k < 3; k++) uf += u[k] * F[k];
          return GA.normalize(u.map((a, k) => a + o.eta * (F[k] - uf * a)));
        });
        path.push(U.map((u) => u.slice()));
      }
      // exact attractors: converge each endpoint, merge, order by number of neurons
      const res = GA.attractorsND(Z, qn, 3, path[o.steps], 2);
      const order = res.atts.map((a, i) => i).sort((a, b) => res.atts[b].n - res.atts[a].n);
      const rank = []; order.forEach((i, k) => (rank[i] = k));
      const atts = order.map((i) => res.atts[i]), dest = res.ends.map((e) => (e.id < 0 ? -1 : rank[e.id]));
      // first step at which each neuron is within 3 degrees of its attractor
      const arrive = dest.map((g, j) => { if (g < 0) return Infinity; for (let t = 0; t <= o.steps; t++) if (GA.angle(path[t][j], atts[g].u) < 3 * D2R) return t; return Infinity; });
      const compAtt = comps.map((h) => {
        const hn = Float64Array.from(h, (v) => v / N), c = GA.attractorsND(Z, hn, 3, path[0], 2).atts;
        return c.sort((a, b) => b.n - a.n)[0];
      });
      return { X, q, path, atts, dest, arrive, compAtt };
    }
    reset() { this.tau = 0; this.s = 0; this.lt = 0; this.net.step = 0; this.done = false; this.dirty = true; }
    analyze() {}
    progress() { return this.tau / this.o.dur; }
    get stepLabel() { return "ascent step"; }
    tick(budget) {
      const t = now(), dt = budget > 1e6 ? 0.05 : this.lt ? Math.min(0.05, (t - this.lt) / 1000) : 1 / 60; this.lt = t;
      this.tau = Math.min(this.o.dur, this.tau + dt);
      this.s = this.o.steps * Math.pow(this.tau / this.o.dur, this.o.pow);
      this.net.step = Math.floor(this.s); this.dirty = true;
      if (this.tau >= this.o.dur) { this.done = true; this.lt = 0; this.onDone && this.onDone(); }
    }
    set playing(v) { this._p = v; if (!v) this.lt = 0; }
    get playing() { return this._p; }
    gate(j, s) {
      if (s === undefined) s = this.s;
      const a = Math.min(this.o.steps, Math.floor(s)), b = Math.min(this.o.steps, a + 1), w = s - a, A = this.path[a][j], B = this.path[b][j];
      return GA.normalize([0, 1, 2].map((k) => A[k] * (1 - w) + B[k] * w));
    }
    near(j, deg) { const g = this.dest[j]; return g >= 0 && GA.angle(this.gate(j), this.atts[g].u) < (deg || 3) * D2R; }
    draw() { for (const v of this.views) v(); }
  }

  /* plane helpers for gate pictures */
  const LIM2 = 2.6;
  function halfPlane(u) { // the part of the view box where u.(x,1) > 0
    const box = [[-LIM2, -LIM2], [LIM2, -LIM2], [LIM2, LIM2], [-LIM2, LIM2]], g = (p) => u[0] * p[0] + u[1] * p[1] + u[2], out = [];
    for (let i = 0; i < 4; i++) {
      const p = box[i], n = box[(i + 1) % 4], gp = g(p), gn = g(n);
      if (gp > 0) out.push(p);
      if ((gp > 0) !== (gn > 0)) { const t = gp / (gp - gn); out.push([p[0] + t * (n[0] - p[0]), p[1] + t * (n[1] - p[1])]); }
    }
    return out;
  }
  function shadeSide(f, u, c) {
    const P0 = halfPlane(u); if (P0.length < 3) return;
    const ctx = f.ctx; ctx.beginPath(); P0.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, f.X(p[0]), f.Y(p[1])));
    ctx.closePath(); ctx.fillStyle = c; ctx.fill();
  }
  function gateLine(f, u, c, lw, dash, arrow) {
    const L = clipLine(u[0], u[1], u[2], -LIM2, LIM2, -LIM2, LIM2); if (!L) return;
    f.line(f.X(L[0][0]), f.Y(L[0][1]), f.X(L[1][0]), f.Y(L[1][1]), c, lw, dash);
    if (!arrow) return;
    const wn = Math.hypot(u[0], u[1]), n = [u[0] / wn, u[1] / wn], d = [-n[1], n[0]], p0 = [-u[2] * n[0] / wn, -u[2] * n[1] / wn];
    const cl = [Math.max(-0.7 * LIM2, Math.min(0.7 * LIM2, p0[0])), Math.max(-0.7 * LIM2, Math.min(0.7 * LIM2, p0[1]))];
    const s = (cl[0] - p0[0]) * d[0] + (cl[1] - p0[1]) * d[1], a = [p0[0] + s * d[0], p0[1] + s * d[1]];
    f.arrow(f.X(a[0]), f.Y(a[1]), f.X(a[0] + 0.5 * n[0]), f.Y(a[1] + 0.5 * n[1]), c, Math.min(lw, 1.8));
  }
  function plane2D(f, S, ptAlpha) {
    const C = col(); f.clear(C.plate); f.m = { l: 8, r: 8, t: 8, b: 8 };
    f.domEq(-LIM2, LIM2, -LIM2, LIM2);
    const ctx = f.ctx, r = S.X.length > 500 ? 1.7 : 2.1;
    f.clip();
    S.X.forEach((x, i) => { f.dot(f.X(x[0]), f.Y(x[1]), r, alpha(S.q[i] > 0 ? C.pos : C.neg, ptAlpha)); });
    return { C, ctx };
  }
  function frame2D(f, C) {
    f.unclip();
    const x0 = f.X(-LIM2), x1 = f.X(LIM2), y0 = f.Y(LIM2), y1 = f.Y(-LIM2);
    f.ctx.strokeStyle = C.rule; f.ctx.lineWidth = 1; f.ctx.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);
    f.text("x₁", x1 - 8, y1 - 8, { align: "right", col: C.muted, haloCol: C.plate, size: 12 });
    f.text("x₂", x0 + 8, y0 + 18, { col: C.muted, haloCol: C.plate, size: 12 });
  }
  const HERO_GROUPS = ["#2e9e6b", "#e07b39", "#8b5fbf", "#1fa3a3", "#b8860b"];
  const HERO_COMP = ["#1fa3a3", "#e07b39"];

  /* (a) core idea: one attractor and three of its neurons, with their earlier gates fading behind */
  function drawCore2D(f, S) {
    const { C } = plane2D(f, S, 0.8), g = S.atts[0];
    if (!S.pick) S.pick = S.dest.map((d, j) => j).filter((j) => S.dest[j] === 0).sort((a, b) => S.arrive[a] - S.arrive[b]).slice(0, 3);
    shadeSide(f, g.u, alpha(C.star, 0.13));
    for (let k = 0; k < 4; k++) for (const j of S.pick) gateLine(f, S.gate(j, S.s * k / 4), alpha(C.muted, 0.18 + 0.14 * k), 1);
    gateLine(f, g.u, C.star, 2.4, [7, 5]);
    for (const j of S.pick) gateLine(f, S.gate(j), C.ink, 1.6, null, true);
    frame2D(f, C);
  }
  /* (b) Finding 1: every neuron, coloured by the attractor it is climbing to once it gets close */
  function drawGroups2D(f, S) {
    const { C } = plane2D(f, S, 0.35);
    S.atts.forEach((a, g) => shadeSide(f, a.u, alpha(HERO_GROUPS[g % 5], 0.07)));
    const cnt = S.atts.map(() => 0);
    for (let j = 0; j < S.o.m; j++) {
      const g = S.dest[j], u = S.gate(j);
      if (g < 0) { gateLine(f, u, alpha(C.muted, 0.35), 0.8); continue; }
      const a = GA.angle(u, S.atts[g].u) * R2D, w = Math.max(0, Math.min(1, (30 - a) / 27));
      if (a < 3) cnt[g]++;
      gateLine(f, u, w > 0 ? window.P.mix(C.muted, HERO_GROUPS[g % 5], w) : alpha(C.muted, 0.6), 0.9 + 0.5 * w);
    }
    S.atts.forEach((a, g) => gateLine(f, a.u, HERO_GROUPS[g % 5], 2.2, [7, 5], true));
    frame2D(f, C);
    S.counts = cnt;
    let x = f.X(-LIM2) + 10; const y = f.Y(-LIM2) - 12;
    f.text("on each:", x, y, { col: C.muted, haloCol: C.plate, size: 12 }); x += 56;
    cnt.forEach((n, g) => { f.text("×" + n, x, y, { col: HERO_GROUPS[g % 5], haloCol: C.plate, weight: 700, size: 13 }); x += 30; });
  }
  /* (c) Finding 2: two clean ramps; each alone has an axis-aligned attractor, their sum one mixed attractor */
  function drawMix2D(f, S) {
    const { C } = plane2D(f, S, 0.45), g = S.atts[0];
    shadeSide(f, g.u, alpha(C.star, 0.12));
    S.compAtt.forEach((a, k) => gateLine(f, a.u, HERO_COMP[k], 2, [2, 4]));
    let on = 0;
    for (let j = 0; j < S.o.m; j++) { gateLine(f, S.gate(j), alpha(C.ink, 0.45), 0.9); if (S.dest[j] === 0 && S.near(j)) on++; }
    gateLine(f, g.u, C.star, 2.6, [7, 5], true);
    frame2D(f, C);
    const tilt = Math.atan2(Math.abs(g.u[1]), Math.abs(g.u[0])) * R2D;
    f.text(`${on} of ${S.o.m} neurons on it · tilt ${tilt.toFixed(0)}°`, f.X(-LIM2) + 10, f.Y(-LIM2) - 12, { col: C.ink, haloCol: C.plate, size: 12, weight: 600 });
  }

  window.Sims = { SimPhases, PHASES, drawPhFun, drawPhDem, drawPhPot, Ascent2D, drawCore2D, drawGroups2D, drawMix2D, CurvePair, drawRepPair, Loop, Sim1D, SimRidge, SimCurve, drawKymo, drawPot1D, drawOut, drawOcc, drawPlane, drawBars, drawRidgeHist, drawCurveIn, drawTune, drawRep, report, med };
})();
