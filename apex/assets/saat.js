/* SAAT unit pages: step-by-step screens, worked-example reveals, interactive explorers, and three question pools
   (diagnostic and practice with instant feedback, timed challenge with feedback after submission).
   Progress uses the site's shared practice key, so hub pages and every theme see the same answers. */
(() => {
"use strict";
const KEY = "mrp-saudi-en-practice-v1", STAGE = "mrp-saudi-saat-stage-v1", ERR = "mrp-saudi-saat-errors-v1", DAYS = "mrp-saudi-days-v1";
const L = "ABCD";
const load = k => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch (e) { return {}; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const markDay = () => { try { const d = new Date(), t = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const a = JSON.parse(localStorage.getItem(DAYS) || "[]"); if (!a.includes(t)) { a.push(t); localStorage.setItem(DAYS, JSON.stringify(a.slice(-400))); } } catch (e) {} };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const unitEl = $(".su[data-unit]");
if (!unitEl) return;
const UNIT = unitEl.dataset.unit;

/* ---------- step-by-step screens ---------- */
const stages = $$(".stage", unitEl), links = $$(".stepper a", unitEl), N = stages.length;
unitEl.classList.add("js-steps");
const st = load(STAGE), seen = new Set((st[UNIT] && st[UNIT].seen) || []);
function go(k, scroll) {
  k = Math.max(1, Math.min(N, k));
  stages.forEach(s => s.classList.toggle("on", +s.dataset.stage === k));
  seen.add(k);
  links.forEach(a => { const i = +a.dataset.step; a.classList.toggle("cur", i === k); a.classList.toggle("seen", seen.has(i) && i !== k); a.toggleAttribute("aria-current", i === k); });
  const all = load(STAGE); all[UNIT] = { at: k, seen: [...seen] }; save(STAGE, all);
  if (history.replaceState) history.replaceState(null, "", "#stage-" + k);
  const cur = links[k - 1]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest", inline: "center" });
  if (scroll) { const nav = $(".stepper", unitEl); window.scrollTo({ top: nav.getBoundingClientRect().top + window.scrollY - 8, behavior: "smooth" }); }
}
links.forEach(a => a.addEventListener("click", e => { e.preventDefault(); go(+a.dataset.step, true); }));
$$("[data-go]", unitEl).forEach(b => b.addEventListener("click", () => go(+b.dataset.go, true)));
const fromHash = /^#stage-(\d+)$/.exec(location.hash);
go(fromHash ? +fromHash[1] : ((st[UNIT] && st[UNIT].at) || 1), false);

/* ---------- worked examples: one step at a time ---------- */
$$(".solved", unitEl).forEach(card => {
  const li = $$(".reveal-steps li", card), btn = $(".step-btn", card);
  let i = 0;
  btn.addEventListener("click", () => { if (i < li.length) li[i++].classList.add("shown"); if (i >= li.length) { card.classList.add("done"); } btn.textContent = i >= li.length ? "Done" : "Show the next step"; });
});

/* ---------- questions ---------- */
const DATA = JSON.parse(($("#saat-data") || {}).textContent || "{}");
const ERRS = [["careless", "Simple mistake"], ["misread", "Misread"], ["gap", "Knowledge gap"], ["time", "Time pressure"]];
const ADVICE = { careless: "redo the steps slowly and check signs", misread: "underline what the question asks before solving", gap: "go back to the Understand and Apply steps", time: "practise the Solve faster tricks, then retry the challenge" };
function qHtml(it, pool) {
  return `<article class="q" data-n="${it.n}"><span class="qn">${pool === "diagnostic" ? "Check" : pool === "timed" ? "Challenge" : "Question"} ${it.n}</span>
  <p class="stem">${it.stem}</p>${it.fig || ""}
  <div class="opts" role="group" aria-label="Options for question ${it.n}">${it.opts.map((o, i) => `<button type="button" class="opt" data-i="${i}"><span class="let">${L[i]}</span><span>${o}</span></button>`).join("")}</div>
  <div class="fb" hidden aria-live="polite"></div></article>`;
}
function feedback(card, it, pick, withRetry, pool, qid) {
  $$(".opt", card).forEach(b => { const i = +b.dataset.i; b.disabled = true; b.classList.remove("sel");
    b.classList.toggle("right", i === it.ans); b.classList.toggle("wrong", i === pick && pick !== it.ans); b.classList.toggle("dim", i !== it.ans && i !== pick); });
  const ok = pick === it.ans, fb = $(".fb", card);
  fb.hidden = false;
  const errs = load(ERR)[it.id];
  fb.innerHTML = `<p class="v ${ok ? "g" : "b"}">${pick == null ? `Not answered. The answer is ${L[it.ans]}.` : ok ? "Correct." : `Not quite. The answer is ${L[it.ans]}.`}</p>
   <ul>${it.exp.map((e, i) => `<li class="${i === it.ans ? "k" : ""}"><b>${L[i]}</b> ${i === it.ans ? "✓ " : ""}${e}</li>`).join("")}</ul>
   ${!ok ? `<div class="acts"><span class="lbl">What went wrong?</span>${ERRS.map(([k, t]) => `<button type="button" class="chip" data-err="${k}" aria-pressed="${errs === k}">${t}</button>`).join("")}${withRetry ? `<button type="button" class="chip retry">Try again</button>` : ""}</div>` : ""}`;
  $$("[data-err]", fb).forEach(b => b.addEventListener("click", () => { const a = load(ERR); a[it.id] = b.dataset.err; save(ERR, a);
    $$("[data-err]", fb).forEach(x => x.setAttribute("aria-pressed", x === b)); }));
  const r = $(".retry", fb);
  if (r) r.addEventListener("click", () => { const a = load(KEY); if (a[qid]) { delete a[qid][it.n]; save(KEY, a); } reset(card); $(".opt", card).focus(); card.dispatchEvent(new Event("changed", { bubbles: true })); });
}
function reset(card) { $$(".opt", card).forEach(b => { b.disabled = false; b.className = "opt"; }); const fb = $(".fb", card); fb.hidden = true; fb.innerHTML = ""; }

$$(".sq", unitEl).forEach(box => {
  const pool = box.dataset.pool, qid = box.dataset.qid, items = (DATA.pools || {})[pool] || [];
  if (!items.length) return;
  if (pool === "timed") return timed(box, items, qid);
  box.innerHTML = `<div class="sq-bar"><span class="tally"></span><button type="button" class="btn reset">Reset</button></div>${items.map(it => qHtml(it, pool)).join("")}<div class="summary" hidden></div>`;
  const tally = () => {
    const mine = load(KEY)[qid] || {}, done = items.filter(it => mine[it.n] !== undefined), good = done.filter(it => mine[it.n] === it.ans);
    $(".tally", box).textContent = `${good.length} correct · ${done.length} of ${items.length} answered`;
    const sum = $(".summary", box);
    sum.hidden = done.length < items.length;
    if (done.length === items.length) {
      const miss = items.filter(it => mine[it.n] !== it.ans);
      if (pool === "diagnostic") {
        sum.innerHTML = `<b class="score">${good.length} / ${items.length}</b>` + (miss.length
          ? `<p>Review before you go on: <b>${[...new Set(miss.map(m => m.skill.toLowerCase()))].join(", ")}</b>. The refresher cards below cover each one.</p>`
          : `<p>Your foundations look solid. Move straight on to the next step.</p>`);
      } else {
        const e = load(ERR), counts = {};
        miss.forEach(m => { if (e[m.id]) counts[e[m.id]] = (counts[e[m.id]] || 0) + 1; });
        const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
        const pct = Math.round(100 * good.length / items.length);
        sum.innerHTML = `<b class="score">${good.length} / ${items.length} (${pct}%)</b><p>${pct >= 80 ? "Strong. Take the timed challenge next." : "Retry the ones you missed, then take the timed challenge."}${top ? ` Most of your misses were marked “${ERRS.find(x => x[0] === top[0])[1]}”: ${ADVICE[top[0]]}.` : ""}</p>`;
      }
    }
  };
  items.forEach(it => {
    const card = $(`.q[data-n="${it.n}"]`, box), mine = load(KEY)[qid] || {};
    if (mine[it.n] !== undefined) feedback(card, it, mine[it.n], true, pool, qid);
    $$(".opt", card).forEach(b => b.addEventListener("click", () => {
      const a = load(KEY); a[qid] = a[qid] || {}; a[qid][it.n] = +b.dataset.i; save(KEY, a); markDay();
      feedback(card, it, +b.dataset.i, true, pool, qid); tally();
    }));
  });
  box.addEventListener("changed", tally);
  $(".reset", box).addEventListener("click", () => { const a = load(KEY); delete a[qid]; save(KEY, a); $$(".q", box).forEach(reset); tally(); });
  tally();
});

function timed(box, items, qid) {
  const LIMIT = 300;
  box.innerHTML = `<div class="gate"><button type="button" class="btn primary start">Start the 5-minute challenge</button></div>
   <div class="sq-bar" hidden><span class="timer" role="timer" aria-live="off">5:00</span><span class="tally"></span><span><button type="button" class="btn primary submit">Submit</button> <button type="button" class="btn again" hidden>Try again</button></span></div>
   ${items.map(it => qHtml(it, "timed")).join("")}<div class="summary" hidden></div>`;
  let picks = {}, left = LIMIT, tick = null;
  const bar = $(".sq-bar", box), gate = $(".gate", box), tm = $(".timer", box);
  const fmt = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const count = () => { $(".tally", box).textContent = `${Object.keys(picks).length} of ${items.length} answered`; };
  function start() {
    picks = {}; left = LIMIT; $$(".q", box).forEach(reset); box.classList.remove("over"); box.classList.add("running");
    gate.hidden = true; bar.hidden = false; $(".submit", box).hidden = false; $(".again", box).hidden = true; $(".summary", box).hidden = true;
    tm.textContent = fmt(left); tm.classList.remove("low"); count();
    clearInterval(tick); tick = setInterval(() => { left--; tm.textContent = fmt(Math.max(0, left)); tm.classList.toggle("low", left <= 60); if (left <= 0) finish(true); }, 1000);
    $(".q .opt", box).focus();
  }
  function show(res) {
    box.classList.remove("running"); box.classList.add("over"); gate.hidden = true; bar.hidden = false;
    $(".submit", box).hidden = true; $(".again", box).hidden = false;
    items.forEach(it => feedback($(`.q[data-n="${it.n}"]`, box), it, res.picks[it.n], false, "timed", qid));
    const good = items.filter(it => res.picks[it.n] === it.ans).length;
    tm.textContent = fmt(res.used) + " used"; tm.classList.remove("low");
    $(".tally", box).textContent = `${good} of ${items.length} correct`;
    const sum = $(".summary", box); sum.hidden = false;
    sum.innerHTML = `<b class="score">${good} / ${items.length}</b><p>${res.expired ? "Time ran out. " : ""}${good === items.length ? "Full marks under time pressure. Revise the summary, then open the next unit." : "Read the explanations, mark what went wrong, and try again tomorrow."}</p>`;
  }
  function finish(expired) {
    clearInterval(tick);
    const res = { picks, used: Math.min(LIMIT, LIMIT - left), expired: !!expired };
    const a = load(KEY); a[qid] = {}; items.forEach(it => { if (picks[it.n] !== undefined) a[qid][it.n] = picks[it.n]; }); save(KEY, a);
    const t = load("mrp-saudi-saat-timed-v1"); t[qid] = { used: res.used, expired: res.expired }; save("mrp-saudi-saat-timed-v1", t);
    markDay(); show(res);
  }
  items.forEach(it => { const card = $(`.q[data-n="${it.n}"]`, box);
    $$(".opt", card).forEach(b => b.addEventListener("click", () => { if (!box.classList.contains("running")) return;
      picks[it.n] = +b.dataset.i; $$(".opt", card).forEach(x => x.classList.toggle("sel", x === b)); count(); })); });
  $(".start", box).addEventListener("click", start);
  $(".again", box).addEventListener("click", start);
  $(".submit", box).addEventListener("click", () => { if (Object.keys(picks).length < items.length && !confirmInline()) return; finish(false); });
  function confirmInline() {  // no browser dialogs: a second press submits
    const b = $(".submit", box); if (b.dataset.sure) return true;
    b.dataset.sure = "1"; b.textContent = "Submit with blanks?"; setTimeout(() => { delete b.dataset.sure; b.textContent = "Submit"; }, 4000); return false;
  }
  const prev = load(KEY)[qid];
  if (prev && Object.keys(prev).length) { const t = (load("mrp-saudi-saat-timed-v1")[qid]) || {}; picks = prev; show({ picks: prev, used: t.used || LIMIT, expired: t.expired }); }
}

/* ---------- explorers ---------- */
function plane(x0, x1, y0, y1, w, body, alt, h) {
  const s = w / (x1 - x0), sy = h ? h / (y1 - y0) : s, ys = h ? 2 : 1, p = 14, W = w + 2 * p, H = (y1 - y0) * sy + 2 * p;
  const X = x => p + (x - x0) * s, Y = y => p + (y1 - y) * sy;
  const api = { X, Y, s,
    poly: (pts, c = "curve", dash) => `<polyline class="${c}${dash ? " dash" : ""}" points="${pts.map(q => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" ")}"/>`,
    fill: (pts, c = "shade") => `<polygon class="${c}" points="${pts.map(q => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" ")}"/>`,
    fn: (f, a = x0, b = x1, n = 160, c = "curve", dash) => api.poly(Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; }), c, dash),
    dot: (x, y, open, lab, dx = 6, dy = -6) => `<circle class="dot${open ? " open" : ""}" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4.5"/>` + (lab ? `<text class="lab" x="${(X(x) + dx).toFixed(1)}" y="${(Y(y) + dy).toFixed(1)}">${lab}</text>` : "") };
  let g = ""; for (let k = Math.ceil(x0); k <= x1; k++) g += `M${X(k)} ${Y(y1)}V${Y(y0)}`; for (let k = Math.ceil(y0); k <= y1; k += ys) g += `M${X(x0)} ${Y(k)}H${X(x1)}`;
  let ax = ""; if (y0 <= 0 && 0 <= y1) ax += `M${X(x0)} ${Y(0)}H${X(x1)}`; if (x0 <= 0 && 0 <= x1) ax += `M${X(0)} ${Y(y0)}V${Y(y1)}`;
  let tk = ""; for (let k = Math.ceil(x0); k <= x1; k++) if (k && k % 2 === 0 && y0 <= 0 && 0 <= y1) tk += `<text class="tick" x="${X(k)}" y="${Y(0) + 13}" text-anchor="middle">${neg(k)}</text>`;
  for (let k = Math.ceil(y0); k <= y1; k++) if (k && k % (2 * ys) === 0 && x0 <= 0 && 0 <= x1) tk += `<text class="tick" x="${X(0) - 5}" y="${Y(k) + 4}" text-anchor="end">${neg(k)}</text>`;
  const id = "c" + Math.random().toString(36).slice(2, 8);
  return `<svg class="fig" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="${alt}"><defs><clipPath id="${id}"><rect x="${p}" y="${p}" width="${w}" height="${(H - 2 * p).toFixed(1)}"/></clipPath></defs>
   <path class="grid" d="${g}"/><g clip-path="url(#${id})">${body(api).under || ""}</g><path class="axis" d="${ax}"/>${tk}${body(api).over || ""}</svg>`;
}
const neg = v => String(v).replace("-", "−");
const fl = v => Math.floor(v + 1e-9);
// Simulation clock (2026-12-14, ParadoX: "wherever there is play or launch, add pause and slow mo").
// Animated explorers use simRAF/simNow/simCancel instead of requestAnimationFrame/performance.now, so one
// Pause button and a 1x / 1/2x / 1/4x speed switch (simBar) control every animation in that explorer.
const simClock = el => el._sim || (el._sim = { v: 0, last: 0, speed: 1, paused: false });
const simNow = el => simClock(el).v;
const simTick = (el, real) => { const c = simClock(el); if (c.last && !c.paused) c.v += (real - c.last) * c.speed; c.last = real; };
const simRAF = (el, cb) => { const tok = { dead: false }; const go = real => { if (tok.dead) return; simTick(el, real); const c = simClock(el); if (c.paused) { requestAnimationFrame(go); return; } cb(c.v); }; requestAnimationFrame(go); return tok; };
const simCancel = (el, tok) => { if (tok && typeof tok === "object") tok.dead = true; };
const simSpeed = el => { const c = simClock(el); return c.paused ? 0 : c.speed; };
const simBar = el => {
  const c = simClock(el), bar = document.createElement("div"); bar.className = "simbar btns";
  bar.innerHTML = `<button type="button" class="sim-p" aria-pressed="false">❚❚ Pause</button><span class="sim-l">Speed</span>` + [[1, "1×"], [0.5, "½× slow"], [0.25, "¼× slow"]].map(([s, l]) => `<button type="button" class="sim-s" data-s="${s}" aria-pressed="${s === 1}">${l}</button>`).join("");
  const keep = () => simTick(el, performance.now());
  $(".sim-p", bar).addEventListener("click", e => { keep(); c.paused = !c.paused; e.currentTarget.setAttribute("aria-pressed", c.paused); e.currentTarget.textContent = c.paused ? "▶ Resume" : "❚❚ Pause"; });
  $$(".sim-s", bar).forEach(b => b.addEventListener("click", () => { keep(); c.speed = +b.dataset.s; $$(".sim-s", bar).forEach(x => x.setAttribute("aria-pressed", x === b)); }));
  const row = el.querySelector(".btns"); if (row) row.after(bar); else el.appendChild(bar);
};
const EX = {
  floor(el) {
    el.innerHTML = `<span class="ex-t">Explore</span><label>x = <input type="range" min="-3" max="2.9" step="0.1" value="-1.4" aria-label="Value of x"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const x = +r.value, f = fl(x);
      $(".pic", el).innerHTML = plane(-3, 3, -3, 3, 220, P => { let u = ""; for (let k = -3; k < 3; k++) u += P.poly([[k, k], [k + 1, k]]);
        let o = ""; for (let k = -3; k < 3; k++) o += P.dot(k, k) + P.dot(k + 1, k, true); o += `<line class="probe" x1="${P.X(x)}" y1="${P.Y(0)}" x2="${P.X(x)}" y2="${P.Y(f)}" stroke-dasharray="4 3"/>` + P.dot(x, f, false, `(${neg(x.toFixed(1))}, ${neg(f)})`);
        return { under: u, over: o }; }, "Floor function with a marked point");
      $(".out", el).innerHTML = `⌊${neg(x.toFixed(1))}⌋ = <span class="g">${neg(f)}</span><br><small class="muted">${x < 0 && x !== f ? "Negative: step left, away from zero." : x === f ? "An integer is its own floor." : "Drop the decimal part."}</small>`; };
    r.addEventListener("input", draw); draw();
  },
  absk(el) {
    el.innerHTML = `<span class="ex-t">Explore y = |x − h| + k</span><label>h = <input type="range" min="-3" max="3" step="1" value="0" data-v="h" aria-label="h"></label><label>k = <input type="range" min="-2" max="3" step="1" value="2" data-v="k" aria-label="k"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const h = +$('[data-v=h]', el).value, k = +$('[data-v=k]', el).value;
      $(".pic", el).innerHTML = plane(-5, 5, -3, 6, 230, P => ({ under: P.fn(x => Math.abs(x - h) + k), over: P.dot(h, k, false, `(${neg(h)}, ${neg(k)})`) }), "Absolute value graph");
      $(".out", el).innerHTML = `Vertex (${neg(h)}, ${neg(k)})<br>Range: <span class="g">y ≥ ${neg(k)}</span><br><small class="muted">Moving the V sideways never changes the range.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  testpoint(el) {
    el.innerHTML = `<span class="ex-t">Explore y ≥ x − 1</span><label>Test point (0, y): y = <input type="range" min="-3" max="3" step="1" value="0" aria-label="y of the test point"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const y = +r.value, ok = y >= -1;
      $(".pic", el).innerHTML = plane(-3, 4, -3, 4, 220, P => ({ under: P.fill([[-4, 5], [5, 5], [5, 4], [-4, -5]]) + P.fn(x => x - 1), over: P.dot(0, y, !ok, `(0, ${neg(y)})`) }), "Region y ≥ x − 1 with a test point");
      $(".out", el).innerHTML = `${neg(y)} ≥ 0 − 1 ? <span class="${ok ? "g" : "b"}">${ok ? (y === -1 ? "true, on the line" : "true: inside") : "false: outside"}</span>${y === -1 ? '<br><small class="muted">On the boundary. This point cannot tell you which side to shade.</small>' : ""}`; };
    r.addEventListener("input", draw); draw();
  },
  objective(el) {
    el.innerHTML = `<span class="ex-t">Explore P = 3x + 2y</span><label>P = <input type="range" min="0" max="20" step="1" value="6" aria-label="Value of P"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), V = [[0, 0], [4, 0], [2, 4], [0, 6]], draw = () => { const p = +r.value;
      const touches = V.some(([x, y]) => 3 * x + 2 * y >= p), best = p === 14;
      $(".pic", el).innerHTML = plane(-1, 7, -1, 9, 220, P => ({ under: P.fill(V) + P.fn(x => (p - 3 * x) / 2, -1, 7, 2, "probe", true), over: V.map(([x, y]) => P.dot(x, y, false, `${3 * x + 2 * y}`)).join("") }), "Feasible region with an objective line");
      $(".out", el).innerHTML = best ? `P = 14 <span class="g">last touch at (2, 4): the maximum</span>` : touches ? `P = ${p}: the line still crosses the region. Push it further.` : `P = ${p} <span class="b">misses the region</span>: no allowed mix earns this much.`; };
    r.addEventListener("input", draw); draw();
  },
  scalar(el) {
    el.innerHTML = `<span class="ex-t">Explore k × A</span><label>k = <input type="range" min="-3" max="3" step="1" value="2" aria-label="Scalar k"></label><p class="out eq"></p>`;
    const A = [[2, -1], [3, 0]], r = $("input", el), mx = M => `<span class="mx" style="--c:2">${M.flat().map(v => `<i>${neg(v)}</i>`).join("")}</span>`;
    const draw = () => { const k = +r.value; $(".out", el).innerHTML = `${neg(k)} × ${mx(A)} = ${mx(A.map(row => row.map(v => k * v || 0)))}` + (k === 0 ? ' <small>the zero matrix</small>' : k === -1 ? ' <small>every sign flips</small>' : ""); };
    r.addEventListener("input", draw); draw();
  },
  rowcol(el) {
    const A = [[1, 2], [3, 4]], B = [[2, 1], [-1, 3]];
    el.innerHTML = `<span class="ex-t">Explore AB, one entry at a time</span><div class="cells" role="group" aria-label="Choose an entry of AB"></div><p class="out eq"></p>`;
    const cells = $(".cells", el);
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([i, j], n) => { const b = document.createElement("button"); b.type = "button"; b.textContent = `c${"₁₂"[i]}${"₁₂"[j]}`; b.setAttribute("aria-pressed", n === 0); b.dataset.i = i; b.dataset.j = j; cells.appendChild(b); });
    const mx = (M, f) => `<span class="mx" style="--c:2">${M.map((row, i) => row.map((v, j) => `<i${f(i, j) ? ' class="hl"' : ""}>${neg(v)}</i>`).join("")).join("")}</span>`;
    const draw = (i, j) => { const C = A.map((row, a) => B[0].map((_, b) => row[0] * B[0][b] + row[1] * B[1][b]));
      $(".out", el).innerHTML = `${mx(A, a => a === i)} × ${mx(B, (a, b) => b === j)} = ${mx(C, (a, b) => a === i && b === j)}<br><span>row ${i + 1} × column ${j + 1}: ${A[i][0]}×${neg(B[0][j])} + ${A[i][1]}×${neg(B[1][j])} = <b>${neg(C[i][j])}</b></span>`; };
    $$("button", cells).forEach(b => b.addEventListener("click", () => { $$("button", cells).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(+b.dataset.i, +b.dataset.j); }));
    draw(0, 0);
  },
  det(el) {
    el.innerHTML = `<span class="ex-t">Explore A = [a, 1; 1, 1]</span><label>a = <input type="range" min="-1" max="3" step="0.5" value="2" aria-label="Entry a"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const a = +r.value, d = a - 1;
      $(".pic", el).innerHTML = plane(-2, 5, -1, 3, 230, P => ({ under: P.fill([[0, 0], [1, 0], [1, 1], [0, 1]], "shade s2") + P.fill([[0, 0], [a, 1], [a + 1, 2], [1, 1]]) + (d === 0 ? P.poly([[0, 0], [2, 2]]) : ""), over: P.dot(a, 1, false, `(${neg(a)}, 1)`) + P.dot(1, 1) }), "Unit square and its image under A");
      $(".out", el).innerHTML = `det A = ${neg(a)} × 1 − 1 × 1 = <b>${neg(d)}</b><br>Area × ${Math.abs(d)}${d < 0 ? " (flipped)" : ""}<br>${d === 0 ? '<span class="b">Area collapses: no inverse.</span>' : '<span class="g">Area survives: an inverse exists.</span>'}`; };
    r.addEventListener("input", draw); draw();
  },
  ipow(el) {
    el.innerHTML = `<span class="ex-t">Explore iⁿ</span><label>n = <input type="range" min="0" max="27" step="1" value="23" aria-label="Exponent n"></label><p class="out"></p>`;
    const r = $("input", el), V = ["1", "i", "−1", "−i"], draw = () => { const n = +r.value; $(".out", el).innerHTML = `${n} ÷ 4 leaves remainder <b>${n % 4}</b>, so i<sup>${n}</sup> = i<sup>${n % 4}</sup> = <span class="g">${V[n % 4]}</span>`; };
    r.addEventListener("input", draw); draw();
  },
  disc(el) {
    el.innerHTML = `<span class="ex-t">Explore y = x² − 4x + c</span><label>c = <input type="range" min="0" max="7" step="1" value="3" aria-label="Constant c"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const c = +r.value, D = 16 - 4 * c;
      $(".pic", el).innerHTML = plane(-1, 5, -4, 6, 220, P => ({ under: P.fn(x => x * x - 4 * x + c), over: D >= 0 ? (D === 0 ? P.dot(2, 0, false, "x = 2") : P.dot(2 - Math.sqrt(D) / 2, 0) + P.dot(2 + Math.sqrt(D) / 2, 0)) : "" }), "Parabola and its x-intercepts");
      const s = D > 0 ? `two real roots: x = 2 ± ${Number.isInteger(Math.sqrt(D) / 2) ? Math.sqrt(D) / 2 : "√" + (D / 4)}` : D === 0 ? "one repeated root: x = 2" : `two complex roots: x = 2 ± ${(-D / 4) === 1 ? "" : Number.isInteger(Math.sqrt(-D / 4)) ? Math.sqrt(-D / 4) : "√" + (-D / 4)}i`;
      $(".out", el).innerHTML = `D = 16 − 4(${c}) = <b>${neg(D)}</b><br><span class="${D >= 0 ? "g" : "b"}">${s}</span>`; };
    r.addEventListener("input", draw); draw();
  },
  endbeh(el) {
    el.innerHTML = `<span class="ex-t">Explore y = a·xⁿ + lower terms</span><label>degree n = <input type="range" min="1" max="6" step="1" value="3" data-v="n" aria-label="Degree"></label><div class="cells" role="group" aria-label="Sign of the leading coefficient"><button type="button" data-s="1" aria-pressed="true">a &gt; 0</button><button type="button" data-s="-1" aria-pressed="false">a &lt; 0</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let sg = 1; const r = $("input", el);
    const draw = () => { const n = +r.value, f = x => sg * (x ** n - (n > 2 ? 2 * x ** (n - 2) : 0) + (n % 2 ? 0 : -0.5));
      $(".pic", el).innerHTML = plane(-2.5, 2.5, -3, 3, 220, P => ({ under: P.fn(f) }), "Polynomial end behaviour");
      const L = (n % 2 ? -sg : sg) > 0 ? "up" : "down", R = sg > 0 ? "up" : "down";
      $(".out", el).innerHTML = `${n % 2 ? "Odd" : "Even"} degree, a ${sg > 0 ? "&gt;" : "&lt;"} 0<br>Left end: <b>${L}</b> · Right end: <b>${R}</b><br><small class="muted">At most ${n} zeros and ${n - 1} turning points.</small>`; };
    r.addEventListener("input", draw);
    $$("[data-s]", el).forEach(b => b.addEventListener("click", () => { sg = +b.dataset.s; $$("[data-s]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
    draw();
  },
  remainder(el) {
    el.innerHTML = `<span class="ex-t">Explore P(x) = x³ − 2x² − 5x + 6, divided by x − a</span><label>a = <input type="range" min="-3" max="4" step="1" value="3" aria-label="a"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), P = x => x ** 3 - 2 * x * x - 5 * x + 6, draw = () => { const a = +r.value, v = P(a);
      const q1 = a - 2, q2 = a * q1 - 5;
      $(".pic", el).innerHTML = plane(-3, 4, -10, 10, 200, Q => ({ under: Q.fn(P, -3, 4), over: Q.dot(a, Math.max(-10, Math.min(10, v)), false, `(${neg(a)}, ${neg(v)})`) }), "Cubic with a marked point", 240);
      $(".out", el).innerHTML = `Synthetic division by ${neg(a)}: 1, ${neg(q1)}, ${neg(q2)} | <b>${neg(v)}</b><br>P(${neg(a)}) = <b>${neg(v)}</b><br>${v === 0 ? `<span class="g">Remainder 0: (x ${a < 0 ? "+ " + -a : "− " + a}) is a factor.</span>` : '<span class="b">Not a factor.</span>'}`; };
    r.addEventListener("input", draw); draw();
  },
  inverse(el) {
    el.innerHTML = `<span class="ex-t">Explore f(x) = m·x + 1 and its inverse</span><label>m = <input type="range" min="0.5" max="3" step="0.5" value="2" aria-label="Slope m"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const m = +r.value;
      $(".pic", el).innerHTML = plane(-2, 6, -2, 6, 220, P => ({ under: P.fn(x => x, -2, 6, 2, "probe", true) + P.fn(x => m * x + 1) + P.fn(x => (x - 1) / m, -2, 6, 2, "curve alt"), over: P.dot(1, m + 1, false, `(1, ${m + 1})`) + P.dot(m + 1, 1, false, `(${m + 1}, 1)`, 6, 14) }), "A line and its inverse reflected in y = x");
      $(".out", el).innerHTML = `f(x) = ${m}x + 1<br>f⁻¹(x) = (x − 1) ÷ ${m}<br><small class="muted">Every point (a, b) on f becomes (b, a) on f⁻¹.</small>`; };
    r.addEventListener("input", draw); draw();
  },
  avgrate(el) {
    el.innerHTML = `<span class="ex-t">Explore f(x) = x², from x = 1 to x = b</span><label>b = <input type="range" min="1.5" max="3" step="0.5" value="3" aria-label="End point b"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const b = +r.value, m = (b * b - 1) / (b - 1);
      $(".pic", el).innerHTML = plane(-1, 4, -1, 10, 200, P => ({ under: P.fn(x => x * x) + P.fn(x => 1 + m * (x - 1), -1, 4, 2, "probe", true), over: P.dot(1, 1, false, "(1, 1)") + P.dot(b, b * b, false, `(${b}, ${b * b})`, -60) }), "Parabola with a secant line", 240);
      $(".out", el).innerHTML = `(${b * b} − 1) ÷ (${b} − 1) = <b>${m}</b><br><small class="muted">The slope of the dashed secant line. As b moves closer to 1, it approaches the slope at x = 1.</small>`; };
    r.addEventListener("input", draw); draw();
  },
  transform(el) {
    el.innerHTML = `<span class="ex-t">Explore y = a(x − h)² + k</span><label>a = <input type="range" min="-2" max="2" step="0.5" value="1" data-v="a" aria-label="a"></label><label>h = <input type="range" min="-3" max="3" step="1" value="0" data-v="h" aria-label="h"></label><label>k = <input type="range" min="-3" max="3" step="1" value="0" data-v="k" aria-label="k"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value || 0.5, h = +$('[data-v=h]', el).value, k = +$('[data-v=k]', el).value;
      $(".pic", el).innerHTML = plane(-5, 5, -5, 5, 220, P => ({ under: P.fn(x => x * x, -5, 5, 80, "curve alt") + P.fn(x => a * (x - h) ** 2 + k), over: P.dot(h, k, false, `(${neg(h)}, ${neg(k)})`) }), "Parent parabola and its transformation");
      const d = []; if (h) d.push(`${h > 0 ? "right" : "left"} ${Math.abs(h)}`); if (k) d.push(`${k > 0 ? "up" : "down"} ${Math.abs(k)}`); if (a < 0) d.push("reflected in the x-axis"); if (Math.abs(a) !== 1) d.push(`${Math.abs(a) > 1 ? "stretched" : "compressed"} vertically by ${Math.abs(a)}`);
      $(".out", el).innerHTML = `y = ${a === 1 ? "" : a === -1 ? "−" : neg(a)}(x ${h < 0 ? "+ " + -h : "− " + h})² ${k < 0 ? "− " + -k : "+ " + k}<br>Vertex (${neg(h)}, ${neg(k)})<br><small class="muted">${d.length ? d.join(", ") : "the parent y = x²"}</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  expbase(el) {
    el.innerHTML = `<span class="ex-t">Explore y = a · bˣ</span><label>a = <input type="range" min="1" max="3" step="1" value="1" data-v="a" aria-label="Start value a"></label><label>b = <input type="range" min="0.25" max="3" step="0.25" value="2" data-v="b" aria-label="Base b"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value, b = +$('[data-v=b]', el).value;
      $(".pic", el).innerHTML = plane(-3, 3, -1, 7, 210, P => ({ under: P.fn(x => Math.min(9, a * b ** x), -3, 3), over: P.dot(0, a, false, `(0, ${a})`) + P.dot(1, Math.min(7, a * b), false, `(1, ${+(a * b).toFixed(2)})`, 6, 14) }), "Exponential graph");
      $(".out", el).innerHTML = `y = ${a === 1 ? "" : a + " · "}${b}ˣ<br><span class="${b > 1 ? "g" : b < 1 ? "b" : ""}">${b > 1 ? "Growth" : b < 1 ? "Decay" : "Flat line: b = 1 is not exponential"}</span><br><small class="muted">Each step right multiplies y by ${b}. Asymptote y = 0.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  logmirror(el) {
    el.innerHTML = `<span class="ex-t">Explore y = bˣ and y = log<sub>b</sub> x</span><label>b = <input type="range" min="1.5" max="4" step="0.5" value="2" aria-label="Base b"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const b = +r.value, L = Math.log(b);
      $(".pic", el).innerHTML = plane(-3, 6, -3, 6, 220, P => ({ under: P.fn(x => x, -3, 6, 2, "probe", true) + P.fn(x => Math.min(8, b ** x), -3, 6) + P.fn(x => Math.log(x) / L, 0.02, 6, 200, "curve alt"), over: P.dot(1, b, false, `(1, ${b})`, -54) + P.dot(b, 1, false, `(${b}, 1)`, 6, 14) }), "Exponential and log graphs reflected in y = x");
      $(".out", el).innerHTML = `log<sub>${b}</sub> ${b} = 1 and log<sub>${b}</sub> 1 = 0<br><small class="muted">The log graph is the exponential graph flipped in y = x. Its domain is x &gt; 0.</small>`; };
    r.addEventListener("input", draw); draw();
  },
  unitcircle(el) {
    el.innerHTML = `<span class="ex-t">Explore the unit circle</span><label>θ = <input type="range" min="0" max="360" step="15" value="120" aria-label="Angle in degrees"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), f = v => { const t = Math.round(v * 1000) / 1000; const m = { 0.5: "½", 0.707: "√2/2", 0.866: "√3/2", 1: "1", 0: "0", 0.259: "≈ 0.26", 0.966: "≈ 0.97" }[Math.abs(t)]; return (t < 0 ? "−" : "") + (m || Math.abs(t).toFixed(2)); },
      draw = () => { const d = +r.value, t = d * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), q = d % 90 === 0 ? 0 : Math.floor(d / 90) + 1, ref = q === 1 ? d : q === 2 ? 180 - d : q === 3 ? d - 180 : q === 4 ? 360 - d : 0;
      $(".pic", el).innerHTML = plane(-1.3, 1.3, -1.3, 1.3, 210, P => ({ under: P.fn(x => Math.sqrt(Math.max(0, 1 - x * x)), -1, 1, 120, "curve alt") + P.fn(x => -Math.sqrt(Math.max(0, 1 - x * x)), -1, 1, 120, "curve alt") + P.poly([[0, 0], [c, s]]) + P.poly([[c, 0], [c, s]], "probe", true), over: P.dot(c, s, false, `(${f(c)}, ${f(s)})`, c < 0 ? -80 : 6) }), "Unit circle with a point at angle theta");
      $(".out", el).innerHTML = `θ = ${d}°${q ? ` · quadrant ${["", "I", "II", "III", "IV"][q]} · reference ${ref}°` : ""}<br>cos θ = <b>${f(c)}</b><br>sin θ = <b>${f(s)}</b><br>tan θ = <b>${Math.abs(c) < 1e-9 ? "undefined" : f(s / c)}</b>`; };
    r.addEventListener("input", draw); draw();
  },
  cosrule(el) {
    el.innerHTML = `<span class="ex-t">Explore b = 3, c = 5, angle A</span><label>A = <input type="range" min="15" max="165" step="15" value="60" aria-label="Angle A in degrees"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const A = +r.value, t = A * Math.PI / 180, a2 = 9 + 25 - 30 * Math.cos(t), Cx = 3 * Math.cos(t), Cy = 3 * Math.sin(t);
      $(".pic", el).innerHTML = plane(-3, 6, -0.5, 3.5, 230, P => ({ under: P.poly([[0, 0], [5, 0], [Cx, Cy], [0, 0]]) + P.poly([[5, 0], [Cx, Cy]], "curve alt"), over: P.dot(0, 0, false, "A", -14, 14) + P.dot(5, 0, false, "B", 6, 14) + P.dot(Cx, Cy, false, "C") }), "Triangle with sides 3 and 5 and angle A");
      const c = Math.cos(t), cs = Math.abs(c) < 1e-9 ? "0" : neg(+c.toFixed(3));
      $(".out", el).innerHTML = `a² = 9 + 25 − 30 cos ${A}°<br>cos ${A}° = ${cs}<br>a² = <b>${+a2.toFixed(2)}</b>, a ≈ <b>${Math.sqrt(a2).toFixed(2)}</b><br><small class="muted">${A === 90 ? "Right angle: plain Pythagoras." : A > 90 ? "Obtuse: cos is negative, so a² grows." : "Acute: cos is positive, so a² shrinks."}</small>`; };
    r.addEventListener("input", draw); draw();
  },
  wave(el) {
    el.innerHTML = `<span class="ex-t">Explore y = a sin(bx) + d</span><label>a = <input type="range" min="-3" max="3" step="1" value="2" data-v="a" aria-label="a"></label><label>b = <input type="range" min="1" max="3" step="1" value="1" data-v="b" aria-label="b"></label><label>d = <input type="range" min="-1" max="1" step="1" value="0" data-v="d" aria-label="d"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value || 1, b = +$('[data-v=b]', el).value, d = +$('[data-v=d]', el).value;
      $(".pic", el).innerHTML = plane(-0.5, 7, -4, 4, 240, P => ({ under: P.fn(Math.sin, 0, 7, 120, "curve alt") + P.fn(x => a * Math.sin(b * x) + d, 0, 7, 240), over: [[Math.PI, "π"], [2 * Math.PI, "2π"]].map(([v, t]) => `<text class="tick" x="${P.X(v)}" y="${P.Y(0) - 6}" text-anchor="middle">${t}</text>`).join("") }), "Sine wave and its transformation", 200);
      $(".out", el).innerHTML = `Amplitude <b>${Math.abs(a)}</b>${a < 0 ? " (flipped)" : ""}<br>Period <b>${b === 1 ? "2π" : "2π/" + b}</b><br>Range <b>[${neg(d - Math.abs(a))}, ${neg(d + Math.abs(a))}]</b><br><small class="muted">The pale curve is y = sin x.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  idcheck(el) {
    const ID = [["sin²θ + cos²θ", "1", t => Math.sin(t) ** 2 + Math.cos(t) ** 2, t => 1], ["sin 2θ", "2 sin θ cos θ", t => Math.sin(2 * t), t => 2 * Math.sin(t) * Math.cos(t)], ["cos 2θ", "1 − 2sin²θ", t => Math.cos(2 * t), t => 1 - 2 * Math.sin(t) ** 2], ["1 + tan²θ", "sec²θ", t => 1 + Math.tan(t) ** 2, t => 1 / Math.cos(t) ** 2], ["sin 2θ (a wrong guess)", "2 sin θ", t => Math.sin(2 * t), t => 2 * Math.sin(t)]];
    el.innerHTML = `<span class="ex-t">Explore: is it an identity?</span><label>Identity <select aria-label="Identity">${ID.map((d, i) => `<option value="${i}">${d[0]} = ${d[1]}</option>`).join("")}</select></label><label>θ = <input type="range" min="0" max="345" step="15" value="30" aria-label="Angle in degrees"></label><div class="ex-row"><p class="out"></p></div>`;
    const draw = () => { const d = ID[+$("select", el).value], deg = +$("input", el).value, t = deg * Math.PI / 180, L = d[2](t), R = d[3](t), bad = !isFinite(L) || Math.abs(L) > 1e6, ok = Math.abs(L - R) < 1e-9;
      $(".out", el).innerHTML = bad ? `θ = ${deg}°: undefined here (cos θ = 0)` : `θ = ${deg}°<br>Left side: <b>${neg(+L.toFixed(4))}</b><br>Right side: <b>${neg(+R.toFixed(4))}</b><br><span class="${ok ? "g" : "b"}">${ok ? "Equal" : "Not equal, so this is not an identity"}</span><br><small class="muted">An identity must hold at every angle. One failure is enough to reject it.</small>`; };
    $$("input,select", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  trigeq(el) {
    el.innerHTML = `<span class="ex-t">Explore sin x = k for 0° ≤ x &lt; 360°</span><label>k = <input type="range" min="-1.2" max="1.2" step="0.1" value="0.5" aria-label="Value of k"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const k = Math.round(+r.value * 10) / 10, sol = [];
      if (Math.abs(k) <= 1) { const a = Math.asin(k) * 180 / Math.PI; [a, 180 - a].forEach(v => { v = ((Math.round(v * 10) / 10) + 360) % 360; if (!sol.includes(v)) sol.push(v); }); sol.sort((p, q) => p - q); }
      $(".pic", el).innerHTML = plane(-0.3, 6.6, -1.5, 1.5, 250, P => ({ under: P.fn(Math.sin, 0, 2 * Math.PI) + P.poly([[0, k], [2 * Math.PI, k]], "probe", true), over: sol.map(v => P.dot(v * Math.PI / 180, k)).join("") }), "Sine curve and a horizontal line", 150);
      $(".out", el).innerHTML = `sin x = ${neg(k)}<br>${sol.length ? `Solutions: <b>${sol.map(v => neg(v) + "°").join(", ")}</b>` : '<span class="b">No solution: |k| &gt; 1</span>'}<br><small class="muted">${sol.length === 1 ? "The line just touches the top or bottom of the wave." : sol.length ? "Two crossings per turn." : "The line misses the wave."}</small>`; };
    r.addEventListener("input", draw); draw();
  },
  parabfd(el) {
    el.innerHTML = `<span class="ex-t">Explore x² = 4py</span><label>p = <input type="range" min="0.5" max="2" step="0.5" value="1" data-v="p" aria-label="p"></label><label>Point x = <input type="range" min="-4" max="4" step="1" value="2" data-v="x" aria-label="x of the point"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const p = +$('[data-v=p]', el).value, x = +$('[data-v=x]', el).value, y = x * x / (4 * p), d = y + p;
      $(".pic", el).innerHTML = plane(-5, 5, -3, 6, 220, P => ({ under: P.fn(t => t * t / (4 * p), -5, 5) + P.poly([[-6, -p], [6, -p]], "probe", true) + P.poly([[0, p], [x, y]], "curve alt") + P.poly([[x, y], [x, -p]], "curve alt"), over: P.dot(0, p, false, "F") + P.dot(x, Math.min(y, 6), false, `(${neg(x)}, ${+y.toFixed(2)})`) }), "Parabola with focus and directrix");
      $(".out", el).innerHTML = `Focus (0, ${p}), directrix y = ${neg(-p)}<br>Distance to focus = <b>${+d.toFixed(2)}</b><br>Distance to line = <b>${+d.toFixed(2)}</b><br><small class="muted">Every point on the parabola is the same distance from both.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  hyperb(el) {
    el.innerHTML = `<span class="ex-t">Explore x²/a² − y²/b² = 1</span><label>a = <input type="range" min="1" max="4" step="1" value="4" data-v="a" aria-label="a"></label><label>b = <input type="range" min="1" max="4" step="1" value="3" data-v="b" aria-label="b"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value, b = +$('[data-v=b]', el).value, c = Math.sqrt(a * a + b * b), br = s => Array.from({ length: 81 }, (_, i) => { const t = (i - 40) / 16; return [s * a * Math.cosh(t), b * Math.sinh(t)]; });
      $(".pic", el).innerHTML = plane(-7, 7, -6, 6, 230, P => ({ under: P.poly(br(1)) + P.poly(br(-1)) + P.fn(x => b / a * x, -7, 7, 2, "probe", true) + P.fn(x => -b / a * x, -7, 7, 2, "probe", true), over: P.dot(a, 0) + P.dot(-a, 0) + P.dot(c, 0, true, "F", 4, 16) + P.dot(-c, 0, true) }), "Hyperbola with asymptotes and foci");
      const cs = Number.isInteger(c) ? c : "√" + (a * a + b * b);
      $(".out", el).innerHTML = `Vertices (±${a}, 0)<br>c² = ${a * a} + ${b * b} = ${a * a + b * b}, foci (±${cs}, 0)<br>Asymptotes y = ±(${b}/${a})x<br>e = ${(c / a).toFixed(2)}<br><small class="muted">Bigger b/a: steeper asymptotes, wider branches.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  vecdot(el) {
    el.innerHTML = `<span class="ex-t">Explore u = ⟨3, 1⟩ and v = ⟨a, b⟩</span><label>a = <input type="range" min="-3" max="3" step="1" value="-1" data-v="a" aria-label="a"></label><label>b = <input type="range" min="-3" max="3" step="1" value="3" data-v="b" aria-label="b"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value, b = +$('[data-v=b]', el).value, d = 3 * a + b, L = Math.hypot(a, b), th = L ? Math.acos(Math.max(-1, Math.min(1, d / (Math.sqrt(10) * L)))) * 180 / Math.PI : 0;
      $(".pic", el).innerHTML = plane(-4, 7, -4, 5, 230, P => ({ under: P.poly([[0, 0], [3, 1]]) + P.poly([[0, 0], [a, b]], "curve alt") + P.poly([[3, 1], [3 + a, 1 + b]], "probe", true) + P.poly([[0, 0], [3 + a, 1 + b]], "probe", true), over: P.dot(3, 1, false, "u") + P.dot(a, b, false, "v") + P.dot(3 + a, 1 + b, true, "u + v") }), "Two vectors and their sum");
      $(".out", el).innerHTML = `u + v = ⟨${neg(3 + a)}, ${neg(1 + b)}⟩<br>u · v = 3(${neg(a)}) + 1(${neg(b)}) = <b>${neg(d)}</b><br>${L ? `Angle ≈ <b>${Math.round(th)}°</b> <span class="${d === 0 ? "g" : ""}">${d === 0 ? "· perpendicular" : d > 0 ? "· acute" : "· obtuse"}</span>` : "v is the zero vector"}`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  crossp(el) {
    el.innerHTML = `<span class="ex-t">Explore u = ⟨1, 2, 0⟩ and v = ⟨a, b, c⟩</span><label>a = <input type="range" min="-3" max="3" step="1" value="0" data-v="a" aria-label="a"></label><label>b = <input type="range" min="-3" max="3" step="1" value="1" data-v="b" aria-label="b"></label><label>c = <input type="range" min="-3" max="3" step="1" value="3" data-v="c" aria-label="c"></label><div class="ex-row"><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value, b = +$('[data-v=b]', el).value, c = +$('[data-v=c]', el).value, x = 2 * c - 0 * b, y = -(1 * c - 0 * a), z = 1 * b - 2 * a, area = Math.hypot(x, y, z), d = a + 2 * b;
      $(".out", el).innerHTML = `u × v = ⟨2·${neg(c)} − 0·${neg(b)}, −(1·${neg(c)} − 0·${neg(a)}), 1·${neg(b)} − 2·${neg(a)}⟩ = <b>⟨${neg(x)}, ${neg(y)}, ${neg(z)}⟩</b><br>Check: (u × v) · u = ${neg(x + 2 * y)}, (u × v) · v = ${neg(x * a + y * b + z * c)} <span class="g">both 0</span><br>Parallelogram area |u × v| = <b>${area ? (Number.isInteger(area) ? area : "√" + (x * x + y * y + z * z)) : 0}</b><br>u · v = ${neg(d)}${area === 0 ? '<br><span class="b">Parallel (or zero) vectors: the cross product is 0.</span>' : ""}`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  limtable(el) {
    el.innerHTML = `<span class="ex-t">Explore f(x) = (x² − 9) ÷ (x − 3) near x = 3</span><label>Distance from 3: <input type="range" min="1" max="5" step="1" value="1" aria-label="How close to 3"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), f = x => (x * x - 9) / (x - 3), draw = () => { const h = 10 ** -(+r.value), L = 3 - h, R = 3 + h;
      $(".pic", el).innerHTML = plane(-1, 6, -1, 9, 200, P => ({ under: P.fn(x => x + 3, -1, 6), over: P.dot(3, 6, true, "(3, 6)") }), "Line y = x + 3 with a hole at (3, 6)", 230);
      $(".out", el).innerHTML = `f(${L.toFixed(+r.value)}) = <b>${f(L).toFixed(+r.value)}</b><br>f(${R.toFixed(+r.value)}) = <b>${f(R).toFixed(+r.value)}</b><br>f(3) = 0 ÷ 0, undefined<br><small class="muted">Both sides close in on 6, so the limit is 6 even though f(3) does not exist.</small>`; };
    r.addEventListener("input", draw); draw();
  },
  tangent(el) {
    el.innerHTML = `<span class="ex-t">Explore the tangent to y = x²</span><label>a = <input type="range" min="-2" max="2" step="0.5" value="1" aria-label="Point of contact a"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const a = +r.value, m = 2 * a, c = a * a - m * a;
      $(".pic", el).innerHTML = plane(-3, 3, -2, 6, 210, P => ({ under: P.fn(x => x * x, -3, 3) + P.fn(x => m * x + c, -3, 3, 2, "curve alt"), over: P.dot(a, a * a, false, `(${neg(a)}, ${a * a})`) }), "Parabola with a tangent line");
      $(".out", el).innerHTML = `Slope f′(${neg(a)}) = 2(${neg(a)}) = <b>${neg(m)}</b><br>Tangent: y = ${m === 0 ? "" : (m === 1 ? "" : m === -1 ? "−" : neg(m)) + "x"}${m === 0 ? neg(c) : c ? (c > 0 ? " + " + c : " − " + -c) : ""}<br><small class="muted">${a === 0 ? "Slope 0: a horizontal tangent at the vertex." : a > 0 ? "Right of the vertex the slope is positive." : "Left of the vertex the slope is negative."}</small>`; };
    r.addEventListener("input", draw); draw();
  },
  riemann(el) {
    el.innerHTML = `<span class="ex-t">Explore right-endpoint rectangles under y = x² on [0, 2]</span><label>n = <input type="range" min="1" max="20" step="1" value="2" aria-label="Number of rectangles"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const n = +r.value, w = 2 / n; let s = 0, rects = "";
      for (let i = 1; i <= n; i++) { const x = i * w, h = x * x; s += h * w; rects += `<rect class="shade" x="0" y="0" width="0" height="0"/>`; }
      $(".pic", el).innerHTML = plane(-0.5, 2.5, -0.5, 4.5, 210, P => { let u = ""; for (let i = 1; i <= n; i++) { const x = i * w; u += P.fill([[x - w, 0], [x - w, x * x], [x, x * x], [x, 0]]); } return { under: u + P.fn(x => x * x, -0.5, 2.2), over: "" }; }, "Rectangles under a parabola", 230);
      $(".out", el).innerHTML = `n = ${n} rectangles, width ${+w.toFixed(3)}<br>Estimate = <b>${s.toFixed(3)}</b><br>Exact ∫₀² x² dx = 8/3 ≈ <b>2.667</b><br><small class="muted">Right endpoints overestimate here because the curve is rising. More rectangles, smaller error.</small>`; };
    r.addEventListener("input", draw); draw();
  },
  parallel(el) {
    el.innerHTML = `<span class="ex-t">Explore: tilt the transversal</span><label>Acute angle = <input type="range" min="20" max="90" step="5" value="50" aria-label="Acute angle"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), draw = () => { const a = +r.value, t = a * Math.PI / 180, m = Math.tan(t), x0 = 3.5, x1 = a === 90 ? x0 : x0 + 2 / m, Y0 = 1, Y1 = 3, sz = [180 - a, a, a, 180 - a];
      $(".pic", el).innerHTML = plane(0.5, 8, 0.2, 4.2, 240, P => ({ under: P.poly([[0, Y1], [8, Y1]]) + P.poly([[0, Y0], [8, Y0]]) + (a === 90 ? P.poly([[x0, 0], [x0, 4.2]], "curve alt") : P.poly([[x0 - 1.2 / m, 0], [x1 + 1.2 / m, 4.2]], "curve alt")), over: [[x1, Y1, 1], [x0, Y0, 5]].map(([cx, cy, b]) => [[-34, -6], [16, -6], [-42, 16], [8, 16]].map(([dx, dy], k) => `<text class="lab" x="${(P.X(cx) + dx).toFixed(1)}" y="${(P.Y(cy) + dy).toFixed(1)}">${sz[k]}°</text>`).join("")).join("") }), "Parallel lines and a transversal with angle sizes", 140);
      $(".out", el).innerHTML = `Acute angles: <b>${a}°</b> (∠2, ∠3, ∠6, ∠7)<br>Obtuse angles: <b>${180 - a}°</b> (∠1, ∠4, ∠5, ∠8)<br><small class="muted">${a === 90 ? "A perpendicular transversal makes all eight angles 90°." : "Equal pairs share a size; mixed pairs add to 180°."}</small>`; };
    r.addEventListener("input", draw); draw();
  },

  slopeperp(el) {
    const S = [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3];
    el.innerHTML = `<span class="ex-t">Explore y = mx and its perpendicular</span><label>m = <input type="range" min="0" max="8" step="1" value="6" aria-label="Slope m"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const r = $("input", el), fr = v => v === 0.5 ? "1/2" : v === -0.5 ? "−1/2" : neg(v), draw = () => { const m = S[+r.value], p = m === 0 ? null : -1 / m;
      $(".pic", el).innerHTML = plane(-4, 4, -4, 4, 220, P => ({ under: P.fn(x => m * x, -4, 4, 2) + (p === null ? P.poly([[0, -4], [0, 4]], "curve alt") : P.fn(x => p * x, -4, 4, 2, "curve alt")) + P.poly([[0, 0], [1, 0], [1, m]], "probe", true), over: P.dot(1, m, false, `(1, ${fr(m)})`) }), "A line through the origin and its perpendicular");
      $(".out", el).innerHTML = `Slope m = <b>${fr(m)}</b><br>Perpendicular slope = <b>${p === null ? "undefined (vertical)" : fr(p)}</b><br>${p === null ? "" : `Product: ${fr(m)} × ${fr(p)} = −1`}<br><small class="muted">${m === 0 ? "A horizontal line is perpendicular to a vertical one." : "Flip the fraction and change the sign."}</small>`; };
    r.addEventListener("input", draw); draw();
  },
  trisum(el) {
    el.innerHTML = `<span class="ex-t">Explore the angle sum</span><label>∠A = <input type="range" min="10" max="150" step="5" value="50" data-v="a" aria-label="Angle A"></label><label>∠B = <input type="range" min="10" max="150" step="5" value="60" data-v="b" aria-label="Angle B"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { let A = +$('[data-v=a]', el).value, B = +$('[data-v=b]', el).value; const C = 180 - A - B, ok = C > 0;
      if (ok) { const a = A * Math.PI / 180, b = B * Math.PI / 180, c = 6, L = c * Math.sin(b) / Math.sin(a + b), k = Math.min(1, 4.5 / (L * Math.sin(a))), Cx = L * Math.cos(a) * k, Cy = L * Math.sin(a) * k, c2 = c * k;
        $(".pic", el).innerHTML = plane(-4, 10, -0.6, 5, 280, P => ({ under: P.poly([[0, 0], [c2, 0], [Cx, Cy], [0, 0]]), over: P.dot(0, 0, false, `A ${A}°`, -10, 16) + P.dot(c2, 0, false, `B ${B}°`, -30, 16) + P.dot(Cx, Cy, false, `C ${C}°`) }), "Triangle with its angles"); }
      else $(".pic", el).innerHTML = "";
      const ty = !ok ? "" : (A === 90 || B === 90 || C === 90) ? "right" : (A > 90 || B > 90 || C > 90) ? "obtuse" : "acute", is = ok && (A === B || B === C || A === C) ? (A === B && B === C ? ", equilateral" : ", isosceles") : ok ? ", scalene" : "";
      $(".out", el).innerHTML = ok ? `∠C = 180 − ${A} − ${B} = <b>${C}°</b><br>Type: <b>${ty}${is}</b><br>Exterior angle at C = A + B = <b>${A + B}°</b>` : `<span class="b">∠A + ∠B = ${A + B}° ≥ 180°: no triangle</span>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  congcrit(el) {
    const K = ["SSS", "SAS", "ASA", "AAS", "SSA", "AAA"];
    el.innerHTML = `<span class="ex-t">Which facts force one triangle?</span><div class="cells" role="group" aria-label="Given parts">${K.map((k, n) => `<button type="button" data-k="${k}" aria-pressed="${n === 0}">${k}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const A = [0, 0], B = [6, 0], C = [2, 3.5], C2 = [0.954, 1.669], S = [[0, 0], [3.6, 0], [1.2, 2.1]];
    const G = { SSS: [["AB", "BC", "CA"], [], "Three sides fix the triangle."], SAS: [["AB", "CA"], ["A"], "The angle sits between the two sides, so it is fixed."], ASA: [["AB"], ["A", "B"], "The side sits between the two angles, so it is fixed."], AAS: [["BC"], ["A", "B"], "Two angles fix the third, so this becomes ASA."], SSA: [["AB", "BC"], ["A"], "The angle is not between the sides. Side BC can swing to two places: <b>two different triangles</b>."], AAA: [[], ["A", "B", "C"], "Same angles, different sizes: <b>similar, not congruent</b>."] };
    const P0 = { A, B, C }, side = (P, s) => P.poly([P0[s[0]], P0[s[1]]], "curve alt");
    const draw = k => { const [ss, aa, why] = G[k], good = k !== "SSA" && k !== "AAA";
      $(".pic", el).innerHTML = plane(-0.8, 7, -0.8, 4.3, 260, P => ({ under: P.poly([A, B, C, A]) + ss.map(s => side(P, s)).join("") + (k === "SSA" ? P.poly([A, C2, B], "probe", true) : "") + (k === "AAA" ? P.poly([...S, S[0]], "probe", true) : ""), over: P.dot(...A, false, aa.includes("A") ? "A ✓" : "A", -14, 16) + P.dot(...B, false, aa.includes("B") ? "B ✓" : "B", 6, 16) + P.dot(...C, false, aa.includes("C") ? "C ✓" : "C") + (k === "SSA" ? P.dot(...C2, true, "C′", -22, -4) : "") }), "Triangle ABC with the given sides drawn thick and the given angles ticked");
      $(".out", el).innerHTML = `<b>${k}</b>: thick sides and ticked angles are given.<br>${why}<br><span class="${good ? "g" : "b"}">${good ? "Proves congruence" : "Does not prove congruence"}</span>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(b.dataset.k); })); draw("SSS");
  },
  centres(el) {
    const K = [["g", "Centroid"], ["o", "Circumcenter"], ["i", "Incenter"], ["h", "Orthocenter"]];
    el.innerHTML = `<span class="ex-t">Move C and watch each centre</span><div class="cells" role="group" aria-label="Centre">${K.map(([k, t], n) => `<button type="button" data-k="${k}" aria-pressed="${n === 0}">${t}</button>`).join("")}</div><label>C across = <input type="range" min="-2" max="8" step="0.5" value="2" data-v="x" aria-label="C across"></label><label>C up = <input type="range" min="1" max="5" step="0.5" value="4" data-v="y" aria-label="C up"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let k = "g";
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r1 = v => +v.toFixed(1);
    const circ = (P, c, r) => P.poly(Array.from({ length: 73 }, (_, i) => [c[0] + r * Math.cos(i * Math.PI / 36), c[1] + r * Math.sin(i * Math.PI / 36)]), "probe", true);
    const foot = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy); return [a[0] + t * vx, a[1] + t * vy]; };
    const draw = () => { const A = [0, 0], B = [6, 0], C = [+$('[data-v=x]', el).value, +$('[data-v=y]', el).value], V = [A, B, C];
      const a = d(B, C), b = d(A, C), c = d(A, B), D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
      const sq = p => p[0] * p[0] + p[1] * p[1];
      const O = [(sq(A) * (B[1] - C[1]) + sq(B) * (C[1] - A[1]) + sq(C) * (A[1] - B[1])) / D, (sq(A) * (C[0] - B[0]) + sq(B) * (A[0] - C[0]) + sq(C) * (B[0] - A[0])) / D];
      const G = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3], s = a + b + c, I = [(a * A[0] + b * B[0] + c * C[0]) / s, (a * A[1] + b * B[1] + c * C[1]) / s];
      const H = [A[0] + B[0] + C[0] - 2 * O[0], A[1] + B[1] + C[1] - 2 * O[1]], ar = Math.abs(D) / 4, r = ar / (s / 2);
      const pt = { g: G, o: O, i: I, h: H }[k], E = [[A, B, C], [B, C, A], [C, A, B]];
      $(".pic", el).innerHTML = plane(-3, 9, -2.5, 6.5, 270, P => {
        let u = P.poly([A, B, C, A]);
        if (k === "g") u += E.map(([p, q, w]) => P.poly([p, mid(q, w)], "curve alt")).join("");
        if (k === "o") u += E.map(([p, q]) => P.poly([mid(p, q), O], "curve alt", true)).join("") + circ(P, O, d(O, A));
        if (k === "i") u += V.map(p => P.poly([p, I], "curve alt")).join("") + circ(P, I, r);
        if (k === "h") u += E.map(([p, q, w]) => { const f = foot(p, q, w); return P.poly([p, f], "curve alt") + P.poly([q, f], "probe", true) + P.poly([p, H], "probe", true); }).join("");
        const inBox = pt[0] > -3 && pt[0] < 9 && pt[1] > -2.5 && pt[1] < 6.5;
        return { under: u, over: P.dot(...A, false, "A", -14, 14) + P.dot(...B, false, "B", 6, 14) + P.dot(...C, false, "C") + (inBox ? P.dot(...pt, true, k.toUpperCase(), 8, 14) : "") }; }, "Triangle ABC with the chosen centre and its construction lines");
      const ins = (p => { const cr = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); const s1 = cr(A, B, p), s2 = cr(B, C, p), s3 = cr(C, A, p); return (s1 > 1e-9 && s2 > 1e-9 && s3 > 1e-9) || (s1 < -1e-9 && s2 < -1e-9 && s3 < -1e-9); })(pt);
      const ang = Math.max(a, b, c) ** 2 - (a * a + b * b + c * c - Math.max(a, b, c) ** 2), ty = Math.abs(ang) < 1e-6 ? "right" : ang > 0 ? "obtuse" : "acute";
      const msg = { g: `Medians meet at G(${r1(G[0])}, ${r1(G[1])}).<br>G is 2/3 of the way down each median.`, o: `Perpendicular bisectors meet at O.<br>OA = OB = OC = <b>${r1(d(O, A))}</b>`, i: `Angle bisectors meet at I.<br>Distance to each side = <b>${r1(r)}</b>`, h: `Altitudes meet at H.` }[k];
      $(".out", el).innerHTML = `${msg}<br>This triangle is <b>${ty}</b>; the point is <span class="${ins ? "g" : "b"}">${ins ? "inside" : "on or outside"}</span> it.`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); k = b.dataset.k; draw(); }));
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  triineq(el) {
    el.innerHTML = `<span class="ex-t">Can these three sides make a triangle?</span><label>base AB = <input type="range" min="2" max="10" step="1" value="8" data-v="c" aria-label="Side AB"></label><label>AC = <input type="range" min="1" max="10" step="1" value="5" data-v="b" aria-label="Side AC"></label><label>BC = <input type="range" min="1" max="10" step="1" value="4" data-v="a" aria-label="Side BC"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const c = +$('[data-v=c]', el).value, b = +$('[data-v=b]', el).value, a = +$('[data-v=a]', el).value;
      const ok = a + b > c && a + c > b && b + c > a, A = [0, 0], B = [c, 0], hd = `AB = ${c}, AC = ${b}, BC = ${a}<br>`;
      let under, over = P => P.dot(...A, false, "A", -14, 14) + P.dot(...B, false, "B", 6, 14);
      if (ok) { const x = (b * b - a * a + c * c) / (2 * c), y = Math.sqrt(Math.max(0, b * b - x * x)), C = [x, y];
        const ang = s => Math.round(Math.acos(s) * 180 / Math.PI), aA = ang((b * b + c * c - a * a) / (2 * b * c)), aB = ang((a * a + c * c - b * b) / (2 * a * c)), aC = 180 - aA - aB;
        under = P => P.poly([A, B, C, A]); const o0 = over; over = P => o0(P) + P.dot(...C, false, "C");
        $(".out", el).innerHTML = hd + `${a} + ${b} = ${a + b} > ${c}, and each other pair also beats the third side.<br><span class="g">Triangle!</span><br>∠A ≈ ${aA}°, ∠B ≈ ${aB}°, ∠C ≈ ${aC}°<br><small class="muted">Longest side faces the largest angle.</small>`; }
      else { const L = [["AB", c], ["AC", b], ["BC", a]].sort((p, q) => q[1] - p[1]), [n0, v0] = L[0], [n1, v1] = L[1], [n2, v2] = L[2];
        under = P => P.poly([[0, 1], [v0, 1]]) + P.poly([[0, 3], [v1, 3]], "curve alt") + P.poly([[v1, 3], [v1 + v2, 3]], "probe") + P.poly([[v0, 0.4], [v0, 4]], "probe", true);
        over = P => `<text class="lab" x="${P.X(0).toFixed(1)}" y="${(P.Y(1) + 18).toFixed(1)}">${n0} = ${v0}</text><text class="lab" x="${P.X(0).toFixed(1)}" y="${(P.Y(3) - 8).toFixed(1)}">${n1} + ${n2} = ${v1 + v2}</text>`;
        const big = Math.max(a, b, c), rest = a + b + c - big;
        $(".out", el).innerHTML = hd + `The two shorter sides add to ${rest}, which is ${rest === big ? "equal to" : "less than"} ${big}.<br><span class="b">${rest === big ? "They lie flat: no triangle" : "They cannot meet: no triangle"}</span>`; }
      $(".pic", el).innerHTML = plane(-1.5, 11, -1, 7, 270, P => ({ under: under(P), over: over(P) }), "Three sides trying to form a triangle"); };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  polyang(el) {
    const NM = { 3: "triangle", 4: "quadrilateral", 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon", 9: "nonagon", 10: "decagon", 11: "11-gon", 12: "dodecagon" };
    el.innerHTML = `<span class="ex-t">Regular polygon angles</span><label>sides n = <input type="range" min="3" max="12" step="1" value="5" data-v="n" aria-label="Number of sides"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const n = +$('[data-v=n]', el).value, pts = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI / 2 + 2 * Math.PI * i / n; return [2.6 * Math.cos(t), 2.6 * Math.sin(t)]; });
      const fan = pts.slice(2, n).map(p => [pts[0], p]);
      $(".pic", el).innerHTML = plane(-3.2, 3.2, -3.2, 3.2, 220, P => ({ under: P.fill(pts) + P.poly(pts) + fan.map(s => P.poly(s, "probe", true)).join(""), over: P.dot(...pts[0]) }), `Regular ${NM[n]} split into ${n - 2} triangles from one vertex`);
      const S = (n - 2) * 180, I = S / n, E = 360 / n, f = v => +v.toFixed(2);
      $(".out", el).innerHTML = `${n} sides: a <b>${NM[n]}</b><br>${n - 2} triangles from one vertex<br>Interior sum = (${n} − 2) × 180 = <b>${S}°</b><br>Each interior angle = <b>${f(I)}°</b><br>Each exterior angle = 360 ÷ ${n} = <b>${f(E)}°</b>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  quadfam(el) {
    const S = {
      Parallelogram: [[[0, 0], [5, 0], [6.5, 3], [1.5, 3]], [1, 0, 0, 1, 0]],
      Rectangle: [[[0.5, 0], [6, 0], [6, 3], [0.5, 3]], [1, 1, 0, 1, 0]],
      Rhombus: [[[0.5, 1.6], [3.3, 0], [6.1, 1.6], [3.3, 3.2]], [1, 0, 1, 1, 1]],
      Square: [[[1.8, 0], [4.8, 0], [4.8, 3], [1.8, 3]], [1, 1, 1, 1, 1]],
      Trapezoid: [[[0, 0], [6.5, 0], [5, 3], [1.5, 3]], [0, 1, 0, 0, 0]],
      Kite: [[[3.3, 0], [5.3, 2.2], [3.3, 3.2], [1.3, 2.2]], [0, 0, 1, 0, 0]] };
    const F = ["Both pairs of opposite sides parallel", "Diagonals equal", "Diagonals perpendicular", "Diagonals bisect each other", "Diagonals bisect the angles"];
    const K = Object.keys(S);
    el.innerHTML = `<span class="ex-t">Compare the quadrilateral family</span><div class="cells" role="group" aria-label="Shape">${K.map((k, n) => `<button type="button" data-k="${k}" aria-pressed="${n === 0}">${k}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const note = { Trapezoid: "Isosceles trapezoid: equal legs, equal base angles.", Kite: "One diagonal bisects the other and bisects its two end angles." };
    const draw = k => { const [p, f] = S[k];
      $(".pic", el).innerHTML = plane(-0.5, 7, -0.5, 3.7, 250, P => ({ under: P.fill([...p, p[0]]) + P.poly([...p, p[0]]) + P.poly([p[0], p[2]], "probe", true) + P.poly([p[1], p[3]], "probe", true), over: "" }), `${k} with both diagonals drawn`, 150);
      $(".out", el).innerHTML = `<b>${k}</b><br>` + F.map((t, i) => `<span class="${f[i] ? "g" : "b"}">${f[i] ? "✓" : "✗"}</span> ${t}`).join("<br>") + (note[k] ? `<br><small class="muted">${note[k]}</small>` : ""); };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(b.dataset.k); })); draw(K[0]);
  },
  simscale(el) {
    el.innerHTML = `<span class="ex-t">Scale a 3-4-5 triangle</span><label>scale factor k = <input type="range" min="0.5" max="2.5" step="0.25" value="2" data-v="k" aria-label="Scale factor"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const k = +$('[data-v=k]', el).value, T = [[0, 0], [4, 0], [0, 3]], U = T.map(([x, y]) => [x * k + 4.6, y * k]);
      $(".pic", el).innerHTML = plane(-0.5, 15, -0.5, 8, 280, P => ({ under: P.fill([...T, T[0]], "shade s2") + P.poly([...T, T[0]]) + P.fill([...U, U[0]]) + P.poly([...U, U[0]], "curve alt"), over: "" }), "A 3-4-5 triangle and a copy scaled by k");
      const f = v => +v.toFixed(3);
      $(".out", el).innerHTML = `Sides: 3, 4, 5 → <b>${f(3 * k)}, ${f(4 * k)}, ${f(5 * k)}</b><br>Perimeter: 12 → <b>${f(12 * k)}</b> (× ${k})<br>Area: 6 → <b>${f(6 * k * k)}</b> (× ${k}² = ${f(k * k)})<br><small class="muted">Angles do not change.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  rigidmove(el) {
    const T = [
      ["Reflect in x-axis", "(x, y) → (x, −y)", ([x, y]) => [x, -y], P => P.poly([[-6, 0], [6, 0]], "probe", true)],
      ["Reflect in y-axis", "(x, y) → (−x, y)", ([x, y]) => [-x, y], P => P.poly([[0, -6], [0, 6]], "probe", true)],
      ["Reflect in y = x", "(x, y) → (y, x)", ([x, y]) => [y, x], P => P.poly([[-6, -6], [6, 6]], "probe", true)],
      ["Translate ⟨−5, −4⟩", "(x, y) → (x − 5, y − 4)", ([x, y]) => [x - 5, y - 4], () => ""],
      ["Rotate 90° ↺", "(x, y) → (−y, x)", ([x, y]) => [-y, x], () => ""],
      ["Rotate 180°", "(x, y) → (−x, −y)", ([x, y]) => [-x, -y], () => ""],
      ["Rotate 90° ↻", "(x, y) → (y, −x)", ([x, y]) => [y, -x], () => ""]];
    el.innerHTML = `<span class="ex-t">Move triangle ABC</span><div class="cells" role="group" aria-label="Transformation">${T.map((t, n) => `<button type="button" data-k="${n}" aria-pressed="${n === 0}">${t[0]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const S = [[1, 1], [4, 1], [1, 3]], L = ["A", "B", "C"];
    const draw = k => { const [nm, rule, f, extra] = T[k], I = S.map(f);
      $(".pic", el).innerHTML = plane(-6, 6, -6, 6, 240, P => ({ under: extra(P) + P.fill([...S, S[0]], "shade s2") + P.poly([...S, S[0]]) + P.fill([...I, I[0]]) + P.poly([...I, I[0]], "curve alt"), over: S.map((p, i) => P.dot(...p, false, L[i])).join("") + I.map((p, i) => P.dot(...p, true, L[i] + "′")).join("") }), "Triangle ABC and its image");
      $(".out", el).innerHTML = `<b>${nm}</b><br>${rule}<br>` + S.map((p, i) => `${L[i]}(${neg(p[0])}, ${neg(p[1])}) → ${L[i]}′(${neg(I[i][0])}, ${neg(I[i][1])})`).join("<br>") + `<br><small class="muted">${k < 3 ? "A reflection flips the order of the vertices." : "Same size, same shape, same order."}</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(+b.dataset.k); })); draw(0);
  },
  dilation(el) {
    el.innerHTML = `<span class="ex-t">Dilate about the origin</span><label>scale factor k = <input type="range" min="-1" max="2.5" step="0.25" value="2" data-v="k" aria-label="Scale factor"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const S = [[1, 1], [3, 1], [1, 2]], L = ["A", "B", "C"];
    const draw = () => { const k = +$('[data-v=k]', el).value, I = S.map(([x, y]) => [k * x, k * y]), f = v => neg(+v.toFixed(2));
      $(".pic", el).innerHTML = plane(-4, 8, -3, 6, 250, P => ({ under: S.map((p, i) => P.poly([[0, 0], Math.abs(k) >= 1 ? I[i] : p], "probe", true)).join("") + P.fill([...S, S[0]], "shade s2") + P.poly([...S, S[0]]) + (k ? P.fill([...I, I[0]]) + P.poly([...I, I[0]], "curve alt") : ""), over: P.dot(0, 0, false, "O", -16, 14) + S.map((p, i) => P.dot(...p, false, L[i])).join("") }), "Triangle and its dilation about the origin");
      const kind = k === 0 ? "every point collapses onto O" : Math.abs(k) > 1 ? "enlargement" : Math.abs(k) < 1 ? "reduction" : k === 1 ? "no change" : "same size, turned 180°";
      $(".out", el).innerHTML = `(x, y) → (${k}x, ${k}y)<br>` + S.map((p, i) => `${L[i]}(${p[0]}, ${p[1]}) → (${f(I[i][0])}, ${f(I[i][1])})`).join("<br>") + `<br><b>${kind}</b><br>Lengths × ${f(Math.abs(k))}, area × ${f(k * k)}`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  inscribed(el) {
    el.innerHTML = `<span class="ex-t">Inscribed angle vs central angle</span><label>arc AB = <input type="range" min="20" max="180" step="10" value="100" data-v="a" aria-label="Arc AB in degrees"></label><label>move P = <input type="range" min="0" max="100" step="5" value="50" data-v="p" aria-label="Position of P"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const arc = +$('[data-v=a]', el).value, s = +$('[data-v=p]', el).value / 100, r = 2.5, rad = d => d * Math.PI / 180;
      const a0 = -90 - arc / 2, a1 = -90 + arc / 2, A = [r * Math.cos(rad(a0)), r * Math.sin(rad(a0))], B = [r * Math.cos(rad(a1)), r * Math.sin(rad(a1))];
      const tp = a1 + 12 + s * (360 - arc - 24), Pp = [r * Math.cos(rad(tp)), r * Math.sin(rad(tp))];
      const circ = Array.from({ length: 121 }, (_, i) => [r * Math.cos(i * Math.PI / 60), r * Math.sin(i * Math.PI / 60)]);
      const arcPts = Array.from({ length: 31 }, (_, i) => { const t = rad(a0 + arc * i / 30); return [r * Math.cos(t), r * Math.sin(t)]; });
      $(".pic", el).innerHTML = plane(-3.2, 3.2, -3.2, 3.2, 230, P => ({ under: P.poly(circ, "curve alt") + P.poly(arcPts) + P.poly([A, [0, 0], B], "probe", true) + P.poly([A, Pp, B]), over: P.dot(0, 0, false, "O", 6, -6) + P.dot(...A, false, "A", -16, 14) + P.dot(...B, false, "B", 6, 14) + P.dot(...Pp, true, "P") }), "Circle with arc AB, central angle AOB and inscribed angle APB", 230);
      $(".out", el).innerHTML = `Arc AB = <b>${arc}°</b><br>Central ∠AOB = <b>${arc}°</b><br>Inscribed ∠APB = <b>${arc / 2}°</b><br><small class="muted">Move P: the inscribed angle does not change.</small>${arc === 180 ? "<br><span class=\"g\">Semicircle: the angle is 90°.</span>" : ""}`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  circeq(el) {
    el.innerHTML = `<span class="ex-t">Build a circle's equation</span><label>centre h = <input type="range" min="-4" max="4" step="1" value="2" data-v="h" aria-label="Centre x"></label><label>centre k = <input type="range" min="-4" max="4" step="1" value="-1" data-v="k" aria-label="Centre y"></label><label>radius r = <input type="range" min="1" max="5" step="1" value="3" data-v="r" aria-label="Radius"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const sg = (v, t) => v === 0 ? `${t}²` : `(${t} ${v > 0 ? "−" : "+"} ${Math.abs(v)})²`, tm = (c, t) => c === 0 ? "" : ` ${c > 0 ? "+" : "−"} ${Math.abs(c)}${t}`;
    const draw = () => { const h = +$('[data-v=h]', el).value, k = +$('[data-v=k]', el).value, r = +$('[data-v=r]', el).value;
      const pts = Array.from({ length: 121 }, (_, i) => [h + r * Math.cos(i * Math.PI / 60), k + r * Math.sin(i * Math.PI / 60)]), C = h * h + k * k - r * r;
      $(".pic", el).innerHTML = plane(-8, 8, -8, 8, 230, P => ({ under: P.poly(pts) + P.poly([[h, k], [h + r, k]], "probe", true), over: P.dot(h, k, false, `(${neg(h)}, ${neg(k)})`, -20, -8) }), "Circle with the chosen centre and radius");
      $(".out", el).innerHTML = `<b>${sg(h, "x")} + ${sg(k, "y")} = ${r * r}</b><br>Centre (${neg(h)}, ${neg(k)}), radius ${r}<br><small class="muted">Expanded: x² + y²${tm(-2 * h, "x")}${tm(-2 * k, "y")}${tm(C, "")} = 0</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  sqrtshift(el) {
    el.innerHTML = `<span class="ex-t">Explore y = a√(x − h) + k</span><label>a = <input type="range" min="-2" max="2" step="0.5" value="1" data-v="a" aria-label="a"></label><label>h = <input type="range" min="-4" max="4" step="1" value="1" data-v="h" aria-label="h"></label><label>k = <input type="range" min="-3" max="3" step="1" value="2" data-v="k" aria-label="k"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value, h = +$('[data-v=h]', el).value, k = +$('[data-v=k]', el).value;
      $(".pic", el).innerHTML = plane(-5, 9, -5, 7, 250, P => ({ under: P.fn(x => Math.sqrt(Math.max(0, x)), 0, 9, 120, "curve alt", true) + P.fn(x => a * Math.sqrt(Math.max(0, x - h)) + k, h, 9, 160), over: P.dot(h, k, false, `(${neg(h)}, ${neg(k)})`) }), "Graph of a transformed square-root function and the parent y = √x", 215);
      const hs = h === 0 ? "x" : `x ${h > 0 ? "−" : "+"} ${Math.abs(h)}`, ks = k === 0 ? "" : ` ${k > 0 ? "+" : "−"} ${Math.abs(k)}`, as = a === 1 ? "" : a === -1 ? "−" : a;
      $(".out", el).innerHTML = `y = ${as}√(${hs})${ks}<br>Starts at (${neg(h)}, ${neg(k)})<br>Domain: <b>x ≥ ${neg(h)}</b><br>Range: <b>${a > 0 ? `y ≥ ${neg(k)}` : a < 0 ? `y ≤ ${neg(k)}` : `y = ${neg(k)}`}</b>${a < 0 ? "<br><small class=\"muted\">a &lt; 0 flips the graph down.</small>" : ""}`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  radeq(el) {
    el.innerHTML = `<span class="ex-t">Solve √(x + b) = x + c by graph</span><label>b = <input type="range" min="-2" max="6" step="1" value="2" data-v="b" aria-label="b"></label><label>c = <input type="range" min="-3" max="3" step="1" value="0" data-v="c" aria-label="c"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const b = +$('[data-v=b]', el).value, c = +$('[data-v=c]', el).value, B = 2 * c - 1, C = c * c - b, D = B * B - 4 * C, f = v => neg(+v.toFixed(2));
      const roots = D < 0 ? [] : D === 0 ? [-B / 2] : [(-B - Math.sqrt(D)) / 2, (-B + Math.sqrt(D)) / 2];
      const good = roots.filter(x => x + c >= -1e-9 && x + b >= -1e-9), bad = roots.filter(x => !(x + c >= -1e-9 && x + b >= -1e-9));
      $(".pic", el).innerHTML = plane(-5, 7, -4, 5, 250, P => ({ under: P.fn(x => Math.sqrt(Math.max(0, x + b)), -b, 7, 160) + P.fn(x => x + c, -5, 7, 2, "curve alt"), over: good.map(x => P.dot(x, x + c, false, `x = ${f(x)}`)).join("") + bad.map(x => P.dot(x, x + c, true, `x = ${f(x)} ✗`, -50, 16)).join("") }), "Graph of a square-root curve and a line; their crossing is the solution", 200);
      const sb = b === 0 ? "x" : `x ${b > 0 ? "+" : "−"} ${Math.abs(b)}`, sc = c === 0 ? "x" : `x ${c > 0 ? "+" : "−"} ${Math.abs(c)}`;
      $(".out", el).innerHTML = `√(${sb}) = ${sc}<br>Squaring gives ${roots.length ? roots.map(x => `x = ${f(x)}`).join(" or ") : "no real roots"}.<br>${good.length ? `<span class="g">Solution: x = ${good.map(f).join(", ")}</span>` : `<span class="b">No solution</span>`}${bad.length ? `<br><span class="b">Extraneous: x = ${bad.map(f).join(", ")}</span> (there ${sc} is negative, but a square root is not)` : ""}`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  ratsimp(el) {
    el.innerHTML = `<span class="ex-t">Cancel a factor, keep the hole</span><label>a = <input type="range" min="1" max="4" step="1" value="3" data-v="a" aria-label="a"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value;
      $(".pic", el).innerHTML = plane(-6, 6, -9, 4, 240, P => ({ under: P.fn(x => x - a, -6, 6, 2), over: P.dot(-a, -2 * a, true, `hole (−${a}, −${2 * a})`, 8, 16) }), "Graph of a straight line with an open circle where the cancelled factor is zero", 220);
      $(".out", el).innerHTML = `(x² − ${a * a}) / (x + ${a})<br>= (x − ${a})(x + ${a}) / (x + ${a})<br>= <b>x − ${a}</b>, for x ≠ −${a}<br><small class="muted">The graph is the line y = x − ${a} with a hole at x = −${a}, where the original was 0/0.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  ratgraph(el) {
    el.innerHTML = `<span class="ex-t">Explore y = a/(x − h) + k</span><label>a = <input type="range" min="-4" max="4" step="1" value="2" data-v="a" aria-label="a"></label><label>h = <input type="range" min="-3" max="3" step="1" value="1" data-v="h" aria-label="h"></label><label>k = <input type="range" min="-3" max="3" step="1" value="-1" data-v="k" aria-label="k"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value || 1, h = +$('[data-v=h]', el).value, k = +$('[data-v=k]', el).value, f = x => a / (x - h) + k, cl = y => Math.max(-8, Math.min(8, y));
      $(".pic", el).innerHTML = plane(-7, 7, -7, 7, 240, P => ({ under: P.poly([[h, -7], [h, 7]], "probe", true) + P.poly([[-7, k], [7, k]], "probe", true) + P.fn(x => cl(f(x)), -7, h - 0.02, 200) + P.fn(x => cl(f(x)), h + 0.02, 7, 200), over: "" }), "Graph of a rational function with its two asymptotes dashed", 230);
      const hs = h === 0 ? "x" : `x ${h > 0 ? "−" : "+"} ${Math.abs(h)}`, ks = k === 0 ? "" : ` ${k > 0 ? "+" : "−"} ${Math.abs(k)}`;
      $(".out", el).innerHTML = `y = ${neg(a)}/(${hs})${ks}<br>Vertical asymptote <b>x = ${neg(h)}</b><br>Horizontal asymptote <b>y = ${neg(k)}</b><br>Domain: all x except ${neg(h)}<br>Range: all y except ${neg(k)}<br><small class="muted">${a < 0 ? "a &lt; 0: branches in the other two corners." : "a &gt; 0: branches top-right and bottom-left."}</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  seqplot(el) {
    el.innerHTML = `<span class="ex-t">Arithmetic or geometric?</span><div class="cells" role="group" aria-label="Type"><button type="button" data-k="a" aria-pressed="true">Arithmetic</button><button type="button" data-k="g" aria-pressed="false">Geometric</button></div><label>first term = <input type="range" min="1" max="8" step="1" value="2" data-v="a" aria-label="First term"></label><label>d or r = <input type="range" min="-3" max="3" step="0.5" value="1.5" data-v="d" aria-label="Common difference or ratio"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let k = "a";
    const draw = () => { const a = +$('[data-v=a]', el).value, d = +$('[data-v=d]', el).value, f = v => neg(+v.toFixed(3));
      const t = Array.from({ length: 8 }, (_, i) => k === "a" ? a + i * d : a * d ** i), S = t.reduce((s, v) => s + v, 0);
      const lo = Math.min(0, ...t), hi = Math.max(1, ...t), pad = (hi - lo) * 0.1 + 0.5;
      $(".pic", el).innerHTML = plane(0, 9, lo - pad, hi + pad, 250, P => ({ under: "", over: t.map((v, i) => P.dot(i + 1, v)).join("") }), "Dot plot of the first 8 terms", 200);
      const inf = k === "g" && Math.abs(d) < 1 ? `<br>Infinite sum = a/(1 − r) = <b>${f(a / (1 - d))}</b>` : k === "g" ? `<br><small class="muted">|r| ≥ 1: the infinite series has no sum.</small>` : "";
      $(".out", el).innerHTML = `${t.slice(0, 5).map(f).join(", ")}, …<br>${k === "a" ? `aₙ = ${a} + (n − 1)(${f(d)})` : `aₙ = ${a} · (${f(d)})ⁿ⁻¹`}<br>Sum of 8 terms = <b>${f(S)}</b>${inf}<br><small class="muted">${k === "a" ? "Arithmetic dots lie on a straight line." : "Geometric dots curve, or flip sign if r &lt; 0."}</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); k = b.dataset.k; draw(); }));
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  pascal(el) {
    el.innerHTML = `<span class="ex-t">Expand (a + b)ⁿ with Pascal's triangle</span><label>n = <input type="range" min="1" max="8" step="1" value="4" data-v="n" aria-label="Power n"></label><div class="ex-row"><div class="pic pas"></div><p class="out"></p></div>`;
    const C = (n, r) => { let v = 1; for (let i = 1; i <= r; i++) v = v * (n - i + 1) / i; return Math.round(v); };
    const sup = s => String(s).replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]), pw = (v, p) => p === 0 ? "" : p === 1 ? v : v + sup(p);
    const draw = () => { const n = +$('[data-v=n]', el).value;
      $(".pic", el).innerHTML = `<div style="text-align:center;line-height:1.9;font-variant-numeric:tabular-nums">` + Array.from({ length: n + 1 }, (_, r) => `<div>${Array.from({ length: r + 1 }, (_, k) => `<span style="display:inline-block;min-width:2.2em;${r === n ? "font-weight:700;color:var(--course-accent-text,inherit)" : "opacity:.7"}">${C(r, k)}</span>`).join("")}</div>`).join("") + `</div>`;
      const terms = Array.from({ length: n + 1 }, (_, k) => { const c = C(n, k); return `${c === 1 ? "" : c}${pw("a", n - k)}${pw("b", k)}`; });
      $(".out", el).innerHTML = `(a + b)${sup(n)} =<br><b>${terms.join(" + ")}</b><br><small class="muted">${n + 1} terms. Powers of a go down, powers of b go up, and each term's powers add to ${n}. Coefficients sum to 2${sup(n)} = ${2 ** n}.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  dicegrid(el) {
    el.innerHTML = `<span class="ex-t">Two dice: count the outcomes</span><label>sum = <input type="range" min="2" max="12" step="1" value="7" data-v="s" aria-label="Target sum"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const s = +$('[data-v=s]', el).value; let n = 0, h = `<table style="border-collapse:collapse;font-variant-numeric:tabular-nums;margin:auto"><tr><th style="padding:3px 6px">+</th>${[1, 2, 3, 4, 5, 6].map(b => `<th style="padding:3px 6px">${b}</th>`).join("")}</tr>`;
      for (let a = 1; a <= 6; a++) { h += `<tr><th style="padding:3px 6px">${a}</th>`; for (let b = 1; b <= 6; b++) { const hit = a + b === s; n += hit; h += `<td style="padding:3px 8px;text-align:center;border:1px solid var(--brand-border,#ddd);${hit ? "background:var(--course-accent,#DB2777);color:#fff;font-weight:700" : ""}">${a + b}</td>`; } h += "</tr>"; }
      $(".pic", el).innerHTML = h + "</table>";
      const g = (a, b) => b ? g(b, a % b) : a, d = g(n, 36);
      $(".out", el).innerHTML = `Sum ${s}: <b>${n}</b> of 36 outcomes<br>P = ${n}/36${d > 1 ? ` = <b>${n / d}/${36 / d}</b>` : ""}<br>P(not ${s}) = ${36 - n}/36<br><small class="muted">7 is the most likely sum: 6 ways.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  venn2(el) {
    el.innerHTML = `<span class="ex-t">Two events: overlap and independence</span><label>P(A) = <input type="range" min="0.1" max="0.8" step="0.05" value="0.5" data-v="a" aria-label="P of A"></label><label>P(B) = <input type="range" min="0.1" max="0.8" step="0.05" value="0.4" data-v="b" aria-label="P of B"></label><label>P(A and B) = <input type="range" min="0" max="0.8" step="0.05" value="0.2" data-v="c" aria-label="P of A and B"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value, b = +$('[data-v=b]', el).value; let c = Math.min(+$('[data-v=c]', el).value, a, b); c = Math.max(c, a + b - 1, 0);
      const f = v => +v.toFixed(3), ra = Math.sqrt(a) * 2.4, rb = Math.sqrt(b) * 2.4, gap = (ra + rb) * (1 - c / Math.min(a, b) * 0.85);
      const circ = (cx, r) => Array.from({ length: 73 }, (_, i) => [cx + r * Math.cos(i * Math.PI / 36), r * Math.sin(i * Math.PI / 36)]), xa = -gap / 2, xb = gap / 2;
      $(".pic", el).innerHTML = plane(-4.6, 4.6, -3, 3, 240, P => ({ under: P.fill([[-4.5, -2.9], [4.5, -2.9], [4.5, 2.9], [-4.5, 2.9]], "shade s2") + P.fill(circ(xa, ra)) + P.poly(circ(xa, ra)) + P.fill(circ(xb, rb)) + P.poly(circ(xb, rb), "curve alt"), over: `<text class="lab" x="${P.X(xa - ra * 0.6).toFixed(1)}" y="${P.Y(0).toFixed(1)}">A</text><text class="lab" x="${P.X(xb + rb * 0.4).toFixed(1)}" y="${P.Y(0).toFixed(1)}">B</text>` }), "Venn diagram of events A and B", 160);
      const ind = Math.abs(a * b - c) < 1e-9;
      $(".out", el).innerHTML = `P(A and B) = ${f(c)}<br>P(A or B) = ${f(a)} + ${f(b)} − ${f(c)} = <b>${f(a + b - c)}</b><br>P(A | B) = ${f(c)} ÷ ${f(b)} = <b>${f(c / b)}</b><br>P(A) × P(B) = ${f(a * b)}: <span class="${ind ? "g" : "b"}">${ind ? "independent" : "not independent"}</span>${c === 0 ? "<br><span class=\"g\">No overlap: mutually exclusive</span>" : ""}`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  demoivre(el) {
    el.innerHTML = `<span class="ex-t">Powers of z = r(cos θ + i sin θ)</span><label>r = <input type="range" min="0.8" max="1.3" step="0.05" value="1.1" data-v="r" aria-label="Modulus"></label><label>θ = <input type="range" min="10" max="90" step="5" value="30" data-v="t" aria-label="Argument in degrees"></label><label>power n = <input type="range" min="1" max="8" step="1" value="4" data-v="n" aria-label="Power"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const r = +$('[data-v=r]', el).value, t = +$('[data-v=t]', el).value, n = +$('[data-v=n]', el).value, rad = d => d * Math.PI / 180, f = v => neg(+v.toFixed(2));
      const pts = Array.from({ length: n }, (_, k) => { const m = r ** (k + 1), a = rad(t * (k + 1)); return [m * Math.cos(a), m * Math.sin(a)]; });
      const L = Math.max(1.3, ...pts.map(p => Math.hypot(...p))) * 1.1, unit = Array.from({ length: 73 }, (_, i) => [Math.cos(i * Math.PI / 36), Math.sin(i * Math.PI / 36)]);
      $(".pic", el).innerHTML = plane(-L, L, -L, L, 240, P => ({ under: P.poly(unit, "probe", true) + pts.map(p => P.poly([[0, 0], p], "curve alt")).join(""), over: pts.map((p, k) => P.dot(...p, k === n - 1, k === 0 ? "z" : k === n - 1 ? `z${"⁰¹²³⁴⁵⁶⁷⁸⁹"[n]}` : "")).join("") }), "Complex plane with z and its powers; dashed unit circle", 240);
      const ang = ((t * n) % 360 + 360) % 360, m = r ** n, z = pts[n - 1];
      $(".out", el).innerHTML = `z = ${r}(cos ${t}° + i sin ${t}°)<br>z${"⁰¹²³⁴⁵⁶⁷⁸⁹"[n]} = ${f(m)}(cos ${t * n}° + i sin ${t * n}°)<br>≈ <b>${f(z[0])} ${z[1] < 0 ? "−" : "+"} ${f(Math.abs(z[1]))}i</b><br><small class="muted">Multiply the modulus by itself n times, multiply the angle by n${t * n >= 360 ? ` (${t * n}° is ${ang}° after full turns)` : ""}.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  spread(el) {
    el.innerHTML = `<span class="ex-t">Shift, stretch or add an outlier</span><label>add to every value = <input type="range" min="0" max="10" step="1" value="0" data-v="s" aria-label="Shift"></label><label>multiply every value by = <input type="range" min="1" max="3" step="0.5" value="1" data-v="m" aria-label="Scale"></label><label>outlier = <input type="range" min="9" max="40" step="1" value="9" data-v="o" aria-label="Largest value"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const s = +$('[data-v=s]', el).value, m = +$('[data-v=m]', el).value, o = +$('[data-v=o]', el).value;
      const d = [2, 4, 4, 4, 5, 5, 7, o].map(v => v * m + s), n = d.length, mean = d.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / n), srt = [...d].sort((a, b) => a - b), med = (srt[3] + srt[4]) / 2, f = v => +v.toFixed(2), top = Math.max(30, ...d) + 3;
      const cnt = {}, T = Math.ceil(top / 10); $(".pic", el).innerHTML = plane(0, T, 0.2, 5, 270, P => ({ under: P.poly([[mean / 10, 0], [mean / 10, 4.6]], "curve alt") + P.poly([[med / 10, 0], [med / 10, 4.6]], "probe", true), over: d.map(v => { cnt[v] = (cnt[v] || 0) + 1; return P.dot(v / 10, cnt[v] * 0.8); }).join("") + Array.from({ length: T + 1 }, (_, k) => k % 2 ? "" : `<text class="tick" x="${P.X(k).toFixed(1)}" y="${(P.Y(0.2) + 12).toFixed(1)}" text-anchor="middle">${k * 10}</text>`).join("") }), "Dot plot of the data with the mean (solid) and median (dashed)", 160);
      $(".out", el).innerHTML = `Data: ${d.map(f).join(", ")}<br>Mean <b>${f(mean)}</b> (solid line), median <b>${f(med)}</b> (dashed)<br>Standard deviation <b>${f(sd)}</b><br><small class="muted">Adding moves the centre only. Multiplying stretches the spread. An outlier pulls the mean, not the median.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  binom(el) {
    el.innerHTML = `<span class="ex-t">Binomial distribution</span><label>trials n = <input type="range" min="1" max="20" step="1" value="10" data-v="n" aria-label="Number of trials"></label><label>success p = <input type="range" min="0.05" max="0.95" step="0.05" value="0.3" data-v="p" aria-label="Probability of success"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const C = (n, r) => { let v = 1; for (let i = 1; i <= r; i++) v = v * (n - i + 1) / i; return v; };
    const draw = () => { const n = +$('[data-v=n]', el).value, p = +$('[data-v=p]', el).value, pr = Array.from({ length: n + 1 }, (_, k) => C(n, k) * p ** k * (1 - p) ** (n - k)), mx = Math.max(...pr), f = v => +v.toFixed(3);
      const H = 4 / mx;
      $(".pic", el).innerHTML = plane(-0.8, n + 0.8, 0.15, 4.6, 260, P => ({ under: pr.map((q, k) => P.fill([[k - 0.4, 0], [k + 0.4, 0], [k + 0.4, q * H], [k - 0.4, q * H]])).join("") + P.poly([[n * p, 0], [n * p, 4.5]], "curve alt"), over: Array.from({ length: n + 1 }, (_, k) => n <= 10 || k % 2 === 0 ? `<text class="tick" x="${P.X(k).toFixed(1)}" y="${(P.Y(0.15) + 12).toFixed(1)}" text-anchor="middle">${k}</text>` : "").join("") }), "Bar chart of the binomial probabilities, with a line at the mean", 170);
      const k0 = pr.indexOf(mx);
      $(".out", el).innerHTML = `Mean np = <b>${f(n * p)}</b> (line)<br>Variance np(1 − p) = <b>${f(n * p * (1 - p))}</b><br>SD = ${f(Math.sqrt(n * p * (1 - p)))}<br>Most likely: X = ${k0}, P ≈ ${f(mx)}<br><small class="muted">p = 0.5 gives a symmetric shape.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  truthtab(el) {
    const F = { and: ["p and q", (p, q) => p && q], or: ["p or q", (p, q) => p || q], imp: ["if p, then q", (p, q) => !p || q], conv: ["if q, then p", (p, q) => !q || p], inv: ["if not p, then not q", (p, q) => p || !q], contra: ["if not q, then not p", (p, q) => q || !p], iff: ["p if and only if q", (p, q) => p === q] };
    el.innerHTML = `<span class="ex-t">Truth table: pick a statement</span><div class="cells" role="group" aria-label="Statement">${Object.entries(F).map(([k, v], i) => `<button type="button" data-f="${k}" aria-pressed="${i === 2}">${v[0]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const T = b => b ? "T" : "F";
    const draw = k => { const [name, f] = F[k], rows = [[true, true], [true, false], [false, true], [false, false]], col = rows.map(([p, q]) => f(p, q));
      $(".pic", el).innerHTML = `<table class="tt" style="border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums"><tr><th style="padding:4px 12px">p</th><th style="padding:4px 12px">q</th><th style="padding:4px 12px">${name}</th></tr>` + rows.map(([p, q], i) => `<tr><td>${T(p)}</td><td>${T(q)}</td><td style="font-weight:700;${col[i] ? "" : "color:#DC2626"}">${T(col[i])}</td></tr>`).join("") + `</table>`;
      const same = Object.entries(F).filter(([j, g]) => j !== k && rows.every(([p, q], i) => g[1](p, q) === col[i])).map(([, g]) => g[0]);
      $(".out", el).innerHTML = `False in ${col.filter(c => !c).length} of 4 rows.` + (same.length ? `<br><b>Same column as: ${same.join(", ")}</b>, so they are equivalent.` : `<br><small class="muted">No other statement here has the same column.</small>`); };
    $$("[data-f]", el).forEach(b => b.addEventListener("click", () => { $$("[data-f]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(b.dataset.f); })); draw("imp");
  },
  proofsteps(el) {
    const P = [
      { t: "Prove: if 3x − 7 = 11, then x = 6", s: [["3x − 7 = 11", "Given"], ["3x = 18", "Addition property of equality"], ["x = 6", "Division property of equality"]] },
      { t: "Prove: if B is between A and C and AB = BC, then AC = 2AB", s: [["B is between A and C, AB = BC", "Given"], ["AC = AB + BC", "Segment addition postulate"], ["AC = AB + AB", "Substitution property"], ["AC = 2AB", "Simplify (distributive property)"]] },
      { t: "Prove: vertical angles ∠1 and ∠3 are congruent", s: [["∠1 and ∠3 are vertical angles", "Given"], ["m∠1 + m∠2 = 180°, m∠2 + m∠3 = 180°", "Linear pair: supplementary"], ["m∠1 + m∠2 = m∠2 + m∠3", "Substitution (transitive) property"], ["m∠1 = m∠3", "Subtraction property of equality"]] }];
    const R = ["Given", "Addition property of equality", "Division property of equality", "Segment addition postulate", "Substitution property", "Simplify (distributive property)", "Linear pair: supplementary", "Substitution (transitive) property", "Subtraction property of equality"];
    el.innerHTML = `<span class="ex-t">Two-column proof: pick the reason for each step</span><div class="cells" role="group" aria-label="Proof">${P.map((p, i) => `<button type="button" data-p="${i}" aria-pressed="${i === 0}">Proof ${i + 1}</button>`).join("")}</div><div class="pf"></div><p class="out"></p>`;
    let cur = 0, ok = [];
    const draw = () => { const p = P[cur], n = ok.filter(Boolean).length;
      $(".pf", el).innerHTML = `<p><b>${p.t}</b></p><table style="border-collapse:collapse;width:100%"><tr><th style="text-align:left;padding:4px 8px">Statement</th><th style="text-align:left;padding:4px 8px">Reason</th></tr>` + p.s.map(([st, r], i) => `<tr style="border-top:1px solid currentColor;border-color:rgba(127,127,127,.3)"><td style="padding:6px 8px">${i + 1}. ${st}</td><td style="padding:6px 8px">${ok[i] ? `<b>✓ ${r}</b>` : i === n ? `<select aria-label="Reason for step ${i + 1}" data-i="${i}"><option value="">Choose a reason…</option>${R.map(x => `<option>${x}</option>`).join("")}</select>` : `<span class="muted">…</span>`}</td></tr>`).join("") + `</table>`;
      $(".out", el).innerHTML = n === p.s.length ? `<b>Proof complete.</b> Each step follows from the one before by a named rule.` : `Step ${n + 1} of ${p.s.length}.`;
      const s = $("select", el); if (s) s.addEventListener("change", () => { if (s.value === p.s[n][1]) { ok[n] = true; draw(); } else { $(".out", el).innerHTML = `Not quite: “${s.value}” does not explain step ${n + 1}. Look at what changed from the line above.`; } }); };
    $$("[data-p]", el).forEach(b => b.addEventListener("click", () => { $$("[data-p]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); cur = +b.dataset.p; ok = []; draw(); })); draw();
  },
  phymeasure(el) {
    el.innerHTML = `<span class="ex-t">Measure the rod: pick a ruler, then move your eye</span><div class="btns" role="group" aria-label="Ruler"><button type="button" data-r="1" aria-pressed="false">cm marks only</button><button type="button" data-r="0.1" aria-pressed="true">mm marks</button></div><label>eye position = <input type="range" min="-40" max="40" step="1" value="0" data-v="e" aria-label="Eye position, left to right"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let res = 0.1; const L = 4.37;
    const draw = () => { const e = +$('[data-v=e]', el).value, shift = e / 40 * 0.25, seen = L + shift, S = 60, x0 = 20;
      let t = ""; for (let k = 0; k <= 50; k++) { const big = k % 10 === 0; if (res === 1 && !big) continue; const x = x0 + k * S / 10; t += `<line class="thin" x1="${x}" y1="80" x2="${x}" y2="${80 + (big ? 14 : k % 5 ? 6 : 10)}"/>` + (big ? `<text class="tick" x="${x}" y="108" text-anchor="middle">${k / 10}</text>` : ""); }
      const ex = x0 + L * S, eyeX = ex + e * 2.2;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 340 120" role="img" aria-label="Rod above a ruler, with a line of sight from the eye"><rect class="obj" x="${x0}" y="40" width="${L * S}" height="14" rx="3"/><line class="wire" x1="${x0}" y1="80" x2="${x0 + 5 * S}" y2="80"/>${t}<line class="ray dash" x1="${eyeX}" y1="4" x2="${(ex + (ex - eyeX) * 0.9).toFixed(1)}" y2="80"/><circle class="dot" cx="${eyeX}" cy="6" r="5"/><text class="lab" x="${eyeX + 9}" y="10">eye</text></svg>`;
      const p = res / 2, dec = res === 1 ? 1 : 2, rd = (Math.round(seen / (res / 10)) * (res / 10)).toFixed(dec);
      $(".out", el).innerHTML = `You read <b>${rd} ± ${p} cm</b><br>${Math.abs(e) < 4 ? `<span class="g">Eye straight above the end: no parallax.</span>` : `<span class="b">Parallax: reading is ${shift > 0 ? "too big" : "too small"} by about ${Math.abs(shift).toFixed(2)} cm.</span>`}<br><small class="muted">Precision = half the smallest division. Finer marks give a more precise reading; reading straight on keeps it accurate.</small>`; };
    $$("[data-r]", el).forEach(b => b.addEventListener("click", () => { $$("[data-r]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); res = +b.dataset.r; draw(); }));
    $('[data-v=e]', el).addEventListener("input", draw); draw();
  },
  phymotion(el) {
    el.innerHTML = `<span class="ex-t">Drive the car, watch the position–time graph</span><label>start position d₀ = <input type="range" min="-20" max="20" step="5" value="-10" data-v="d" aria-label="Start position in metres"></label><label>velocity v = <input type="range" min="-5" max="5" step="1" value="3" data-v="v" aria-label="Velocity in metres per second"></label><div class="btns"><button type="button" class="play">▶ Play 10 s</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let t = 10, raf = 0;
    const draw = () => { const d0 = +$('[data-v=d]', el).value, v = +$('[data-v=v]', el).value, d = x => d0 + v * x, dt = d(t), clamp = x => Math.max(-70, Math.min(70, x));
      const track = `<svg class="fig" viewBox="0 0 300 54" role="img" aria-label="Track from −70 m to 70 m with the car at ${dt} m"><line class="wire" x1="10" y1="40" x2="290" y2="40"/>${[-60, -30, 0, 30, 60].map(k => `<line class="thin" x1="${150 + k * 2}" y1="36" x2="${150 + k * 2}" y2="44"/><text class="tick" x="${150 + k * 2}" y="53" text-anchor="middle">${neg(k)}</text>`).join("")}<rect class="obj" x="${(150 + clamp(dt) * 2 - 12).toFixed(1)}" y="22" width="24" height="12" rx="4"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(k => k <= t).map(k => `<circle class="dot" cx="${(150 + clamp(d(k)) * 2).toFixed(1)}" cy="14" r="2.6"/>`).join("")}</svg>`;
      const g = plane(-0.5, 10.5, -7, 7, 260, P => ({ under: P.fn(x => d(x) / 10, 0, t, 60) + P.poly([[t, -7], [t, 7]], "probe", true), over: P.dot(t, dt / 10) + `<text class="tick" x="${P.X(10.4)}" y="${P.Y(0) - 5}" text-anchor="end">t (s)</text><text class="tick" x="${P.X(0) + 4}" y="${P.Y(6.6)}">d (×10 m)</text>` }), "Position–time graph of the car", 200);
      $(".pic", el).innerHTML = track + g;
      $(".out", el).innerHTML = `t = ${t.toFixed(1)} s · d = <b>${neg(+dt.toFixed(1))} m</b><br>Slope of the graph = velocity = <b>${neg(v)} m/s</b><br>${v === 0 ? "Flat line: at rest." : v > 0 ? "Rising line: moving in the + direction." : "Falling line: moving in the − direction."}<br><small class="muted">The dots above the track are a motion diagram: one dot per second. Equal gaps mean constant velocity.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s = simNow(el); const step = n => { t = Math.min(10, (n - s) / 500); draw(); if (t < 10) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { simCancel(el, raf); t = 10; draw(); })); draw();
  },
  phyaccel(el) {
    el.innerHTML = `<span class="ex-t">Set v₀ and a, then play: area = displacement, slope = acceleration</span><label>v₀ = <input type="range" min="-10" max="20" step="1" value="0" data-v="v" aria-label="Starting velocity in m/s"></label><label>a = <input type="range" min="-10" max="10" step="1" value="2" data-v="a" aria-label="Acceleration in m/s squared"></label><div class="btns"><button type="button" class="play">▶ Play 4 s</button><button type="button" class="up">Throw up at 20 m/s (a = −g)</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let t = 4, raf = 0;
    const draw = () => { const v0 = +$('[data-v=v]', el).value, a = +$('[data-v=a]', el).value, v = x => v0 + a * x, d = x => v0 * x + a * x * x / 2, S = 5;
      const g = plane(-0.3, 4.3, -6, 6, 240, P => ({ under: P.fill([[0, 0], ...Array.from({ length: 41 }, (_, i) => [t * i / 40, v(t * i / 40) / S]), [t, 0]]) + P.fn(x => v(x) / S, 0, 4, 40, "curve alt", true) + P.fn(x => v(x) / S, 0, t, 40), over: P.dot(t, v(t) / S) + `<text class="tick" x="${P.X(4.3)}" y="${P.Y(0) - 5}" text-anchor="end">t (s)</text><text class="tick" x="${P.X(0) + 4}" y="${P.Y(5.6)}">v (×5 m/s)</text>` }), "Velocity–time graph with the area under it shaded", 200);
      $(".pic", el).innerHTML = g;
      $(".out", el).innerHTML = `t = ${t.toFixed(1)} s<br>v = v₀ + at = <b>${neg(+v(t).toFixed(1))} m/s</b><br>Δd = v₀t + ½at² = <b>${neg(+d(t).toFixed(1))} m</b> (shaded area; below the axis counts as negative)<br><small class="muted">${a === 0 ? "a = 0: flat line, constant velocity." : v0 !== 0 && Math.sign(a) !== Math.sign(v0) ? "a opposes v₀: the object slows down, stops where the line crosses the axis, then speeds up the other way." : "a and v₀ the same way: speeding up."}</small>`; };
    const play = () => { simCancel(el, raf); const s = simNow(el); const step = n => { t = Math.min(4, (n - s) / 800); draw(); if (t < 4) raf = simRAF(el, step); }; raf = simRAF(el, step); };
    $(".play", el).addEventListener("click", play);
    $(".up", el).addEventListener("click", () => { $('[data-v=v]', el).value = 20; $('[data-v=a]', el).value = -10; play(); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { simCancel(el, raf); t = 4; draw(); })); draw();
  },
  phylift(el) {
    el.innerHTML = `<span class="ex-t">Stand on a scale in a lift</span><label>mass m = <input type="range" min="40" max="100" step="10" value="60" data-v="m" aria-label="Mass in kg"></label><label>lift acceleration a (up +) = <input type="range" min="-10" max="5" step="1" value="0" data-v="a" aria-label="Acceleration of the lift in m/s squared, upward positive"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const m = +$('[data-v=m]', el).value, a = +$('[data-v=a]', el).value, g = 10, W = m * g, N = m * (g + a), sc = 70 / 1500;
      const nL = Math.max(0, N * sc), wL = W * sc, ar = (x, y1, y2, c, lab) => { const d = y2 > y1 ? 1 : -1; return Math.abs(y2 - y1) < 2 ? "" : `<line class="vec ${c}" x1="${x}" y1="${y1}" x2="${x}" y2="${y2 - d * 8}"/><polygon class="ah ${c}" points="${x},${y2} ${x - 5},${y2 - d * 9} ${x + 5},${y2 - d * 9}"/><text class="lab" x="${x + 9}" y="${(y1 + y2) / 2}">${lab}</text>`; };
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 200" role="img" aria-label="Person on a scale in a lift, with weight and normal force arrows"><rect class="oval" x="30" y="20" width="120" height="170" rx="6"/><line class="thin" x1="90" y1="0" x2="90" y2="20"/><rect class="solid" x="62" y="168" width="56" height="10" rx="2"/><circle class="obj" cx="90" cy="80" r="11"/><rect class="obj" x="78" y="93" width="24" height="56" rx="8"/><line class="wire" x1="84" y1="149" x2="84" y2="168"/><line class="wire" x1="96" y1="149" x2="96" y2="168"/>${ar(200, 110, 110 + wL, "v2", "W = " + W + " N")}${ar(200, 110, 110 - nL, "", "N = " + N + " N")}${a ? ar(20, 110, 110 - a * 6, "v3", "a") : ""}</svg>`;
      const mot = a > 0 ? "speeding up going up, or slowing down going down" : a < 0 ? (a === -10 ? "in free fall (cable cut!)" : "speeding up going down, or slowing down going up") : "at rest or moving at constant speed";
      $(".out", el).innerHTML = `Scale reads N = m(g + a) = <b>${N} N</b><br>True weight mg = ${W} N<br>${N > W ? `<span class="b">Feels heavier</span>` : N < W ? `<span class="b">Feels lighter</span>` : `<span class="g">Reads true weight</span>`}${N === 0 ? " · weightless" : ""}<br><small class="muted">a = ${neg(a)} m/s²: the lift is ${mot}. The scale shows the normal force, not your weight.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phyincline(el) {
    el.innerHTML = `<span class="ex-t">Block on a slope: tilt it and change the friction</span><label>angle θ = <input type="range" min="0" max="60" step="5" value="30" data-v="t" aria-label="Slope angle in degrees"></label><label>μ (static = kinetic) = <input type="range" min="0" max="1" step="0.1" value="0.3" data-v="u" aria-label="Coefficient of friction"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const th = +$('[data-v=t]', el).value, mu = +$('[data-v=u]', el).value, r = th * Math.PI / 180, g = 10, m = 2, W = m * g, par = W * Math.sin(r), N = W * Math.cos(r), fmax = mu * N, slides = par > fmax + 1e-9, a = slides ? (par - fmax) / m : 0, f = v => +v.toFixed(1);
      const L = 220, x0 = 20, y0 = 170, x1 = x0 + L * Math.cos(r), y1 = y0 - L * Math.sin(r), cx = x0 + 0.55 * L * Math.cos(r), cy = y0 - 0.55 * L * Math.sin(r), ux = Math.cos(r), uy = -Math.sin(r), nx = -Math.sin(r), ny = -Math.cos(r);
      const bx = cx + nx * 16, by = cy + ny * 16, s = 3.2;
      const ar = (x, y, dx, dy, c, lab) => { const x2 = x + dx, y2 = y + dy, l = Math.hypot(dx, dy); if (l < 3) return ""; const ex = dx / l, ey = dy / l; return `<line class="vec ${c}" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x2 - ex * 7).toFixed(1)}" y2="${(y2 - ey * 7).toFixed(1)}"/><polygon class="ah ${c}" points="${x2.toFixed(1)},${y2.toFixed(1)} ${(x2 - ex * 9 - ey * 4.5).toFixed(1)},${(y2 - ey * 9 + ex * 4.5).toFixed(1)} ${(x2 - ex * 9 + ey * 4.5).toFixed(1)},${(y2 - ey * 9 - ex * 4.5).toFixed(1)}"/><text class="lab" x="${(x2 + 4).toFixed(1)}" y="${(y2 - 4).toFixed(1)}">${lab}</text>`; };
      const fr = slides ? fmax : par;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 190" role="img" aria-label="Block on a slope at ${th} degrees with weight, normal and friction arrows"><polygon class="solid" points="${x0},${y0} ${x1.toFixed(1)},${y0} ${x1.toFixed(1)},${y1.toFixed(1)}"/><g transform="rotate(${-th} ${bx.toFixed(1)} ${by.toFixed(1)})"><rect class="obj" x="${(bx - 18).toFixed(1)}" y="${(by - 16).toFixed(1)}" width="36" height="32" rx="3"/></g>${ar(bx, by, 0, W * s, "v2", "mg")}${ar(bx, by, -nx * 0 + nx * N * s, ny * N * s, "", "N")}${ar(bx, by, ux * fr * s, uy * fr * s, "v3", "f")}<text class="lab" x="${x1 - 30}" y="${y0 - 6}">${th}°</text></svg>`;
      $(".out", el).innerHTML = `Along the slope: mg sin θ = <b>${f(par)} N</b><br>Normal force: mg cos θ = <b>${f(N)} N</b><br>Max friction μN = ${f(fmax)} N<br>${slides ? `<span class="b">Slides down: a = ${f(a)} m/s²</span>` : `<span class="g">Stays put: static friction = ${f(par)} N</span>`}<br><small class="muted">m = 2 kg, g = 10 m/s². It starts to slide when tan θ > μ. With no friction, a = g sin θ.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phyprojectile(el) {
    el.innerHTML = `<span class="ex-t">Launch a ball (g = 10 m/s², no air)</span><label>speed v₀ = <input type="range" min="5" max="30" step="5" value="20" data-v="v" aria-label="Launch speed in m/s"></label><label>angle θ = <input type="range" min="0" max="90" step="15" value="30" data-v="t" aria-label="Launch angle in degrees"></label><label>launch height = <input type="range" min="0" max="40" step="5" value="0" data-v="h" aria-label="Launch height in metres"></label><div class="btns"><button type="button" class="play">▶ Launch</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 1, raf = 0;
    const draw = () => { const v = +$('[data-v=v]', el).value, th = +$('[data-v=t]', el).value * Math.PI / 180, h = +$('[data-v=h]', el).value, g = 10, vx = v * Math.cos(th), vy = v * Math.sin(th);
      const T = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g, R = vx * T, H = h + vy * vy / (2 * g), t = f * T, x = vx * t, y = h + vy * t - g * t * t / 2, r = n => +n.toFixed(1);
      const S = 90 / 10;
      const g2 = plane(-0.3, 10, -0.3, 7, 270, P => ({ under: P.fn(u => { const tt = u * S / (vx || 1e-9); return (h + vy * tt - g * tt * tt / 2) / S; }, 0, Math.max(0.01, x / S), 80, "curve") + P.fn(u => { const tt = u * S / (vx || 1e-9); return (h + vy * tt - g * tt * tt / 2) / S; }, 0, Math.max(0.01, R / S), 80, "probe", true),
        over: P.dot(x / S, Math.max(0, y) / S) + `<line class="vec v2" x1="${P.X(x / S)}" y1="${P.Y(y / S)}" x2="${P.X(x / S) + vx * 1.2}" y2="${P.Y(y / S)}"/><line class="vec v3" x1="${P.X(x / S)}" y1="${P.Y(y / S)}" x2="${P.X(x / S)}" y2="${P.Y(y / S) - (vy - g * t) * 1.2}"/><text class="tick" x="${P.X(9.8)}" y="${P.Y(0) - 5}" text-anchor="end">x (×9 m)</text>` }), "Trajectory of the ball with its horizontal and vertical velocity arrows", 190);
      $(".pic", el).innerHTML = g2;
      $(".out", el).innerHTML = `vx = <b>${r(vx)} m/s</b> (never changes)<br>vy now = <b>${r(vy - g * t)} m/s</b> (changes by −10 m/s each second)<br>Time in air ${r(T)} s · range <b>${r(R)} m</b> · top height ${r(H)} m<br><small class="muted">At the top vy = 0 but vx stays. From level ground, 45° goes farthest; 30° and 60° tie.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s = simNow(el); const step = n => { f = Math.min(1, (n - s) / 2200); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { simCancel(el, raf); f = 1; draw(); })); draw();
  },
  phyorbit(el) {
    el.innerHTML = `<span class="ex-t">Kepler's laws: stretch the orbit and watch the planet</span><label>eccentricity e = <input type="range" min="0" max="0.7" step="0.1" value="0.5" data-v="e" aria-label="Orbit eccentricity"></label><label>orbit size a (AU) = <input type="range" min="1" max="9" step="1" value="1" data-v="a" aria-label="Semi-major axis in astronomical units"></label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Run</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let M = 0, raf = 0, on = false, last = 0;
    const draw = () => { const e = +$('[data-v=e]', el).value, a = +$('[data-v=a]', el).value, A = 100, B = A * Math.sqrt(1 - e * e), c = A * e, cx = 130, cy = 95;
      let E = M; for (let k = 0; k < 20; k++) E = M + e * Math.sin(E);
      const px = cx + A * Math.cos(E), py = cy - B * Math.sin(E), sx = cx + c, rr = Math.hypot(px - sx, py - cy) / A, sp = Math.sqrt(2 / rr - 1);
      let sw = `M${sx} ${cy}`; for (let k = 0; k <= 12; k++) { let Mk = M - 0.5 * k / 12, Ek = Mk; for (let j = 0; j < 20; j++) Ek = Mk + e * Math.sin(Ek); sw += `L${(cx + A * Math.cos(Ek)).toFixed(1)} ${(cy - B * Math.sin(Ek)).toFixed(1)}`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 190" role="img" aria-label="Elliptical orbit with the Sun at one focus and the area swept in a fixed time shaded"><ellipse class="oval" cx="${cx}" cy="${cy}" rx="${A}" ry="${B.toFixed(1)}"/><path class="shade" d="${sw}Z"/><circle class="obj" cx="${sx}" cy="${cy}" r="9"/><text class="lab" x="${sx}" y="${cy + 24}" text-anchor="middle">Sun (focus)</text><circle class="dot" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6"/></svg>`;
      $(".out", el).innerHTML = `Distance now: <b>${(rr * a).toFixed(2)} AU</b><br>Speed: <b>${(sp / Math.sqrt(a)).toFixed(2)}×</b> Earth's average<br>Period T = a<sup>3/2</sup> = <b>${(a ** 1.5).toFixed(1)} years</b><br><small class="muted">1st law: ellipse, Sun at a focus. 2nd: the shaded slice (same time each moment) always has the same area, so the planet is fastest when close. 3rd: T² ∝ a³.</small>`; };
    const loop = n => { if (!on) return; const dt = last ? (n - last) / 1000 : 0; last = n; M += dt * 1.2; draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Pause" : "▶ Run"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phytorque(el) {
    el.innerHTML = `<span class="ex-t">Balance the seesaw (g = 10 m/s²)</span><label>left mass = <input type="range" min="10" max="60" step="10" value="30" data-v="m1" aria-label="Left mass in kg"></label><label>left distance = <input type="range" min="0.5" max="3" step="0.5" value="2" data-v="d1" aria-label="Left distance in metres"></label><label>right mass = <input type="range" min="10" max="60" step="10" value="40" data-v="m2" aria-label="Right mass in kg"></label><label>right distance = <input type="range" min="0.5" max="3" step="0.5" value="1" data-v="d2" aria-label="Right distance in metres"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const v = k => +$(`[data-v=${k}]`, el).value, m1 = v("m1"), d1 = v("d1"), m2 = v("m2"), d2 = v("d2"), t1 = m1 * 10 * d1, t2 = m2 * 10 * d2, net = t2 - t1, ang = Math.max(-12, Math.min(12, net / 40)), S = 38, cx = 140, cy = 110;
      const box = (d, m, sgn) => `<rect class="obj" x="${(cx + sgn * d * S - 7 - m / 8).toFixed(1)}" y="${(cy - 6 - 10 - m / 4).toFixed(1)}" width="${(14 + m / 4).toFixed(1)}" height="${(10 + m / 4).toFixed(1)}" rx="3"/><text class="lab" x="${cx + sgn * d * S}" y="${(cy - 22 - m / 4).toFixed(1)}" text-anchor="middle">${m} kg</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 280 160" role="img" aria-label="Seesaw tilting toward the side with the larger torque"><polygon class="solid" points="${cx},${cy} ${cx - 14},${cy + 30} ${cx + 14},${cy + 30}"/><g transform="rotate(${ang.toFixed(1)} ${cx} ${cy})"><rect class="wire" x="${cx - 3.2 * S}" y="${cy - 6}" width="${6.4 * S}" height="6" rx="2"/>${box(d1, m1, -1)}${box(d2, m2, 1)}</g><line class="ground wire" x1="10" y1="${cy + 30}" x2="270" y2="${cy + 30}"/></svg>`;
      $(".out", el).innerHTML = `Left torque: ${m1} × 10 × ${d1} = <b>${t1} N·m</b><br>Right torque: ${m2} × 10 × ${d2} = <b>${t2} N·m</b><br>${net === 0 ? `<span class="g">Balanced: Στ = 0</span>` : `<span class="b">Turns ${net > 0 ? "clockwise (right side down)" : "anticlockwise (left side down)"}</span>`}<br><small class="muted">τ = F × lever arm. Balance: m₁d₁ = m₂d₂.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phycollide(el) {
    el.innerHTML = `<span class="ex-t">Crash two carts on a smooth track</span><label>cart A mass = <input type="range" min="1" max="4" step="1" value="2" data-v="ma" aria-label="Mass of cart A in kg"></label><label>cart A velocity = <input type="range" min="-4" max="6" step="1" value="3" data-v="va" aria-label="Velocity of cart A in m/s"></label><label>cart B mass = <input type="range" min="1" max="4" step="1" value="1" data-v="mb" aria-label="Mass of cart B in kg"></label><label>cart B velocity = <input type="range" min="-6" max="4" step="1" value="0" data-v="vb" aria-label="Velocity of cart B in m/s"></label><div class="btns" role="group" aria-label="Collision type"><button type="button" data-k="stick" aria-pressed="true">Stick together</button><button type="button" data-k="bounce" aria-pressed="false">Elastic bounce</button><button type="button" class="play">▶ Play</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let kind = "stick", f = 0, raf = 0;
    const draw = () => { const v = k => +$(`[data-v=${k}]`, el).value, ma = v("ma"), va = v("va"), mb = v("mb"), vb = v("vb"), P = ma * va + mb * vb, M = ma + mb, r = x => +x.toFixed(2);
      const closing = va - vb > 0; let ua, ub;
      if (!closing) { ua = va; ub = vb; } else if (kind === "stick") { ua = ub = P / M; } else { ua = ((ma - mb) * va + 2 * mb * vb) / M; ub = ((mb - ma) * vb + 2 * ma * va) / M; }
      const xa0 = 90, xb0 = 170;
      const T = closing ? 80 / ((va - vb) * 10) : 1e9, tt = f * 2 * T, pa = tt < T ? xa0 + va * 10 * tt : xa0 + va * 10 * T + ua * 10 * (tt - T), pb = tt < T ? xb0 + vb * 10 * tt : xb0 + vb * 10 * T + ub * 10 * (tt - T), cl = x => Math.max(-40, Math.min(330, x));
      const KE0 = 0.5 * ma * va * va + 0.5 * mb * vb * vb, KE1 = 0.5 * ma * ua * ua + 0.5 * mb * ub * ub;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 70" role="img" aria-label="Two carts on a track"><line class="wire" x1="0" y1="56" x2="300" y2="56"/><rect class="obj" x="${(cl(pa) - 10 - ma * 4).toFixed(1)}" y="${46 - ma * 4}" width="${10 + ma * 4}" height="${10 + ma * 4}" rx="3"/><text class="lab" x="${(cl(pa) - 5 - ma * 2).toFixed(1)}" y="${40 - ma * 4}" text-anchor="middle">A</text><rect class="solid" x="${cl(pb).toFixed(1)}" y="${46 - mb * 4}" width="${10 + mb * 4}" height="${10 + mb * 4}" rx="3"/><text class="lab" x="${(cl(pb) + 5 + mb * 2).toFixed(1)}" y="${40 - mb * 4}" text-anchor="middle">B</text></svg>`;
      $(".out", el).innerHTML = `Before: p = ${ma}×${neg(va)} + ${mb}×${neg(vb)} = <b>${neg(P)} kg·m/s</b>, KE = ${r(KE0)} J<br>${closing ? `After: vA = ${neg(r(ua))}, vB = ${neg(r(ub))} m/s<br>p = <b>${neg(r(ma * ua + mb * ub))} kg·m/s</b> (conserved), KE = ${r(KE1)} J ${KE1 < KE0 - 1e-9 ? `<span class="b">(${r(KE0 - KE1)} J lost)</span>` : `<span class="g">(kept)</span>`}` : "These carts never meet: A is not catching B."}<br><small class="muted">Momentum is always conserved. Kinetic energy is kept only in an elastic collision.</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); kind = b.dataset.k; f = 0; draw(); }));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s = simNow(el); const step = n => { f = Math.min(1, (n - s) / 2500); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { simCancel(el, raf); f = 0; draw(); })); draw();
  },
  phypulley(el) {
    el.innerHTML = `<span class="ex-t">Lift a 200 N load with pulleys</span><label>supporting ropes = <input type="range" min="1" max="4" step="1" value="2" data-v="n" aria-label="Number of rope segments holding the load"></label><label>efficiency = <input type="range" min="50" max="100" step="10" value="100" data-v="e" aria-label="Efficiency in percent"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const n = +$('[data-v=n]', el).value, e = +$('[data-v=e]', el).value / 100, L = 200, h = 1, Fe = L / (n * e), de = n * h, Wi = Fe * de, Wo = L * h, r = x => +x.toFixed(1);
      let ropes = ""; for (let k = 0; k < n; k++) { const x = 70 + k * 22; ropes += `<line class="wire" x1="${x}" y1="30" x2="${x}" y2="120"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 180" role="img" aria-label="${n} rope segments holding a load; effort pulled down on a free end"><rect class="solid" x="40" y="12" width="140" height="10"/>${ropes}<line class="wire" x1="${70 + n * 22}" y1="30" x2="${70 + n * 22}" y2="150"/><rect class="obj" x="56" y="120" width="${Math.max(50, n * 22)}" height="34" rx="4"/><text class="lab" x="${56 + Math.max(50, n * 22) / 2}" y="142" text-anchor="middle">200 N</text><polygon class="ah" points="${70 + n * 22},172 ${65 + n * 22},162 ${75 + n * 22},162"/><text class="lab" x="${80 + n * 22}" y="168">effort ${r(Fe)} N</text></svg>`;
      $(".out", el).innerHTML = `IMA = ${n} (rope segments holding the load)<br>MA = load ÷ effort = <b>${r(L / Fe)}</b><br>To raise the load 1 m you pull <b>${de} m</b><br>Work in ${r(Wi)} J · work out ${Wo} J<br><small class="muted">Efficiency = MA ÷ IMA = ${Math.round(e * 100)}%. A machine trades force for distance; it never gives out more work than you put in.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phyenergy(el) {
    el.innerHTML = `<span class="ex-t">Skater on a U-shaped track (m = 50 kg, g = 10 m/s²)</span><label>start height = <input type="range" min="2" max="8" step="1" value="5" data-v="h" aria-label="Start height in metres"></label><label>friction = <input type="range" min="0" max="0.3" step="0.05" value="0" data-v="u" aria-label="Fraction of energy lost per pass"></label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Run</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let s = -1, dir = 1, E = 0, raf = 0, on = false, last = 0, th = 0;
    const m = 50, g = 10, y = x => 8 * x * x;
    const reset = () => { const h = +$('[data-v=h]', el).value; s = -Math.sqrt(h / 8); dir = 1; E = m * g * h; th = 0; };
    const draw = () => { const H = y(s), PE = m * g * H, KE = Math.max(0, E - PE), tot = m * g * +$('[data-v=h]', el).value, r = v => Math.round(v), bar = (v, c, i, lab) => `<rect class="${c}" x="${190 + i * 22}" y="${150 - v / tot * 120}" width="16" height="${v / tot * 120}"/><text class="tick" x="${198 + i * 22}" y="164" text-anchor="middle">${lab}</text>`;
      let path = ""; for (let k = 0; k <= 40; k++) { const x = -1 + k / 20; path += `${k ? "L" : "M"}${(90 + x * 80).toFixed(1)} ${(150 - y(x) * 15).toFixed(1)}`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 170" role="img" aria-label="Skater on a U-shaped track with energy bars for KE, PE and thermal energy"><path class="wire" d="${path}"/><circle class="obj" cx="${(90 + s * 80).toFixed(1)}" cy="${(150 - H * 15 - 8).toFixed(1)}" r="8"/>${bar(KE, "obj", 0, "KE")}${bar(PE, "solid", 1, "PE")}${bar(th, "shade", 2, "heat")}<line class="thin" x1="186" y1="30" x2="256" y2="30"/></svg>`;
      $(".out", el).innerHTML = `Height ${H.toFixed(1)} m<br>PE = mgh = <b>${r(PE)} J</b><br>KE = <b>${r(KE)} J</b> · speed ${Math.sqrt(2 * KE / m).toFixed(1)} m/s<br>Heat ${r(th)} J · total ${r(PE + KE + th)} J<br><small class="muted">The bars always add to the starting energy. Friction turns mechanical energy into heat, so each swing is lower.</small>`; };
    const loop = n => { if (!on) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; const KE = E - m * g * y(s), sp = Math.sqrt(Math.max(0, 2 * KE / m)); let ns = s + dir * (sp + 0.3) * dt * 0.12;
      if (y(ns) * m * g >= E || Math.abs(ns) > 1) { dir = -dir; const lost = E * +$('[data-v=u]', el).value; E -= lost; th += lost; ns = Math.sign(s || 1) * Math.sqrt(E / (m * g * 8)) * 0.999; } s = ns; draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Pause" : "▶ Run"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { reset(); draw(); })); reset(); draw();
  },
  phyheat(el) {
    el.innerHTML = `<span class="ex-t">Heat 1 kg of ice from −20 °C to steam at 120 °C</span><label>heat added Q (kJ) = <input type="range" min="0" max="3100" step="20" value="200" data-v="q" aria-label="Heat added in kilojoules"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const seg = [[42, -20, 0, "ice warming", "Q = mcΔT, c(ice) ≈ 2100 J/kg·K"], [334, 0, 0, "melting at 0 °C", "Q = mLf, Lf = 334 kJ/kg; T stays fixed"], [420, 0, 100, "water warming", "Q = mcΔT, c(water) = 4200 J/kg·K"], [2260, 100, 100, "boiling at 100 °C", "Q = mLv, Lv = 2260 kJ/kg; T stays fixed"], [40, 100, 120, "steam warming", "Q = mcΔT, c(steam) ≈ 2000 J/kg·K"]];
    const at = q => { let s = 0; for (const [d, a, b, n, h] of seg) { if (q <= s + d) return [a + (b - a) * (q - s) / d, n, h]; s += d; } return [120, "steam warming", seg[4][4]]; };
    const draw = () => { const q = +$('[data-v=q]', el).value, [T, n, h] = at(q), S = 3100 / 10;
      const pts = []; let s = 0; pts.push([0, -20]); for (const [d, a, b] of seg) { s += d; pts.push([s, b]); }
      $(".pic", el).innerHTML = plane(-0.2, 10.2, -1, 6.4, 260, P => ({ under: P.poly(pts.map(([x, y]) => [x / S, y / 20])) , over: P.dot(q / S, T / 20) + `<text class="tick" x="${P.X(10)}" y="${P.Y(0) - 5}" text-anchor="end">Q →</text><text class="tick" x="${P.X(0) + 4}" y="${P.Y(6)}">T (×20 °C)</text>` }), "Heating curve: temperature against heat added, with flat steps at melting and boiling", 180);
      $(".out", el).innerHTML = `Q = ${q} kJ · T = <b>${T.toFixed(0)} °C</b><br>Now: <b>${n}</b><br><small class="muted">${h}. Flat parts: heat breaks bonds, so the temperature stops rising. Boiling takes far more energy than melting.</small>`; };
    $('[data-v=q]', el).addEventListener("input", draw); draw();
  },
  phybuoy(el) {
    el.innerHTML = `<span class="ex-t">Drop a 1-litre block into a liquid (g = 10 m/s²)</span><label>block density (kg/m³) = <input type="range" min="200" max="2000" step="100" value="600" data-v="d" aria-label="Block density"></label><div class="btns" role="group" aria-label="Liquid"><button type="button" data-l="800" aria-pressed="false">oil 800</button><button type="button" data-l="1000" aria-pressed="true">water 1000</button><button type="button" data-l="1200" aria-pressed="false">salty 1200</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let rl = 1000;
    const draw = () => { const d = +$('[data-v=d]', el).value, V = 0.001, W = d * V * 10, fl = d < rl, frac = fl ? d / rl : 1, Fb = rl * V * frac * 10, sink = d > rl, top = 70 - 40 + (fl ? 60 * frac : 60), y0 = sink ? 120 : 70 - 60 * (1 - frac);
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 240 180" role="img" aria-label="Block in a tank of liquid, ${fl ? "floating" : sink ? "sunk to the bottom" : "hovering"}"><rect class="oval" x="20" y="20" width="200" height="150" rx="6"/><rect class="shade" x="21" y="70" width="198" height="99"/><rect class="obj" x="90" y="${(sink ? 109 : y0).toFixed(1)}" width="60" height="60" rx="3"/><text class="lab" x="120" y="${((sink ? 109 : y0) + 35).toFixed(1)}" text-anchor="middle">${d}</text><text class="tick" x="26" y="66">surface</text></svg>`;
      $(".out", el).innerHTML = `Weight = ρVg = <b>${W.toFixed(1)} N</b><br>Buoyant force = weight of liquid pushed aside = <b>${Fb.toFixed(1)} N</b><br>${fl ? `<span class="g">Floats with ${Math.round(frac * 100)}% under the surface</span>` : sink ? `<span class="b">Sinks: even fully under, buoyancy (${(rl * V * 10).toFixed(0)} N) is less than its weight</span>` : `<span class="g">Same density: hovers anywhere</span>`}<br><small class="muted">Fraction under the surface = ρ(block) ÷ ρ(liquid).</small>`; };
    $$("[data-l]", el).forEach(b => b.addEventListener("click", () => { $$("[data-l]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); rl = +b.dataset.l; draw(); }));
    $('[data-v=d]', el).addEventListener("input", draw); draw();
  },
  phywave(el) {
    el.innerHTML = `<span class="ex-t">Make a wave: v = fλ</span><label>frequency f (Hz) = <input type="range" min="0.5" max="3" step="0.5" value="1" data-v="f" aria-label="Frequency in hertz"></label><label>wavelength λ (m) = <input type="range" min="1" max="4" step="0.5" value="2" data-v="l" aria-label="Wavelength in metres"></label><label>amplitude = <input type="range" min="0.2" max="1" step="0.2" value="0.6" data-v="a" aria-label="Amplitude"></label><div class="btns" role="group" aria-label="Wave type"><button type="button" data-k="t" aria-pressed="true">Transverse</button><button type="button" data-k="l" aria-pressed="false">Longitudinal</button><button type="button" class="play" aria-pressed="false">▶ Run</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let kind = "t", t = 0, on = false, raf = 0, last = 0;
    const draw = () => { const f = +$('[data-v=f]', el).value, l = +$('[data-v=l]', el).value, A = +$('[data-v=a]', el).value, v = f * l, k = 2 * Math.PI / l, w = 2 * Math.PI * f, X = x => 14 + x * 30, Y = y => 60 - y * 40;
      let body = "";
      if (kind === "t") { let d = ""; for (let i = 0; i <= 160; i++) { const x = i / 20; d += `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(A * Math.sin(k * x - w * t)).toFixed(1)}`; } body = `<path class="wire" d="${d}"/>` + [1, 3, 5].map(x => `<circle class="dot" cx="${X(x)}" cy="${Y(A * Math.sin(k * x - w * t)).toFixed(1)}" r="4"/>`).join("") + `<line class="thin dash" x1="${X(0)}" y1="${Y(0)}" x2="${X(8)}" y2="${Y(0)}"/>`; }
      else { for (let i = 0; i <= 48; i++) { const x0 = i / 6, dx = A * 0.25 * Math.sin(k * x0 - w * t), x = x0 + dx; body += `<line class="${i % 12 === 6 ? "vec" : "thin"}" x1="${X(x).toFixed(1)}" y1="30" x2="${X(x).toFixed(1)}" y2="90"/>`; } }
      body += `<line class="vec v3" x1="${X(0.2)}" y1="108" x2="${X(0.2 + l)}" y2="108"/><text class="lab" x="${X(0.2 + l / 2)}" y="104" text-anchor="middle">λ = ${l} m</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 116" role="img" aria-label="${kind === "t" ? "Transverse wave on a rope" : "Longitudinal wave: compressions and rarefactions"}">${body}</svg>`;
      $(".out", el).innerHTML = `v = fλ = ${f} × ${l} = <b>${+v.toFixed(2)} m/s</b><br>Period T = 1/f = <b>${+(1 / f).toFixed(2)} s</b><br><small class="muted">${kind === "t" ? "Transverse: each bit of rope (dots) moves up and down, across the wave's direction." : "Longitudinal: each bit moves back and forth along the wave, making compressions and rarefactions (like sound)."} Particles vibrate in place; the wave carries energy, not matter.</small>`; };
    const loop = n => { if (!on) return; t += last ? (n - last) / 1000 : 0; last = n; draw(); raf = simRAF(el, loop); };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); kind = b.dataset.k; draw(); }));
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Pause" : "▶ Run"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phydoppler(el) {
    el.innerHTML = `<span class="ex-t">A siren (f = 500 Hz) moves to the right; sound speed 340 m/s</span><label>source speed = <input type="range" min="0" max="300" step="20" value="100" data-v="v" aria-label="Source speed in m/s"></label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Run</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let t = 1.2, on = false, raf = 0, last = 0;
    const draw = () => { const vs = +$('[data-v=v]', el).value, v = 340, f = 500, P = 0.12, x0 = 40, sc = 0.45, cur = t % 1.6, sx = x0 + vs * sc * cur;
      let rings = ""; for (let k = 0; k * P <= cur; k++) { const te = k * P, r = v * sc * (cur - te); if (r > 0) rings += `<circle class="thin" cx="${(x0 + vs * sc * te).toFixed(1)}" cy="70" r="${r.toFixed(1)}"/>`; }
      const fF = f * v / (v - vs), fB = f * v / (v + vs);
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 280 140" role="img" aria-label="Wavefronts from a moving source bunch up ahead and spread out behind">${rings}<circle class="obj" cx="${sx.toFixed(1)}" cy="70" r="7"/><circle class="dot" cx="268" cy="70" r="5"/><text class="lab" x="262" y="94" text-anchor="end">ahead</text><circle class="dot" cx="10" cy="70" r="5"/><text class="lab" x="6" y="94">behind</text></svg>`;
      $(".out", el).innerHTML = `Ahead: f = 500 × 340 ÷ (340 − ${vs}) = <b>${Math.round(fF)} Hz</b> (higher)<br>Behind: f = 500 × 340 ÷ (340 + ${vs}) = <b>${Math.round(fB)} Hz</b> (lower)<br><small class="muted">The source chases its own waves, squeezing them in front. ${vs >= 300 ? "Near the speed of sound the fronts pile into a shock wave (sonic boom)." : ""}</small>`; };
    const loop = n => { if (!on) return; t += last ? (n - last) / 1000 : 0; last = n; draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Pause" : "▶ Run"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $('[data-v=v]', el).addEventListener("input", draw); draw();
  },
  phycolour(el) {
    const N = { "000": "black", "100": "red", "010": "green", "001": "blue", "110": "yellow", "011": "cyan", "101": "magenta", "111": "white" };
    el.innerHTML = `<span class="ex-t">Shine coloured lights on a shirt</span><div class="btns" role="group" aria-label="Lights"><button type="button" data-c="0" aria-pressed="true">Red light</button><button type="button" data-c="1" aria-pressed="true">Green light</button><button type="button" data-c="2" aria-pressed="false">Blue light</button></div><div class="btns" role="group" aria-label="Shirt dye"><button type="button" data-s="111" aria-pressed="true">white shirt</button><button type="button" data-s="100" aria-pressed="false">red shirt</button><button type="button" data-s="001" aria-pressed="false">blue shirt</button><button type="button" data-s="110" aria-pressed="false">yellow shirt</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let L = [1, 1, 0], S = "111";
    const draw = () => { const out = L.map((v, i) => v && +S[i]).map(Number), key = L.join(""), ok = out.join(""), rgb = a => `rgb(${a.map(v => v ? 235 : 25).join(",")})`;
      $(".pic", el).innerHTML = `<svg viewBox="0 0 240 150" class="fig" role="img" aria-label="Light of colour ${N[key]} falls on a ${N[S]} shirt, which looks ${N[ok]}"><rect x="0" y="0" width="240" height="150" rx="10" fill="#111"/>${L.map((v, i) => v ? `<circle cx="${70 + i * 50}" cy="40" r="28" fill="${["#f33", "#3f3", "#33f"][i]}" opacity=".55" style="mix-blend-mode:screen"/>` : "").join("")}<path d="M90 80 l20 -10 h20 l20 10 l-8 16 l-10 -5 v44 h-44 v-44 l-10 5z" fill="${rgb(out)}" stroke="#888"/></svg>`;
      $(".out", el).innerHTML = `Light: <b>${N[key]}</b><br>Shirt dye reflects: ${N[S]}<br>Shirt looks: <b>${N[ok]}</b><br><small class="muted">Lights add (red + green = yellow). A dye only reflects the colours it is made of and absorbs the rest; if none of those colours arrive, it looks black.</small>`; };
    $$("[data-c]", el).forEach(b => b.addEventListener("click", () => { const i = +b.dataset.c; L[i] = 1 - L[i]; b.setAttribute("aria-pressed", !!L[i]); draw(); }));
    $$("[data-s]", el).forEach(b => b.addEventListener("click", () => { $$("[data-s]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); S = b.dataset.s; draw(); }));
    draw();
  },
  phymirror(el) {
    el.innerHTML = `<span class="ex-t">Ray diagram: move the object (f = 10 cm)</span><label>object distance do (cm) = <input type="range" min="4" max="40" step="1" value="30" data-v="d" aria-label="Object distance in cm"></label><div class="btns" role="group" aria-label="Mirror"><button type="button" data-m="1" aria-pressed="true">Concave</button><button type="button" data-m="-1" aria-pressed="false">Convex</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let s = 1;
    const draw = () => { const d = +$('[data-v=d]', el).value, f = 10 * s, inf = Math.abs(d - f) < 1e-9, di = inf ? Infinity : 1 / (1 / f - 1 / d), m = inf ? Infinity : -di / d, ho = 4, hi = m * ho;
      const MX = 250, sc = 5, X = x => MX - x * sc, Y = y => 75 - y * 7, cl = v => Math.max(-60, Math.min(60, v));
      const mir = s > 0 ? `M${MX - 6} 10 Q${MX + 10} 75 ${MX - 6} 140` : `M${MX + 6} 10 Q${MX - 10} 75 ${MX + 6} 140`;
      const seg = (a, b, c, dsh) => `<line class="ray${dsh ? " dash" : ""}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;
      const O = [X(d), Y(ho)], hits = [[MX, Y(ho)], [MX, 75]];
      let rays = hits.map(h => seg(O, h)).join("");
      if (!inf) { const I = [X(di), Y(hi)];
        rays += hits.map(h => { if (di > 0) { const k = 1.4, e = [h[0] + (I[0] - h[0]) * k, h[1] + (I[1] - h[1]) * k]; return seg(h, e); } const e = [h[0] + (h[0] - I[0]) * 1.2, h[1] + (h[1] - I[1]) * 1.2]; return seg(h, e) + seg(h, I, 0, 1); }).join(""); }
      else { const F = [X(10), 75]; rays += seg(hits[0], [hits[0][0] - 200, hits[0][1] + (F[1] - hits[0][1]) * 200 / (hits[0][0] - F[0])]) + seg(hits[1], [hits[1][0] - 200, 75 + (75 - Y(ho)) * 200 / (MX - O[0])]); }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 150" role="img" aria-label="Ray diagram for a ${s > 0 ? "concave" : "convex"} mirror"><line class="thin" x1="0" y1="75" x2="${MX + 14}" y2="75"/><path class="wire" d="${mir}"/><circle class="dot" cx="${X(Math.abs(f)) + (s > 0 ? 0 : 2 * Math.abs(f) * sc)}" cy="75" r="3"/><text class="tick" x="${X(Math.abs(f)) + (s > 0 ? 0 : 2 * Math.abs(f) * sc)}" y="90" text-anchor="middle">F</text><circle class="dot" cx="${X(2 * Math.abs(f)) + (s > 0 ? 0 : 4 * Math.abs(f) * sc)}" cy="75" r="3"/><text class="tick" x="${X(2 * Math.abs(f)) + (s > 0 ? 0 : 4 * Math.abs(f) * sc)}" y="90" text-anchor="middle">C</text>${rays}<line class="vec" x1="${X(d)}" y1="75" x2="${X(d)}" y2="${Y(ho)}"/>${inf ? "" : `<line class="vec v2${di < 0 ? " dash" : ""}" x1="${X(cl(di))}" y1="75" x2="${X(cl(di))}" y2="${Y(cl(hi))}"/>`}</svg>`;
      const r = v => +v.toFixed(1);
      $(".out", el).innerHTML = inf ? `Object at F: reflected rays are parallel, <b>no image</b>.` : `1/di = 1/f − 1/do → di = <b>${r(di)} cm</b><br>m = −di/do = <b>${r(m)}</b><br>Image: <b>${di > 0 ? "real" : "virtual"}, ${m < 0 ? "inverted" : "upright"}, ${Math.abs(m) > 1.01 ? "enlarged" : Math.abs(m) < 0.99 ? "smaller" : "same size"}</b><br><small class="muted">${s > 0 ? "Concave: f = +10 cm." : "Convex: f = −10 cm; always virtual, upright, smaller."} Dashed image = virtual (behind the mirror).</small>`; };
    $$("[data-m]", el).forEach(b => b.addEventListener("click", () => { $$("[data-m]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); s = +b.dataset.m; draw(); }));
    $('[data-v=d]', el).addEventListener("input", draw); draw();
  },
  phyrefract(el) {
    el.innerHTML = `<span class="ex-t">Shine a ray across a boundary: n₁ sin θ₁ = n₂ sin θ₂</span><label>angle of incidence θ₁ = <input type="range" min="0" max="85" step="5" value="40" data-v="a" aria-label="Angle of incidence in degrees"></label><div class="btns" role="group" aria-label="Materials"><button type="button" data-p="1,1.5" aria-pressed="true">air → glass</button><button type="button" data-p="1,1.33" aria-pressed="false">air → water</button><button type="button" data-p="1.5,1" aria-pressed="false">glass → air</button><button type="button" data-p="2.42,1" aria-pressed="false">diamond → air</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let n1 = 1, n2 = 1.5;
    const draw = () => { const a = +$('[data-v=a]', el).value, r = a * Math.PI / 180, s2 = n1 * Math.sin(r) / n2, tir = s2 > 1, b = tir ? 0 : Math.asin(s2), cx = 130, cy = 90, L = 80, crit = n1 > n2 ? Math.asin(n2 / n1) * 180 / Math.PI : null;
      const ix = cx - L * Math.sin(r), iy = cy - L * Math.cos(r), rx = cx + L * Math.sin(r), ry = iy, tx = cx + L * Math.sin(b), ty = cy + L * Math.cos(b);
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 180" role="img" aria-label="Ray refracting at a boundary${tir ? " with total internal reflection" : ""}"><rect class="${n2 > n1 ? "shade" : "oval"}" x="10" y="${cy}" width="240" height="85"/><rect class="${n1 > n2 ? "shade" : "oval"}" x="10" y="5" width="240" height="${cy - 5}"/><line class="thin dash" x1="${cx}" y1="8" x2="${cx}" y2="172"/><line class="ray" x1="${ix.toFixed(1)}" y1="${iy.toFixed(1)}" x2="${cx}" y2="${cy}"/>${tir ? `<line class="ray" x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}"/>` : `<line class="ray" x1="${cx}" y1="${cy}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}"/><line class="ray dash" x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" opacity=".35"/>`}<text class="lab" x="16" y="20">n₁ = ${n1}</text><text class="lab" x="16" y="170">n₂ = ${n2}</text></svg>`;
      $(".out", el).innerHTML = tir ? `<span class="b">Total internal reflection</span>: θ₁ = ${a}° is above the critical angle ${crit.toFixed(1)}°. No light escapes.` : `θ₂ = <b>${(b * 180 / Math.PI).toFixed(1)}°</b><br>${n2 > n1 ? "Slower medium: bends toward the normal." : n2 < n1 ? "Faster medium: bends away from the normal." : ""}${crit ? `<br>Critical angle: sin θc = n₂/n₁ → <b>${crit.toFixed(1)}°</b>` : ""}`;
      $(".out", el).innerHTML += `<br><small class="muted">Speeds: v = c/n, so ${n1 === 1 ? "3.0" : (3 / n1).toFixed(2)} → ${n2 === 1 ? "3.0" : (3 / n2).toFixed(2)} × 10⁸ m/s.</small>`; };
    $$("[data-p]", el).forEach(btn => btn.addEventListener("click", () => { $$("[data-p]", el).forEach(x => x.setAttribute("aria-pressed", x === btn)); [n1, n2] = btn.dataset.p.split(",").map(Number); draw(); }));
    $('[data-v=a]', el).addEventListener("input", draw); draw();
  },
  physlits(el) {
    el.innerHTML = `<span class="ex-t">Double slit: x = λL/d</span><label>wavelength λ (nm) = <input type="range" min="400" max="700" step="50" value="600" data-v="l" aria-label="Wavelength in nanometres"></label><label>slit spacing d (mm) = <input type="range" min="0.1" max="0.5" step="0.1" value="0.3" data-v="d" aria-label="Slit spacing in millimetres"></label><label>screen distance L (m) = <input type="range" min="0.5" max="2" step="0.5" value="1" data-v="L" aria-label="Screen distance in metres"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const col = l => l < 450 ? "#7c3aed" : l < 500 ? "#2563eb" : l < 570 ? "#16a34a" : l < 600 ? "#eab308" : l < 650 ? "#f97316" : "#dc2626";
    const draw = () => { const l = +$('[data-v=l]', el).value, d = +$('[data-v=d]', el).value, L = +$('[data-v=L]', el).value, x = l * 1e-9 * L / (d * 1e-3) * 1000, W = 260, mm = 12;
      let bars = ""; for (let i = 0; i < W; i += 2) { const y = (i - W / 2) / (W / 2) * mm, I = Math.cos(Math.PI * y / x) ** 2; bars += `<rect x="${i}" y="0" width="2" height="60" fill="${col(l)}" opacity="${I.toFixed(2)}"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 ${W} 80" role="img" aria-label="Bright and dark fringes on the screen"><rect x="0" y="0" width="${W}" height="60" fill="#000"/>${bars}<text class="tick" x="${W / 2}" y="76" text-anchor="middle">centre · screen shows ±${mm} mm</text></svg>`;
      $(".out", el).innerHTML = `Fringe spacing x = <b>${x.toFixed(2)} mm</b><br>Bright: path difference mλ · dark: (m + ½)λ<br><small class="muted">Longer λ, longer L or closer slits (smaller d) spread the fringes out.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phycoulomb(el) {
    el.innerHTML = `<span class="ex-t">Coulomb's law: F = k q₁q₂ / r²</span><label>q₁ (μC) = <input type="range" min="-4" max="4" step="1" value="2" data-v="a" aria-label="Charge 1 in microcoulombs"></label><label>q₂ (μC) = <input type="range" min="-4" max="4" step="1" value="-1" data-v="b" aria-label="Charge 2 in microcoulombs"></label><label>distance r (m) = <input type="range" min="0.1" max="0.6" step="0.1" value="0.3" data-v="r" aria-label="Distance in metres"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = +$('[data-v=a]', el).value, b = +$('[data-v=b]', el).value, r = +$('[data-v=r]', el).value, F = 9e9 * Math.abs(a * b) * 1e-12 / (r * r), att = a * b < 0, zero = a * b === 0, x1 = 130 - r * 180, x2 = 130 + r * 180, len = zero ? 0 : Math.min(60, 8 + 14 * Math.log10(1 + F * 10));
      const ch = (x, q) => `<circle class="${q > 0 ? "obj" : q < 0 ? "solid" : "oval"}" cx="${x.toFixed(1)}" cy="60" r="${10 + Math.abs(q) * 2}"/><text class="lab big" x="${x.toFixed(1)}" y="66" text-anchor="middle">${q > 0 ? "+" : q < 0 ? "−" : "0"}</text>`;
      const arr = (x, dir) => { const e = x + dir * len; return len ? `<line class="vec" x1="${x.toFixed(1)}" y1="30" x2="${(e - dir * 7).toFixed(1)}" y2="30"/><polygon class="ah" points="${e.toFixed(1)},30 ${(e - dir * 9).toFixed(1)},25 ${(e - dir * 9).toFixed(1)},35"/>` : ""; };
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 100" role="img" aria-label="Two charges with force arrows, ${zero ? "no force" : att ? "attracting" : "repelling"}">${ch(x1, a)}${ch(x2, b)}${arr(x1, att ? 1 : -1)}${arr(x2, att ? -1 : 1)}<line class="thin" x1="${x1.toFixed(1)}" y1="90" x2="${x2.toFixed(1)}" y2="90"/><text class="tick" x="130" y="86" text-anchor="middle">r = ${r} m</text></svg>`;
      $(".out", el).innerHTML = `F = 9 × 10⁹ × |${a} × ${b}| × 10⁻¹² ÷ ${r}² = <b>${+F.toFixed(3)} N</b><br>${zero ? "One charge is zero: no force." : att ? "Unlike charges: attract." : "Like charges: repel."}<br><small class="muted">Equal and opposite forces on the two charges (third law). Double r → F ÷ 4.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phyfield(el) {
    el.innerHTML = `<span class="ex-t">Field lines of two charges</span><div class="btns" role="group" aria-label="Pair"><button type="button" data-p="1,-1" aria-pressed="true">+ and −</button><button type="button" data-p="1,1" aria-pressed="false">+ and +</button><button type="button" data-p="2,-1" aria-pressed="false">+2 and −1</button><button type="button" data-p="1,0" aria-pressed="false">one + charge</button></div><label>test charge position = <input type="range" min="10" max="250" step="10" value="130" data-v="x" aria-label="Test charge horizontal position"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let Q = [1, -1];
    const draw = () => { const C = [[80, 90, Q[0]], [180, 90, Q[1]]].filter(c => c[2] !== 0), E = (x, y) => { let ex = 0, ey = 0; for (const [cx, cy, q] of C) { const dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy + 1e-6, r = Math.sqrt(r2); ex += q * dx / (r2 * r); ey += q * dy / (r2 * r); } return [ex, ey]; };
      let lines = "";
      for (const [cx, cy, q] of C) { if (q < 0) continue; const n = 10 * q; for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n; let x = cx + 9 * Math.cos(a), y = cy + 9 * Math.sin(a), d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        for (let s = 0; s < 260; s++) { const [ex, ey] = E(x, y), m = Math.hypot(ex, ey); if (!m) break; x += 2.5 * ex / m; y += 2.5 * ey / m; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; if (x < 0 || x > 260 || y < 0 || y > 180 || C.some(c => c[2] < 0 && Math.hypot(x - c[0], y - c[1]) < 8)) break; }
        lines += `<path class="thin" d="${d}"/>`; } }
      const tx = +$('[data-v=x]', el).value, ty = 50, [ex, ey] = E(tx, ty), m = Math.hypot(ex, ey), L = Math.min(40, 6 + m * 6000);
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 180" role="img" aria-label="Field lines from the charges, with the force on a small positive test charge">${lines}${C.map(([x, y, q]) => `<circle class="${q > 0 ? "obj" : "solid"}" cx="${x}" cy="${y}" r="${9 + Math.abs(q) * 2}"/><text class="lab big" x="${x}" y="${y + 6}" text-anchor="middle">${q > 0 ? "+" : "−"}</text>`).join("")}<circle class="dot" cx="${tx}" cy="${ty}" r="4"/>${m ? `<line class="vec v2" x1="${tx}" y1="${ty}" x2="${(tx + L * ex / m).toFixed(1)}" y2="${(ty + L * ey / m).toFixed(1)}"/>` : ""}</svg>`;
      $(".out", el).innerHTML = `Field lines start on + and end on −; they never cross.<br>Arrow: the force on a small <b>positive</b> test charge (the field direction).<br><small class="muted">Lines are packed close where the field is strong. ${Q[1] > 0 ? "Between two like charges there is a point where the field is zero." : ""}</small>`; };
    $$("[data-p]", el).forEach(b => b.addEventListener("click", () => { $$("[data-p]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); Q = b.dataset.p.split(",").map(Number); draw(); }));
    $('[data-v=x]', el).addEventListener("input", draw); draw();
  },
  phyohm(el) {
    el.innerHTML = `<span class="ex-t">A battery and a resistor: V = IR, P = VI</span><label>voltage V = <input type="range" min="0" max="24" step="2" value="12" data-v="v" aria-label="Battery voltage in volts"></label><label>resistance R = <input type="range" min="2" max="12" step="1" value="4" data-v="r" aria-label="Resistance in ohms"></label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Show charge flow</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let t = 0, on = false, raf = 0, last = 0;
    const path = [[30, 30], [230, 30], [230, 130], [30, 130]], per = 600;
    const at = s => { s = ((s % per) + per) % per; const seg = [200, 100, 200, 100]; let i = 0; while (s > seg[i]) { s -= seg[i]; i++; } const a = path[i], b = path[(i + 1) % 4]; return [a[0] + (b[0] - a[0]) * s / seg[i], a[1] + (b[1] - a[1]) * s / seg[i]]; };
    const draw = () => { const V = +$('[data-v=v]', el).value, R = +$('[data-v=r]', el).value, I = V / R, P = V * I, r = x => +x.toFixed(2);
      let dots = ""; for (let k = 0; k < 16; k++) { const [x, y] = at(k * per / 16 + t * I * 40); dots += `<circle class="dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 160" role="img" aria-label="Circuit with a battery and a resistor; dots show conventional current"><polyline class="wire" points="30,30 230,30 230,130 30,130 30,30"/><rect class="oval" x="100" y="20" width="60" height="20"/><text class="lab" x="130" y="16" text-anchor="middle">R = ${R} Ω</text><rect class="oval" x="20" y="65" width="20" height="30"/><line class="wire" x1="18" y1="72" x2="42" y2="72"/><line class="wire" x1="24" y1="88" x2="36" y2="88"/><text class="lab" x="48" y="84">${V} V</text>${dots}<circle class="${P > 0 ? "obj" : "oval"}" cx="130" cy="30" r="${(2 + Math.min(14, P / 8)).toFixed(1)}" opacity=".35"/></svg>`;
      $(".out", el).innerHTML = `I = V/R = <b>${r(I)} A</b><br>P = VI = I²R = V²/R = <b>${r(P)} W</b><br>In 1 minute: ${r(I * 60)} C pass, ${r(P * 60)} J turn to heat<br><small class="muted">Dots: conventional current (+ to −). Electrons actually drift the other way. Double V → double I, 4× P.</small>`; };
    const loop = n => { if (!on) return; t += last ? (n - last) / 1000 : 0; last = n; draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Pause" : "▶ Show charge flow"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phycircuit(el) {
    el.innerHTML = `<span class="ex-t">Two lamps: series or parallel? (12 V battery)</span><div class="btns" role="group" aria-label="Arrangement"><button type="button" data-k="s" aria-pressed="true">Series</button><button type="button" data-k="p" aria-pressed="false">Parallel</button><button type="button" class="brk" aria-pressed="false">Break lamp 2</button></div><label>R₁ = <input type="range" min="2" max="12" step="2" value="4" data-v="a" aria-label="Resistance of lamp 1 in ohms"></label><label>R₂ = <input type="range" min="2" max="12" step="2" value="8" data-v="b" aria-label="Resistance of lamp 2 in ohms"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let k = "s", broken = false;
    const draw = () => { const V = 12, R1 = +$('[data-v=a]', el).value, R2 = +$('[data-v=b]', el).value, r = x => +x.toFixed(2);
      let I1, I2, V1, V2, Rt;
      if (k === "s") { Rt = broken ? Infinity : R1 + R2; const I = broken ? 0 : V / Rt; I1 = I2 = I; V1 = I * R1; V2 = I * R2; }
      else { I1 = V / R1; I2 = broken ? 0 : V / R2; V1 = V; V2 = broken ? 0 : V; Rt = broken ? R1 : R1 * R2 / (R1 + R2); }
      const P1 = I1 * I1 * R1, P2 = I2 * I2 * R2, lamp = (x, y, P, n) => `<circle class="oval" cx="${x}" cy="${y}" r="13"/><circle class="obj" cx="${x}" cy="${y}" r="${(3 + Math.min(20, Math.sqrt(P) * 2.2)).toFixed(1)}" opacity="${P > 0 ? Math.min(0.9, 0.15 + P / 40).toFixed(2) : 0}"/><text class="lab" x="${x}" y="${y + 30}" text-anchor="middle">L${n}</text>${n === 2 && broken ? `<text class="lab" x="${x}" y="${y + 5}" text-anchor="middle">✕</text>` : ""}`;
      const wires = k === "s" ? `<polyline class="wire" points="30,40 230,40 230,130 30,130 30,40"/>${lamp(100, 40, P1, 1)}${lamp(170, 40, P2, 2)}` : `<polyline class="wire" points="30,130 30,30 230,30 230,130 30,130"/><line class="wire" x1="30" y1="80" x2="230" y2="80"/>${lamp(130, 30, P1, 1)}${lamp(130, 80, P2, 2)}`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 260 170" role="img" aria-label="Two lamps in ${k === "s" ? "series" : "parallel"}">${wires}<line class="wire" x1="18" y1="${k === "s" ? 85 : 105}" x2="42" y2="${k === "s" ? 85 : 105}"/><text class="lab" x="48" y="${k === "s" ? 100 : 120}">12 V</text></svg>`;
      $(".out", el).innerHTML = `R(total) = <b>${Rt === Infinity ? "∞ (open)" : r(Rt) + " Ω"}</b><br>L1: ${r(V1)} V, ${r(I1)} A, ${r(P1)} W<br>L2: ${r(V2)} V, ${r(I2)} A, ${r(P2)} W<br><small class="muted">${k === "s" ? "Series: same current, voltages add to 12 V. One break stops everything." : "Parallel: same 12 V on each, currents add. Each lamp works on its own."}</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); k = b.dataset.k; draw(); }));
    $(".brk", el).addEventListener("click", e => { broken = !broken; e.currentTarget.setAttribute("aria-pressed", broken); e.currentTarget.textContent = broken ? "Fix lamp 2" : "Break lamp 2"; draw(); });
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phylorentz(el) {
    el.innerHTML = `<span class="ex-t">A charge enters a magnetic field (B into the screen ⊗)</span><label>speed v = <input type="range" min="1" max="5" step="1" value="3" data-v="v" aria-label="Speed"></label><label>field B = <input type="range" min="1" max="5" step="1" value="2" data-v="b" aria-label="Field strength"></label><div class="btns" role="group" aria-label="Charge sign"><button type="button" data-q="1" aria-pressed="true">+ charge</button><button type="button" data-q="-1" aria-pressed="false">− charge</button><button type="button" class="play">▶ Fire</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let q = 1, f = 1, raf = 0;
    const draw = () => { const v = +$('[data-v=v]', el).value, B = +$('[data-v=b]', el).value, r = 24 * v / B, x0 = 20, y0 = 150, ang = f * Math.PI, px = x0 + r * Math.sin(ang), py = y0 - q * r * (1 - Math.cos(ang));
      let xs = ""; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) xs += `<text class="tick" x="${30 + i * 36}" y="${22 + j * 36}">⊗</text>`;
      let d = `M${x0} ${y0}`; for (let k = 1; k <= 40; k++) { const a = ang * k / 40; d += `L${(x0 + r * Math.sin(a)).toFixed(1)} ${(y0 - q * r * (1 - Math.cos(a))).toFixed(1)}`; }
      const vx = Math.cos(ang), vy = -q * Math.sin(ang), fx = -Math.sin(ang), fy = -q * Math.cos(ang);
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 190" role="img" aria-label="Curved path of a ${q > 0 ? "positive" : "negative"} charge in a magnetic field">${xs}<path class="ray" d="${d}"/><circle class="obj" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6"/><line class="vec" x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${(px + vx * 26).toFixed(1)}" y2="${(py + vy * 26).toFixed(1)}"/><line class="vec v2" x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${(px + fx * 22).toFixed(1)}" y2="${(py + fy * 22).toFixed(1)}"/><text class="lab" x="200" y="186">v · F</text></svg>`;
      $(".out", el).innerHTML = `Radius r = mv/(qB) ∝ v/B = <b>${(v / B).toFixed(2)}</b> units<br>The force (second arrow) is always at 90° to v, so it bends the path into a circle and never changes the speed.<br><small class="muted">${q > 0 ? "Positive" : "Negative"} charge curves ${q > 0 ? "up (anticlockwise)" : "down (clockwise)"}: reversing the charge reverses the force.</small>`; };
    $$("[data-q]", el).forEach(b => b.addEventListener("click", () => { $$("[data-q]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); q = +b.dataset.q; draw(); }));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s = simNow(el); const step = n => { f = Math.min(1, (n - s) / 2000); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { f = 1; draw(); })); draw();
  },
  phyinduct(el) {
    el.innerHTML = `<span class="ex-t">Push a magnet into a coil and watch the meter</span><label>speed = <input type="range" min="1" max="5" step="1" value="2" data-v="s" aria-label="Speed of the magnet"></label><label>turns on the coil = <input type="range" min="2" max="8" step="2" value="4" data-v="n" aria-label="Number of turns"></label><div class="btns"><button type="button" class="in">▶ Push in</button><button type="button" class="out2">◀ Pull out</button><button type="button" class="hold">■ Hold still</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let x = 30, vel = 0, raf = 0;
    const draw = () => { const n = +$('[data-v=n]', el).value, emf = -vel * n / 4, ang = Math.max(-60, Math.min(60, emf * 12));
      let coil = ""; for (let k = 0; k < n; k++) coil += `<ellipse class="wire" cx="${160 + k * 10}" cy="70" rx="5" ry="28"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 170" role="img" aria-label="Bar magnet moving relative to a coil connected to a meter">${coil}<rect class="obj" x="${x}" y="58" width="44" height="24" rx="3"/><text class="lab" x="${x + 36}" y="75" text-anchor="middle">N</text><text class="lab" x="${x + 9}" y="75" text-anchor="middle">S</text><polyline class="wire" points="160,98 160,140 200,140"/><polyline class="wire" points="${160 + (n - 1) * 10},98 ${160 + (n - 1) * 10},120 240,120 240,140 230,140"/><circle class="oval" cx="215" cy="140" r="16"/><line class="vec v2" x1="215" y1="148" x2="${(215 + 14 * Math.sin(ang * Math.PI / 180)).toFixed(1)}" y2="${(148 - 14 * Math.cos(ang * Math.PI / 180)).toFixed(1)}"/></svg>`;
      $(".out", el).innerHTML = vel === 0 ? `Magnet still: no change in flux, <b>no current</b>.` : `Flux ${vel > 0 ? "increasing" : "decreasing"}: EMF ∝ N × rate = <b>${Math.abs(emf).toFixed(1)}</b> (needle ${emf < 0 ? "left" : "right"})<br><small class="muted">Lenz: the coil's induced pole ${vel > 0 ? "facing the magnet is N, pushing it away" : "facing the magnet is S, pulling it back"}. Faster or more turns, bigger EMF.</small>`; };
    const move = dir => { simCancel(el, raf); const s = +$('[data-v=s]', el).value; vel = dir * s; const step = () => { x += vel * 0.6 * simSpeed(el); if ((dir > 0 && x >= 140) || (dir < 0 && x <= 30)) { x = Math.max(30, Math.min(140, x)); vel = 0; draw(); return; } draw(); raf = simRAF(el, step); }; raf = simRAF(el, step); };
    $(".in", el).addEventListener("click", () => move(1)); $(".out2", el).addEventListener("click", () => move(-1)); $(".hold", el).addEventListener("click", () => { simCancel(el, raf); vel = 0; draw(); });
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  physpectrum(el) {
    const B = [["Radio", 3, 9, "#64748b", "radio, TV, phones"], ["Microwave", 9, 11.5, "#0ea5e9", "ovens, radar, Wi-Fi"], ["Infrared", 11.5, 14.6, "#dc2626", "heat, remotes, thermal cameras"], ["Visible", 14.6, 14.9, "#16a34a", "seeing: red to violet"], ["Ultraviolet", 14.9, 16.5, "#7c3aed", "sunburn, sterilising"], ["X-ray", 16.5, 19.5, "#475569", "bones, airport scanners"], ["Gamma", 19.5, 22, "#111827", "nuclear decay, cancer treatment"]];
    el.innerHTML = `<span class="ex-t">Slide along the electromagnetic spectrum</span><label>log₁₀ of frequency (Hz) = <input type="range" min="4" max="21" step="0.5" value="14.75" data-v="f" aria-label="Logarithm of frequency"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const lf = +$('[data-v=f]', el).value, X = v => 10 + (v - 3) / 19 * 250, b = B.find(z => lf >= z[1] && lf < z[2]) || B[B.length - 1], lam = 3e8 / 10 ** lf;
      const fmt = v => { const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(1)} × 10${String(e).replace("-", "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])}`; };
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 90" role="img" aria-label="Electromagnetic spectrum bands from radio to gamma">${B.map(z => `<rect x="${X(z[1]).toFixed(1)}" y="20" width="${(X(z[2]) - X(z[1])).toFixed(1)}" height="26" fill="${z[3]}" opacity=".75"/>`).join("")}<line class="vec v2" x1="${X(lf).toFixed(1)}" y1="12" x2="${X(lf).toFixed(1)}" y2="54"/><text class="tick" x="10" y="66">low f, long λ</text><text class="tick" x="260" y="66" text-anchor="end">high f, short λ</text><text class="tick" x="10" y="82">radio</text><text class="tick" x="260" y="82" text-anchor="end">gamma</text></svg>`;
      $(".out", el).innerHTML = `<b>${b[0]}</b><br>f ≈ ${fmt(10 ** lf)} Hz<br>λ = c/f ≈ ${fmt(lam)} m<br><small class="muted">Uses: ${b[4]}. All travel at c in a vacuum; higher frequency means more energy per photon.</small>`; };
    $('[data-v=f]', el).addEventListener("input", draw); draw();
  },
  phyphoto(el) {
    el.innerHTML = `<span class="ex-t">Shine light on a metal (work function 2.0 eV)</span><label>Photon energy hf = <input type="range" min="1" max="6" step="0.1" value="3" data-v="e" aria-label="Photon energy in electronvolts"> <span data-o="e"></span> eV</label><label>Brightness = <input type="range" min="1" max="5" step="1" value="2" data-v="n" aria-label="Brightness"> <span data-o="n"></span></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const W = 2.0;
    const draw = () => { const e = +$('[data-v=e]', el).value, n = +$('[data-v=n]', el).value, k = e - W, on = k > 0;
      $('[data-o=e]', el).textContent = e.toFixed(1); $('[data-o=n]', el).textContent = n;
      const col = e < 1.8 ? "#dc2626" : e < 2.1 ? "#f97316" : e < 2.5 ? "#16a34a" : e < 3.1 ? "#2563eb" : "#7c3aed";
      let s = "";
      for (let i = 0; i < n; i++) { const y = 20 + i * 12; s += `<line x1="20" y1="${y}" x2="110" y2="${y + 30}" stroke="${col}" stroke-width="2"/>`; }
      if (on) for (let i = 0; i < n; i++) { const y = 40 + i * 10, len = 20 + k * 22; s += `<line class="vec v2" x1="130" y1="${y}" x2="${(130 + len).toFixed(1)}" y2="${(y - len * 0.4).toFixed(1)}"/><circle cx="${(130 + len).toFixed(1)}" cy="${(y - len * 0.4).toFixed(1)}" r="3"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 110" role="img" aria-label="Light hitting a metal plate and electrons leaving if the photon energy is above the work function"><rect class="solid" x="112" y="20" width="16" height="80"/>${s}<text class="tick" x="120" y="108" text-anchor="middle">metal</text></svg>`;
      $(".out", el).innerHTML = on ? `KEmax = hf − W = ${e.toFixed(1)} − 2.0 = <b>${k.toFixed(1)} eV</b><br>${n} × as many electrons as at brightness 1.<br><small class="muted">Brighter light gives more electrons, not faster ones.</small>` : `hf = ${e.toFixed(1)} eV is not more than W = 2.0 eV.<br><b>No electrons</b>, however bright the light.<br><small class="muted">Each photon acts alone, so brightness cannot help.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  phybohr(el) {
    el.innerHTML = `<span class="ex-t">Make the hydrogen electron jump</span><label>From level <select data-v="a" aria-label="Starting level"><option>2</option><option selected>3</option><option>4</option><option>5</option></select></label> <label>to level <select data-v="b" aria-label="Final level"><option selected>1</option><option>2</option><option>3</option><option>4</option></select></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const E = n => -13.6 / (n * n), Y = e => 100 - (e + 13.6) / 13.6 * 85;
    const draw = () => { const a = +$('[data-v=a]', el).value, b = +$('[data-v=b]', el).value;
      let s = "";
      for (let n = 1; n <= 5; n++) s += `<line class="thin" x1="40" x2="200" y1="${Y(E(n)).toFixed(1)}" y2="${Y(E(n)).toFixed(1)}"/><text class="tick" x="205" y="${(Y(E(n)) + 3).toFixed(1)}">n=${n}: ${E(n).toFixed(2)} eV</text>`;
      if (a !== b) s += `<line class="vec v2" x1="120" x2="120" y1="${Y(E(a)).toFixed(1)}" y2="${Y(E(b)).toFixed(1)}"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 290 110" role="img" aria-label="Hydrogen energy levels with an arrow for the chosen jump">${s}</svg>`;
      const d = E(a) - E(b), lam = 1240 / Math.abs(d || 1);
      const band = lam < 400 ? "ultraviolet" : lam <= 700 ? "visible light" : "infrared";
      $(".out", el).innerHTML = a === b ? `Same level: no jump, no photon.` : d > 0 ? `Down a level: a photon is <b>given off</b>.<br>E = ${E(a).toFixed(2)} − (${E(b).toFixed(2)}) = <b>${d.toFixed(2)} eV</b><br>λ ≈ ${lam.toFixed(0)} nm (${band})` : `Up a level: the atom must <b>absorb</b> a photon of exactly ${(-d).toFixed(2)} eV.<br>λ ≈ ${lam.toFixed(0)} nm (${band})`; };
    $$("select", el).forEach(i => i.addEventListener("change", draw)); draw();
  },
  phydiode(el) {
    el.innerHTML = `<span class="ex-t">Bias a silicon diode (0.7 V) in series with a 430 Ω resistor</span><label>Supply voltage = <input type="range" min="-5" max="5" step="0.5" value="5" data-v="v" aria-label="Supply voltage"> <span data-o="v"></span> V</label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const v = +$('[data-v=v]', el).value, fwd = v > 0.7, i = fwd ? (v - 0.7) / 430 : 0;
      $('[data-o=v]', el).textContent = v.toFixed(1);
      const w = v > 0 ? 6 : 6 + Math.abs(v) * 4;
      const dots = fwd ? Array.from({ length: 6 }, (_, k) => `<circle cx="${30 + k * 38}" cy="18" r="3"/>`).join("") : "";
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 100" role="img" aria-label="A p-n junction with its depletion layer, wider in reverse bias"><rect x="40" y="35" width="90" height="40" fill="#fecaca"/><rect x="140" y="35" width="90" height="40" fill="#bfdbfe"/><rect x="${(135 - w).toFixed(1)}" y="35" width="${(2 * w).toFixed(1)}" height="40" fill="#e5e7eb"/><text class="tick" x="85" y="60" text-anchor="middle">p (holes)</text><text class="tick" x="185" y="60" text-anchor="middle">n (electrons)</text><text class="tick" x="135" y="92" text-anchor="middle">depletion layer</text>${dots}</svg>`;
      $(".out", el).innerHTML = v > 0.7 ? `<b>Forward bias</b> (p to +).<br>I = (${v.toFixed(1)} − 0.7) ÷ 430 = <b>${(i * 1000).toFixed(1)} mA</b>` : v > 0 ? `Forward, but below 0.7 V: <b>almost no current</b> yet.` : v === 0 ? `No supply: no current.` : `<b>Reverse bias</b> (p to −).<br>The depletion layer widens: <b>almost no current</b>.`; };
    $('[data-v=v]', el).addEventListener("input", draw); draw();
  },
  phydecay(el) {
    el.innerHTML = `<span class="ex-t">Watch a radioactive sample decay</span><label>Half-life = <input type="range" min="1" max="5" step="1" value="2" data-v="h" aria-label="Half-life in days"> <span data-o="h"></span> days</label><label>Time = <input type="range" min="0" max="12" step="1" value="6" data-v="t" aria-label="Time in days"> <span data-o="t"></span> days</label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const N0 = 80;
    const draw = () => { const h = +$('[data-v=h]', el).value, t = +$('[data-v=t]', el).value, n = N0 * 0.5 ** (t / h);
      $('[data-o=h]', el).textContent = h; $('[data-o=t]', el).textContent = t;
      const X = d => 30 + d / 12 * 220, Yv = m => 95 - m / N0 * 80;
      let p = ""; for (let d = 0; d <= 12; d += 0.25) p += `${d ? "L" : "M"}${X(d).toFixed(1)},${Yv(N0 * 0.5 ** (d / h)).toFixed(1)}`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 110" role="img" aria-label="Decay curve of mass against time, halving every half-life"><line class="thin" x1="30" y1="95" x2="255" y2="95"/><line class="thin" x1="30" y1="10" x2="30" y2="95"/><path class="ray" d="${p}" fill="none"/><circle cx="${X(t).toFixed(1)}" cy="${Yv(n).toFixed(1)}" r="4"/><text class="tick" x="255" y="107" text-anchor="end">t (days)</text><text class="tick" x="34" y="12">mass (g)</text></svg>`;
      const k = t / h;
      $(".out", el).innerHTML = `${t} days = ${Number.isInteger(k) ? k : k.toFixed(2)} half-lives<br>Left: 80 × (½)<sup>${Number.isInteger(k) ? k : k.toFixed(2)}</sup> = <b>${n < 10 ? n.toFixed(2) : n.toFixed(1)} g</b><br><small class="muted">The sample never quite reaches zero.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
};
$$(".explore[data-explore]", unitEl).forEach(el => { const f = EX[el.dataset.explore]; if (f) { f(el); if (/simRAF/.test(f.toString())) simBar(el); } });
})();
