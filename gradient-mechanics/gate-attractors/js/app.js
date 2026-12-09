/* Page wiring: animated teaser figure, three-phase playground, three findings. */
{
  const S = window.Sims, $ = (id) => document.getElementById(id);
  window.addEventListener("error", (e) => S.report(e.error || e.message));
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minus = (v, d) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(d);

  if (window.renderMathInElement) {
    try {
      renderMathInElement(document.body, {
        delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
        throwOnError: false,
      });
    } catch (e) { S.report(e); }
  }

  function watch(sim, el) {
    sim.visible = false;
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        sim.visible = e.isIntersecting;
        if (e.isIntersecting) { sim.figs.forEach((f) => f.fit()); sim.dirty = true; if (sim.onVisible) sim.onVisible(); }
      }
    }, { rootMargin: "120px" });
    io.observe(el);
  }
  function runToEnd(sim) { let guard = 0; while (!sim.done && guard++ < 5000) sim.tick(1e9); sim.analyze(); sim.dirty = true; }

  /* ---------------- teasers ("videos") ---------------- */
  function teaser(id, sim, view, next) {
    const root = $(id), fig = new P.Fig(root.querySelector("canvas"));
    sim.figs = [fig]; sim.views = [() => view(fig, sim)];
    const btn = root.querySelector(".play"), bar = root.querySelector(".track i"), clock = root.querySelector(".clock");
    let hold = null, shown = -1;
    const setBtn = () => { const on = sim.playing && !(sim.done && !hold); btn.classList.toggle("on", on); btn.setAttribute("aria-label", on ? "Pause" : "Play"); };
    const restart = () => { clearTimeout(hold); hold = null; if (next) next(sim); sim.reset(); sim.playing = true; setBtn(); };
    btn.onclick = () => {
      if (sim.done) { if (hold) { clearTimeout(hold); hold = null; sim.playing = false; } else restart(); }
      else sim.playing = !sim.playing;
      setBtn();
    };
    sim.ui = () => {
      const pr = sim.progress ? sim.progress() : sim.net.step / sim.o.steps, key = sim.net.step + pr;
      if (shown === key) return; shown = key;
      bar.style.width = (100 * pr).toFixed(1) + "%";
      clock.textContent = (sim.stepLabel || "step") + " " + sim.net.step.toLocaleString("en-US");
    };
    watch(sim, root);
    S.Loop.add(sim);
    if (reduce) { runToEnd(sim); sim.playing = false; }
    else sim.playing = true;
    sim.onDone = () => { if (hold || !sim.playing) return; hold = setTimeout(() => { hold = null; if (sim.playing) restart(); }, 3500); setBtn(); };
    setBtn();
  }
  teaser("tvA", new S.Ascent2D({ kind: "clusters" }), S.drawCore2D);
  teaser("tvB", new S.Ascent2D({ kind: "clusters" }), S.drawGroups2D);
  teaser("tvC", new S.Ascent2D({ kind: "mix", m: 40, eta: 0.3, steps: 300, seed: 1, dataSeed: 0, dur: 6 }), S.drawMix2D);
  teaser("tvD", new S.CurvePair({ deg: 324, target: "ramp", k: 1, steps: 2500, rate: 0.012 }, { deg: 324, target: "wave", k: 4, steps: 2500, rate: 0.012 }), S.drawRepPair);

  /* generic play/restart wiring for a demo */
  function demo(sim, rootEl, playBtn, restartBtn, clock, autoplay) {
    let started = false, shown = -1;
    const label = () => { playBtn.textContent = sim.done ? "Replay" : sim.playing ? "Pause" : "Play"; };
    playBtn.onclick = () => {
      if (sim.done) { sim.reset(); sim.playing = true; } else sim.playing = !sim.playing;
      started = true; label();
    };
    if (restartBtn) restartBtn.onclick = () => { sim.reset(); sim.playing = true; started = true; label(); };
    sim.onDone = label;
    sim.onVisible = () => { if (!started && autoplay && !reduce) { started = true; sim.playing = true; label(); } };
    const ui0 = sim.ui;
    sim.ui = () => {
      if (ui0) ui0();
      if (shown === sim.net.step && !sim.dirtyUI) return; shown = sim.net.step; sim.dirtyUI = false;
      if (clock) clock.textContent = "step " + sim.net.step.toLocaleString("en-US") + " / " + sim.o.steps.toLocaleString("en-US");
      if (sim.stats) sim.stats();
      label();
    };
    watch(sim, rootEl); S.Loop.add(sim); label();
    return { relabel: label, start: () => { started = true; } };
  }
  const statHTML = (rows) => rows.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join("");

  /* ---------------- mechanism playground: the three phases ---------------- */
  {
    const sim = new S.SimPhases({}), ids = ["pgFun", "pgDem", "pgPotP", "pgPotM"], F = ids.map((id) => new P.Fig($(id)));
    sim.figs = F;
    sim.views = [() => S.drawPhFun(F[0], sim), () => S.drawPhDem(F[1], sim), () => S.drawPhPot(F[2], sim, 1), () => S.drawPhPot(F[3], sim, -1, true)];
    const T = sim.o.steps, L = Math.log10(T + 1), slider = $("pgT"), clock = $("pgClock"), pause = $("pgPause");
    const toStep = (v) => Math.round(Math.pow(10, v / 1000 * L) - 1), toVal = (t) => Math.round(1000 * Math.log10(t + 1) / L);
    // phase bands on the slider track (log scale)
    const cuts = [toVal(100) / 10, toVal(3000) / 10];
    slider.style.setProperty("--c1", cuts[0] + "%"); slider.style.setProperty("--c2", cuts[1] + "%");
    const btns = [...document.querySelectorAll("#pg .phase")];
    let shown = -1, started = false;
    const go = (a, b, sec) => { started = true; sim.play(a, b, sec); pause.textContent = "Pause"; };
    btns.forEach((el) => (el.onclick = () => { const P0 = S.PHASES[+el.dataset.k]; go(P0.a, P0.b, 5); }));
    $("pgAll").onclick = () => go(0, T, 12);
    pause.onclick = () => {
      if (sim.playing) { sim.playing = false; }
      else if (sim.anim) { sim.playing = true; }
      else { const k = sim.phase(), P0 = S.PHASES[k]; go(sim.net.step >= P0.b - 1 ? S.PHASES[Math.min(2, k + 1)].a : sim.net.step, P0.b, 4); }
      pause.textContent = sim.playing ? "Pause" : "Play";
    };
    sim.onDone = () => (pause.textContent = "Play");
    slider.oninput = () => { sim.anim = null; sim.playing = false; pause.textContent = "Play"; started = true; sim.show(toStep(+slider.value)); };
    const fmtE = (v) => { if (!isFinite(v)) return "–"; const e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e); return e >= -2 ? v.toFixed(3) : `${m.toFixed(1)}e${e}`; };
    sim.ui = () => {
      if (shown === sim.net.step && !sim.dirtyUI) return; shown = sim.net.step; sim.dirtyUI = false;
      const t = sim.net.step, k = sim.phase();
      if (document.activeElement !== slider) slider.value = toVal(t);
      clock.textContent = "step " + t.toLocaleString("en-US");
      btns.forEach((el, i) => el.classList.toggle("on", i === k));
      $("pgStats").innerHTML = statHTML([
        ["loss", fmtE(sim.net.loss)],
        ["neurons captured", `${sim.nCap}/${sim.nLive}`],
        ["median angle to attractor", isFinite(sim.medAng) ? sim.medAng.toFixed(1) + "°" : "–"],
        ["attractor value / ‖q‖", isFinite(sim.marg) ? sim.marg.toFixed(2) : "–"],
      ]);
    };
    const hover = (f) => (e) => { const r = f.cv.getBoundingClientRect(); sim.hx = f.ix(e.clientX - r.left); sim.dirty = true; sim.dirtyUI = true; };
    F.forEach((f) => { f.cv.addEventListener("pointermove", hover(f)); f.cv.addEventListener("pointerleave", () => { sim.hx = null; sim.dirty = true; }); f.cv.style.touchAction = "pan-y"; });
    sim.onVisible = () => { if (!started && !reduce) go(0, 100, 5); };
    watch(sim, $("pg")); S.Loop.add(sim);
    if (reduce) sim.show(3000);
  }

  /* ---------------- Finding 1 ---------------- */
  {
    const sim = new S.Sim1D({ m: 32, target: "bumps", seed: 0, steps: 6000, rate: 0.02 });
    const F = ["f1PotP", "f1PotM", "f1Out", "f1Occ"].map((id) => new P.Fig($(id)));
    sim.figs = F;
    sim.views = [() => S.drawPot1D(F[0], sim, 1), () => S.drawPot1D(F[1], sim, -1), () => S.drawOut(F[2], sim), () => S.drawOcc(F[3], sim)];
    sim.stats = () => {
      const mx = Math.max(0, ...[...sim.occ.values()].map((g) => g.js.length));
      $("f1Stats").innerHTML = statHTML([
        ["live neurons", sim.nLive],
        ["captured, within 3°", `${sim.nCap} <small>(${sim.nLive ? Math.round(100 * sim.nCap / sim.nLive) : 0}%)</small>`],
        ["attractors of ±φ<sub>e</sub>", sim.Ap.length + sim.Am.length],
        ["occupied attractors", sim.occ.size],
        ["most neurons on one", mx],
        ["median angle to attractor", isFinite(sim.medAng) ? sim.medAng.toFixed(1) + "°" : "–"],
      ]);
    };
    const d = demo(sim, $("diversity"), $("f1Play"), $("f1Restart"), $("f1Clock"), true);
    const set = (k, v) => { sim.o[k] = v; sim.reset(); sim.dirtyUI = true; d.relabel(); };
    $("f1Width").onchange = (e) => set("m", +e.target.value);
    $("f1Target").onchange = (e) => set("target", e.target.value);
    $("f1Seed").onchange = (e) => set("seed", +e.target.value);
    if (reduce) runToEnd(sim);
  }

  /* ---------------- Finding 2 ---------------- */
  {
    const sim = new S.SimRidge({ n: 8, c1: 0.6, c2: -0.6, steps: 3000, rate: 0.02 });
    const F = ["f2Plane", "f2Bars", "f2Hist"].map((id) => new P.Fig($(id)));
    sim.figs = F;
    sim.views = [() => S.drawPlane(F[0], sim), () => S.drawBars(F[1], sim), () => S.drawRidgeHist(F[2], sim)];
    const d = demo(sim, $("purity"), $("f2Play"), $("f2Restart"), $("f2Clock"), false);
    let pend = false;
    const sync = () => { $("f2c1o").textContent = minus(sim.o.c1, 2); $("f2c2o").textContent = minus(sim.o.c2, 2); };
    const apply = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; sim.reset(); sim.dirtyUI = true; d.relabel(); }); };
    $("f2c1").oninput = (e) => { sim.o.c1 = +e.target.value; sync(); apply(); };
    $("f2c2").oninput = (e) => { sim.o.c2 = +e.target.value; sync(); apply(); };
    $("f2Centre").onclick = () => { sim.o.c1 = sim.o.c2 = 0; $("f2c1").value = 0; $("f2c2").value = 0; sync(); apply(); };
    $("f2n").onchange = (e) => { sim.o.n = +e.target.value; apply(); };
    sync();
  }

  /* ---------------- Finding 3 ---------------- */
  {
    const sim = new S.SimCurve({ deg: 324, target: "wave", k: 4, steps: 4000, rate: 0.02 });
    const F = ["f3In", "f3Tune", "f3Rep"].map((id) => new P.Fig($(id)));
    sim.figs = F;
    sim.views = [() => S.drawCurveIn(F[0], sim), () => S.drawTune(F[1], sim), () => S.drawRep(F[2], sim)];
    sim.stats = () => {
      const sh = sim.share, R = sim.rep;
      $("f3Stats").innerHTML = statHTML([
        ["weight on windows", Math.round(100 * sh.window) + "%"],
        ["weight on two-ended gates", Math.round(100 * sh.two) + "%"],
        ["weight on ramps", Math.round(100 * sh.ramp) + "%"],
        ["linearity", R.lin.toFixed(2)],
        ["participation ratio", R.PR.toFixed(1)],
        ["training loss", sim.net.loss.toFixed(3)],
      ]);
    };
    const d = demo(sim, $("geometry"), $("f3Play"), $("f3Restart"), $("f3Clock"), true);
    const sync = () => {
      $("f3dego").textContent = sim.o.deg + "°"; $("f3ko").textContent = sim.o.k;
      $("f3deg").value = sim.o.deg; $("f3k").value = sim.o.k; $("f3Target").value = sim.o.target;
      $("f3kWrap").style.display = sim.o.target === "wave" ? "" : "none";
    };
    const apply = (play) => { sim.reset(); if (play) { sim.playing = true; d.start(); } sim.dirtyUI = true; d.relabel(); };
    $("f3deg").oninput = (e) => { sim.o.deg = +e.target.value; sync(); apply(); };
    $("f3k").oninput = (e) => { sim.o.k = +e.target.value; sync(); apply(); };
    $("f3Target").onchange = (e) => { sim.o.target = e.target.value; sync(); apply(); };
    document.querySelectorAll("#geometry .chip").forEach((b) => (b.onclick = () => {
      const [deg, target, k] = b.dataset.p.split(","); Object.assign(sim.o, { deg: +deg, target, k: +k }); sync(); apply(true);
    }));
    sync();
  }

  $("copyBib").onclick = (e) => {
    const b = e.target;
    navigator.clipboard.writeText($("bib").textContent).then(() => (b.textContent = "Copied"), () => (b.textContent = "Select the text above to copy"));
  };

  if (location.search.includes("ff")) for (const s of S.Loop.list) { if (s.show) { s.onVisible = null; s.show(location.search.includes("hx") ? 4500 : 1500); s.anim = null; if (location.search.includes("hx")) s.hx = 0.55; } else if (s.net) runToEnd(s); else for (let k = 0; k < 300; k++) s.tick(); s.playing = false; }
  S.Loop.start();
}
