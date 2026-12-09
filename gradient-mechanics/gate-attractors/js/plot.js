/* Canvas helpers: theme colours resolved from CSS, a Fig with data->pixel scales, axes, text. */
(function () {
  "use strict";
  const P = { figs: new Set() };
  const NAMES = ["bg", "ink", "muted", "rule", "panel", "pos", "neg", "star", "plate"];
  let cache = null;
  P.col = function () {
    if (cache) return cache;
    const probe = document.createElement("div");
    probe.style.display = "none"; document.body.appendChild(probe);
    cache = {};
    for (const n of NAMES) { probe.style.color = `var(--${n})`; cache[n] = getComputedStyle(probe).color; }
    probe.remove();
    cache.dark = lum(cache.bg) < 0.4;
    return cache;
  };
  function rgb(c) {
    if (c[0] === "#") return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const m = c.match(/[\d.]+/g) || [0, 0, 0]; return m.slice(0, 3).map(Number);
  }
  function lum(c) { const [r, g, b] = rgb(c); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  P.alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  P.mix = (c1, c2, t) => { const a = rgb(c1), b = rgb(c2); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`; };
  function invalidate() { cache = null; for (const f of P.figs) f.dirty = true; P.onTheme && P.onTheme(); }
  new MutationObserver(invalidate).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", invalidate);

  /* categorical colours for attractor groups (readable on light and dark) */
  P.groups = ["#d1495b", "#3a78c9", "#2e9e6b", "#e07b39", "#8b5fbf", "#1fa3a3", "#b8860b", "#d4598f"];
  /* sequential palette for position t in [-2,2] */
  const TSTOPS = ["#6a3fc8", "#2f7fd8", "#1fa58c", "#8cc43c", "#f0b400"].map(rgb);
  P.tcol = function (u) { // u in [0,1]
    u = Math.max(0, Math.min(1, u)) * (TSTOPS.length - 1);
    const i = Math.min(TSTOPS.length - 2, Math.floor(u)), f = u - i, a = TSTOPS[i], b = TSTOPS[i + 1];
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
  };
  P.font = (px, w) => `${w || 400} ${px}px Literata, Georgia, serif`;

  class Fig {
    constructor(canvas, margin) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.m = Object.assign({ l: 40, r: 12, t: 12, b: 30 }, margin || {});
      this.W = 0; this.H = 0; this.dirty = true;
      this.x0 = 0; this.x1 = 1; this.y0 = 0; this.y1 = 1;
      this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(canvas);
      this.fit(); P.figs.add(this);
    }
    fit() {
      const r = this.cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (w === this.W && h === this.H) return;
      this.W = w; this.H = h; this.cv.width = w * d; this.cv.height = h * d;
      this.ctx.setTransform(d, 0, 0, d, 0, 0); this.dirty = true;
      if (this.onresize) this.onresize();
    }
    get iw() { return this.W - this.m.l - this.m.r; }
    get ih() { return this.H - this.m.t - this.m.b; }
    dom(x0, x1, y0, y1) { this.x0 = x0; this.x1 = x1; this.y0 = y0; this.y1 = y1; return this; }
    /* equal-aspect domain that contains the box, centred */
    domEq(x0, x1, y0, y1) {
      const sx = (x1 - x0) / this.iw, sy = (y1 - y0) / this.ih, s = Math.max(sx, sy);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      return this.dom(cx - s * this.iw / 2, cx + s * this.iw / 2, cy - s * this.ih / 2, cy + s * this.ih / 2);
    }
    X(v) { return this.m.l + (v - this.x0) / (this.x1 - this.x0) * this.iw; }
    Y(v) { return this.H - this.m.b - (v - this.y0) / (this.y1 - this.y0) * this.ih; }
    ix(px) { return this.x0 + (px - this.m.l) / this.iw * (this.x1 - this.x0); }
    iy(py) { return this.y0 + (this.H - this.m.b - py) / this.ih * (this.y1 - this.y0); }
    clear(bg) {
      const c = this.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      if (bg) { c.fillStyle = bg; c.fillRect(0, 0, this.cv.width, this.cv.height); } else c.clearRect(0, 0, this.cv.width, this.cv.height);
      c.restore();
    }
    clip() { const c = this.ctx; c.save(); c.beginPath(); c.rect(this.m.l, this.m.t, this.iw, this.ih); c.clip(); }
    unclip() { this.ctx.restore(); }
    line(x0, y0, x1, y1, col, lw, dash) {
      const c = this.ctx; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
      c.strokeStyle = col; c.lineWidth = lw || 1; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
    }
    curve(xs, ys, col, lw, dash) {
      const c = this.ctx; c.beginPath(); let pen = false;
      for (let i = 0; i < xs.length; i++) {
        const y = ys[i]; if (!isFinite(y)) { pen = false; continue; }
        const px = this.X(xs[i]), py = this.Y(y);
        if (pen) c.lineTo(px, py); else { c.moveTo(px, py); pen = true; }
      }
      c.strokeStyle = col; c.lineWidth = lw || 1.5; c.setLineDash(dash || []); c.lineJoin = "round"; c.stroke(); c.setLineDash([]);
    }
    text(s, x, y, o) {
      o = o || {}; const c = this.ctx, C = P.col();
      c.font = P.font(o.size || 13, o.weight); c.textAlign = o.align || "left"; c.textBaseline = o.base || "alphabetic";
      if (o.halo !== false) { c.lineWidth = 4; c.strokeStyle = o.haloCol || C.panel; c.lineJoin = "round"; c.strokeText(s, x, y); }
      c.fillStyle = o.col || C.ink; c.fillText(s, x, y);
    }
    axes(o) {
      o = o || {}; const C = P.col(), c = this.ctx, m = this.m;
      const yb = this.H - m.b;
      this.line(m.l, yb + 0.5, this.W - m.r, yb + 0.5, C.rule, 1);
      if (o.yaxis !== false) this.line(m.l - 0.5, m.t, m.l - 0.5, yb, C.rule, 1);
      const sm = this.W < 380;
      (o.xt || []).forEach((v, i) => {
        if (sm && o.xt.length > 5 && i % 2) return;
        const px = this.X(v); this.line(px, yb, px, yb + 4, C.muted, 1);
        this.text(o.xf ? o.xf(v) : fmt(v), px, yb + 17, { align: "center", col: C.muted, halo: false });
      });
      (o.yt || []).forEach((v) => {
        const py = this.Y(v); this.line(m.l - 4, py, m.l, py, C.muted, 1);
        this.text(o.yf ? o.yf(v) : fmt(v), m.l - 7, py + 4, { align: "right", col: C.muted, halo: false });
      });
      if (o.xl) this.text(o.xl, this.W - m.r, yb - 6, { align: "right", col: C.muted });
      if (o.yl) { c.save(); c.translate(13, m.t + this.ih / 2); c.rotate(-Math.PI / 2); this.text(o.yl, 0, 0, { align: "center", col: C.muted, halo: false }); c.restore(); }
    }
    star(px, py, r, fill, stroke) {
      const c = this.ctx; c.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
        c.lineTo(px + rr * Math.cos(a), py + rr * Math.sin(a));
      }
      c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = 1.2; c.strokeStyle = stroke; c.stroke();
    }
    tri(px, py, dir, r, fill, stroke) { // triangle pointing right (dir=1) or left (-1)
      const c = this.ctx; c.beginPath();
      c.moveTo(px + dir * r, py); c.lineTo(px - dir * r * 0.7, py - r * 0.8); c.lineTo(px - dir * r * 0.7, py + r * 0.8); c.closePath();
      c.fillStyle = fill; c.fill(); if (stroke) { c.lineWidth = 1; c.strokeStyle = stroke; c.stroke(); }
    }
    dot(px, py, r, fill) { const c = this.ctx; c.beginPath(); c.arc(px, py, r, 0, 2 * Math.PI); c.fillStyle = fill; c.fill(); }
    arrow(x0, y0, x1, y1, col, lw) {
      this.line(x0, y0, x1, y1, col, lw || 1.6);
      const a = Math.atan2(y1 - y0, x1 - x0), h = 8, c = this.ctx;
      c.beginPath(); c.moveTo(x1, y1);
      c.lineTo(x1 - h * Math.cos(a - 0.4), y1 - h * Math.sin(a - 0.4));
      c.lineTo(x1 - h * Math.cos(a + 0.4), y1 - h * Math.sin(a + 0.4)); c.closePath();
      c.fillStyle = col; c.fill();
    }
  }
  function fmt(v) { const r = Math.round(v * 100) / 100; return (r < 0 ? "−" : "") + Math.abs(r); }
  P.fmt = fmt;
  P.Fig = Fig;
  window.P = P;
})();
