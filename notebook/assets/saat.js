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
  chefair(el) {
    el.innerHTML = `<span class="ex-t">Run a fair test: does warmer water dissolve sugar faster?</span><label>Water temperature = <input type="range" min="10" max="70" step="10" value="20" data-v="t" aria-label="Water temperature in degrees Celsius"> <span data-o="t"></span> °C</label><label>Water volume = <input type="range" min="100" max="300" step="100" value="100" data-v="v" aria-label="Water volume in millilitres"> <span data-o="v"></span> mL</label><label><input type="checkbox" data-v="s"> Stir the water</label><div class="btns"><button type="button" class="play">▶ Run trial</button><button type="button" data-k="clear">Clear table</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let rows = [], f = 0, raf = 0;
    const v = k => +$(`[data-v=${k}]`, el).value, st = () => $('[data-v=s]', el).checked;
    const time = (t, vol, s) => Math.round(240 * Math.pow(0.8, (t - 10) / 10) * (vol / 100) * (s ? 0.5 : 1));
    const draw = () => { const t = v("t"), vol = v("v"), s = st(), T = time(t, vol, s);
      $('[data-o=t]', el).textContent = t; $('[data-o=v]', el).textContent = vol;
      const r = 22 * (1 - f), h = 40 + vol / 10;
      const dots = Array.from({ length: Math.round(f * 18) }, (_, k) => `<circle cx="${60 + (k * 37) % 100}" cy="${140 - h + 12 + (k * 23) % (h - 18)}" r="2.5" class="obj"/>`).join("");
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 160" role="img" aria-label="A beaker of water with a sugar cube dissolving"><path class="wire" d="M45 30V145H165V30"/><rect class="solid" x="46" y="${145 - h}" width="118" height="${h - 1}"/>${r > 1 ? `<rect class="obj" x="${105 - r / 2}" y="${143 - r}" width="${r}" height="${r}" rx="2"/>` : ""}${dots}<text class="tick" x="180" y="${150 - h}">${vol} mL</text><text class="tick" x="105" y="22" text-anchor="middle">${t} °C${s ? " · stirred" : ""}</text></svg>`;
      const base = rows[0], changed = base ? [base.t !== t && "temperature", base.vol !== vol && "volume", base.s !== s && "stirring"].filter(Boolean) : [];
      const fair = changed.length <= 1 && (!changed.length || changed[0] === "temperature");
      $(".out", el).innerHTML = (rows.length ? `<table class="mini"><tr><th>°C</th><th>mL</th><th>stir</th><th>time (s)</th></tr>${rows.map(x => `<tr><td>${x.t}</td><td>${x.vol}</td><td>${x.s ? "yes" : "no"}</td><td>${x.T}</td></tr>`).join("")}</table>` : "Press Run trial to record a result.") +
        `<br>Independent: <b>temperature</b> · Dependent: <b>dissolving time</b><br>${base && !fair ? `<span class="b">Unfair test: you also changed ${changed.filter(c => c !== "temperature").join(" and ")}. Keep it the same as trial 1.</span>` : `<span class="g">Fair so far: only temperature changes.</span>`}`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 1800); draw(); if (f < 1) raf = simRAF(el, step); else { rows.push({ t: v("t"), vol: v("v"), s: st(), T: time(v("t"), v("v"), st()) }); if (rows.length > 6) rows.shift(); draw(); } }; raf = simRAF(el, step); });
    $('[data-k=clear]', el).addEventListener("click", () => { rows = []; f = 0; draw(); });
    $$("input", el).forEach(i => i.addEventListener(i.type === "checkbox" ? "change" : "input", () => { simCancel(el, raf); f = 0; draw(); })); draw();
  },
  chestates(el) {
    el.innerHTML = `<span class="ex-t">Heat water and watch the particles</span><label>Temperature = <input type="range" min="-40" max="140" step="10" value="20" data-v="t" aria-label="Temperature in degrees Celsius"> <span data-o="t"></span> °C</label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Move particles</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const N = 16, P = Array.from({ length: N }, (_, k) => ({ gx: 70 + (k % 4) * 22, gy: 60 + Math.floor(k / 4) * 22, x: 0, y: 0, vx: Math.cos(k * 2.3), vy: Math.sin(k * 1.7) }));
    let on = false, raf = 0, last = 0, ph = 0;
    const state = t => t < 0 ? "solid" : t < 100 ? "liquid" : "gas";
    const place = () => { const s = state(+$('[data-v=t]', el).value);
      P.forEach((p, k) => { if (s === "solid") { p.x = p.gx; p.y = p.gy; } else if (s === "liquid") { p.x = 50 + (k % 6) * 22 + (k * 7) % 9; p.y = 100 + Math.floor(k / 6) * 18 + (k * 5) % 7; } else { p.x = 30 + (k * 53) % 160; p.y = 25 + (k * 37) % 115; } }); };
    const draw = () => { const t = +$('[data-v=t]', el).value, s = state(t), amp = s === "solid" ? 2 : 0;
      $('[data-o=t]', el).textContent = t;
      const dots = P.map((p, k) => `<circle class="obj" cx="${(p.x + amp * Math.sin(ph * 9 + k)).toFixed(1)}" cy="${(p.y + amp * Math.cos(ph * 11 + k)).toFixed(1)}" r="8"/>`).join("");
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 220 160" role="img" aria-label="Particles of water as a ${s}"><rect class="wire" x="18" y="12" width="184" height="140" rx="6" fill="none"/>${dots}<text class="tick" x="110" y="8" text-anchor="middle">${s}</text></svg>`;
      $(".out", el).innerHTML = `${t} °C = ${t + 273} K → <b>${s}</b><br>${s === "solid" ? "Particles packed in fixed places; they only vibrate. Definite shape and volume." : s === "liquid" ? "Particles touch but slide past each other. Definite volume, no fixed shape." : "Particles far apart, moving fast in all directions. No fixed shape or volume; easy to compress."}<br><small class="muted">Melting (0 °C) and boiling (100 °C) are physical changes: still H₂O.</small>`; };
    const move = dt => { const s = state(+$('[data-v=t]', el).value), sp = s === "gas" ? 90 : s === "liquid" ? 18 : 0; ph += dt;
      P.forEach(p => { if (!sp) return; p.x += p.vx * sp * dt; p.y += p.vy * sp * dt; const top = s === "gas" ? 22 : 92;
        if (p.x < 28 || p.x > 192) { p.vx *= -1; p.x = Math.max(28, Math.min(192, p.x)); } if (p.y < top || p.y > 142) { p.vy *= -1; p.y = Math.max(top, Math.min(142, p.y)); } }); };
    const loop = n => { if (!on) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; move(dt); draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop particles" : "▶ Move particles"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $('[data-v=t]', el).addEventListener("input", () => { place(); draw(); }); place(); draw();
  },
  cheseparate(el) {
    const M = [
      ["Sand + water", "heterogeneous", "Filtration", "Sand particles are too big to pass through the filter paper; water passes.", "filter"],
      ["Salt water", "homogeneous (solution)", "Distillation (or evaporation for the salt)", "Water boils at 100 °C; salt does not. Condense the vapour to get pure water.", "distil"],
      ["Black ink", "homogeneous", "Chromatography", "Each dye sticks to the paper differently, so they travel different distances.", "chrom"],
      ["Iron + sulfur powder", "heterogeneous", "Magnet", "Iron is magnetic; sulfur is not. (After heating they react to make FeS, a compound a magnet cannot split.)", "mag"],
      ["Copper sulfate solution", "homogeneous (solution)", "Crystallisation", "Evaporate some water and cool: pure crystals form.", "cryst"]];
    el.innerHTML = `<span class="ex-t">Pick a mixture and see how to separate it</span><div class="btns" role="group" aria-label="Mixture">${M.map((m, k) => `<button type="button" data-k="${k}" aria-pressed="${k === 0}">${m[0]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const pic = { filter: `<path class="wire" d="M60 30L110 90L160 30Z"/><path class="obj" d="M80 50L110 85L140 50Z"/><rect class="solid" x="85" y="110" width="50" height="35"/><text class="tick" x="110" y="24" text-anchor="middle">filter paper</text><text class="tick" x="110" y="157" text-anchor="middle">filtrate (water)</text>`,
      distil: `<rect class="solid" x="20" y="90" width="50" height="50"/><path class="wire" d="M45 90V60H170V120"/><rect class="obj" x="150" y="120" width="40" height="25"/><text class="tick" x="45" y="155" text-anchor="middle">heat</text><text class="tick" x="110" y="52" text-anchor="middle">condenser</text><text class="tick" x="170" y="157" text-anchor="middle">pure water</text>`,
      chrom: `<rect class="wire" x="85" y="15" width="50" height="130" fill="none"/><line class="thin" x1="85" y1="130" x2="135" y2="130"/><circle class="obj" cx="110" cy="40" r="6"/><circle class="solid" cx="110" cy="70" r="6"/><circle class="obj" cx="110" cy="100" r="6"/><text class="tick" x="145" y="133">start line</text><text class="tick" x="145" y="44">dye that moves most</text>`,
      mag: `<path class="vec" d="M90 30V70a20 20 0 0 0 40 0V30"/><text class="tick" x="110" y="22" text-anchor="middle">magnet</text>${Array.from({ length: 8 }, (_, k) => `<circle class="obj" cx="${96 + (k % 4) * 9}" cy="${96 + Math.floor(k / 4) * 6}" r="2.5"/>`).join("")}${Array.from({ length: 10 }, (_, k) => `<circle class="solid" cx="${60 + k * 11}" cy="140" r="4"/>`).join("")}<text class="tick" x="110" y="157" text-anchor="middle">sulfur stays behind</text>`,
      cryst: `<path class="wire" d="M60 70V140H160V70"/><rect class="solid" x="61" y="110" width="98" height="29"/>${[75, 100, 125, 145].map(x => `<polygon class="obj" points="${x},125 ${x + 6},115 ${x + 12},125 ${x + 6},135"/>`).join("")}<text class="tick" x="110" y="60" text-anchor="middle">cool slowly</text>` };
    const draw = k => { const m = M[k]; $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 220 165" role="img" aria-label="${m[2]} apparatus">${pic[m[4]]}</svg>`;
      $(".out", el).innerHTML = `<b>${m[0]}</b>: ${m[1]} mixture<br>Method: <span class="g">${m[2]}</span><br><small class="muted">${m[3]}</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(+b.dataset.k); })); draw(0);
  },
  cheatom(el) {
    const EL = ["", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca"];
    el.innerHTML = `<span class="ex-t">Build an atom</span><label>protons = <input type="range" min="1" max="20" step="1" value="6" data-v="p" aria-label="Number of protons"> <span data-o="p"></span></label><label>neutrons = <input type="range" min="0" max="24" step="1" value="6" data-v="n" aria-label="Number of neutrons"> <span data-o="n"></span></label><label>electrons = <input type="range" min="0" max="22" step="1" value="6" data-v="e" aria-label="Number of electrons"> <span data-o="e"></span></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const v = k => +$(`[data-v=${k}]`, el).value, p = v("p"), n = v("n"), e = v("e"), A = p + n, q = p - e, sym = EL[p];
      ["p", "n", "e"].forEach(k => $(`[data-o=${k}]`, el).textContent = v(k));
      const shells = [2, 8, 8, 8]; let left = e, ring = "", r = 26;
      shells.forEach((cap, s) => { const k = Math.min(cap, left); left -= k; if (s < 3 || k) { const R = r + s * 16; ring += `<circle class="thin" cx="110" cy="80" r="${R}" fill="none"/>`; for (let j = 0; j < k; j++) { const a = j / k * 2 * Math.PI - Math.PI / 2; ring += `<circle class="dot" cx="${(110 + R * Math.cos(a)).toFixed(1)}" cy="${(80 + R * Math.sin(a)).toFixed(1)}" r="3"/>`; } } });
      let nuc = "", pp = 0; const tot = Math.min(p + n, 44); for (let j = 0; j < tot; j++) { const isP = pp < p && (pp + 0.5) / (j + 1) <= p / (p + n) + 1e-9 || j - pp >= n; if (isP) pp++; const a = j * 2.4, rr = 2.2 * Math.sqrt(j); nuc += `<circle class="${isP ? "obj" : "solid"}" cx="${(110 + rr * Math.cos(a)).toFixed(1)}" cy="${(80 + rr * Math.sin(a)).toFixed(1)}" r="3.2"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 220 160" role="img" aria-label="Atom with ${p} protons, ${n} neutrons and ${e} electrons">${ring}${nuc}</svg>`;
      const stable = n >= p && n <= Math.round(p * 1.35) + 1 || p === 1 && n <= 2;
      $(".out", el).innerHTML = `Element: <b>${sym}</b> (atomic number Z = ${p})<br>Mass number A = ${p} + ${n} = <b>${A}</b> → <b><sup>${A}</sup>${sym}${q ? `<sup>${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}</sup>` : ""}</b><br>Charge: ${q === 0 ? `<span class="g">neutral atom</span>` : q > 0 ? `<span class="b">+${q}: a positive ion (lost electrons)</span>` : `<span class="b">${neg(q)}: a negative ion (gained electrons)</span>`}<br><small class="muted">Change neutrons: same element, new isotope. Change protons: a different element.${stable ? "" : " (This isotope would be very unstable.)"}</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  cherutherford(el) {
    el.innerHTML = `<span class="ex-t">Fire alpha particles at gold foil</span><div class="btns" role="group" aria-label="Atom model"><button type="button" data-k="nuc" aria-pressed="true">Nuclear atom (Rutherford)</button><button type="button" data-k="pud" aria-pressed="false">Plum pudding (Thomson)</button><button type="button" class="play">▶ Fire 20 particles</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let model = "nuc", f = 0, raf = 0, shots = [];
    const make = () => { shots = Array.from({ length: 20 }, (_, k) => { const b = (k - 9.5) * 6.5 + ((k * 37) % 7 - 3) * 0.6, close = Math.abs(b) < 5;
      return { b, defl: model === "pud" ? 0 : close ? (Math.abs(b) < 2 ? Math.PI - 0.3 : Math.sign(b || 1) * 1.1) : Math.abs(b) < 14 ? Math.sign(b) * 0.18 : 0 }; }); };
    const pos = (s, t) => { const x0 = 10, cx = 150; const tt = t * 280; if (x0 + tt < cx || !s.defl) return [x0 + tt, 80 + s.b]; const d = x0 + tt - cx; return [cx + d * Math.cos(s.defl), 80 + s.b + d * Math.sin(s.defl)]; };
    const draw = () => { let s = `<rect class="solid" x="146" y="10" width="8" height="140"/>`;
      s += model === "nuc" ? `<circle class="obj" cx="150" cy="80" r="3"/>` : `<circle class="obj" cx="150" cy="80" r="30" fill-opacity=".08"/>`;
      shots.forEach(sh => { const [x, y] = pos(sh, f); if (f > 0) s += `<line class="ray" x1="10" y1="${80 + sh.b}" x2="${Math.min(x, 150).toFixed(1)}" y2="${80 + sh.b}" stroke-opacity=".35"/>`; s += `<circle class="dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`; });
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 160" role="img" aria-label="Alpha particles fired at gold foil"><text class="tick" x="150" y="8" text-anchor="middle">gold foil</text>${s}</svg>`;
      const back = shots.filter(x => Math.abs(x.defl) > 1.5).length, bent = shots.filter(x => x.defl && Math.abs(x.defl) <= 1.5).length;
      $(".out", el).innerHTML = model === "nuc" ? `Straight through: <b>${20 - back - bent}</b> · bent: <b>${bent}</b> · bounced back: <b>${back}</b><br><span class="g">This matches the real result.</span><br><small class="muted">Most of the atom is empty space; a tiny, dense, positive nucleus repels the few alphas that come close.</small>` : `All 20 go almost straight through.<br><span class="b">But real alphas sometimes bounced back.</span><br><small class="muted">Spread-out positive charge is too weak to turn an alpha round, so Thomson's model had to go.</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); model = b.dataset.k; simCancel(el, raf); f = 0; make(); draw(); }));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); make(); const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 2600); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    make(); draw();
  },
  chenuclear(el) {
    const EL = { 82: "Pb", 83: "Bi", 84: "Po", 85: "At", 86: "Rn", 87: "Fr", 88: "Ra", 89: "Ac", 90: "Th", 91: "Pa", 92: "U", 93: "Np", 5: "B", 6: "C", 7: "N", 4: "Be", 53: "I", 54: "Xe", 55: "Cs", 52: "Te", 51: "Sb" };
    const START = [[238, 92], [226, 88], [14, 6], [131, 53]];
    el.innerHTML = `<span class="ex-t">Decay a nucleus step by step</span><label>Start with <select data-v="s" aria-label="Starting isotope">${START.map(([a, z], k) => `<option value="${k}">${EL[z]}-${a}</option>`).join("")}</select></label><div class="btns" role="group" aria-label="Decay type"><button type="button" class="play" data-d="a">α emit</button><button type="button" class="play" data-d="b">β emit</button><button type="button" class="play" data-d="g">γ emit</button><button type="button" data-d="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let A, Z, hist = [], f = 1, last = "", raf = 0;
    const sym = (a, z) => `<sup>${a}</sup><sub>${z}</sub>${EL[z] || "X"}`;
    const reset = () => { const [a, z] = START[+$('[data-v=s]', el).value]; A = a; Z = z; hist = []; last = ""; f = 1; };
    const draw = () => { const lab = { a: "α ⁴₂He", b: "β ⁰₋₁e", g: "γ" }[last] || "", x = 110 + f * 90;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 110" role="img" aria-label="Nucleus emitting radiation"><circle class="obj" cx="70" cy="55" r="30"/><text class="lab" x="70" y="60" text-anchor="middle">${EL[Z] || "X"}-${A}</text>${last && f < 1 ? (last === "g" ? `<path class="ray" d="M${x - 30},55 q5,-10 10,0 t10,0 t10,0"/>` : `<circle class="${last === "a" ? "solid" : "dot"}" cx="${x}" cy="55" r="${last === "a" ? 9 : 4}"/>`) : ""}${last ? `<text class="tick" x="200" y="30" text-anchor="middle">${lab}</text>` : ""}</svg>`;
      $(".out", el).innerHTML = `Now: <b>${sym(A, Z)}</b> (Z = ${Z}, A = ${A}, n = ${A - Z})<br>${hist.length ? hist.map(h => `<small>${h}</small>`).join("<br>") : `<small class="muted">α: A − 4, Z − 2 · β: Z + 1 · γ: no change in A or Z</small>`}`; };
    const go = d => { if (d === "r") { simCancel(el, raf); reset(); draw(); return; }
      const a0 = A, z0 = Z; if (d === "a") { A -= 4; Z -= 2; } else if (d === "b") { Z += 1; }
      hist.unshift(`${sym(a0, z0)} → ${sym(A, Z)} + ${d === "a" ? "⁴₂He" : d === "b" ? "⁰₋₁e" : "γ"}`); if (hist.length > 4) hist.pop();
      last = d; simCancel(el, raf); const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 1200); draw(); if (f < 1) raf = simRAF(el, step); }; f = 0; raf = simRAF(el, step); };
    $$("[data-d]", el).forEach(b => b.addEventListener("click", () => go(b.dataset.d)));
    $('[data-v=s]', el).addEventListener("change", () => { simCancel(el, raf); reset(); draw(); }); reset(); draw();
  },
  chebalance(el) {
    const EQ = [
      { n: "Water", L: [["H₂", { H: 2 }], ["O₂", { O: 2 }]], R: [["H₂O", { H: 2, O: 1 }]], ans: [2, 1, 2] },
      { n: "Methane burning", L: [["CH₄", { C: 1, H: 4 }], ["O₂", { O: 2 }]], R: [["CO₂", { C: 1, O: 2 }], ["H₂O", { H: 2, O: 1 }]], ans: [1, 2, 1, 2] },
      { n: "Rusting aluminium", L: [["Al", { Al: 1 }], ["O₂", { O: 2 }]], R: [["Al₂O₃", { Al: 2, O: 3 }]], ans: [4, 3, 2] },
      { n: "Iron(III) chloride", L: [["Fe", { Fe: 1 }], ["Cl₂", { Cl: 2 }]], R: [["FeCl₃", { Fe: 1, Cl: 3 }]], ans: [2, 3, 2] },
      { n: "Propane burning", L: [["C₃H₈", { C: 3, H: 8 }], ["O₂", { O: 2 }]], R: [["CO₂", { C: 1, O: 2 }], ["H₂O", { H: 2, O: 1 }]], ans: [1, 5, 3, 4] }];
    el.innerHTML = `<span class="ex-t">Balance the equation: change only the coefficients</span><label>Equation <select data-v="q" aria-label="Equation">${EQ.map((q, k) => `<option value="${k}">${q.n}</option>`).join("")}</select></label><div class="bal"></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let q, c;
    const build = () => { q = EQ[+$('[data-v=q]', el).value]; c = q.ans.map(() => 1);
      const sp = [...q.L, ...q.R];
      $(".bal", el).innerHTML = `<div class="btns" style="align-items:center">${sp.map((s, k) => `${k === q.L.length ? "<b>→</b>" : k ? "<b>+</b>" : ""}<button type="button" data-c="${k}" aria-label="Increase coefficient of ${s[0]}">1</button><span>${s[0]}</span>`).join(" ")}<button type="button" data-c="r">Reset</button></div>`;
      $$("[data-c]", el).forEach(b => b.addEventListener("click", () => { if (b.dataset.c === "r") c = c.map(() => 1); else { const k = +b.dataset.c; c[k] = c[k] >= 6 ? 1 : c[k] + 1; } draw(); })); draw(); };
    const draw = () => { const sp = [...q.L, ...q.R], nl = q.L.length, tally = side => { const t = {}; side.forEach(([_, a], k) => Object.entries(a).forEach(([e, m]) => t[e] = (t[e] || 0) + m * c[side === q.L ? k : k + nl])); return t; };
      $$("[data-c]", el).forEach(b => { if (b.dataset.c !== "r") b.textContent = c[+b.dataset.c]; });
      const tl = tally(q.L), tr = tally(q.R), els = Object.keys(tl), ok = els.every(e => tl[e] === tr[e]);
      const W = 60, bar = (e, k) => `<text class="tick" x="10" y="${28 + k * 26}">${e}</text><rect class="obj" x="40" y="${16 + k * 26}" width="${tl[e] * 8}" height="10"/><rect class="${tl[e] === tr[e] ? "obj" : "solid"}" x="140" y="${16 + k * 26}" width="${tr[e] * 8}" height="10"/><text class="tick" x="${44 + tl[e] * 8}" y="${25 + k * 26}">${tl[e]}</text><text class="tick" x="${144 + tr[e] * 8}" y="${25 + k * 26}">${tr[e]}</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 250 ${30 + els.length * 26}" role="img" aria-label="Atom counts on each side"><text class="tick" x="40" y="10">reactants</text><text class="tick" x="140" y="10">products</text>${els.map(bar).join("")}</svg>`;
      $(".out", el).innerHTML = `${els.map(e => `${e}: ${tl[e]} → ${tr[e]} ${tl[e] === tr[e] ? "✓" : "✗"}`).join("<br>")}<br>${ok ? `<span class="g">Balanced!${c.join() === q.ans.join() ? " Smallest whole numbers." : " Can you make the numbers smaller?"}</span>` : `<small class="muted">Tap a coefficient to raise it. Balance the element that appears in only one substance on each side first; leave O₂ till last.</small>`}`; };
    $('[data-v=q]', el).addEventListener("change", build); build();
  },
  chemole(el) {
    const S = [["H₂O", 18, 3], ["CO₂", 44, 3], ["NaCl", 58.5, 2], ["O₂", 32, 2], ["C (carbon)", 12, 1], ["CH₄", 16, 5]];
    el.innerHTML = `<span class="ex-t">The mole map: mass ⇄ moles ⇄ particles</span><label>Substance <select data-v="s" aria-label="Substance">${S.map((s, k) => `<option value="${k}">${s[0]} (${s[1]} g/mol)</option>`).join("")}</select></label><label>Mass = <input type="range" min="1" max="120" step="1" value="36" data-v="m" aria-label="Mass in grams"> <span data-o="m"></span> g</label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const sci = x => { if (!x) return "0"; const e = Math.floor(Math.log10(x)), m = x / 10 ** e; return `${m.toFixed(2)} × 10<sup>${e}</sup>`; }, r = x => +x.toFixed(3);
    const draw = () => { const [nm, M, at] = S[+$('[data-v=s]', el).value], m = +$('[data-v=m]', el).value, n = m / M, N = n * 6.02e23;
      $('[data-o=m]', el).textContent = m;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 110" role="img" aria-label="Mole map: mass divided by molar mass gives moles; moles times Avogadro's number gives particles"><rect class="obj" x="5" y="35" width="80" height="40" rx="8"/><text class="lab" x="45" y="60" text-anchor="middle">${m} g</text><rect class="obj" x="110" y="35" width="80" height="40" rx="8"/><text class="lab" x="150" y="60" text-anchor="middle">${r(n)} mol</text><rect class="obj" x="215" y="35" width="80" height="40" rx="8"/><text class="lab" x="255" y="60" text-anchor="middle">particles</text><line class="vec" x1="86" y1="45" x2="104" y2="45"/><polygon class="ah" points="109,45 102,41 102,49"/><line class="vec" x1="191" y1="45" x2="209" y2="45"/><polygon class="ah" points="214,45 207,41 207,49"/><text class="tick" x="98" y="28" text-anchor="middle">÷ ${M}</text><text class="tick" x="202" y="28" text-anchor="middle">× 6.02×10²³</text><text class="tick" x="98" y="92" text-anchor="middle">× ${M}</text><text class="tick" x="202" y="92" text-anchor="middle">÷ 6.02×10²³</text></svg>`;
      $(".out", el).innerHTML = `${m} g ÷ ${M} g/mol = <b>${r(n)} mol</b> of ${nm}<br>× 6.02 × 10²³ = <b>${sci(N)}</b> ${at === 1 ? "atoms" : nm === "NaCl" ? "formula units" : "molecules"}${at > 1 ? `<br>= ${sci(N * at)} atoms in total (${at} per ${nm === "NaCl" ? "unit" : "molecule"})` : ""}<br><small class="muted">${Math.abs(n - Math.round(n)) < 1e-9 || Math.abs(n * 2 - Math.round(n * 2)) < 1e-9 ? "A tidy number of moles, like an exam question." : "Try a mass that gives a whole or half mole."}</small>`; };
    $('[data-v=s]', el).addEventListener("change", draw); $('[data-v=m]', el).addEventListener("input", draw); draw();
  },
  checonfig(el) {
    const SYM = ["", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr"];
    const ORD = [["1s", 1], ["2s", 1], ["2p", 3], ["3s", 1], ["3p", 3], ["4s", 1], ["3d", 5], ["4p", 3]];
    el.innerHTML = `<span class="ex-t">Fill the orbitals (aufbau, Pauli, Hund)</span><label>Atomic number Z = <input type="range" min="1" max="36" step="1" value="8" data-v="z" aria-label="Atomic number"> <span data-o="z"></span></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const Z = +$('[data-v=z]', el).value; $('[data-o=z]', el).textContent = `${Z} (${SYM[Z]})`;
      let left = Z, s = "", cfg = []; const exc = Z === 24 || Z === 29;
      const E = ORD.map(([sub, no]) => { const e = Math.min(no * 2, left); left -= e; return e; }); if (exc) { E[5] -= 1; E[6] += 1; }
      ORD.forEach(([sub, no], k) => { const e = E[k];
        const y = 150 - k * 17; s += `<text class="tick" x="4" y="${y + 4}">${sub}</text>`;
        for (let o = 0; o < no; o++) { const bx = 30 + o * 26; s += `<rect class="${e ? "obj" : "thin"}" x="${bx}" y="${y - 7}" width="22" height="14" rx="2" fill="none"/>`;
          const up = e >= o + 1, dn = e >= no + o + 1; if (up) s += `<text class="lab" x="${bx + 7}" y="${y + 5}" text-anchor="middle">↑</text>`; if (dn) s += `<text class="lab" x="${bx + 15}" y="${y + 5}" text-anchor="middle">↓</text>`; }
        if (e) cfg.push(`${sub}<sup>${e}</sup>`); });
      const val = (() => { let n = 0, hi = 0; cfg.forEach(c => { const lv = +c[0]; if (lv > hi) hi = lv; }); cfg.forEach(c => { if (+c[0] === hi && !/d/.test(c)) n += +c.match(/<sup>(\d+)/)[1]; }); return n; })();
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 170 160" role="img" aria-label="Orbital diagram for ${SYM[Z]}">${s}<text class="tick" x="166" y="12" text-anchor="end">energy ↑</text></svg>`;
      $(".out", el).innerHTML = `<b>${SYM[Z]}</b>: ${cfg.join(" ")}<br>Valence electrons: <b>${val}</b>${exc ? `<br><span class="b">Exception: a half-full or full 3d is extra stable, so one 4s electron moves to 3d.</span>` : ""}<br><small class="muted">Each box is one orbital: two electrons at most, opposite spins (Pauli). In p and d, one electron goes in each box before any pair up (Hund). 4s fills before 3d.</small>`; };
    $('[data-v=z]', el).addEventListener("input", draw); draw();
  },
  chetrend(el) {
    const S = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca".split(" ");
    const D = { r: [37, 31, 152, 112, 85, 77, 75, 73, 72, 71, 186, 160, 143, 118, 110, 103, 100, 98, 227, 197], ie: [1312, 2372, 520, 900, 801, 1086, 1402, 1314, 1681, 2081, 496, 738, 578, 787, 1012, 1000, 1251, 1521, 419, 590], en: [2.2, null, 0.98, 1.57, 2.04, 2.55, 3.04, 3.44, 3.98, null, 0.93, 1.31, 1.61, 1.9, 2.19, 2.58, 3.16, null, 0.82, 1.0] };
    const U = { r: ["Atomic radius", "pm"], ie: ["First ionisation energy", "kJ/mol"], en: ["Electronegativity", "(Pauling)"] };
    const pos = z => { if (z === 1) return [0, 0]; if (z === 2) return [7, 0]; if (z <= 10) return [z <= 4 ? z - 3 : z - 3, 1]; if (z <= 18) return [z <= 12 ? z - 11 : z - 11, 2]; return [z - 19, 3]; };
    el.innerHTML = `<span class="ex-t">See the trends: tap a property, then an element</span><div class="btns" role="group" aria-label="Property">${Object.keys(U).map((k, i) => `<button type="button" data-p="${k}" aria-pressed="${i === 0}">${U[k][0]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let p = "r", sel = 11;
    const draw = () => { const vals = D[p].filter(v => v !== null), lo = Math.min(...vals), hi = Math.max(...vals);
      let s = ""; S.forEach((sy, k) => { const z = k + 1, [cx, cy] = pos(z), v = D[p][k], f = v === null ? 0 : (v - lo) / (hi - lo), x = 6 + cx * 36, y = 18 + cy * 36;
        s += `<g data-z="${z}" style="cursor:pointer"><rect x="${x}" y="${y}" width="33" height="33" rx="4" class="obj" style="fill-opacity:${v === null ? 0 : (0.08 + 0.8 * f).toFixed(2)};stroke-width:${z === sel ? 3 : 1}"/><text class="tick" x="${x + 16.5}" y="${y + 21}" text-anchor="middle">${sy}</text></g>`; });
      s += `<text class="tick" x="6" y="12">group 1</text><text class="tick" x="294" y="12" text-anchor="end">18</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 166" role="img" aria-label="First 20 elements shaded by ${U[p][0]}">${s}</svg>`;
      $$("[data-z]", el).forEach(g => g.addEventListener("click", () => { sel = +g.dataset.z; draw(); }));
      const v = D[p][sel - 1];
      $(".out", el).innerHTML = `<b>${S[sel - 1]}</b> (Z = ${sel}): ${U[p][0].toLowerCase()} = <b>${v === null ? "not usually given (noble gas)" : v + " " + U[p][1]}</b><br>${p === "r" ? "Across a period: <b>smaller</b> (more protons pull the same shell in). Down a group: <b>larger</b> (more shells)." : p === "ie" ? "Across a period: <b>higher</b>. Down a group: <b>lower</b> (outer electron farther away and shielded)." : "Across a period: <b>higher</b>. Down a group: <b>lower</b>. Fluorine is the most electronegative element."}<br><small class="muted">Darker = larger value.</small>`; };
    $$("[data-p]", el).forEach(b => b.addEventListener("click", () => { $$("[data-p]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); p = b.dataset.p; draw(); })); draw();
  },
  cheionic(el) {
    const C = [["Na", 1, "sodium"], ["K", 1, "potassium"], ["NH₄", 1, "ammonium"], ["Mg", 2, "magnesium"], ["Ca", 2, "calcium"], ["Fe", 2, "iron(II)"], ["Fe", 3, "iron(III)"], ["Al", 3, "aluminium"], ["Cu", 2, "copper(II)"]];
    const A = [["Cl", 1, "chloride"], ["O", 2, "oxide"], ["S", 2, "sulfide"], ["N", 3, "nitride"], ["OH", 1, "hydroxide"], ["NO₃", 1, "nitrate"], ["SO₄", 2, "sulfate"], ["CO₃", 2, "carbonate"], ["PO₄", 3, "phosphate"]];
    const poly = s => s.length > 2 || /[₀-₉]/.test(s) || s === "OH";
    el.innerHTML = `<span class="ex-t">Make an ionic compound: balance the charges</span><label>Cation <select data-v="c" aria-label="Cation">${C.map((c, k) => `<option value="${k}">${c[0]}${c[1] > 1 ? c[1] : ""}+ (${c[2]})</option>`).join("")}</select></label> <label>Anion <select data-v="a" aria-label="Anion">${A.map((a, k) => `<option value="${k}">${a[0]}${a[1] > 1 ? a[1] : ""}− (${a[2]})</option>`).join("")}</select></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const g = (a, b) => b ? g(b, a % b) : a, sub = n => n > 1 ? String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) : "";
    const draw = () => { const c = C[+$('[data-v=c]', el).value], a = A[+$('[data-v=a]', el).value], l = c[1] * a[1] / g(c[1], a[1]), nc = l / c[1], na = l / a[1];
      const part = (s, n) => n > 1 && poly(s) ? `(${s})${sub(n)}` : s + sub(n), f = part(c[0], nc) + part(a[0], na);
      let s = ""; for (let k = 0; k < nc; k++) s += `<rect class="obj" x="${20 + k * 34}" y="20" width="${28}" height="${14 * c[1]}" rx="3"/><text class="tick" x="${34 + k * 34}" y="16" text-anchor="middle">+${c[1]}</text>`;
      for (let k = 0; k < na; k++) s += `<rect class="solid" x="${20 + k * 34}" y="${100 - 14 * a[1]}" width="28" height="${14 * a[1]}" rx="3"/><text class="tick" x="${34 + k * 34}" y="112" text-anchor="middle">−${a[1]}</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 118" role="img" aria-label="${nc} cations and ${na} anions with equal total charge">${s}<text class="tick" x="225" y="40" text-anchor="end">+${l}</text><text class="tick" x="225" y="95" text-anchor="end">−${l}</text></svg>`;
      $(".out", el).innerHTML = `${nc} × (+${c[1]}) + ${na} × (−${a[1]}) = 0<br>Formula: <b>${f}</b><br>Name: <b>${c[2]} ${a[2]}</b><br><small class="muted">Write the cation first. Brackets only around a polyatomic ion that needs a subscript. Roman numerals give the charge of metals like iron and copper.</small>`; };
    $$("select", el).forEach(s => s.addEventListener("change", draw)); draw();
  },
  chemetal(el) {
    el.innerHTML = `<span class="ex-t">The electron sea in a metal</span><div class="btns" role="group" aria-label="What to do"><button type="button" data-k="free" aria-pressed="true">Just sit</button><button type="button" data-k="volt" aria-pressed="false">Connect a battery</button><button type="button" data-k="hammer" aria-pressed="false">Hit with a hammer</button><button type="button" data-k="ionic" aria-pressed="false">Compare: hit an ionic crystal</button><button type="button" class="play" aria-pressed="false">▶ Run</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let mode = "free", on = false, raf = 0, last = 0, t = 0;
    const E = Array.from({ length: 22 }, (_, k) => ({ x: (k * 47) % 230 + 15, y: (k * 29) % 100 + 20, a: k * 1.3 }));
    const draw = () => { const shift = (mode === "hammer" || mode === "ionic") ? Math.min(1, t / 1.5) * 26 : 0; let s = "";
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = 30 + c * 40 + (r < 2 ? shift : 0), y = 28 + r * 30;
        const cls = mode === "ionic" ? ((r + c) % 2 ? "solid" : "obj") : "obj", lab = mode === "ionic" ? ((r + c) % 2 ? "−" : "+") : "+";
        s += `<circle class="${cls}" cx="${x}" cy="${y}" r="12"/><text class="tick" x="${x}" y="${y + 4}" text-anchor="middle">${lab}</text>`; }
      if (mode !== "ionic") E.forEach(e => s += `<circle class="dot" cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="3"/>`);
      if (mode === "volt") s += `<text class="tick" x="5" y="138">−</text><text class="tick" x="268" y="138">+ battery</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 145" role="img" aria-label="Metal cations in a sea of electrons">${s}</svg>`;
      const msg = { free: "Metal cations sit in a sea of <b>delocalised electrons</b> that belong to the whole metal. The attraction between them is the <b>metallic bond</b>.", volt: "The free electrons drift toward the + terminal: <b>metals conduct electricity</b> (and heat) as solids.", hammer: "The layers slide, but the electron sea moves with them and keeps holding the cations: the metal <b>bends</b> (malleable, ductile).", ionic: `${shift > 20 ? `<span class="b">Like charges now line up and repel: the crystal shatters.</span>` : "Run it: the layer slides…"} Ionic solids are <b>brittle</b>.` }[mode];
      $(".out", el).innerHTML = `${msg}<br><small class="muted">Press Run to animate. Pause and slow motion are below.</small>`; };
    const step = dt => { t += dt; E.forEach(e => { if (mode === "volt") { e.x += 60 * dt; if (e.x > 285) e.x = 15; e.y += Math.sin(t * 5 + e.a) * 0.4; } else { e.a += dt * 3; e.x += Math.cos(e.a) * 40 * dt; e.y += Math.sin(e.a * 1.3) * 40 * dt; e.x = Math.max(12, Math.min(288, e.x)); e.y = Math.max(15, Math.min(130, e.y)); } }); };
    const loop = n => { if (!on) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; step(dt); draw(); raf = simRAF(el, loop); };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); mode = b.dataset.k; t = 0; draw(); }));
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Run"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    draw();
  },
  chebond(el) {
    const B = [["H–H", "H₂", 1, 74, 436, "H", "H", 0, 0], ["F–F", "F₂", 1, 142, 159, "F", "F", 3, 3], ["O=O", "O₂", 2, 121, 498, "O", "O", 2, 2], ["N≡N", "N₂", 3, 110, 945, "N", "N", 1, 1], ["C–C", "ethane", 1, 154, 347, "C", "C", 0, 0], ["C=C", "ethene", 2, 134, 614, "C", "C", 0, 0], ["C≡C", "ethyne", 3, 120, 839, "C", "C", 0, 0]];
    el.innerHTML = `<span class="ex-t">Single, double, triple: share more, pull closer</span><div class="btns" role="group" aria-label="Bond">${B.map((b, k) => `<button type="button" data-k="${k}" aria-pressed="${k === 3}">${b[0]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = k => { const [lab, mol, n, len, en, a1, a2, lp1, lp2] = B[k], d = len * 0.45, x1 = 110 - d / 2 - 22, x2 = 110 + d / 2 + 22;
      let s = `<circle class="obj" cx="${x1}" cy="55" r="24"/><circle class="obj" cx="${x2}" cy="55" r="24"/><text class="lab" x="${x1}" y="60" text-anchor="middle">${a1}</text><text class="lab" x="${x2}" y="60" text-anchor="middle">${a2}</text>`;
      for (let p = 0; p < n; p++) { const y = 55 + (p - (n - 1) / 2) * 12; s += `<circle class="dot" cx="${110 - 4}" cy="${y}" r="3"/><circle class="dot" cx="${110 + 4}" cy="${y}" r="3"/>`; }
      const lone = (x, m, side) => { let o = ""; for (let j = 0; j < m; j++) { const a = (side < 0 ? Math.PI : 0) + (j - (m - 1) / 2) * 0.9; o += `<circle class="thin" cx="${(x + 34 * Math.cos(a)).toFixed(1)}" cy="${(55 + 34 * Math.sin(a)).toFixed(1)}" r="3"/>`; } return o; };
      s += lone(x1, lp1, -1) + lone(x2, lp2, 1);
      s += `<rect class="obj" x="10" y="100" width="${len * 1.2}" height="9"/><text class="tick" x="${14 + len * 1.2}" y="108">${len} pm</text><rect class="solid" x="10" y="116" width="${en / 6}" height="9"/><text class="tick" x="${14 + en / 6}" y="124">${en} kJ/mol</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 250 132" role="img" aria-label="${mol}: ${n} shared pair${n > 1 ? "s" : ""}, bond length ${len} pm">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${lab}</b> in ${mol}: ${n} shared pair${n > 1 ? "s" : ""} = ${2 * n} electrons<br>${n === 1 ? "1 σ bond" : `1 σ + ${n - 1} π bond${n > 2 ? "s" : ""}`}<br>Length <b>${len} pm</b> · bond energy <b>${en} kJ/mol</b><br><small class="muted">Top bar: length. Bottom bar: energy to break. More shared pairs → shorter and stronger. Open circles: lone pairs.</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(+b.dataset.k); })); draw(3);
  },
  chevsepr(el) {
    // [formula, centre, outer, bonding groups, lone pairs, shape, angle, hybrid, polar, outer angles (deg, 2D drawing)]
    const M = [["BeCl₂", "Be", "Cl", 2, 0, "linear", "180°", "sp", false, [180, 0]], ["CO₂", "C", "O", 2, 0, "linear", "180°", "sp", false, [180, 0]],
      ["BF₃", "B", "F", 3, 0, "trigonal planar", "120°", "sp²", false, [90, 210, 330]], ["CH₄", "C", "H", 4, 0, "tetrahedral", "109.5°", "sp³", false, [90, 200, 270, 340]],
      ["NH₃", "N", "H", 3, 1, "trigonal pyramidal", "107°", "sp³", true, [215, 270, 325]], ["H₂O", "O", "H", 2, 2, "bent", "104.5°", "sp³", true, [232, 308]], ["CCl₄", "C", "Cl", 4, 0, "tetrahedral", "109.5°", "sp³", false, [90, 200, 270, 340]], ["HCl", "H", "Cl", 1, 0, "linear", "—", "—", true, [0]]];
    el.innerHTML = `<span class="ex-t">VSEPR: electron pairs push apart</span><div class="btns" role="group" aria-label="Molecule">${M.map((m, k) => `<button type="button" data-k="${k}" aria-pressed="${k === 5}">${m[0]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = k => { const [f, c, o, b, lp, shape, ang, hyb, polar, A] = M[k], R = 58; let s = "";
      A.forEach(d => { const r = d * Math.PI / 180, x = 120 + R * Math.cos(r), y = 75 - R * Math.sin(r); s += `<line class="wire" x1="${(120 + 17 * Math.cos(r)).toFixed(1)}" y1="${(75 - 17 * Math.sin(r)).toFixed(1)}" x2="${(120 + (R - 15) * Math.cos(r)).toFixed(1)}" y2="${(75 - (R - 15) * Math.sin(r)).toFixed(1)}"/><circle class="solid" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15"/><text class="tick" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${o}</text>`; });
      const lpA = lp === 1 ? [90] : lp === 2 ? [60, 120] : []; lpA.forEach(d => { const r = d * Math.PI / 180; s += `<ellipse class="thin" cx="${(120 + 34 * Math.cos(r)).toFixed(1)}" cy="${(75 - 34 * Math.sin(r)).toFixed(1)}" rx="10" ry="6" transform="rotate(${-d} ${(120 + 34 * Math.cos(r)).toFixed(1)} ${(75 - 34 * Math.sin(r)).toFixed(1)})"/><circle class="dot" cx="${(120 + 31 * Math.cos(r) - 3 * Math.sin(r)).toFixed(1)}" cy="${(75 - 31 * Math.sin(r) - 3 * Math.cos(r)).toFixed(1)}" r="2"/><circle class="dot" cx="${(120 + 37 * Math.cos(r) + 3 * Math.sin(r)).toFixed(1)}" cy="${(75 - 37 * Math.sin(r) + 3 * Math.cos(r)).toFixed(1)}" r="2"/>`; });
      s += `<circle class="obj" cx="120" cy="75" r="17"/><text class="lab" x="120" y="80" text-anchor="middle">${c}</text>`;
      if (polar) s += `<line class="vec v2" x1="225" y1="${lp ? 120 : 75}" x2="225" y2="${lp ? 40 : 75}"/>${lp ? `<polygon class="ah v2" points="225,34 220,44 230,44"/><text class="tick" x="232" y="80">net dipole</text>` : ""}`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 280 150" role="img" aria-label="${f}: ${shape}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${f}</b>: ${b} bonding group${b > 1 ? "s" : ""}, ${lp} lone pair${lp === 1 ? "" : "s"} on ${c}<br>Shape: <b>${shape}</b> · angle ${ang} · hybrid ${hyb}<br>${polar ? `<span class="b">Polar molecule</span>: the bond dipoles do not cancel.` : `<span class="g">Non-polar molecule</span>: ${f === "HCl" ? "" : "symmetrical, so the bond dipoles cancel."}`}<br><small class="muted">Lone pairs push harder than bonding pairs, squeezing the angle below 109.5°.</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(+b.dataset.k); })); draw(5);
  },
  cheempirical(el) {
    const P = [["Glucose-like", 40, 6.7, 53.3, 180], ["Ethene-like", 85.7, 14.3, 0, 28], ["Benzene-like", 92.3, 7.7, 0, 78], ["Ethanol-like", 52.2, 13.0, 34.8, 46], ["Acetic acid", 40, 6.7, 53.3, 60]];
    el.innerHTML = `<span class="ex-t">From percent by mass to empirical and molecular formula</span><label>Sample <select data-v="s" aria-label="Sample compound">${P.map((p, k) => `<option value="${k}">${p[0]}: ${p[1]}% C, ${p[2]}% H${p[3] ? `, ${p[3]}% O` : ""}</option>`).join("")}</select></label><label>Molar mass = <input type="range" min="20" max="200" step="1" value="180" data-v="m" aria-label="Molar mass in g per mol"> <span data-o="m"></span> g/mol</label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const sub = n => n > 1 ? String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]) : "";
    const draw = () => { const [, c, h, o] = P[+$('[data-v=s]', el).value], M = +$('[data-v=m]', el).value; $('[data-o=m]', el).textContent = M;
      const mol = [c / 12, h / 1, o / 16], mn = Math.min(...mol.filter(x => x > 0)), rat = mol.map(x => x / mn);
      let k = 1; for (const t of [1, 2, 3, 4]) { if (rat.every(r => Math.abs(r * t - Math.round(r * t)) < 0.12)) { k = t; break; } }
      const w = rat.map(r => Math.round(r * k)), ef = `C${sub(w[0])}H${sub(w[1])}${w[2] ? "O" + sub(w[2]) : ""}`, em = w[0] * 12 + w[1] + w[2] * 16, n = M / em, ok = Math.abs(n - Math.round(n)) < 0.02 && Math.round(n) >= 1, N = Math.round(n);
      const mf = ok ? `C${sub(w[0] * N)}H${sub(w[1] * N)}${w[2] ? "O" + sub(w[2] * N) : ""}` : "—";
      $(".pic", el).innerHTML = `<table class="mini"><tr><th></th><th>C</th><th>H</th>${o ? "<th>O</th>" : ""}</tr><tr><td>g in 100 g</td><td>${c}</td><td>${h}</td>${o ? `<td>${o}</td>` : ""}</tr><tr><td>÷ molar mass</td><td>${mol[0].toFixed(2)}</td><td>${mol[1].toFixed(2)}</td>${o ? `<td>${mol[2].toFixed(2)}</td>` : ""}</tr><tr><td>÷ smallest</td><td>${rat[0].toFixed(2)}</td><td>${rat[1].toFixed(2)}</td>${o ? `<td>${rat[2].toFixed(2)}</td>` : ""}</tr>${k > 1 ? `<tr><td>× ${k}</td><td>${w[0]}</td><td>${w[1]}</td>${o ? `<td>${w[2]}</td>` : ""}</tr>` : ""}</table>`;
      $(".out", el).innerHTML = `Empirical formula: <b>${ef}</b> (mass ${em})<br>${M} ÷ ${em} = ${n.toFixed(2)}${ok ? ` → molecular formula <b>${mf}</b>` : `<br><span class="b">Not a whole number: this molar mass does not fit. Try ${em}, ${2 * em}, ${3 * em}…</span>`}<br><small class="muted">Assume 100 g so percent = grams. Moles, divide by the smallest, then clear any .5 or .33 by multiplying.</small>`; };
    $('[data-v=s]', el).addEventListener("change", draw); $('[data-v=m]', el).addEventListener("input", draw); draw();
  },
  chehydrate(el) {
    el.innerHTML = `<span class="ex-t">Heat 25.0 g of blue copper sulfate hydrate</span><div class="btns"><button type="button" class="play">▶ Heat</button><button type="button" data-k="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 0, raf = 0; const H = 25.0, A = 16.0;
    const draw = () => { const m = H - (H - A) * f, blue = Math.round(255 * (1 - f));
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 220 130" role="img" aria-label="Crucible of copper sulfate turning from blue to white as water is driven off"><path class="wire" d="M60 40h100l-12 50h-76z"/><path d="M66 48h88l-9 38h-70z" style="fill:rgb(${255 - blue * 0.6},${255 - blue * 0.25},255)"/>${f > 0 && f < 1 ? [0, 1, 2].map(k => `<circle class="thin" cx="${90 + k * 20}" cy="${30 - ((f * 300 + k * 15) % 25)}" r="3"/>`).join("") : ""}<path class="ray" d="M95 118q5-14 10 0q5-14 10 0q5-14 10 0" style="opacity:${f < 1 && f > 0 ? 1 : .2}"/><text class="lab" x="110" y="108" text-anchor="middle">${m.toFixed(1)} g</text></svg>`;
      const w = H - m, nw = w / 18, ns = (m - (H - A) * (1 - f) * 0) / 160;
      $(".out", el).innerHTML = f < 1 ? `Water escaping as steam… mass ${m.toFixed(1)} g` : `Anhydrous CuSO₄ (white): <b>16.0 g</b> → 16.0 ÷ 160 = <b>0.100 mol</b><br>Water lost: 25.0 − 16.0 = <b>9.0 g</b> → 9.0 ÷ 18 = <b>0.500 mol</b><br>Ratio 0.500 : 0.100 = 5 → <b>CuSO₄·5H₂O</b>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el), f0 = f; const step = n => { f = Math.min(1, f0 + (n - s0) / 4000); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-k=r]', el).addEventListener("click", () => { simCancel(el, raf); f = 0; draw(); }); draw();
  },
  chestoich(el) {
    const R = [{ n: "N₂ + 3H₂ → 2NH₃", s: [["N₂", 1, 28], ["H₂", 3, 2], ["NH₃", 2, 17]] }, { n: "2H₂ + O₂ → 2H₂O", s: [["H₂", 2, 2], ["O₂", 1, 32], ["H₂O", 2, 18]] }, { n: "CaCO₃ → CaO + CO₂", s: [["CaCO₃", 1, 100], ["CaO", 1, 56], ["CO₂", 1, 44]] }, { n: "CH₄ + 2O₂ → CO₂ + 2H₂O", s: [["CH₄", 1, 16], ["O₂", 2, 32], ["CO₂", 1, 44], ["H₂O", 2, 18]] }];
    el.innerHTML = `<span class="ex-t">Mass to mass: always through moles</span><label>Reaction <select data-v="r" aria-label="Reaction">${R.map((r, k) => `<option value="${k}">${r.n}</option>`).join("")}</select></label><div class="sel2"></div><label>Given mass = <input type="range" min="1" max="200" step="1" value="28" data-v="m" aria-label="Given mass in grams"> <span data-o="m"></span> g</label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let r;
    const opts = () => { r = R[+$('[data-v=r]', el).value]; $(".sel2", el).innerHTML = `<label>Given <select data-v="a" aria-label="Given substance">${r.s.map((x, k) => `<option value="${k}">${x[0]}</option>`).join("")}</select></label> <label>Find <select data-v="b" aria-label="Wanted substance">${r.s.map((x, k) => `<option value="${k}"${k === r.s.length - 1 ? " selected" : ""}>${x[0]}</option>`).join("")}</select></label>`; $$(".sel2 select", el).forEach(s => s.addEventListener("change", draw)); draw(); };
    const draw = () => { const a = r.s[+$('[data-v=a]', el).value], b = r.s[+$('[data-v=b]', el).value], m = +$('[data-v=m]', el).value; $('[data-o=m]', el).textContent = m;
      const na = m / a[2], nb = na * b[1] / a[1], mb = nb * b[2], f = x => +x.toFixed(2);
      const box = (x, t1, t2) => `<rect class="obj" x="${x}" y="30" width="62" height="40" rx="8"/><text class="tick" x="${x + 31}" y="47" text-anchor="middle">${t1}</text><text class="lab" x="${x + 31}" y="63" text-anchor="middle">${t2}</text>`, ar = (x, t) => `<line class="vec" x1="${x}" y1="50" x2="${x + 12}" y2="50"/><polygon class="ah" points="${x + 17},50 ${x + 10},46 ${x + 10},54"/><text class="tick" x="${x + 8}" y="${t.length > 6 ? 92 : 22}" text-anchor="middle">${t}</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 100" role="img" aria-label="Mass of given to moles to moles of wanted to mass">${box(0, a[0], f(m) + " g")}${ar(63, "÷" + a[2])}${box(80, a[0], f(na) + " mol")}${ar(143, `×${b[1]}/${a[1]}`)}${box(160, b[0], f(nb) + " mol")}${ar(223, "×" + b[2])}${box(238, b[0], f(mb) + " g")}</svg>`;
      $(".out", el).innerHTML = `${m} g ${a[0]} ÷ ${a[2]} = ${f(na)} mol<br>× (${b[1]} ${b[0]} / ${a[1]} ${a[0]}) = ${f(nb)} mol ${b[0]}<br>× ${b[2]} g/mol = <b>${f(mb)} g ${b[0]}</b><br><small class="muted">The mole ratio comes from the coefficients. Never compare grams directly.</small>`; };
    $('[data-v=r]', el).addEventListener("change", opts); $('[data-v=m]', el).addEventListener("input", draw); opts();
  },
  chelimiting(el) {
    el.innerHTML = `<span class="ex-t">2H₂ + O₂ → 2H₂O: which runs out first?</span><label>H₂ molecules = <input type="range" min="0" max="10" step="1" value="6" data-v="h" aria-label="Number of hydrogen molecules"> <span data-o="h"></span></label><label>O₂ molecules = <input type="range" min="0" max="8" step="1" value="5" data-v="o" aria-label="Number of oxygen molecules"> <span data-o="o"></span></label><div class="btns"><button type="button" class="play">▶ React</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 0, raf = 0;
    const draw = () => { const h = +$('[data-v=h]', el).value, o = +$('[data-v=o]', el).value; $('[data-o=h]', el).textContent = h; $('[data-o=o]', el).textContent = o;
      const w = Math.min(h, 2 * o), uh = w, uo = w / 2, done = Math.round(f * w);
      let s = `<line class="thin" x1="150" y1="5" x2="150" y2="125"/><text class="tick" x="75" y="12" text-anchor="middle">before</text><text class="tick" x="225" y="12" text-anchor="middle">after</text>`;
      const mol = (x, y, a, b, la, lb) => `<circle class="${a}" cx="${x}" cy="${y}" r="6"/><circle class="${b}" cx="${x + 10}" cy="${y}" r="${lb ? 8 : 6}"/>`;
      for (let k = 0; k < h; k++) if (k >= done) s += mol(12 + (k % 5) * 26, 30 + Math.floor(k / 5) * 18, "solid", "solid");
      for (let k = 0; k < o; k++) if (k >= Math.ceil(done / 2)) s += mol(12 + (k % 5) * 26, 75 + Math.floor(k / 5) * 18, "obj", "obj");
      for (let k = 0; k < done; k++) s += `<circle class="obj" cx="${170 + (k % 5) * 26}" cy="${30 + Math.floor(k / 5) * 20}" r="8"/><circle class="solid" cx="${163 + (k % 5) * 26}" cy="${38 + Math.floor(k / 5) * 20}" r="4.5"/><circle class="solid" cx="${177 + (k % 5) * 26}" cy="${38 + Math.floor(k / 5) * 20}" r="4.5"/>`;
      if (f >= 1) { for (let k = 0; k < h - uh; k++) s += mol(165 + (k % 5) * 26, 90 + Math.floor(k / 5) * 14, "solid", "solid"); for (let k = 0; k < o - uo; k++) s += mol(165 + (k % 5) * 26, 105 + Math.floor(k / 5) * 14, "obj", "obj"); }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 130" role="img" aria-label="${h} hydrogen and ${o} oxygen molecules reacting">${s}</svg>`;
      const lim = h === 2 * o ? "neither: exact ratio" : h < 2 * o ? "H₂" : "O₂";
      $(".out", el).innerHTML = `Needed ratio H₂ : O₂ = 2 : 1<br>Limiting reactant: <b>${lim}</b><br>Water formed: <b>${w}</b> molecules${f >= 1 ? `<br>Left over: ${h - uh} H₂, ${o - uo} O₂` : ""}<br><small class="muted">Divide each amount by its coefficient: the smaller result is limiting (H₂: ${h}/2 = ${h / 2}, O₂: ${o}/1 = ${o}).</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 3000); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { simCancel(el, raf); f = 0; draw(); })); draw();
  },
  cheheat(el) {
    el.innerHTML = `<span class="ex-t">Heat ice from −20 °C to steam at 120 °C</span><div class="btns"><button type="button" class="play">▶ Heat steadily</button><button type="button" data-k="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    // time segments (arbitrary units): warm ice, melt, warm water, boil, warm steam
    const SEG = [[0, 10, -20, 0, "solid warming"], [10, 25, 0, 0, "melting: solid + liquid"], [25, 45, 0, 100, "liquid warming"], [45, 95, 100, 100, "boiling: liquid + gas"], [95, 105, 100, 120, "gas warming"]], TT = 105;
    let f = 0, raf = 0;
    const at = t => { for (const s of SEG) if (t <= s[1]) return [s[2] + (s[3] - s[2]) * (t - s[0]) / (s[1] - s[0]), s[4]]; return [120, "gas warming"]; };
    const X = t => 30 + t * 2.4, Y = T => 120 - (T + 20) * 0.75;
    const draw = () => { const t = f * TT, [T, ph] = at(t);
      let d = ""; for (let k = 0; k <= 210; k++) { const tt = Math.min(t, k / 2); const [Tk] = at(tt); d += `${k ? "L" : "M"}${X(tt).toFixed(1)},${Y(Tk).toFixed(1)}`; if (k / 2 >= t) break; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 140" role="img" aria-label="Heating curve of water with flat steps at 0 and 100 degrees"><line class="thin" x1="30" y1="128" x2="290" y2="128"/><line class="thin" x1="30" y1="10" x2="30" y2="128"/><line class="thin" x1="30" y1="${Y(0)}" x2="290" y2="${Y(0)}" stroke-dasharray="3 3"/><line class="thin" x1="30" y1="${Y(100)}" x2="290" y2="${Y(100)}" stroke-dasharray="3 3"/><text class="tick" x="26" y="${Y(0) + 4}" text-anchor="end">0</text><text class="tick" x="26" y="${Y(100) + 4}" text-anchor="end">100</text><text class="tick" x="290" y="138" text-anchor="end">heat added →</text><text class="tick" x="34" y="10">T (°C)</text><path class="ray" d="${d}" fill="none"/><circle class="dot" cx="${X(t).toFixed(1)}" cy="${Y(T).toFixed(1)}" r="4"/></svg>`;
      $(".out", el).innerHTML = `T = <b>${T.toFixed(0)} °C</b> · ${ph}<br>${/ing:/.test(ph) ? `<span class="b">Flat: heat is breaking attractions, not speeding particles up.</span>` : "Sloped: heat raises the kinetic energy, so the temperature rises."}<br><small class="muted">Boiling takes far longer than melting: separating molecules completely needs much more energy (heat of vaporisation > heat of fusion).</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el), f0 = f >= 1 ? 0 : f; const step = n => { f = Math.min(1, f0 + (n - s0) / 9000); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-k=r]', el).addEventListener("click", () => { simCancel(el, raf); f = 0; draw(); }); draw();
  },
  chegas(el) {
    el.innerHTML = `<span class="ex-t">A gas in a cylinder with a free piston: PV = nRT</span><label>Temperature = <input type="range" min="150" max="600" step="50" value="300" data-v="t" aria-label="Temperature in kelvin"> <span data-o="t"></span> K</label><label>Pressure on piston = <input type="range" min="50" max="300" step="25" value="100" data-v="p" aria-label="Pressure in kilopascals"> <span data-o="p"></span> kPa</label><label>Amount = <input type="range" min="0.5" max="2" step="0.5" value="1" data-v="n" aria-label="Amount in moles"> <span data-o="n"></span> mol</label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Move particles</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let on = false, raf = 0, last = 0;
    const P = Array.from({ length: 30 }, (_, k) => ({ x: 20 + (k * 67) % 150, y: ((k * 41 + 17) % 97) / 97, vx: Math.cos(k * 2.1), vy: Math.sin(k * 1.3) }));
    const st = () => { const v = k => +$(`[data-v=${k}]`, el).value; return { T: v("t"), Pk: v("p"), n: v("n") }; };
    const draw = () => { const { T, Pk, n } = st(), V = n * 8.314 * T / Pk, H = Math.min(125, V * 2.2);
      $('[data-o=t]', el).textContent = T; $('[data-o=p]', el).textContent = Pk; $('[data-o=n]', el).textContent = n;
      const top = 135 - H, cnt = Math.round(n * 15);
      let s = `<path class="wire" d="M15 5V135H175V5"/><rect class="solid" x="16" y="${(top - 8).toFixed(1)}" width="158" height="8"/><line class="vec v2" x1="95" y1="${(top - 30).toFixed(1)}" x2="95" y2="${(top - 12).toFixed(1)}"/><polygon class="ah v2" points="95,${(top - 9).toFixed(1)} 90,${(top - 16).toFixed(1)} 100,${(top - 16).toFixed(1)}"/>`;
      P.slice(0, cnt).forEach(p => s += `<circle class="dot" cx="${p.x.toFixed(1)}" cy="${(top + 4 + p.y * (H - 8)).toFixed(1)}" r="3"/>`);
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 190 140" role="img" aria-label="Gas cylinder: volume ${V.toFixed(1)} litres">${s}</svg>`;
      $(".out", el).innerHTML = `V = nRT ÷ P = ${n} × 8.314 × ${T} ÷ ${Pk}<br>= <b>${V.toFixed(1)} L</b><br><small class="muted">Double T (kelvin) → V doubles (Charles). Double P → V halves (Boyle). Double n → V doubles (Avogadro). At 273 K and 101.3 kPa, 1 mol fills 22.4 L.</small>`; };
    const loop = n => { if (!on) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; const sp = Math.sqrt(st().T / 300) * 120;
      P.forEach(p => { p.x += p.vx * sp * dt; p.y += p.vy * sp * dt / 100; if (p.x < 19 || p.x > 171) { p.vx *= -1; p.x = Math.max(19, Math.min(171, p.x)); } if (p.y < 0 || p.y > 1) { p.vy *= -1; p.y = Math.max(0, Math.min(1, p.y)); } });
      draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop particles" : "▶ Move particles"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  cheprofile(el) {
    el.innerHTML = `<span class="ex-t">Energy profile of a reaction</span><div class="btns" role="group" aria-label="Reaction type"><button type="button" data-k="exo" aria-pressed="true">Exothermic</button><button type="button" data-k="endo" aria-pressed="false">Endothermic</button><button type="button" data-c="1" aria-pressed="false">Add catalyst</button><button type="button" class="play">▶ React</button></div><label>Activation energy = <input type="range" min="20" max="120" step="10" value="80" data-v="ea" aria-label="Activation energy in kilojoules"> <span data-o="ea"></span> kJ</label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let kind = "exo", cat = false, f = -1, raf = 0;
    const draw = () => { const Ea = +$('[data-v=ea]', el).value, Eu = cat ? Ea * 0.5 : Ea, R = 60, dH = kind === "exo" ? -50 : 40, Pn = R + dH, top = R + Eu;
      $('[data-o=ea]', el).textContent = Ea;
      const Y = e => 140 - e * 0.85, curve = h => { let d = ""; for (let k = 0; k <= 60; k++) { const x = k / 60, base = R + (Pn - R) * (3 * x * x - 2 * x * x * x), bump = (h - Math.max(R, Pn) + (Math.max(R, Pn) - base)) * Math.exp(-((x - 0.5) ** 2) / 0.02); d += `${k ? "L" : "M"}${(30 + x * 240).toFixed(1)},${Y(base + bump).toFixed(1)}`; } return d; };
      let s = `<line class="thin" x1="30" y1="${Y(0)}" x2="280" y2="${Y(0)}"/><line class="thin" x1="30" y1="10" x2="30" y2="${Y(0)}"/><text class="tick" x="34" y="12">energy</text><text class="tick" x="280" y="${Y(0) + 12}" text-anchor="end">reaction progress →</text>`;
      if (cat) s += `<path class="curve" d="${curve(R + Ea)}" fill="none" stroke-dasharray="4 4" style="opacity:.5"/>`;
      s += `<path class="ray" d="${curve(top)}" fill="none"/><text class="tick" x="40" y="${Y(R) - 6}">reactants</text><text class="tick" x="270" y="${Y(Pn) - 6}" text-anchor="end">products</text>`;
      s += `<line class="vec" x1="150" y1="${Y(R)}" x2="150" y2="${Y(top) + 4}"/><text class="tick" x="154" y="${(Y(R) + Y(top)) / 2}">Eₐ ${Eu}</text><line class="vec v2" x1="250" y1="${Y(R)}" x2="250" y2="${Y(Pn)}"/><text class="tick" x="236" y="${(Y(R) + Y(Pn)) / 2}" text-anchor="end">ΔH ${dH > 0 ? "+" : "−"}${Math.abs(dH)}</text>`;
      if (f >= 0) { const x = Math.min(1, f), base = R + (Pn - R) * (3 * x * x - 2 * x * x * x), bump = (top - Math.max(R, Pn) + (Math.max(R, Pn) - base)) * Math.exp(-((x - 0.5) ** 2) / 0.02); s += `<circle class="dot" cx="${(30 + x * 240).toFixed(1)}" cy="${(Y(base + bump) - 6).toFixed(1)}" r="6"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 290 160" role="img" aria-label="${kind}thermic energy profile">${s}</svg>`;
      $(".out", el).innerHTML = `${kind === "exo" ? `<b>Exothermic</b>: products lower, ΔH = −50 kJ (heat released, surroundings warm up)` : `<b>Endothermic</b>: products higher, ΔH = +40 kJ (heat absorbed, surroundings cool)`}<br>Activation energy: <b>${Eu} kJ</b>${cat ? ` <span class="g">(catalyst halves it; ΔH is unchanged)</span>` : ""}<br><small class="muted">Eₐ is the hill every collision must climb. Lower hill → more collisions succeed → faster reaction.</small>`; };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); kind = b.dataset.k; f = -1; draw(); }));
    $("[data-c]", el).addEventListener("click", e => { cat = !cat; e.currentTarget.setAttribute("aria-pressed", cat); f = -1; draw(); });
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 2500); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-v=ea]', el).addEventListener("input", () => { f = -1; draw(); }); draw();
  },
  checollide(el) {
    el.innerHTML = `<span class="ex-t">Collision theory: count the successful collisions</span><label>Temperature = <input type="range" min="200" max="600" step="50" value="300" data-v="t" aria-label="Temperature in kelvin"> <span data-o="t"></span> K</label><label>Particles of each reactant = <input type="range" min="4" max="16" step="2" value="8" data-v="n" aria-label="Number of particles of each reactant"> <span data-o="n"></span></label><label><input type="checkbox" data-v="c"> Add a catalyst (lower Eₐ)</label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Run</button><button type="button" data-k="r">Reset count</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let on = false, raf = 0, last = 0, hits = 0, good = 0, made = 0, P = [];
    const v = k => +$(`[data-v=${k}]`, el).value, cat = () => $('[data-v=c]', el).checked;
    const make = () => { const n = v("n"); P = []; for (let k = 0; k < 2 * n; k++) P.push({ x: 15 + (k * 61) % 250, y: 15 + (k * 37) % 110, a: k * 2.39, t: k % 2, p: false }); };
    const draw = () => { $('[data-o=t]', el).textContent = v("t"); $('[data-o=n]', el).textContent = v("n");
      const s = P.map(p => `<circle class="${p.p ? "dot" : p.t ? "solid" : "obj"}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.p ? 7 : 6}"/>`).join("");
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 280 140" role="img" aria-label="Particles moving and colliding in a box"><rect class="wire" x="4" y="4" width="272" height="132" rx="6" fill="none"/>${s}</svg>`;
      $(".out", el).innerHTML = `Collisions: <b>${hits}</b> · successful: <b>${good}</b> (${hits ? Math.round(100 * good / hits) : 0}%)<br>Product particles: <b>${made}</b><br><small class="muted">A collision only reacts if it has at least Eₐ (and the right orientation). Hotter → more energetic collisions. More particles → more collisions. Catalyst → lower Eₐ, so more succeed.</small>`; };
    const step = dt => { const sp = 40 * Math.sqrt(v("t") / 300), Ea = cat() ? 0.6 : 1.4;
      P.forEach(p => { p.x += Math.cos(p.a) * sp * dt; p.y += Math.sin(p.a) * sp * dt; if (p.x < 10 || p.x > 270) { p.a = Math.PI - p.a; p.x = Math.max(10, Math.min(270, p.x)); } if (p.y < 10 || p.y > 130) { p.a = -p.a; p.y = Math.max(10, Math.min(130, p.y)); } });
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (a.p || b.p || a.t === b.t) continue; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 12 && !a.cool && !b.cool) { hits++;
        const e = (v("t") / 300) * (0.5 + ((hits * 7919) % 100) / 100); if (e > Ea) { good++; made++; a.p = true; b.x = 15 + (hits * 53) % 250; b.y = 15 + (hits * 31) % 110; b.p = true; } a.a += 2; b.a -= 2; a.cool = b.cool = 0.3; } }
      P.forEach(p => { if (p.cool) p.cool = Math.max(0, p.cool - dt); }); };
    const loop = n => { if (!on) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; step(dt); draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Run"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $('[data-k=r]', el).addEventListener("click", () => { hits = good = made = 0; make(); draw(); });
    $$("input", el).forEach(i => i.addEventListener(i.type === "checkbox" ? "change" : "input", () => { hits = good = made = 0; make(); draw(); })); make(); draw();
  },
  cheequil(el) {
    el.innerHTML = `<span class="ex-t">A ⇌ B: watch equilibrium form, then disturb it</span><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Run</button><button type="button" data-k="addA">Add A</button><button type="button" data-k="remB">Remove B</button><button type="button" data-k="heat">Heat (forward is exothermic)</button><button type="button" data-k="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let on = false, raf = 0, last = 0, A, B, kf, kr, hist, t, msg;
    const reset = () => { A = 40; B = 0; kf = 0.6; kr = 0.3; hist = []; t = 0; msg = "Only A at the start. Press Run."; };
    const draw = () => { const W = 150, X = k => 140 + k / 60 * W;
      let p = "", q = ""; hist.forEach((h, k) => { p += `${k ? "L" : "M"}${X(h[0]).toFixed(1)},${(120 - h[1] * 2).toFixed(1)}`; q += `${k ? "L" : "M"}${X(h[0]).toFixed(1)},${(120 - h[2] * 2).toFixed(1)}`; });
      let dots = ""; for (let k = 0; k < Math.round(A); k++) dots += `<circle class="obj" cx="${10 + (k % 8) * 14}" cy="${12 + Math.floor(k / 8) * 13}" r="5"/>`;
      for (let k = 0; k < Math.round(B); k++) dots += `<circle class="dot" cx="${10 + (k % 8) * 14}" cy="${128 - Math.floor(k / 8) * 13}" r="5"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 135" role="img" aria-label="Amounts of A and B over time">${dots}<line class="thin" x1="140" y1="120" x2="295" y2="120"/><line class="thin" x1="140" y1="20" x2="140" y2="120"/><path class="ray" d="${p}" fill="none"/><path class="wire" d="${q}" fill="none"/><text class="tick" x="292" y="132" text-anchor="end">time</text><text class="tick" x="144" y="16">A (orange) · B (dark)</text></svg>`;
      const rf = kf * A, rr = kr * B, K = A > 0.01 ? B / A : 0;
      $(".out", el).innerHTML = `[A] = ${A.toFixed(1)} · [B] = ${B.toFixed(1)}<br>Forward rate ${rf.toFixed(1)} · reverse rate ${rr.toFixed(1)} ${Math.abs(rf - rr) < 0.4 && t > 2 ? `<span class="g">(equal: equilibrium)</span>` : ""}<br>[B]/[A] = <b>${K.toFixed(2)}</b> (K<sub>eq</sub> = k<sub>f</sub>/k<sub>r</sub> = ${(kf / kr).toFixed(2)})<br><small class="muted">${msg}</small>`; };
    const step = dt => { const d = (kf * A - kr * B) * dt * 0.8; A -= d; B += d; t += dt; if (!hist.length || t - hist[hist.length - 1][0] > 0.25) hist.push([t, A, B]); if (t > 60) { hist = hist.map(h => [h[0] - 0.25, h[1], h[2]]).slice(1); t -= 0.25; } };
    const loop = n => { if (!on) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; step(dt * 2); draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Run"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { const k = b.dataset.k;
      if (k === "r") reset(); else if (k === "addA") { A += 15; msg = "Le Chatelier: extra A is used up; the position shifts right, making more B. K is unchanged."; }
      else if (k === "remB") { B = Math.max(0, B - 10); msg = "Le Chatelier: removing B shifts the position right to replace it. K is unchanged."; }
      else { kr *= 1.8; msg = "Heating favours the endothermic (reverse) direction: the position shifts left and K gets smaller."; }
      draw(); }));
    reset(); draw();
  },
  chealkane(el) {
    const PRE = ["", "meth", "eth", "prop", "but", "pent", "hex", "hept", "oct"], sub = n => String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
    el.innerHTML = `<span class="ex-t">Build a hydrocarbon and name it</span><label>Carbon atoms = <input type="range" min="1" max="8" step="1" value="4" data-v="n" aria-label="Number of carbon atoms"> <span data-o="n"></span></label><div class="btns" role="group" aria-label="Bond type"><button type="button" data-b="1" aria-pressed="true">Single bonds only</button><button type="button" data-b="2" aria-pressed="false">One C=C</button><button type="button" data-b="3" aria-pressed="false">One C≡C</button></div><label>Multiple bond after carbon = <input type="range" min="1" max="4" step="1" value="1" data-v="p" aria-label="Position of the multiple bond"> <span data-o="p"></span></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let b = 1;
    const draw = () => { let n = +$('[data-v=n]', el).value, p = +$('[data-v=p]', el).value; if (b > 1 && n < 2) n = 2;
      const maxp = Math.max(1, Math.floor(n / 2)); if (p > maxp) p = maxp; $('[data-o=n]', el).textContent = n; $('[data-o=p]', el).textContent = b > 1 ? p : "–";
      const H = b === 1 ? 2 * n + 2 : b === 2 ? 2 * n : 2 * n - 2, fam = ["", "alkane", "alkene", "alkyne"][b], suf = ["", "ane", "ene", "yne"][b];
      const name = (b > 1 && n > 3 ? `${p}-` : "") + PRE[n] + suf, gen = ["", "CₙH₂ₙ₊₂", "CₙH₂ₙ", "CₙH₂ₙ₋₂"][b];
      let s = ""; const X = k => 20 + k * 36, Y = k => 50 + (k % 2 ? 14 : -14);
      for (let k = 0; k < n - 1; k++) { const bt = b > 1 && k === p - 1 ? b : 1; for (let j = 0; j < bt; j++) { const o = (j - (bt - 1) / 2) * 5; s += `<line class="wire" x1="${X(k)}" y1="${Y(k) + o}" x2="${X(k + 1)}" y2="${Y(k + 1) + o}"/>`; } }
      for (let k = 0; k < n; k++) s += `<circle class="obj" cx="${X(k)}" cy="${Y(k)}" r="11"/><text class="tick" x="${X(k)}" y="${Y(k) + 4}" text-anchor="middle">C${k + 1}</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 ${Math.max(120, X(n - 1) + 24)} 100" role="img" aria-label="Carbon chain of ${name}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${name}</b> · C${sub(n)}H${sub(H)}<br>Family: ${fam} (${gen}) · ${b === 1 ? "saturated" : "unsaturated"}<br><small class="muted">Number the chain from the end nearest the multiple bond and give the lower number. Prefixes: meth 1, eth 2, prop 3, but 4, pent 5, hex 6, hept 7, oct 8.</small>`; };
    $$("[data-b]", el).forEach(x => x.addEventListener("click", () => { $$("[data-b]", el).forEach(y => y.setAttribute("aria-pressed", y === x)); b = +x.dataset.b; draw(); }));
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  chebenzene(el) {
    el.innerHTML = `<span class="ex-t">Benzene: where are the double bonds?</span><div class="btns" role="group" aria-label="View"><button type="button" data-k="kek" aria-pressed="true">Kekulé structures</button><button type="button" data-k="del" aria-pressed="false">Delocalised ring</button><button type="button" data-k="br" aria-pressed="false">Add bromine</button><button type="button" class="play" aria-pressed="false">▶ Animate</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let mode = "kek", on = false, raf = 0, t = 0, last = 0;
    const V = Array.from({ length: 6 }, (_, k) => [110 + 45 * Math.cos(Math.PI / 6 + k * Math.PI / 3), 70 + 45 * Math.sin(Math.PI / 6 + k * Math.PI / 3)]);
    const draw = () => { let s = ""; const alt = Math.floor(t) % 2;
      V.forEach((p, k) => { const q = V[(k + 1) % 6]; s += `<line class="wire" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"/>`;
        if (mode === "kek" && k % 2 === alt) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, f = 0.82; s += `<line class="wire" x1="${(110 + (p[0] - 110) * f).toFixed(1)}" y1="${(70 + (p[1] - 70) * f).toFixed(1)}" x2="${(110 + (q[0] - 110) * f).toFixed(1)}" y2="${(70 + (q[1] - 70) * f).toFixed(1)}"/>`; }
        const hx = 110 + (p[0] - 110) * 1.45, hy = 70 + (p[1] - 70) * 1.45; s += `<line class="thin" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}"/><text class="tick" x="${hx.toFixed(1)}" y="${(hy + 4).toFixed(1)}" text-anchor="middle">${mode === "br" && k === 4 && t > 1 ? "Br" : "H"}</text>`; });
      if (mode !== "kek") s += `<circle class="ray" cx="110" cy="70" r="${(27 + (on ? Math.sin(t * 3) : 0)).toFixed(1)}" fill="none"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 220 140" role="img" aria-label="Benzene ring">${s}</svg>`;
      $(".out", el).innerHTML = mode === "kek" ? `Two Kekulé structures, flipping. <b>Neither is real</b>: all six C–C bonds are the same length (between single and double).` : mode === "del" ? `The 6 π electrons spread round the whole ring (delocalised). This makes benzene <b>extra stable</b>.` : `${t > 1 ? `C₆H₆ + Br₂ → C₆H₅Br + HBr: <b>substitution</b>. One H is swapped, and the stable ring survives.` : "Press Animate…"}<br><small class="muted">An alkene would do addition (Br₂ adds across C=C). Benzene needs a catalyst (FeBr₃) and keeps its ring.</small>`; };
    const loop = n => { if (!on) return; t += last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; draw(); raf = simRAF(el, loop); };
    $$("[data-k]", el).forEach(b => b.addEventListener("click", () => { $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); mode = b.dataset.k; t = 0; draw(); }));
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Animate"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    draw();
  },
  chefgroup(el) {
    const G = [["Alkyl halide", "R–X", "–F, –Cl, –Br, –I", "chloromethane CH₃Cl", "prefix: fluoro-, chloro-, bromo-, iodo-", "Used in refrigerants and solvents."],
      ["Alcohol", "R–OH", "hydroxyl", "ethanol CH₃CH₂OH", "suffix: -ol", "O–H allows hydrogen bonding: higher b.p., mixes with water."],
      ["Ether", "R–O–R′", "ether oxygen", "diethyl ether C₂H₅OC₂H₅", "name both groups + ether", "No O–H, so lower b.p. than alcohols of similar size."],
      ["Amine", "R–NH₂", "amino", "methylamine CH₃NH₂", "suffix: -amine", "Weak bases; smell of fish."],
      ["Aldehyde", "R–CHO", "carbonyl at the chain end", "methanal HCHO", "suffix: -al", "Methanal (formaldehyde) preserves specimens."],
      ["Ketone", "R–CO–R′", "carbonyl inside the chain", "propanone CH₃COCH₃", "suffix: -one", "Propanone (acetone) is a common solvent."],
      ["Carboxylic acid", "R–COOH", "carboxyl", "ethanoic acid CH₃COOH", "suffix: -oic acid", "Weak acids: vinegar is ethanoic acid."],
      ["Ester", "R–COO–R′", "ester", "ethyl ethanoate CH₃COOC₂H₅", "alkyl + -oate", "Fruity smells; made from acid + alcohol."],
      ["Amide", "R–CONH₂", "amide", "ethanamide CH₃CONH₂", "suffix: -amide", "The peptide bond in proteins is an amide link."]];
    el.innerHTML = `<span class="ex-t">Functional groups: the part that reacts</span><label>Group <select data-v="g" aria-label="Functional group">${G.map((g, k) => `<option value="${k}">${g[0]}</option>`).join("")}</select></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const g = G[+$('[data-v=g]', el).value];
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 220 80" role="img" aria-label="General formula ${g[1]}"><rect class="solid" x="10" y="20" width="60" height="40" rx="8"/><text class="lab" x="40" y="45" text-anchor="middle">R</text><line class="wire" x1="70" y1="40" x2="92" y2="40"/><rect class="obj" x="92" y="20" width="118" height="40" rx="8"/><text class="lab" x="151" y="45" text-anchor="middle">${g[1].replace(/^R–?/, "")}</text><text class="tick" x="40" y="74" text-anchor="middle">carbon chain</text><text class="tick" x="151" y="74" text-anchor="middle">${g[2]}</text></svg>`;
      $(".out", el).innerHTML = `<b>${g[0]}</b>: ${g[1]}<br>Example: <b>${g[3]}</b><br>Naming: ${g[4]}<br><small class="muted">${g[5]}</small>`; };
    $('[data-v=g]', el).addEventListener("change", draw); draw();
  },
  chepolymer(el) {
    const M = [["Ethene → polyethene", "add", "CH₂=CH₂", "–CH₂–CH₂–", "bags, bottles"], ["Chloroethene → PVC", "add", "CH₂=CHCl", "–CH₂–CHCl–", "pipes"], ["Styrene → polystyrene", "add", "CH₂=CH–C₆H₅", "–CH₂–CH(C₆H₅)–", "foam cups"], ["Diacid + diamine → nylon", "cond", "HOOC–R–COOH + H₂N–R′–NH₂", "–CO–R–CO–NH–R′–NH–", "fibres, ropes"], ["Diacid + diol → polyester", "cond", "HOOC–R–COOH + HO–R′–OH", "–CO–R–CO–O–R′–O–", "clothing, PET bottles"]];
    el.innerHTML = `<span class="ex-t">Link monomers into a polymer</span><label>Polymer <select data-v="m" aria-label="Polymer">${M.map((m, k) => `<option value="${k}">${m[0]}</option>`).join("")}</select></label><div class="btns"><button type="button" class="play">▶ Polymerise</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 0, raf = 0;
    const draw = () => { const m = M[+$('[data-v=m]', el).value], n = 6, linked = Math.round(f * (n - 1)); let s = "";
      for (let k = 0; k < n; k++) { const x = 20 + k * 40 - (k <= linked ? k * 6 * f : 0), y = 40 + (k > linked ? (k % 2 ? 22 : -8) : 0), cls = m[1] === "cond" ? (k % 2 ? "solid" : "obj") : "obj"; s += `<rect class="${cls}" x="${x.toFixed(1)}" y="${y}" width="30" height="20" rx="5"/>`; if (k && k <= linked) s += `<line class="wire" x1="${(x - 4 - 6 * f).toFixed(1)}" y1="50" x2="${x.toFixed(1)}" y2="50"/>`; if (m[1] === "cond" && k && k <= linked) s += `<text class="tick" x="${(x - 8).toFixed(1)}" y="${92 + (k % 2) * 10}" text-anchor="middle">H₂O</text>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 110" role="img" aria-label="Monomers joining into a chain">${s}</svg>`;
      $(".out", el).innerHTML = `${m[1] === "add" ? "<b>Addition polymer</b>: the C=C opens and monomers link; nothing is lost." : "<b>Condensation polymer</b>: two different monomers join and a small molecule (water) is lost at each link."}<br>Monomer: ${m[2]}<br>Repeating unit: <b>${m[3]}</b><br><small class="muted">Used for ${m[4]}. Thermoplastics soften when heated and can be reshaped; thermosets set hard for good.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 3000); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-v=m]', el).addEventListener("change", () => { simCancel(el, raf); f = 0; draw(); }); draw();
  },
  chebiomol(el) {
    const B = [["Protein", "amino acid", "peptide (amide)", "–CO–NH–", "enzymes, muscle, hormones, transport", "obj"], ["Carbohydrate", "monosaccharide (glucose)", "glycosidic", "–O–", "energy (starch, glycogen), structure (cellulose)", "solid"], ["Lipid (triglyceride)", "glycerol + 3 fatty acids", "ester", "–CO–O–", "long-term energy store, membranes, insulation", "obj"], ["Nucleic acid", "nucleotide", "phosphodiester", "sugar–phosphate", "stores and copies genetic information (DNA, RNA)", "solid"]];
    el.innerHTML = `<span class="ex-t">The four biomolecules: build and break</span><label>Molecule <select data-v="b" aria-label="Biomolecule">${B.map((b, k) => `<option value="${k}">${b[0]}</option>`).join("")}</select></label><label>Units joined = <input type="range" min="2" max="8" step="1" value="4" data-v="n" aria-label="Number of units"> <span data-o="n"></span></label><div class="btns" role="group" aria-label="Reaction"><button type="button" data-k="join" aria-pressed="true">Join (condensation)</button><button type="button" data-k="split" aria-pressed="false">Split (hydrolysis)</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let mode = "join";
    const draw = () => { const b = B[+$('[data-v=b]', el).value], tri = b[0].startsWith("Lipid"), n = tri ? 3 : +$('[data-v=n]', el).value; $('[data-o=n]', el).textContent = tri ? "3 (fixed)" : n;
      const gap = mode === "join" ? 0 : 10, links = tri ? 3 : n - 1; let s = "";
      if (tri) { s += `<rect class="solid" x="10" y="15" width="40" height="90" rx="6"/><text class="tick" x="30" y="64" text-anchor="middle">glycerol</text>`; for (let k = 0; k < 3; k++) s += `<rect class="obj" x="${54 + gap}" y="${18 + k * 30}" width="160" height="22" rx="6"/><text class="tick" x="${134 + gap}" y="${33 + k * 30}" text-anchor="middle">fatty acid</text>`; }
      else for (let k = 0; k < n; k++) s += `<rect class="${b[5]}" x="${8 + k * (30 + gap)}" y="45" width="28" height="28" rx="${b[0] === "Carbohydrate" ? 4 : 14}"/>`;
      s += `<text class="tick" x="135" y="125" text-anchor="middle">${mode === "join" ? `${links} × H₂O released` : `${links} × H₂O used`}</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 270 132" role="img" aria-label="${b[0]} made of ${tri ? "glycerol and three fatty acids" : n + " units"}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${b[0]}</b><br>Building block: ${b[1]}<br>Link: ${b[2]} bond (${b[3]})<br>Job: ${b[4]}<br><small class="muted">${mode === "join" ? "Condensation: each new link releases one water." : "Hydrolysis (digestion): water splits each link. Enzymes speed it up."}</small>`; };
    $$("[data-k]", el).forEach(x => x.addEventListener("click", () => { $$("[data-k]", el).forEach(y => y.setAttribute("aria-pressed", y === x)); mode = x.dataset.k; draw(); }));
    $('[data-v=b]', el).addEventListener("change", draw); $('[data-v=n]', el).addEventListener("input", draw); draw();
  },
  chesolubility(el) {
    const S = { "KNO₃": [13, 21, 32, 46, 64, 85, 106, 138, 169, 202, 246], "NaCl": [35.7, 35.8, 36, 36.3, 36.6, 37, 37.3, 37.8, 38.4, 39, 39.8], "KCl": [28, 31, 34, 37, 40, 43, 45.5, 48, 51, 54, 56] };
    el.innerHTML = `<span class="ex-t">Solubility curves (grams per 100 g of water)</span><label>Salt <select data-v="s" aria-label="Salt">${Object.keys(S).map(k => `<option>${k}</option>`).join("")}</select></label><label>Temperature = <input type="range" min="0" max="100" step="10" value="40" data-v="t" aria-label="Temperature in degrees Celsius"> <span data-o="t"></span> °C</label><label>Salt added = <input type="range" min="10" max="200" step="5" value="50" data-v="m" aria-label="Mass added in grams"> <span data-o="m"></span> g</label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const nm = $('[data-v=s]', el).value, t = +$('[data-v=t]', el).value, m = +$('[data-v=m]', el).value, sol = S[nm][t / 10];
      $('[data-o=t]', el).textContent = t; $('[data-o=m]', el).textContent = m;
      const X = c => 30 + c * 2.5, Y = g => 125 - g * 0.45; let s = `<line class="thin" x1="30" y1="125" x2="285" y2="125"/><line class="thin" x1="30" y1="10" x2="30" y2="125"/><text class="tick" x="285" y="137" text-anchor="end">T (°C)</text><text class="tick" x="34" y="10">g / 100 g water</text>`;
      Object.entries(S).forEach(([k, v]) => { s += `<path class="${k === nm ? "ray" : "thin"}" d="${v.map((g, i) => `${i ? "L" : "M"}${X(i * 10)},${Y(g).toFixed(1)}`).join("")}" fill="none"/><text class="tick" x="${X(100) - 2}" y="${Y(v[10]) - 4}" text-anchor="end">${k}</text>`; });
      s += `<circle class="dot" cx="${X(t)}" cy="${Y(m).toFixed(1)}" r="5"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 295 140" role="img" aria-label="Solubility curves with a point for your solution">${s}</svg>`;
      const st = m < sol - 0.5 ? ["unsaturated", "g", `It could dissolve ${(sol - m).toFixed(1)} g more.`] : m <= sol + 0.5 ? ["saturated", "g", "Exactly on the curve: no more will dissolve."] : ["saturated with solid left over", "b", `${(m - sol).toFixed(1)} g stays undissolved (or the solution is supersaturated if it was cooled carefully).`];
      $(".out", el).innerHTML = `Solubility of ${nm} at ${t} °C: <b>${sol} g</b> per 100 g water<br>You added ${m} g → <span class="${st[1]}">${st[0]}</span><br><small class="muted">${st[2]} Point below the curve: unsaturated. On it: saturated. Above it: excess solid or supersaturated.</small>`; };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); $('[data-v=s]', el).addEventListener("change", draw); draw();
  },
  cheph(el) {
    const EX = [[1, "stomach acid"], [2.5, "lemon juice"], [3, "vinegar"], [5.5, "black coffee"], [7, "pure water"], [8, "sea water"], [9, "baking soda"], [11, "ammonia cleaner"], [13, "oven cleaner (NaOH)"]];
    el.innerHTML = `<span class="ex-t">The pH scale: each step is ten times</span><label>pH = <input type="range" min="0" max="14" step="1" value="3" data-v="p" aria-label="pH"> <span data-o="p"></span></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const p = +$('[data-v=p]', el).value; $('[data-o=p]', el).textContent = p;
      let s = ""; for (let k = 0; k <= 14; k++) { const hue = k < 7 ? 0 + k * 8 : k === 7 ? 120 : 180 + (k - 7) * 12; s += `<rect x="${8 + k * 19}" y="20" width="18" height="26" style="fill:hsl(${hue},70%,${k === p ? 45 : 70}%)"/><text class="tick" x="${17 + k * 19}" y="60" text-anchor="middle">${k}</text>`; }
      s += `<polygon class="ah" points="${17 + p * 19},18 ${12 + p * 19},8 ${22 + p * 19},8"/>`;
      const ex = EX.filter(e => Math.abs(e[0] - p) <= 0.6).map(e => e[1]).join(", ");
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 70" role="img" aria-label="pH scale from 0 to 14 with pH ${p} marked">${s}</svg>`;
      $(".out", el).innerHTML = `[H⁺] = 1 × 10<sup>−${p}</sup> M · [OH⁻] = 1 × 10<sup>−${14 - p}</sup> M<br>pOH = ${14 - p} · <b>${p < 7 ? "acidic" : p === 7 ? "neutral" : "basic"}</b>${ex ? ` (like ${ex})` : ""}<br><small class="muted">pH = −log[H⁺]; pH + pOH = 14; [H⁺][OH⁻] = 1 × 10⁻¹⁴. Down 1 pH unit = 10 times more H⁺.</small>`; };
    $('[data-v=p]', el).addEventListener("input", draw); draw();
  },
  chetitrate(el) {
    el.innerHTML = `<span class="ex-t">Titrate 25 mL of 0.10 M HCl with 0.10 M NaOH</span><div class="btns"><button type="button" class="play">▶ Run the burette</button><button type="button" data-k="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 0, raf = 0;
    const pH = v => { const na = 2.5, nb = v * 0.1; if (Math.abs(nb - na) < 1e-9) return 7; if (nb < na) return -Math.log10((na - nb) / (25 + v)); return 14 + Math.log10((nb - na) / (25 + v)); };
    const draw = () => { const v = f * 50, X = x => 30 + x * 5, Y = p => 125 - p * 8;
      let d = ""; for (let k = 0; k <= v + 1e-9; k += 0.25) d += `${k ? "L" : "M"}${X(k).toFixed(1)},${Y(pH(k)).toFixed(1)}`;
      const ph = pH(v), col = ph < 8.2 ? "none" : "hsl(320,80%,75%)";
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 140" role="img" aria-label="Titration curve of pH against volume of base added"><line class="thin" x1="30" y1="125" x2="285" y2="125"/><line class="thin" x1="30" y1="10" x2="30" y2="125"/><line class="thin" x1="30" y1="${Y(7)}" x2="285" y2="${Y(7)}" stroke-dasharray="3 3"/><line class="thin" x1="${X(25)}" y1="10" x2="${X(25)}" y2="125" stroke-dasharray="3 3"/><text class="tick" x="26" y="${Y(7) + 4}" text-anchor="end">7</text><text class="tick" x="${X(25)}" y="137" text-anchor="middle">25 mL</text><text class="tick" x="34" y="10">pH</text><path class="ray" d="${d}" fill="none"/><circle class="dot" cx="${X(v).toFixed(1)}" cy="${Y(ph).toFixed(1)}" r="4"/><rect x="250" y="70" width="30" height="40" rx="4" class="wire" style="fill:${col}"/><text class="tick" x="265" y="66" text-anchor="middle">flask</text></svg>`;
      $(".out", el).innerHTML = `NaOH added: <b>${v.toFixed(1)} mL</b> · pH = <b>${ph.toFixed(2)}</b><br>${Math.abs(v - 25) < 0.3 ? `<span class="g">Equivalence point: moles of OH⁻ = moles of H⁺ (pH 7 for strong acid + strong base).</span>` : v < 25 ? "Acid still in excess." : "Base now in excess: phenolphthalein turns pink."}<br><small class="muted">Near 25 mL one drop changes the pH by several units: that steep jump is what the indicator detects.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el), f0 = f >= 1 ? 0 : f; const step = n => { f = Math.min(1, f0 + (n - s0) / 10000); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-k=r]', el).addEventListener("click", () => { simCancel(el, raf); f = 0; draw(); }); draw();
  },
  cheredox(el) {
    const R = [["Zn + Cu²⁺ → Zn²⁺ + Cu", "Zn", 0, 2, "Cu", 2, 0, 2], ["2Na + Cl₂ → 2NaCl", "Na", 0, 1, "Cl", 0, -1, 2], ["2Mg + O₂ → 2MgO", "Mg", 0, 2, "O", 0, -2, 4], ["Fe₂O₃ + 3CO → 2Fe + 3CO₂", "C", 2, 4, "Fe", 3, 0, 6], ["2H₂ + O₂ → 2H₂O", "H", 0, 1, "O", 0, -2, 4]];
    el.innerHTML = `<span class="ex-t">Follow the electrons</span><label>Reaction <select data-v="r" aria-label="Reaction">${R.map((r, k) => `<option value="${k}">${r[0]}</option>`).join("")}</select></label><div class="btns"><button type="button" class="play">▶ Transfer electrons</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 0, raf = 0; const sg = n => n > 0 ? "+" + n : n < 0 ? "−" + (-n) : "0";
    const draw = () => { const [eq, ox, o1, o2, rd, r1, r2, ne] = R[+$('[data-v=r]', el).value];
      const x = 70 + f * 140, dots = Array.from({ length: Math.min(ne, 6) }, (_, k) => `<circle class="dot" cx="${(x + (k % 3) * 9).toFixed(1)}" cy="${48 + Math.floor(k / 3) * 9}" r="3.5"/>`).join("");
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 280 110" role="img" aria-label="Electrons moving from ${ox} to ${rd}"><circle class="obj" cx="50" cy="52" r="28"/><text class="lab" x="50" y="50" text-anchor="middle">${ox}</text><text class="tick" x="50" y="66" text-anchor="middle">${sg(f < 1 ? o1 : o2)}</text><circle class="solid" cx="230" cy="52" r="28"/><text class="lab" x="230" y="50" text-anchor="middle">${rd}</text><text class="tick" x="230" y="66" text-anchor="middle">${sg(f < 1 ? r1 : r2)}</text>${f > 0 && f < 1 ? dots : ""}<text class="tick" x="50" y="102" text-anchor="middle">oxidised</text><text class="tick" x="230" y="102" text-anchor="middle">reduced</text></svg>`;
      $(".out", el).innerHTML = `${eq}<br><b>${ox}</b>: ${sg(o1)} → ${sg(o2)}, loses electrons → <b>oxidised</b> (it is the reducing agent)<br><b>${rd}</b>: ${sg(r1)} → ${sg(r2)}, gains electrons → <b>reduced</b> (it is the oxidising agent)<br>Electrons transferred in the equation as written: <b>${ne}</b><br><small class="muted">OIL RIG: Oxidation Is Loss, Reduction Is Gain. Electrons lost = electrons gained.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 2200); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-v=r]', el).addEventListener("change", () => { simCancel(el, raf); f = 0; draw(); }); draw();
  },
  chegalvanic(el) {
    const M = [["Mg", 2, -2.37], ["Al", 3, -1.66], ["Zn", 2, -0.76], ["Fe", 2, -0.44], ["Pb", 2, -0.13], ["Cu", 2, 0.34], ["Ag", 1, 0.80]];
    const opt = sel => M.map((m, k) => `<option value="${k}"${k === sel ? " selected" : ""}>${m[0]} | ${m[0]}${m[1] > 1 ? m[1] : ""}+ (E° = ${m[2] > 0 ? "+" : "−"}${Math.abs(m[2]).toFixed(2)} V)</option>`).join("");
    el.innerHTML = `<span class="ex-t">Build a galvanic cell</span><label>Left half-cell <select data-v="a" aria-label="Left half-cell">${opt(2)}</select></label><label>Right half-cell <select data-v="b" aria-label="Right half-cell">${opt(5)}</select></label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Run the cell</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let on = false, raf = 0, last = 0, ph = 0;
    const draw = () => { const a = M[+$('[data-v=a]', el).value], b = M[+$('[data-v=b]', el).value], same = a === b, an = a[2] <= b[2] ? a : b, ca = an === a ? b : a, E = ca[2] - an[2], dir = an === a ? 1 : -1;
      let s = `<path class="wire" d="M20 60V125H120V60M180 60V125H280V60"/><rect class="solid" x="21" y="80" width="98" height="44"/><rect class="solid" x="181" y="80" width="98" height="44"/><rect class="obj" x="60" y="40" width="14" height="70"/><rect class="obj" x="226" y="40" width="14" height="70"/><path class="wire" d="M67 40V15H233V40"/><circle class="obj" cx="150" cy="15" r="11"/><text class="tick" x="150" y="19" text-anchor="middle">V</text><path class="thin" d="M100 88V70H200V88" style="stroke-width:7;opacity:.5"/><text class="tick" x="150" y="66" text-anchor="middle">salt bridge</text><text class="tick" x="67" y="138" text-anchor="middle">${a[0]}</text><text class="tick" x="233" y="138" text-anchor="middle">${b[0]}</text>`;
      if (!same) { s += `<text class="tick" x="67" y="34" text-anchor="middle">${an === a ? "anode (−)" : "cathode (+)"}</text><text class="tick" x="233" y="34" text-anchor="middle">${an === b ? "anode (−)" : "cathode (+)"}</text>`;
        if (on || ph > 0) for (let k = 0; k < 5; k++) { const u = ((ph * 0.4 + k / 5) % 1), x = dir > 0 ? 67 + u * 166 : 233 - u * 166; s += `<circle class="dot" cx="${x.toFixed(1)}" cy="15" r="3.5"/>`; } }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 145" role="img" aria-label="Galvanic cell with ${a[0]} and ${b[0]} electrodes">${s}</svg>`;
      $(".out", el).innerHTML = same ? "Use two different metals: identical half-cells give 0 V." : `Anode (oxidation): <b>${an[0]} → ${an[0]}${an[1] > 1 ? an[1] : ""}⁺ + ${an[1]}e⁻</b><br>Cathode (reduction): <b>${ca[0]}${ca[1] > 1 ? ca[1] : ""}⁺ + ${ca[1]}e⁻ → ${ca[0]}</b><br>E°cell = E°cathode − E°anode = ${ca[2].toFixed(2)} − (${an[2].toFixed(2)}) = <b>${E.toFixed(2)} V</b><br><small class="muted">Electrons flow through the wire from anode to cathode; ions move through the salt bridge to keep each beaker neutral. The metal with the lower E° is the anode.</small>`; };
    const loop = n => { if (!on) return; ph += last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; draw(); raf = simRAF(el, loop); };
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Run the cell"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); });
    $$("select", el).forEach(x => x.addEventListener("change", draw)); draw();
  },
  biomethod(el) {
    el.innerHTML = `<span class="ex-t">Run a fair test: does light affect plant growth?</span><label>Light for the test plants (hours a day) <input type="range" min="0" max="16" step="2" value="12" data-v="L" aria-label="Hours of light"></label><label><input type="checkbox" data-v="w"> Give the test plants extra water too</label><div class="btns"><button type="button" class="play">▶ Grow for 14 days</button><button type="button" data-k="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 0, raf = 0;
    const draw = () => { const L = +$('[data-v=L]', el).value, w = $('[data-v=w]', el).checked;
      const hc = 4 + 10 * f, ht = (L === 0 ? 2 + 1 * f : 4 + f * (L / 16) * 18 * (w ? 1.2 : 1));
      const plant = (x, h, lab) => `<path class="curve" d="M${x} 112V${112 - h * 4}"/><ellipse class="obj" cx="${x - 8}" cy="${112 - h * 3}" rx="8" ry="4"/><ellipse class="obj" cx="${x + 8}" cy="${112 - h * 2.4}" rx="8" ry="4"/><rect class="solid" x="${x - 16}" y="112" width="32" height="16"/><text class="tick" x="${x}" y="140" text-anchor="middle">${lab}</text><text class="lab" x="${x}" y="${104 - h * 4}" text-anchor="middle">${h.toFixed(1)} cm</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 240 146" role="img" aria-label="Control plant and test plant growing"><circle class="obj" cx="200" cy="14" r="${3 + L / 2}" style="opacity:${L ? 1 : .15}"/>${plant(70, hc, "control (8 h light)")}${plant(170, ht, "test (" + L + " h light)")}</svg>`;
      $(".out", el).innerHTML = `<b>Independent variable</b> (what you change): hours of light<br><b>Dependent variable</b> (what you measure): plant height<br><b>Control group:</b> normal 8 h of light, for comparison<br>${w ? '<b>Not a fair test:</b> water changed as well, so you cannot tell which factor caused the difference.' : "<b>Constants:</b> same water, soil, pot and plant type, so only light differs."}${f >= 1 ? "<br>Result after 14 days: test " + ht.toFixed(1) + " cm vs control " + hc.toFixed(1) + " cm." : ""}`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); f = 0; const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 3500); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-k=r]', el).addEventListener("click", () => { simCancel(el, raf); f = 0; draw(); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { f = 0; draw(); })); $('[data-v=w]', el).addEventListener("change", () => { f = 0; draw(); }); draw();
  },
  biokey(el) {
    const K = { s: ["Does it have a backbone?", "v", "i"], v: ["Does it have feathers?", "=Bird (class Aves)", "f"], f: ["Does it have fur or hair?", "=Mammal (class Mammalia)", "g"], g: ["Does it breathe with gills all its life?", "=Fish", "r"], r: ["Does it have dry, scaly skin?", "=Reptile (class Reptilia)", "=Amphibian (class Amphibia)"],
      i: ["Does it have jointed legs?", "l", "w"], l: ["Does it have 6 legs?", "=Insect (class Insecta)", "=Arachnid or other arthropod"], w: ["Is its body long, soft and segmented?", "=Annelid (segmented worm)", "=Other invertebrate (mollusc, cnidarian ...)"] };
    el.innerHTML = `<span class="ex-t">Use a dichotomous key: two choices at every step</span><div class="ex-row"><div><p class="big q"></p><div class="btns"><button type="button" data-a="1">Yes</button><button type="button" data-a="2">No</button><button type="button" data-k="r">Start again</button></div></div><p class="out"></p></div>`;
    let at = "s", path = [];
    const show = () => { const end = at.startsWith("=");
      $(".q", el).textContent = end ? "Identified: " + at.slice(1) : K[at][0];
      $$("[data-a]", el).forEach(b => b.disabled = end);
      $(".out", el).innerHTML = (path.length ? path.map((p, k) => `${k + 1}. ${p}`).join("<br>") : "Think of an animal (for example a camel, a falcon, a scorpion or an earthworm) and answer each question.") + (end ? "<br><b>Every step split the group in two, so each animal ends at exactly one name.</b>" : ""); };
    $$("[data-a]", el).forEach(b => b.addEventListener("click", () => { if (at.startsWith("=")) return; const a = +b.dataset.a; path.push(`${K[at][0]} <b>${a === 1 ? "Yes" : "No"}</b>`); at = K[at][a]; show(); }));
    $('[data-k=r]', el).addEventListener("click", () => { at = "s"; path = []; show(); }); show();
  },
  biofission(el) {
    el.innerHTML = `<span class="ex-t">Binary fission: watch one bacterium become many</span><label>Generation time (minutes) <input type="range" min="10" max="60" step="10" value="20" data-v="g" aria-label="Generation time in minutes"></label><div class="btns"><button type="button" class="play">▶ Grow for 2 hours</button><button type="button" data-k="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let t = 0, raf = 0;
    const draw = () => { const g = +$('[data-v=g]', el).value, n = Math.floor(t / g), N = 2 ** n, show = Math.min(N, 64);
      let s = ""; for (let k = 0; k < show; k++) { const x = 14 + (k % 16) * 13, y = 16 + Math.floor(k / 16) * 18; s += `<rect class="obj" x="${x}" y="${y}" width="10" height="6" rx="3"/>`; }
      const pts = []; for (let m = 0; m <= 120; m += 2) { const v = Math.log2(2 ** Math.floor(m / g)); pts.push(`${(14 + m * 1.7).toFixed(1)},${(140 - v * 5).toFixed(1)}`); }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 150" role="img" aria-label="Bacteria dividing and a step graph of doublings">${s}<path class="axis" d="M14 140H220M14 140V90"/><polyline class="curve" points="${pts.slice(0, Math.floor(t / 2) + 1).join(" ")}"/><text class="tick" x="218" y="136" text-anchor="end">time</text><text class="tick" x="18" y="98">doublings</text>${N > 64 ? '<text class="lab" x="115" y="86" text-anchor="middle">(only 64 cells drawn)</text>' : ""}</svg>`;
      $(".out", el).innerHTML = `Time: <b>${t} min</b><br>Doublings: ${t} ÷ ${g} = <b>${n}</b><br>Cells: 2<sup>${n}</sup> = <b>${N.toLocaleString()}</b><br><small class="muted">Each cell copies its single circular chromosome, then splits into two identical cells. No nucleus, no mitosis.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); t = 0; const s0 = simNow(el); const step = n => { t = Math.min(120, Math.floor((n - s0) / 40)); draw(); if (t < 120) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-k=r]', el).addEventListener("click", () => { simCancel(el, raf); t = 0; draw(); });
    $('[data-v=g]', el).addEventListener("input", draw); draw();
  },
  bioprotist(el) {
    const P = { amoeba: ["Amoeba", "Animal-like (protozoan)", "Pseudopods: the cytoplasm flows forward into a 'false foot'.", "Surrounds food with pseudopods and forms a food vacuole."],
      paramecium: ["Paramecium", "Animal-like (ciliate)", "Thousands of cilia beat together like oars.", "Cilia sweep food into the oral groove."],
      euglena: ["Euglena", "Plant-like, but can also feed", "One long flagellum pulls it forward like a whip.", "Photosynthesises with chloroplasts in light; absorbs food in the dark. Its eyespot senses light."] };
    el.innerHTML = `<span class="ex-t">How do protists move?</span><div class="btns">${Object.keys(P).map((k, i) => `<button type="button" data-p="${k}" aria-pressed="${i === 0}">${P[k][0]}</button>`).join("")}<button type="button" class="play" aria-pressed="false">▶ Swim</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "amoeba", on = false, raf = 0, ph = 0, last = 0;
    const draw = () => { const w = Math.sin(ph * 4), x = 40 + (ph * 18) % 140; let s = "";
      if (cur === "amoeba") { const r = k => 24 + (k === 0 ? 14 * (0.5 + 0.5 * w) : 4 * Math.sin(ph * 2 + k)); const pts = []; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; pts.push(`${(x + Math.cos(a) * r(k)).toFixed(1)},${(70 + Math.sin(a) * r(k) * 0.7).toFixed(1)}`); } s = `<polygon class="obj" points="${pts.join(" ")}"/><circle class="solid" cx="${x - 4}" cy="70" r="7"/><circle class="thin" cx="${x + 10}" cy="78" r="4"/>`; }
      if (cur === "paramecium") { s = `<ellipse class="obj" cx="${x}" cy="70" rx="34" ry="14"/><circle class="solid" cx="${x}" cy="70" r="6"/>`; for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283, cx = x + Math.cos(a) * 34, cy = 70 + Math.sin(a) * 14; s += `<path class="thin" d="M${cx.toFixed(1)} ${cy.toFixed(1)}l${(Math.cos(a + w) * 6).toFixed(1)} ${(Math.sin(a + w) * 6).toFixed(1)}"/>`; } }
      if (cur === "euglena") { s = `<ellipse class="obj" cx="${x}" cy="70" rx="26" ry="10"/><circle class="dot" cx="${x + 18}" cy="66" r="2.5"/><ellipse class="solid" cx="${x - 6}" cy="72" rx="4" ry="2.5"/><ellipse class="solid" cx="${x + 4}" cy="68" rx="4" ry="2.5"/><path class="curve" d="M${x + 26} 70q8 ${10 * w} 16 0t16 0"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="${P[cur][0]} moving">${s}<text class="tick" x="115" y="130" text-anchor="middle">${P[cur][0]} · not to scale</text></svg>`;
      $(".out", el).innerHTML = `<b>${P[cur][0]}</b> · ${P[cur][1]}<br><b>Moves:</b> ${P[cur][2]}<br><b>Feeds:</b> ${P[cur][3]}<br><small class="muted">Freshwater protists also have a contractile vacuole that pumps out the water entering by osmosis.</small>`; };
    const loop = n => { if (!on) return; ph += last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; draw(); raf = simRAF(el, loop); };
    $$("[data-p]", el).forEach(b => b.addEventListener("click", () => { cur = b.dataset.p; $$("[data-p]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Swim"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); }); draw();
  },
  biofungi(el) {
    const S = ["A spore lands on damp, dead wood.", "It germinates: a single hypha grows out and releases digestive enzymes.", "Hyphae branch into a mycelium that absorbs the digested food.", "Two compatible mycelia meet and fuse (sexual stage).", "A mushroom, the fruiting body, pushes up above the ground.", "Gills under the cap release millions of new spores into the wind."];
    el.innerHTML = `<span class="ex-t">Life cycle of a mushroom (club fungus)</span><div class="btns"><button type="button" class="play">▶ Play</button><button type="button" data-k="b">◀ Step</button><button type="button" data-k="n">Step ▶</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let k = 0, raf = 0, f = 1;
    const draw = () => { let s = `<path class="wire" d="M10 100H220"/><rect class="solid" x="20" y="100" width="190" height="34"/>`;
      if (k === 0) s += `<circle class="dot" cx="${115}" cy="${40 + 58 * f}" r="4"/>`;
      if (k >= 1) { const L = k === 1 ? 30 * f : 30; s += `<path class="curve" d="M115 100v${(L * 0.6).toFixed(1)}m0 0l${(-L * 0.6).toFixed(1)} ${(L * 0.3).toFixed(1)}"/>`; }
      if (k >= 2) for (let j = 0; j < 7; j++) { const a = j / 7 * 3.14; s += `<path class="curve" d="M115 108l${(Math.cos(a) * 70 * (k === 2 ? f : 1)).toFixed(1)} ${(Math.sin(a) * 22 * (k === 2 ? f : 1)).toFixed(1)}"/>`; }
      if (k >= 3) s += `<circle class="obj" cx="160" cy="116" r="${k === 3 ? 6 * f : 6}"/>`;
      if (k >= 4) { const h = k === 4 ? f : 1; s += `<rect class="obj" x="110" y="${100 - 40 * h}" width="10" height="${40 * h}"/><path class="obj" d="M${115 - 34 * h} ${100 - 40 * h}q${34 * h} ${-30 * h} ${68 * h} 0z"/>`; }
      if (k >= 5) for (let j = 0; j < 10; j++) s += `<circle class="dot" cx="${(90 + j * 6 + 60 * f * (j % 3)).toFixed(1)}" cy="${(60 - 20 * f + j % 4 * 6).toFixed(1)}" r="2"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Mushroom life cycle stage ${k + 1}">${s}<text class="tick" x="210" y="128" text-anchor="end">soil</text></svg>`;
      $(".out", el).innerHTML = `<b>Step ${k + 1} of 6</b><br>${S[k]}<br><small class="muted">Most of the fungus is the hidden mycelium. The mushroom is only the part that makes spores.</small>`; };
    const go = d => { simCancel(el, raf); k = (k + d + 6) % 6; f = 0; const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 900); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); };
    $('[data-k=n]', el).addEventListener("click", () => go(1)); $('[data-k=b]', el).addEventListener("click", () => go(-1));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); k = 0; f = 0; const s0 = simNow(el); const step = n => { const t = (n - s0) / 1400; k = Math.min(5, Math.floor(t)); f = Math.min(1, t - k); if (t >= 6) { k = 5; f = 1; } draw(); if (t < 6) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
  biosymmetry(el) {
    const A = { sponge: ["Sponge (Porifera)", "Asymmetry: no plane cuts it into matching halves.", 0], jelly: ["Jellyfish (Cnidaria)", "Radial symmetry: any plane through the centre gives matching halves. It meets food from every side.", 6], worm: ["Flatworm and most animals", "Bilateral symmetry: one plane gives left and right halves. It has a head end (cephalisation) and moves forward.", 1] };
    el.innerHTML = `<span class="ex-t">Find the planes of symmetry</span><div class="btns">${Object.keys(A).map((k, i) => `<button type="button" data-a="${k}" aria-pressed="${i === 1}">${A[k][0].split(" (")[0]}</button>`).join("")}</div><label>Rotate the cutting plane <input type="range" min="0" max="180" step="15" value="0" data-v="r" aria-label="Plane angle in degrees"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "jelly";
    const draw = () => { const r = +$('[data-v=r]', el).value, a = r * Math.PI / 180, cx = 115, cy = 70; let s = "";
      if (cur === "sponge") s = `<path class="obj" d="M90 120q-12-40 4-70q10-20 24-12q6-22 22-10q14 18 4 44q10 20-4 48z"/><circle class="solid" cx="118" cy="60" r="5"/><circle class="solid" cx="132" cy="84" r="4"/>`;
      if (cur === "jelly") { s = `<circle class="obj" cx="${cx}" cy="${cy}" r="42"/><circle class="solid" cx="${cx}" cy="${cy}" r="10"/>`; for (let k = 0; k < 6; k++) { const b = k / 6 * 6.283; s += `<ellipse class="thin" cx="${(cx + Math.cos(b) * 26).toFixed(1)}" cy="${(cy + Math.sin(b) * 26).toFixed(1)}" rx="7" ry="4" transform="rotate(${k * 60} ${(cx + Math.cos(b) * 26).toFixed(1)} ${(cy + Math.sin(b) * 26).toFixed(1)})"/>`; } }
      if (cur === "worm") s = `<path class="obj" d="M115 18q22 8 20 40q-2 40-20 66q-18-26-20-66q-2-32 20-40z"/><circle class="dot" cx="108" cy="34" r="3"/><circle class="dot" cx="122" cy="34" r="3"/><text class="tick" x="115" y="12" text-anchor="middle">head</text>`;
      const ok = cur === "jelly" ? r % 60 === 0 || r % 60 === 30 : cur === "worm" ? r === 90 : false;
      s += `<path class="ray${ok ? "" : " dash"}" d="M${(cx - Math.cos(a) * 60).toFixed(1)} ${(cy + Math.sin(a) * 60).toFixed(1)}L${(cx + Math.cos(a) * 60).toFixed(1)} ${(cy - Math.sin(a) * 60).toFixed(1)}" style="stroke-width:${ok ? 3 : 1.5}"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="${A[cur][0]} with a cutting plane at ${r} degrees">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${A[cur][0]}</b><br>Plane at ${r}°: <b>${ok ? "matching halves ✓" : "halves do not match"}</b><br>${A[cur][1]}`; };
    $$("[data-a]", el).forEach(b => b.addEventListener("click", () => { cur = b.dataset.a; $$("[data-a]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
    $('[data-v=r]', el).addEventListener("input", draw); draw();
  },
  biocavity(el) {
    const B = { flat: ["Flatworm", "Acoelomate", "No body cavity: mesoderm fills the space between gut and body wall. Gut has one opening.", 0], round: ["Roundworm", "Pseudocoelomate", "A fluid-filled cavity lined by mesoderm on the outside only. Gut has mouth and anus.", 1], seg: ["Earthworm, snail, human", "Coelomate", "A true coelom, completely lined by mesoderm, so organs hang in fluid and can be supported by mesentery.", 2] };
    el.innerHTML = `<span class="ex-t">Cut across the body: where is the cavity?</span><div class="btns">${Object.keys(B).map((k, i) => `<button type="button" data-b="${k}" aria-pressed="${i === 0}">${B[k][1]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "flat";
    const draw = () => { const t = B[cur][3]; let s = `<circle cx="115" cy="70" r="58" style="fill:var(--s-soft);fill-opacity:.25;stroke:var(--s-ink);stroke-width:2"/><text class="tick" x="115" y="8" text-anchor="middle">ectoderm (outer)</text>`;
      if (t === 0) s += `<circle class="obj" cx="115" cy="70" r="50" style="fill-opacity:.45"/><circle class="solid" cx="115" cy="70" r="14" style="fill-opacity:.6"/>`;
      if (t === 1) s += `<circle class="obj" cx="115" cy="70" r="50" style="fill-opacity:.45"/><circle cx="115" cy="70" r="40" style="fill:#7dd3fc;fill-opacity:.45;stroke:none"/><circle class="solid" cx="115" cy="70" r="14" style="fill-opacity:.6"/>`;
      if (t === 2) s += `<circle class="obj" cx="115" cy="70" r="50" style="fill-opacity:.45"/><circle cx="115" cy="70" r="42" style="fill:#7dd3fc;fill-opacity:.45;stroke:none"/><circle class="obj" cx="115" cy="70" r="20" style="fill-opacity:.45"/><circle class="solid" cx="115" cy="70" r="14" style="fill-opacity:.6"/>`;
      s += `<text class="lab" x="115" y="74" text-anchor="middle">gut</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Cross-section of a ${B[cur][1]} body">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${B[cur][0]}: ${B[cur][1]}</b><br>${B[cur][2]}<br><small class="muted">Key: green = mesoderm, blue = fluid-filled cavity, grey centre = endoderm (gut lining).</small>`; };
    $$("[data-b]", el).forEach(b => b.addEventListener("click", () => { cur = b.dataset.b; $$("[data-b]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); })); draw();
  },
  biometa(el) {
    const M = { complete: [["Egg", "Laid on a leaf."], ["Larva", "Caterpillar: eats and grows, molting several times."], ["Pupa", "Inside a case the body is rebuilt."], ["Adult", "Butterfly with wings: reproduces."]],
      incomplete: [["Egg", "Laid in soil."], ["Nymph", "Looks like a small wingless adult; molts several times."], ["Adult", "Full size, with wings: reproduces."]] };
    el.innerHTML = `<span class="ex-t">Complete or incomplete metamorphosis?</span><div class="btns"><button type="button" data-m="complete" aria-pressed="true">Butterfly</button><button type="button" data-m="incomplete" aria-pressed="false">Grasshopper</button><button type="button" class="play">▶ Play</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "complete", k = 0, f = 1, raf = 0;
    const shape = (n, x, s) => ({ Egg: `<circle class="obj" cx="${x}" cy="70" r="${6 * s}"/>`, Larva: `<path class="obj" d="M${x - 20 * s} 74q${20 * s} -16 ${40 * s} 0" style="stroke-width:${8 * s}"/>`, Pupa: `<ellipse class="solid" cx="${x}" cy="70" rx="${9 * s}" ry="${18 * s}"/>`,
      Nymph: `<ellipse class="obj" cx="${x}" cy="70" rx="${14 * s}" ry="${6 * s}"/><path class="thin" d="M${x - 6 * s} 74l-6 10M${x + 6 * s} 74l6 10"/>`, Adult: cur === "complete" ? `<ellipse class="solid" cx="${x}" cy="70" rx="${3 * s}" ry="${14 * s}"/><path class="obj" d="M${x} 66q${-26 * s} -26 ${-24 * s} 4q${2 * s} 14 ${24 * s} 0zM${x} 66q${26 * s} -26 ${24 * s} 4q${-2 * s} 14 ${-24 * s} 0z"/>` : `<ellipse class="obj" cx="${x}" cy="70" rx="${22 * s}" ry="${7 * s}"/><path class="solid" d="M${x - 14 * s} 66l${30 * s} -6l${-4 * s} 8z"/><path class="thin" d="M${x + 6 * s} 76l10 14M${x - 8 * s} 76l-8 12"/>` })[n];
    const draw = () => { const st = M[cur], n = st.length; let s = "";
      st.forEach((p, j) => { const x = 30 + j * (170 / (n - 1)); s += `<g style="opacity:${j <= k ? 1 : .2}">${shape(p[0], x, j === k ? 0.7 + 0.3 * f : 1)}</g><text class="tick" x="${x}" y="112" text-anchor="middle">${p[0]}</text>`; if (j < n - 1) s += `<path class="arrow" d="M${x + 16} 40h${170 / (n - 1) - 32}"/>`; });
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 125" role="img" aria-label="${cur} metamorphosis stages">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${cur === "complete" ? "Complete" : "Incomplete"} metamorphosis</b> · ${n} stages<br>Now: <b>${st[k][0]}</b>. ${st[k][1]}<br><small class="muted">${cur === "complete" ? "Larva and adult look completely different and often eat different food, so they do not compete." : "No pupa: the nymph gradually becomes the adult through molts."}</small>`; };
    $$("[data-m]", el).forEach(b => b.addEventListener("click", () => { simCancel(el, raf); cur = b.dataset.m; k = 0; f = 1; $$("[data-m]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const n = M[cur].length, s0 = simNow(el); const step = t => { const u = (t - s0) / 1200; k = Math.min(n - 1, Math.floor(u)); f = Math.min(1, u - k); draw(); if (u < n) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
  biopyramid(el) {
    const L = ["Producers", "Primary consumers", "Secondary consumers", "Tertiary consumers"];
    el.innerHTML = `<span class="ex-t">Energy pyramid: how much gets to the top?</span><label>Energy captured by producers (kJ) <input type="range" min="1000" max="100000" step="1000" value="10000" data-v="E" aria-label="Producer energy in kJ"></label><label>Transfer efficiency (%) <input type="range" min="5" max="20" step="1" value="10" data-v="p" aria-label="Percent passed on"></label><div class="btns"><button type="button" class="play">▶ Send energy up</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let f = 4, raf = 0;
    const draw = () => { const E = +$('[data-v=E]', el).value, p = +$('[data-v=p]', el).value / 100, v = L.map((_, k) => E * p ** k); let s = "";
      v.forEach((x, k) => { const w = 200 - k * 44, y = 118 - k * 28, on = k < f; s += `<rect class="${on ? "obj" : "solid"}" x="${115 - w / 2}" y="${y}" width="${w}" height="24" rx="4" style="opacity:${on ? 1 : .3}"/><text class="lab" x="115" y="${y + 16}" text-anchor="middle">${on ? x.toLocaleString(undefined, { maximumFractionDigits: 1 }) + " kJ" : "?"}</text>`; });
      if (f < 4) s += `<path class="ray" d="M210 ${130 - f * 28}q14 -6 4 -16"/><text class="tick" x="222" y="${118 - f * 28}">heat</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 240 150" role="img" aria-label="Energy pyramid with four trophic levels">${s}</svg>`;
      $(".out", el).innerHTML = L.map((n, k) => `${n}: <b>${k < f ? v[k].toLocaleString(undefined, { maximumFractionDigits: 1 }) + " kJ" : "…"}</b>`).join("<br>") + `<br><small class="muted">At each step about ${100 - p * 100}% is used for life processes and lost as heat. That is why food chains rarely have more than 4 or 5 links.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); f = 1; const s0 = simNow(el); const step = n => { f = Math.min(4, 1 + Math.floor((n - s0) / 900)); draw(); if (f < 4) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $$("input", el).forEach(i => i.addEventListener("input", () => { f = 4; draw(); })); draw();
  },
  biosuccession(el) {
    const P = [["Bare rock", "No soil. Nothing grows yet."], ["Lichens and mosses", "Pioneer species break rock and add dead matter: the first thin soil."], ["Grasses and small plants", "Deeper soil holds water and seeds."], ["Shrubs", "Taller plants shade out the grasses."], ["Young trees", "Sun-loving trees grow fast."], ["Climax forest", "A stable community that changes little."]];
    el.innerHTML = `<span class="ex-t">Ecological succession</span><div class="btns"><button type="button" data-t="p" aria-pressed="true">Primary (new lava)</button><button type="button" data-t="s" aria-pressed="false">Secondary (after a fire)</button><button type="button" class="play">▶ Let time pass</button></div><label>Time <input type="range" min="0" max="100" value="0" data-v="t" aria-label="Time"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let typ = "p", raf = 0;
    const draw = () => { const t = +$('[data-v=t]', el).value / 100, start = typ === "s" ? 2 : 0, k = Math.min(5, start + Math.floor(t * (6 - start) * 0.999)), yrs = Math.round(t * (typ === "s" ? 150 : 1000));
      let s = `<rect class="solid" x="0" y="112" width="240" height="20"/>`; const soil = typ === "s" ? 8 : Math.min(8, k * 2);
      s += `<rect class="obj" x="0" y="${112 - soil}" width="240" height="${soil}" style="opacity:.5"/>`;
      for (let j = 0; j < 12; j++) { const x = 10 + j * 19;
        if (k >= 1 && k <= 2) s += `<circle class="obj" cx="${x}" cy="${110 - soil}" r="3"/>`;
        if (k >= 2) s += `<path class="curve" d="M${x} ${112 - soil}v-8"/>`;
        if (k >= 3 && j % 2 === 0) s += `<circle class="obj" cx="${x + 4}" cy="${96 - soil}" r="8"/>`;
        if (k >= 4 && j % 3 === 0) s += `<path class="wire" d="M${x + 8} ${112 - soil}v${k === 4 ? -34 : -62}"/><circle class="obj" cx="${x + 8}" cy="${k === 4 ? 70 - soil : 42 - soil}" r="${k === 4 ? 12 : 20}"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 240 135" role="img" aria-label="Succession stage: ${P[k][0]}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${typ === "p" ? "Primary" : "Secondary"} succession</b> · about ${yrs} years<br>Stage: <b>${P[k][0]}</b><br>${P[k][1]}<br><small class="muted">${typ === "p" ? "Starts with no soil, so it is slow and needs pioneers." : "Soil, seeds and roots survived the fire, so it skips the pioneer stage and is much faster."}</small>`; };
    $$("[data-t]", el).forEach(b => b.addEventListener("click", () => { typ = b.dataset.t; $$("[data-t]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); $('[data-v=t]', el).value = 0; draw(); }));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { const v = Math.min(100, (n - s0) / 60); $('[data-v=t]', el).value = v; draw(); if (v < 100) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-v=t]', el).addEventListener("input", () => { simCancel(el, raf); draw(); }); draw();
  },
  biopop(el) {
    el.innerHTML = `<span class="ex-t">Exponential vs logistic growth</span><label>Growth rate r <input type="range" min="0.1" max="1" step="0.1" value="0.5" data-v="r" aria-label="Growth rate"></label><label>Carrying capacity K <input type="range" min="200" max="800" step="100" value="500" data-v="K" aria-label="Carrying capacity"></label><div class="btns"><button type="button" class="play">▶ Grow</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let T = 20, raf = 0;
    const draw = () => { const r = +$('[data-v=r]', el).value, K = +$('[data-v=K]', el).value, N0 = 10, X = t => 20 + t * 10, Y = n => 128 - Math.min(n, 1000) / 1000 * 118;
      const e = [], l = []; let n = N0;
      for (let t = 0; t <= T; t += 0.25) { e.push(`${X(t).toFixed(1)},${Y(N0 * Math.exp(r * t)).toFixed(1)}`); l.push(`${X(t).toFixed(1)},${Y(K / (1 + (K / N0 - 1) * Math.exp(-r * t))).toFixed(1)}`); }
      const nl = K / (1 + (K / N0 - 1) * Math.exp(-r * T)), ne = N0 * Math.exp(r * T);
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="J-shaped exponential curve and S-shaped logistic curve levelling at K"><path class="axis" d="M20 128H226M20 128V6"/><path class="thin dash" d="M20 ${Y(K).toFixed(1)}H226"/><text class="tick" x="224" y="${(Y(K) - 4).toFixed(1)}" text-anchor="end">K = ${K}</text><polyline class="curve alt" points="${e.join(" ")}"/><polyline class="curve" points="${l.join(" ")}"/><text class="tick" x="224" y="140" text-anchor="end">time</text></svg>`;
      $(".out", el).innerHTML = `Time ${T.toFixed(0)}<br><b>Exponential (J):</b> ${ne > 1e6 ? "over a million" : Math.round(ne).toLocaleString()} (unlimited resources)<br><b>Logistic (S):</b> ${Math.round(nl)}, levelling off at K = ${K}<br><small class="muted">As the population nears K, food, space and disease (density-dependent factors) slow growth until births ≈ deaths.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); T = 0; const s0 = simNow(el); const step = n => { T = Math.min(20, (n - s0) / 200); draw(); if (T < 20) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $$("input", el).forEach(i => i.addEventListener("input", draw)); draw();
  },
  biofragment(el) {
    el.innerHTML = `<span class="ex-t">Habitat fragmentation and the edge effect</span><label>Roads cutting the forest <input type="range" min="0" max="3" step="1" value="0" data-v="n" aria-label="Number of roads each way"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const n = +$('[data-v=n]', el).value, S = 120, k = n + 1, road = 6, edge = 10, w = (S - n * road) / k; let s = "", core = 0;
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const x = 55 + i * (w + road), y = 8 + j * (w + road); s += `<rect class="obj" x="${x}" y="${y}" width="${w}" height="${w}" style="fill-opacity:.25"/>`; const c = Math.max(0, w - 2 * edge); if (c > 0) s += `<rect class="obj" x="${x + edge}" y="${y + edge}" width="${c}" height="${c}" style="fill-opacity:.7"/>`; core += c * c; }
      const pct = core / (S * S) * 100, sp = Math.round(40 * (pct / 69.4) ** 0.25 * (pct > 0 ? 1 : 0));
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 136" role="img" aria-label="Forest split into ${k * k} patches">${s}</svg>`;
      $(".out", el).innerHTML = `Patches: <b>${k * k}</b><br>Core habitat left (dark): <b>${pct.toFixed(0)}%</b> of the original area<br>Forest-interior species that can survive: about <b>${sp}</b> of 40<br><small class="muted">Near an edge it is lighter, hotter, windier and easier for predators and invasive species to enter. Small patches are almost all edge, so species that need deep forest disappear even though trees remain. Wildlife corridors can join patches again.</small>`; };
    $('[data-v=n]', el).addEventListener("input", draw); draw();
  },
  biocondition(el) {
    el.innerHTML = `<span class="ex-t">Classical conditioning: Pavlov's experiment</span><div class="btns"><button type="button" data-k="pair">Bell + food</button><button type="button" data-k="bell">Bell only</button><button type="button" data-k="r">Reset</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let np = 0, pairs = 0, saliva = 0, raf = 0, last = "Ring the bell alone first: the dog ignores it. Then pair the bell with food several times.", hist = [];
    const strength = () => 1 - Math.exp(-pairs / 3);
    const draw = () => { const pts = hist.map((v, i) => `${(30 + i * 12).toFixed(0)},${(120 - v * 90).toFixed(1)}`).join(" ");
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Dog and a graph of saliva response to the bell"><path class="axis" d="M26 122H226M26 122V20"/><text class="tick" x="30" y="16">saliva to bell alone</text><text class="tick" x="224" y="134" text-anchor="end">trials</text>${pts ? `<polyline class="curve" points="${pts}"/>` : ""}${[...Array(Math.round(saliva * 6))].map((_, i) => `<circle class="dot" cx="${190 + (i % 3) * 8}" cy="${40 + Math.floor(i / 3) * 10 + saliva * 20}" r="3"/>`).join("")}</svg>`;
      $(".out", el).innerHTML = `${last}<br>Pairings so far: <b>${np}</b><br>Response to the bell alone: <b>${Math.round(strength() * 100)}%</b><br><small class="muted">Food → saliva is innate (a reflex). Bell → saliva is learned: the bell became a conditioned stimulus.</small>`; };
    const drip = () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { saliva = Math.max(0, 1 - (n - s0) / 1500) * saliva; draw(); if (saliva > 0.02) raf = simRAF(el, step); }; raf = simRAF(el, step); };
    $('[data-k=pair]', el).addEventListener("click", () => { pairs++; np++; saliva = 1; last = "Bell rings, food arrives: the dog salivates (to the food)."; hist.push(1); if (hist.length > 15) hist.shift(); drip(); });
    $('[data-k=bell]', el).addEventListener("click", () => { const s = strength(); saliva = s; last = s < 0.2 ? "Bell alone: almost no response yet." : "Bell alone: the dog salivates without any food!"; hist.push(s); if (hist.length > 15) hist.shift(); pairs = Math.max(0, pairs - 0.3); drip(); });
    $('[data-k=r]', el).addEventListener("click", () => { pairs = 0; np = 0; saliva = 0; hist = []; last = "Reset."; draw(); }); draw();
  },
  biochordate(el) {
    const F = [["n", "Notochord", "A flexible rod that supports the body. In vertebrates it is replaced by the backbone."], ["c", "Dorsal hollow nerve cord", "Runs along the back; becomes the brain and spinal cord."], ["p", "Pharyngeal pouches (gill slits)", "Openings in the throat region: gills in fish, parts of the ear and throat in humans."], ["t", "Postanal tail", "A tail that continues past the anus. Humans have one only as embryos."]];
    el.innerHTML = `<span class="ex-t">The four chordate features (lancelet)</span><div class="btns">${F.map(f => `<button type="button" data-f="${f[0]}" aria-pressed="false">${f[1]}</button>`).join("")}</div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "";
    const draw = () => { const h = k => cur === k ? ' style="stroke-width:4"' : ' style="opacity:.45"';
      const s = `<path class="solid" d="M14 72q20-22 90-24q80 0 116 20q-36 20-116 20q-70-2-90-16z"/><path class="curve"${h("n")} d="M28 70H200"/><path class="curve alt"${h("c")} d="M30 60H196"/><g${h("p")}>${[0, 1, 2, 3, 4].map(i => `<path class="wire" d="M${44 + i * 8} 74v10"/>`).join("")}</g><path class="wire" d="M28 82H150"/><circle class="dot" cx="150" cy="82" r="3"/><text class="tick" x="150" y="100" text-anchor="middle">anus</text><path class="curve"${h("t")} d="M150 70q40 0 70 -2"/><text class="tick" x="14" y="112">head (front)</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 118" role="img" aria-label="Lancelet showing notochord, nerve cord, gill slits and tail">${s}</svg>`;
      const f = F.find(x => x[0] === cur);
      $(".out", el).innerHTML = f ? `<b>${f[1]}</b><br>${f[2]}` : "Tap a feature to highlight it. All chordates have all four at some stage of life. Lancelets keep all four as adults; tunicates keep them only as larvae."; };
    $$("[data-f]", el).forEach(b => b.addEventListener("click", () => { cur = b.dataset.f; $$("[data-f]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); })); draw();
  },
  biofrog(el) {
    const S = [["Eggs", "Laid in water, covered in jelly, no shell.", "water"], ["Tadpole", "Breathes with gills, swims with a tail, eats algae. A two-chambered heart like a fish.", "gills"], ["Tadpole with legs", "Back legs grow first, then front legs. Lungs start to form.", "gills + lungs"], ["Froglet", "Tail is absorbed, gills disappear. Moves onto land.", "lungs + skin"], ["Adult frog", "Breathes with lungs and moist skin; three-chambered heart; eats insects.", "lungs + skin"]];
    el.innerHTML = `<span class="ex-t">Frog metamorphosis</span><div class="btns"><button type="button" class="play">▶ Play</button><button type="button" data-k="n">Step ▶</button></div><label>Stage <input type="range" min="0" max="4" step="0.01" value="0" data-v="t" aria-label="Stage"></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let raf = 0;
    const draw = () => { const t = +$('[data-v=t]', el).value, k = Math.min(4, Math.round(t)); let s = `<rect x="0" y="${t < 3 ? 40 : 96}" width="230" height="${t < 3 ? 100 : 44}" style="fill:#7dd3fc;fill-opacity:.25"/>`;
      if (t < 0.5) s += [0, 1, 2, 3, 4, 5].map(i => `<circle class="obj" cx="${90 + (i % 3) * 18}" cy="${80 + Math.floor(i / 3) * 18}" r="7"/><circle class="solid" cx="${90 + (i % 3) * 18}" cy="${80 + Math.floor(i / 3) * 18}" r="2.5"/>`).join("");
      else { const body = 14 + t * 4, tail = Math.max(0, 40 * (1 - Math.max(0, t - 2.4) / 1.2)), leg = Math.max(0, Math.min(1, t - 1.6)), y = t < 3 ? 86 : 84;
        s += `<ellipse class="obj" cx="115" cy="${y}" rx="${body}" ry="${body * 0.7}"/><circle class="dot" cx="${115 + body * 0.5}" cy="${y - body * 0.4}" r="2.5"/>`;
        if (tail > 0) s += `<path class="curve" d="M${115 - body} ${y}q-${tail / 2} ${Math.sin(t * 9) * 6} -${tail} 0"/>`;
        if (leg > 0) s += `<path class="wire" d="M${115 - body * 0.5} ${y + body * 0.5}l-${10 * leg} ${12 * leg}l-${8 * leg} 0"/>`;
        if (t > 2.2) s += `<path class="wire" d="M${115 + body * 0.4} ${y + body * 0.5}l${6} ${10 * Math.min(1, t - 2.2)}"/>`;
        if (t < 2.8 && t >= 0.5) s += `<path class="ray" d="M${115 + body * 0.2} ${y - body * 0.2}l6 -6m-2 8l7 -4"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Frog life cycle: ${S[k][0]}">${s}<text class="tick" x="6" y="${t < 3 ? 52 : 108}">${t < 3 ? "pond water" : "land / water edge"}</text></svg>`;
      $(".out", el).innerHTML = `<b>${S[k][0]}</b><br>${S[k][1]}<br>Breathing: <b>${S[k][2]}</b><br><small class="muted">Hormones (thyroxine) trigger this change. "Amphibian" means double life: water first, then land.</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { const v = Math.min(4, (n - s0) / 1500); $('[data-v=t]', el).value = v; draw(); if (v < 4) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-k=n]', el).addEventListener("click", () => { simCancel(el, raf); const i = $('[data-v=t]', el); i.value = (Math.floor(+i.value + 0.01) + 1) % 5; draw(); });
    $('[data-v=t]', el).addEventListener("input", () => { simCancel(el, raf); draw(); }); draw();
  },
  bioheart(el) {
    const H = { fish: ["Fish", "2 chambers: 1 atrium, 1 ventricle", "Single circulation: heart → gills → body → heart. Only oxygen-poor blood passes through the heart.", 1, 1, 0], frog: ["Amphibian", "3 chambers: 2 atria, 1 ventricle", "Double circulation, but oxygen-rich and oxygen-poor blood partly mix in the single ventricle.", 2, 1, 1], lizard: ["Most reptiles", "3 chambers, ventricle partly divided", "Less mixing than in amphibians, thanks to a partial wall (septum).", 2, 1, 0.5], bird: ["Birds, mammals, crocodiles", "4 chambers: 2 atria, 2 ventricles", "No mixing: the left side pumps only oxygen-rich blood to the body. High pressure supports endothermy.", 2, 2, 0] };
    el.innerHTML = `<span class="ex-t">Vertebrate hearts compared</span><div class="btns">${Object.keys(H).map((k, i) => `<button type="button" data-h="${k}" aria-pressed="${i === 0}">${H[k][0]}</button>`).join("")}<button type="button" class="play" aria-pressed="false">▶ Pump</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "fish", on = false, raf = 0, ph = 0, last = 0;
    const draw = () => { const [, , , A, V, mix] = H[cur], beat = 1 + 0.05 * Math.sin(ph * 8); let s = "";
      const box = (x, y, w, h, c, lab) => `<rect class="obj" x="${x}" y="${y}" width="${w}" height="${h}" rx="8" style="fill:${c};fill-opacity:.55;stroke:var(--s-ink)"/><text class="tick" x="${x + w / 2}" y="${y + h / 2 + 3}" text-anchor="middle">${lab}</text>`;
      const red = "#ef4444", blue = "#3b82f6", purple = "#a855f7";
      s += `<g transform="translate(115 70) scale(${beat}) translate(-115 -70)">`;
      if (A === 1) s += box(85, 20, 60, 40, blue, "atrium") + box(85, 64, 60, 50, blue, "ventricle");
      else { s += box(60, 20, 52, 40, blue, "right atrium") + box(118, 20, 52, 40, red, "left atrium");
        s += V === 2 ? box(60, 64, 52, 50, blue, "R ventricle") + box(118, 64, 52, 50, red, "L ventricle") : box(60, 64, 110, 50, mix === 1 ? purple : `url(#g${cur})`, "ventricle") + (mix < 1 ? `<path class="wire" d="M115 64v28"/>` : ""); }
      s += `</g><defs><linearGradient id="g${cur}"><stop offset=".3" stop-color="${blue}" stop-opacity=".55"/><stop offset=".5" stop-color="${purple}" stop-opacity=".55"/><stop offset=".7" stop-color="${red}" stop-opacity=".55"/></linearGradient></defs>`;
      for (let k = 0; k < 6; k++) { const u = (ph * 0.5 + k / 6) % 1, y = 10 + u * 110; s += `<circle class="dot" cx="${A === 1 ? 172 : (k % 2 ? 196 : 34)}" cy="${y.toFixed(1)}" r="3" style="fill:${A === 1 ? blue : k % 2 ? red : blue}"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 130" role="img" aria-label="${H[cur][0]} heart: ${H[cur][1]}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${H[cur][0]}</b><br>${H[cur][1]}<br>${H[cur][2]}<br><small class="muted">Blue = oxygen-poor, red = oxygen-rich, purple = mixed.</small>`; };
    const loop = n => { if (!on) return; ph += last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; draw(); raf = simRAF(el, loop); };
    $$("[data-h]", el).forEach(b => b.addEventListener("click", () => { cur = b.dataset.h; $$("[data-h]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Pump"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); }); draw();
  },

  biomammal(el) {
    const A = [["Platypus", "m", "Lays leathery eggs; the young lick milk from patches of skin."], ["Kangaroo", "s", "A tiny young crawls into the pouch and attaches to a teat."], ["Camel", "p", "Calf develops about 13 months inside the uterus, fed by the placenta."], ["Echidna", "m", "Spiny anteater that lays an egg into a pouch-like fold."], ["Koala", "s", "Young spends about 6 months in the pouch."], ["Bat", "p", "Placental mammal that truly flies."], ["Dolphin", "p", "Placental, breathes air, feeds its calf milk."], ["Opossum", "s", "The only marsupials found in the Americas."]];
    const G = { m: "Monotreme (egg-laying)", s: "Marsupial (pouch)", p: "Placental" };
    el.innerHTML = `<span class="ex-t">Sort the mammal</span><p class="big q"></p><div class="btns">${Object.keys(G).map(k => `<button type="button" data-g="${k}">${G[k]}</button>`).join("")}<button type="button" data-k="n">Next animal</button></div><p class="out"></p>`;
    let i = 0, score = 0, tries = 0, done = false;
    const show = (msg) => { $(".q", el).textContent = A[i][0]; $(".out", el).innerHTML = (msg || "Which group does it belong to?") + `<br><small class="muted">Score ${score} / ${tries}. All mammals have hair and feed their young milk; they differ in how the young develop.</small>`; };
    $$("[data-g]", el).forEach(b => b.addEventListener("click", () => { if (done) return; done = true; tries++; const ok = b.dataset.g === A[i][1]; if (ok) score++; show(`${ok ? "<b>Correct.</b>" : "<b>Not quite:</b> " + G[A[i][1]] + "."} ${A[i][2]}`); }));
    $('[data-k=n]', el).addEventListener("click", () => { i = (i + 1) % A.length; done = false; show(); }); show();
  },
  bioaltgen(el) {
    const P = { moss: ["Moss", "gametophyte", "The green moss plant is the haploid gametophyte. The sporophyte is a stalk with a capsule that grows on it and depends on it."], fern: ["Fern", "sporophyte", "The leafy fern is the diploid sporophyte. The gametophyte is a tiny heart-shaped prothallus that lives on its own."], seed: ["Flowering plant", "sporophyte", "The whole plant is the sporophyte. The gametophytes are microscopic: pollen grain (male) and embryo sac (female)."] };
    const st = [["Sporophyte (2n)", 2], ["Meiosis", 0], ["Spores (n)", 1], ["Gametophyte (n)", 1], ["Gametes (n)", 1], ["Zygote (2n)", 2]];
    el.innerHTML = `<span class="ex-t">Alternation of generations</span><div class="btns">${Object.keys(P).map((k, i) => `<button type="button" data-p="${k}" aria-pressed="${i === 0}">${P[k][0]}</button>`).join("")}<button type="button" class="play" aria-pressed="false">▶ Run the cycle</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "moss", on = false, raf = 0, ph = 0, last = 0;
    const draw = () => { const dom = P[cur][1], k = Math.floor(ph) % 6; let s = "";
      st.forEach((x, j) => { const a = j / 6 * 6.283 - 1.571, cx = 150 + Math.cos(a) * 100, cy = 72 + Math.sin(a) * 54, big = (dom === "sporophyte" && j === 0) || (dom === "gametophyte" && j === 3);
        s += `<rect class="${x[1] === 2 ? "obj" : "solid"}" x="${cx - 46}" y="${cy - 11}" width="92" height="22" rx="8" style="${j === k ? "stroke-width:3" : ""}${big ? ";fill-opacity:.6" : ""}"/><text class="tick" x="${cx}" y="${cy + 3}" text-anchor="middle">${x[0]}</text>`; });
      const a = (ph % 6) / 6 * 6.283 - 1.571; s += `<circle class="dot" cx="${(150 + Math.cos(a) * 66).toFixed(1)}" cy="${(72 + Math.sin(a) * 34).toFixed(1)}" r="5"/><text class="lab" x="150" y="76" text-anchor="middle">${P[cur][0]}</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 300 145" role="img" aria-label="Life cycle alternating between diploid sporophyte and haploid gametophyte">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${P[cur][0]}:</b> the dominant generation is the <b>${dom}</b>.<br>${P[cur][2]}<br>Now: <b>${st[k][0]}</b><br><small class="muted">Green boxes are diploid (2n); grey are haploid (n). Spores are made by meiosis; gametes by mitosis; fertilisation makes the zygote.</small>`; };
    const loop = n => { if (!on) return; ph += last ? Math.min(0.05, (n - last) / 1000) * 0.8 : 0; last = n; draw(); raf = simRAF(el, loop); };
    $$("[data-p]", el).forEach(b => b.addEventListener("click", () => { cur = b.dataset.p; $$("[data-p]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Run the cycle"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); }); draw();
  },

  biotranspire(el) {
    el.innerHTML = `<span class="ex-t">What speeds up transpiration?</span><label>Light <input type="range" min="0" max="10" value="6" data-v="l" aria-label="Light"></label><label>Temperature (°C) <input type="range" min="10" max="45" value="30" data-v="T" aria-label="Temperature"></label><label>Humidity (%) <input type="range" min="10" max="95" value="40" data-v="h" aria-label="Humidity"></label><label>Wind <input type="range" min="0" max="10" value="3" data-v="w" aria-label="Wind"></label><label><input type="checkbox" data-v="d"> Drought: abscisic acid released</label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Show water vapour</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let on = false, raf = 0, ph = 0, last = 0;
    const rate = () => { const l = +$('[data-v=l]', el).value, T = +$('[data-v=T]', el).value, h = +$('[data-v=h]', el).value, w = +$('[data-v=w]', el).value, d = $('[data-v=d]', el).checked;
      const open = d ? 0.05 : Math.min(1, 0.15 + l / 10), r = open * (T / 30) * ((100 - h) / 60) * (1 + w / 6); return [open, Math.max(0, r)]; };
    const draw = () => { const [open, r] = rate(); let s = `<path class="obj" d="M10 60q100-46 210 0q-100 46-210 0z"/>`;
      const gap = 2 + 8 * open; s += `<ellipse class="solid" cx="${115 - gap / 2 - 6}" cy="66" rx="7" ry="14"/><ellipse class="solid" cx="${115 + gap / 2 + 6}" cy="66" rx="7" ry="14"/><text class="tick" x="115" y="96" text-anchor="middle">guard cells, stoma ${open > 0.5 ? "open" : open > 0.1 ? "partly open" : "closed"}</text>`;
      const n = Math.round(r * 6); for (let k = 0; k < n; k++) { const u = (ph * (0.6 + r * 0.3) + k / Math.max(1, n)) % 1; s += `<circle class="dot" cx="${(115 + (k % 3 - 1) * 6 + u * 40 * (+$('[data-v=w]', el).value / 10)).toFixed(1)}" cy="${(60 - u * 52).toFixed(1)}" r="2.5" style="fill:#3b82f6;opacity:${1 - u}"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 104" role="img" aria-label="Leaf surface with a stoma releasing water vapour">${s}</svg>`;
      $(".out", el).innerHTML = `Transpiration rate: <b>${(r * 10).toFixed(1)}</b> (relative units)<br><small class="muted">Faster: bright light (stomata open), heat, dry air, wind (carries vapour away). Slower: humid air, darkness, drought (abscisic acid closes stomata). Water lost at the top pulls water up the xylem from the roots.</small>`; };
    const loop = n => { if (!on) return; ph += last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; draw(); raf = simRAF(el, loop); };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); $('[data-v=d]', el).addEventListener("change", draw);
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Show water vapour"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); }); draw();
  },
  bioflower(el) {
    const S = ["A bee brings pollen from another flower's anther.", "Pollination: pollen lands on the sticky stigma.", "A pollen tube grows down the style toward the ovule, carrying two sperm nuclei.", "Double fertilisation: sperm 1 + egg → zygote (2n); sperm 2 + two polar nuclei → endosperm (3n).", "The ovule becomes the seed; the ovary swells into the fruit."];
    el.innerHTML = `<span class="ex-t">From pollen to seed</span><div class="btns"><button type="button" class="play">▶ Play</button><button type="button" data-k="n">Step ▶</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let k = 0, f = 1, raf = 0;
    const draw = () => { const fruit = k === 4 ? f : 0; let s = `<path class="wire" d="M115 134V112"/><ellipse class="obj" cx="115" cy="${98}" rx="${16 + 18 * fruit}" ry="${14 + 14 * fruit}"/><path class="wire" d="M115 84V30"/><ellipse class="obj" cx="115" cy="26" rx="10" ry="5"/><text class="tick" x="138" y="28">stigma</text><text class="tick" x="138" y="60">style</text><text class="tick" x="${150 + 18 * fruit}" y="100">${k === 4 ? "fruit" : "ovary"}</text>`;
      s += `<path class="thin" d="M84 110l-30 -40M146 110l30 -40"/><ellipse class="solid" cx="52" cy="66" rx="8" ry="4"/><ellipse class="solid" cx="178" cy="66" rx="8" ry="4"/><text class="tick" x="40" y="56">anther</text>`;
      s += `<ellipse class="solid" cx="115" cy="100" rx="${6 + 4 * fruit}" ry="${8 + 4 * fruit}"/><text class="tick" x="${70 - 10 * fruit}" y="124">${k === 4 ? "seed" : "ovule"}</text>`;
      if (k === 0) s += `<ellipse class="obj" cx="${30 + 70 * f}" cy="${10 + 6 * f}" rx="9" ry="6"/><circle class="dot" cx="${34 + 70 * f}" cy="${18 + 6 * f}" r="2"/>`;
      if (k >= 1 && k < 4) s += `<circle class="dot" cx="113" cy="22" r="3"/>`;
      if (k === 2) s += `<path class="curve" d="M113 24V${24 + 70 * f}"/>`;
      if (k === 3) s += `<path class="curve" d="M113 24V94"/><circle class="dot" cx="${113 - 4 * f}" cy="96" r="2.5"/><circle class="dot" cx="${113 + 4 * f}" cy="102" r="2.5"/><text class="lab" x="115" y="148" text-anchor="middle">zygote 2n · endosperm 3n</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 152" role="img" aria-label="Flower pistil: ${S[k]}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>Step ${k + 1} of 5</b><br>${S[k]}`; };
    const go = j => { simCancel(el, raf); k = j; f = 0; const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 1200); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); };
    $('[data-k=n]', el).addEventListener("click", () => go((k + 1) % 5));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { const t = (n - s0) / 1400; k = Math.min(4, Math.floor(t)); f = Math.min(1, t - k); draw(); if (t < 5) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
  biocell(el) {
    const O = { n: ["Nucleus", "Holds DNA; controls the cell. Nucleolus makes ribosome parts.", 1], r: ["Ribosomes", "Make proteins (free, or on rough ER).", 1], er: ["Endoplasmic reticulum", "Rough ER (ribosomes) folds proteins; smooth ER makes lipids.", 1], g: ["Golgi apparatus", "Modifies, sorts and packages proteins into vesicles.", 1], m: ["Mitochondrion", "Aerobic respiration: makes most ATP.", 1], l: ["Lysosome", "Digestive enzymes; breaks down old parts. Mainly animal cells.", 0], ce: ["Centrioles", "Organise the spindle in animal cell division.", 0], cw: ["Cell wall", "Cellulose; support and shape. Plants only (here).", 2], ch: ["Chloroplast", "Photosynthesis. Plants and algae only.", 2], v: ["Central vacuole", "Stores water; keeps the cell firm (turgor). Large in plants.", 2], pm: ["Plasma membrane", "Phospholipid bilayer; controls what enters and leaves.", 1] };
    el.innerHTML = `<span class="ex-t">Inside a eukaryotic cell</span><div class="btns"><button type="button" data-c="a" aria-pressed="true">Animal cell</button><button type="button" data-c="p" aria-pressed="false">Plant cell</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let typ = "a", cur = "n";
    const draw = () => { const P = typ === "p", hit = k => `data-o="${k}" style="cursor:pointer${cur === k ? ";stroke-width:3.5" : ""}"`; let s = "";
      s += P ? `<rect class="solid" x="8" y="8" width="214" height="134" rx="6" ${hit("cw")}/><rect class="obj" x="16" y="16" width="198" height="118" rx="4" style="fill-opacity:.06${cur === "pm" ? ";stroke-width:3.5" : ""}" data-o="pm"/><rect x="90" y="30" width="110" height="90" rx="20" style="fill:#7dd3fc;fill-opacity:.35;stroke:#0ea5e9;cursor:pointer${cur === "v" ? ";stroke-width:3.5" : ""}" data-o="v"/>` + [[30, 110], [60, 30]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="7" style="fill:#22c55e;fill-opacity:.7;stroke:#15803d;cursor:pointer${cur === "ch" ? ";stroke-width:3" : ""}" data-o="ch"/>`).join("")
        : `<ellipse class="obj" cx="115" cy="75" rx="106" ry="66" style="fill-opacity:.06${cur === "pm" ? ";stroke-width:3.5" : ""}" data-o="pm"/><circle class="solid" cx="160" cy="110" r="8" ${hit("l")}/><g ${hit("ce")}><rect class="wire" x="170" y="40" width="12" height="5"/><rect class="wire" x="174" y="34" width="5" height="12"/></g>`;
      const nx = P ? 50 : 100, ny = P ? 70 : 72;
      s += `<circle class="obj" cx="${nx}" cy="${ny}" r="20" style="fill-opacity:.3;cursor:pointer${cur === "n" ? ";stroke-width:3.5" : ""}" data-o="n"/><circle class="solid" cx="${nx}" cy="${ny}" r="6"/>`;
      s += `<path class="wire" d="M${nx + 24} ${ny - 18}q10 6 0 12q10 6 0 12q10 6 0 12" ${hit("er")}/>`;
      s += [0, 1, 2, 3, 4].map(i => `<circle class="dot" cx="${nx + 28 + (i % 2) * 6}" cy="${ny - 16 + i * 8}" r="2" ${hit("r")}/>`).join("");
      s += `<g ${hit("g")}>${[0, 1, 2].map(i => `<path class="wire" d="M${P ? 40 : 140} ${(P ? 104 : 60) + i * 6}q14 -6 28 0"/>`).join("")}</g>`;
      s += `<ellipse class="obj" cx="${P ? 70 : 60}" cy="${P ? 118 : 104}" rx="14" ry="7" ${hit("m")}/><path class="thin" d="M${P ? 58 : 48} ${P ? 118 : 104}q6 -6 12 0t12 0"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 150" role="img" aria-label="${P ? "Plant" : "Animal"} cell; tap an organelle">${s}</svg>`;
      const o = O[cur]; $(".out", el).innerHTML = `<b>${o[0]}</b><br>${o[1]}<br><small class="muted">Tap any part of the drawing. ${P ? "Plant extras: cell wall, chloroplasts, large central vacuole." : "Animal extras: centrioles, lysosomes; no wall."}</small>`;
      $$("[data-o]", el).forEach(x => x.addEventListener("click", () => { cur = x.dataset.o; draw(); })); };
    $$("[data-c]", el).forEach(b => b.addEventListener("click", () => { typ = b.dataset.c; if (typ === "a" && O[cur][2] === 2) cur = "n"; if (typ === "p" && O[cur][2] === 0) cur = "n"; $$("[data-c]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); })); draw();
  },
  bioosmosis(el) {
    const S = { hypo: ["Pure water (hypotonic)", 1, "Water enters: the animal cell swells and may burst (lysis); the plant cell becomes firm (turgid) because the wall stops it bursting."], iso: ["0.9% salt (isotonic)", 0, "Equal water in and out: no change."], hyper: ["Sea water (hypertonic)", -1, "Water leaves: the animal cell shrinks (crenation); the plant cell's membrane pulls from the wall (plasmolysis)."] };
    el.innerHTML = `<span class="ex-t">Osmosis: put the cell in a solution</span><div class="btns">${Object.keys(S).map((k, i) => `<button type="button" data-s="${k}" aria-pressed="${i === 1}">${S[k][0]}</button>`).join("")}<button type="button" class="play">▶ Wait 5 minutes</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let cur = "iso", f = 0, raf = 0;
    const draw = () => { const d = S[cur][1] * f; let s = `<text class="tick" x="60" y="12" text-anchor="middle">red blood cell</text><text class="tick" x="170" y="12" text-anchor="middle">plant cell</text>`;
      const r = 28 * (1 + 0.3 * d); s += `<ellipse class="obj" cx="60" cy="70" rx="${r}" ry="${r * (d < 0 ? 0.6 : 0.8)}" style="fill:#ef4444;fill-opacity:.35;stroke:#b91c1c${d < -0.3 ? ";stroke-dasharray:3 2" : ""}"/>`;
      const m = d < 0 ? 22 * (1 + d * 0.5) : 30; s += `<rect class="solid" x="138" y="38" width="64" height="64" rx="4"/><rect class="obj" x="${170 - m}" y="${70 - m}" width="${2 * m}" height="${2 * m}" rx="${8 - d * 4}" style="fill-opacity:.3"/>`;
      for (let k = 0; k < 6; k++) { const u = (f * 3 + k / 6) % 1, inw = S[cur][1] > 0; if (S[cur][1] && f > 0 && f < 1) s += `<circle class="dot" cx="${(60 + (inw ? 1 - u : u) * 50 * (k % 2 ? 1 : -1)).toFixed(1)}" cy="${(40 + k * 10).toFixed(1)}" r="2.5" style="fill:#3b82f6"/>`; }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 130" role="img" aria-label="Cells in ${S[cur][0]}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${S[cur][0]}</b><br>${f > 0.9 ? S[cur][2] : "Press Wait to see what happens."}<br><small class="muted">Water moves by osmosis toward the more concentrated (saltier) side, through the selectively permeable membrane.</small>`; };
    $$("[data-s]", el).forEach(b => b.addEventListener("click", () => { simCancel(el, raf); cur = b.dataset.s; f = 0; $$("[data-s]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); f = 0; const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 3000); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
  biophoto(el) {
    el.innerHTML = `<span class="ex-t">Pondweed lab: what limits photosynthesis?</span><label>Light intensity <input type="range" min="0" max="10" value="5" data-v="L" aria-label="Light"></label><label>CO₂ level <input type="range" min="1" max="10" value="4" data-v="C" aria-label="Carbon dioxide"></label><label>Temperature (°C) <input type="range" min="5" max="50" step="5" value="25" data-v="T" aria-label="Temperature"></label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Count bubbles</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let on = false, raf = 0, ph = 0, last = 0;
    const rate = () => { const L = +$('[data-v=L]', el).value, C = +$('[data-v=C]', el).value, T = +$('[data-v=T]', el).value; const tf = T <= 35 ? T / 35 : Math.max(0, 1 - (T - 35) / 12); const r = Math.min(L, C) * tf; const lim = tf < 0.6 && T > 35 ? "temperature (enzymes denaturing)" : tf < 0.6 ? "temperature (too cold)" : L < C ? "light" : C < L ? "carbon dioxide" : "light and CO₂ equally"; return [r, lim]; };
    const draw = () => { const [r, lim] = rate(); let s = `<rect class="solid" x="70" y="20" width="90" height="110" rx="6" style="fill-opacity:.08"/><path class="curve" d="M115 126q-10 -30 0 -60q8 -20 -4 -40"/><path class="obj" d="M115 90q-20 -4 -26 -16M115 70q20 -4 24 -18M112 50q-16 -6 -18 -18"/>`;
      const n = Math.round(r * 1.2); for (let k = 0; k < n; k++) { const u = (ph * (0.3 + r * 0.08) + k / Math.max(1, n)) % 1; s += `<circle style="fill:none;stroke:#0ea5e9;stroke-width:1.2" cx="${(112 + Math.sin(k * 2 + u * 6) * 5).toFixed(1)}" cy="${(90 - u * 66).toFixed(1)}" r="2.5"/>`; }
      s += `<circle class="obj" cx="30" cy="40" r="${4 + +$('[data-v=L]', el).value * 1.5}" style="fill:#facc15;stroke:#ca8a04;opacity:${0.2 + +$('[data-v=L]', el).value / 12}"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Pondweed giving off oxygen bubbles">${s}</svg>`;
      $(".out", el).innerHTML = `Rate: about <b>${Math.round(r * 6)}</b> O₂ bubbles per minute<br>Limiting factor now: <b>${lim}</b><br><small class="muted">Raising a factor only helps if it is the one in shortest supply. Above about 35–40 °C enzymes start to denature and the rate falls.</small>`; };
    const loop = n => { if (!on) return; ph += last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; draw(); raf = simRAF(el, loop); };
    $$("input", el).forEach(i => i.addEventListener("input", draw));
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Count bubbles"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); }); draw();
  },
  biosarcomere(el) {
    el.innerHTML = `<span class="ex-t">Sliding filaments: one sarcomere contracting</span><label>Contraction <input type="range" min="0" max="100" value="0" data-v="c" aria-label="Contraction percent"></label><label><input type="checkbox" data-v="ca" checked> Ca²⁺ released and ATP available</label><div class="btns"><button type="button" class="play" aria-pressed="false">▶ Contract and relax</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let on = false, raf = 0, ph = 0, last = 0;
    const draw = () => { const ok = $('[data-v=ca]', el).checked, c = ok ? +$('[data-v=c]', el).value / 100 : 0, half = 100 - 30 * c, zl = 115 - half, zr = 115 + half; let s = "";
      s += `<path class="wire" d="M${zl} 20V120M${zr} 20V120" style="stroke-width:3"/><text class="tick" x="${zl}" y="132" text-anchor="middle">Z</text><text class="tick" x="${zr}" y="132" text-anchor="middle">Z</text>`;
      for (let r = 0; r < 4; r++) { const y = 34 + r * 24; s += `<path class="curve alt" d="M${zl} ${y - 6}h${62}M${zr} ${y - 6}h${-62}M${zl} ${y + 6}h${62}M${zr} ${y + 6}h${-62}"/>`;
        s += `<path class="curve" d="M80 ${y}H150" style="stroke-width:5"/>`; for (let h = 0; h < 6; h++) { const x = 84 + h * 12; const tilt = ok && c > 0 ? Math.sin(ph * 10 + h) * 3 : 0; s += `<path class="thin" d="M${x} ${y}l${4 + tilt} -5M${x} ${y}l${4 + tilt} 5"/>`; } }
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 138" role="img" aria-label="Sarcomere with actin sliding over myosin">${s}<text class="tick" x="115" y="14" text-anchor="middle">sarcomere length ${(2 * half / 100 * 1.25).toFixed(2)} µm (scaled)</text></svg>`;
      $(".out", el).innerHTML = ok ? `Thin <b>actin</b> (pale) slides toward the centre over thick <b>myosin</b> (green). Z lines move closer; neither filament gets shorter.<br>Sarcomere shortened by <b>${Math.round(30 * c)}%</b>.` : `<b>No contraction.</b> Without Ca²⁺ the binding sites on actin stay covered, and without ATP myosin heads cannot pull and release.`; };
    const loop = n => { if (!on) return; ph += last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; $('[data-v=c]', el).value = Math.round(50 - 50 * Math.cos(ph * 1.6)); draw(); raf = simRAF(el, loop); };
    $$("input", el).forEach(i => i.addEventListener("input", draw)); $('[data-v=ca]', el).addEventListener("change", draw);
    $(".play", el).addEventListener("click", e => { on = !on; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.textContent = on ? "❚❚ Stop" : "▶ Contract and relax"; last = 0; if (on) raf = simRAF(el, loop); else simCancel(el, raf); }); draw();
  },
  bioimpulse(el) {
    el.innerHTML = `<span class="ex-t">A nerve impulse travelling along an axon</span><label><input type="checkbox" data-v="my"> Myelin sheath</label><div class="btns"><button type="button" class="play">▶ Fire the neuron</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let x = -1, raf = 0;
    const V = d => d < 0 ? -70 : d < 6 ? -70 + 110 * (d / 6) : d < 14 ? 40 - 120 * ((d - 6) / 8) : d < 24 ? -80 + 10 * ((d - 14) / 10) : -70;
    const draw = () => { const my = $('[data-v=my]', el).checked; let s = `<rect class="solid" x="10" y="28" width="210" height="20" rx="10" style="fill-opacity:.1"/>`;
      if (my) for (let k = 0; k < 6; k++) s += `<rect class="obj" x="${14 + k * 35}" y="24" width="28" height="28" rx="12" style="fill-opacity:.4"/>`;
      if (x >= 0) { const pos = my ? 14 + Math.floor(x / 35) * 35 + 31 : x; s += `<rect x="${pos - 6}" y="26" width="12" height="24" rx="5" style="fill:#f59e0b;fill-opacity:.7"/><text class="tick" x="${pos}" y="20" text-anchor="middle">Na⁺ in</text>`; }
      s += `<path class="axis" d="M10 130H220M10 70V130"/><text class="tick" x="12" y="68">mV at the dot</text><circle class="dot" cx="115" cy="38" r="3"/>`;
      const d = x < 0 ? -1 : (x - 115) / (my ? 4 : 1.5) * -1; const pts = []; for (let t = 0; t <= 40; t++) pts.push(`${10 + t * 5},${(110 - V(t - 8) * 0.25).toFixed(1)}`);
      s += `<polyline class="curve alt" points="${pts.join(" ")}" style="opacity:.35"/><circle class="dot" cx="${10 + (x < 0 ? 0 : Math.max(0, Math.min(40, 8 - d))) * 5}" cy="${(110 - V(x < 0 ? -1 : -d) * 0.25).toFixed(1)}" r="4"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Axon with an impulse and a voltage graph">${s}</svg>`;
      const v = x < 0 ? -70 : V(-d); $(".out", el).innerHTML = `At the marked point: <b>${Math.round(v)} mV</b><br>${v <= -75 ? "Hyperpolarised: K⁺ still leaving." : v > -60 && d > -6 && -d < 6 ? "<b>Depolarisation:</b> Na⁺ channels open, Na⁺ rushes in." : v > -60 ? "<b>Repolarisation:</b> K⁺ channels open, K⁺ flows out." : "Resting potential: −70 mV (inside negative). The Na⁺/K⁺ pump keeps it."}<br><small class="muted">${my ? "With myelin the impulse jumps from node to node (saltatory conduction): much faster." : "Without myelin the impulse moves along every part of the membrane: slower."}</small>`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const my = $('[data-v=my]', el).checked, s0 = simNow(el); const step = n => { x = Math.min(220, (n - s0) / (my ? 8 : 24)); draw(); if (x < 220) raf = simRAF(el, step); else { x = -1; draw(); } }; raf = simRAF(el, step); });
    $('[data-v=my]', el).addEventListener("change", draw); draw();
  },
  bioblood(el) {
    const P = [["Vena cava", "Oxygen-poor blood returns from the body.", 40, 20, "b"], ["Right atrium", "Collects it; the SA node (pacemaker) is here.", 80, 50, "b"], ["Right ventricle", "Pumps it through a valve ...", 80, 100, "b"], ["Pulmonary artery", "... to the lungs (the only artery with oxygen-poor blood).", 60, 140, "b"], ["Lungs (alveoli)", "CO₂ out, O₂ in by diffusion.", 115, 160, "r"], ["Pulmonary vein", "Oxygen-rich blood back to the heart.", 170, 140, "r"], ["Left atrium", "Collects it.", 150, 50, "r"], ["Left ventricle", "Thickest wall: pumps hard ...", 150, 100, "r"], ["Aorta", "... to the whole body. Capillaries exchange with cells, then veins return.", 190, 20, "r"]];
    el.innerHTML = `<span class="ex-t">Follow one blood cell through the heart</span><div class="btns"><button type="button" class="play">▶ Pump</button><button type="button" data-k="n">Step ▶</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let k = 0, f = 1, raf = 0;
    const draw = () => { let s = `<rect class="solid" x="60" y="34" width="40" height="34" rx="8"/><rect class="solid" x="130" y="34" width="40" height="34" rx="8"/><rect class="obj" x="60" y="74" width="40" height="50" rx="10" style="fill:#3b82f6;fill-opacity:.25"/><rect class="obj" x="130" y="74" width="40" height="50" rx="10" style="fill:#ef4444;fill-opacity:.25;stroke-width:3"/><path class="wire" d="M115 34V124"/><ellipse class="obj" cx="115" cy="160" rx="55" ry="10" style="fill:#f9a8d4;fill-opacity:.4"/><path class="thin" d="M40 6V40H60M80 124V140H60V160M170 160V140H150V124M170 34V6"/>`;
      const a = P[k], b = P[(k + 1) % P.length], x = a[2] + (b[2] - a[2]) * f, y = a[3] + (b[3] - a[3]) * f;
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" style="fill:${(f > 0.5 ? b : a)[4] === "r" ? "#ef4444" : "#3b82f6"};stroke:var(--s-card);stroke-width:2"/>`;
      s += `<text class="tick" x="80" y="54" text-anchor="middle">RA</text><text class="tick" x="150" y="54" text-anchor="middle">LA</text><text class="tick" x="80" y="102" text-anchor="middle">RV</text><text class="tick" x="150" y="102" text-anchor="middle">LV</text><text class="tick" x="115" y="178" text-anchor="middle">lungs</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 184" role="img" aria-label="Blood flow through the heart: ${a[0]}">${s}</svg>`;
      const cur = f > 0.5 ? b : a; $(".out", el).innerHTML = `<b>${cur[0]}</b><br>${cur[1]}<br><small class="muted">Right side = oxygen-poor (to lungs). Left side = oxygen-rich (to body). Two circuits: pulmonary and systemic.</small>`; };
    const go = () => { simCancel(el, raf); f = 0; const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 900); draw(); if (f < 1) raf = simRAF(el, step); else { k = (k + 1) % P.length; f = 0; draw(); } }; raf = simRAF(el, step); };
    $('[data-k=n]', el).addEventListener("click", go);
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); k = 0; const s0 = simNow(el); const step = n => { const t = (n - s0) / 900; k = Math.min(P.length - 1, Math.floor(t)); f = Math.min(1, t - k); if (t >= P.length - 1) { k = P.length - 1; f = 0; } draw(); if (t < P.length - 1) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
  bioglucose(el) {
    el.innerHTML = `<span class="ex-t">Negative feedback: blood glucose</span><div class="btns"><button type="button" data-k="meal">🍞 Eat a meal</button><button type="button" data-k="run">🏃 Exercise / fast</button><label><input type="checkbox" data-v="t1"> Type 1 diabetes (no insulin)</label></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let G = 90, ins = 0, glu = 0, h = Array(60).fill(90), raf = 0, last = 0, note = "Normal range is about 70–110 mg/dL.";
    const tick = n => { const dt = last ? Math.min(0.05, (n - last) / 1000) : 0; last = n; const t1 = $('[data-v=t1]', el).checked;
      ins = t1 ? 0 : Math.max(0, (G - 95) / 40); glu = Math.max(0, (85 - G) / 30);
      G += dt * (-ins * 60 + glu * 50 + (90 - G) * 0.05); h.push(G); if (h.length > 60) h.shift(); draw(); raf = simRAF(el, tick); };
    const draw = () => { const pts = h.map((v, i) => `${10 + i * 3.5},${(120 - (Math.min(250, v) - 40) * 0.5).toFixed(1)}`).join(" ");
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Blood glucose graph"><rect class="shade" x="10" y="${120 - 70 * 0.5}" width="210" height="${40 * 0.5 * 1}" /><path class="axis" d="M10 120H222M10 10V120"/><polyline class="curve" points="${pts}"/><text class="tick" x="14" y="16">glucose</text><text class="tick" x="218" y="134" text-anchor="end">time</text><rect x="160" y="16" width="${Math.min(50, ins * 40)}" height="8" style="fill:#3b82f6"/><text class="tick" x="158" y="24" text-anchor="end">insulin</text><rect x="160" y="30" width="${Math.min(50, glu * 40)}" height="8" style="fill:#f59e0b"/><text class="tick" x="158" y="38" text-anchor="end">glucagon</text></svg>`;
      $(".out", el).innerHTML = `Blood glucose: <b>${Math.round(G)} mg/dL</b><br>${note}<br><small class="muted">High glucose → pancreas β-cells release insulin → cells take up glucose, liver stores glycogen. Low glucose → α-cells release glucagon → liver breaks glycogen down. Each hormone reverses the change: negative feedback.</small>`; };
    $('[data-k=meal]', el).addEventListener("click", () => { G += 70; note = $('[data-v=t1]', el).checked ? "No insulin: glucose stays high (hyperglycaemia)." : "Glucose rises → insulin brings it back down."; });
    $('[data-k=run]', el).addEventListener("click", () => { G -= 35; note = "Glucose falls → glucagon brings it back up."; });
    raf = simRAF(el, tick);
  },
  biocycle(el) {
    const FSH = d => 10 + 8 * Math.exp(-((d - 3) ** 2) / 18) + 10 * Math.exp(-((d - 14) ** 2) / 2), LH = d => 8 + 50 * Math.exp(-((d - 14) ** 2) / 1.5), E = d => 10 + 35 * Math.exp(-((d - 12.5) ** 2) / 6) + 15 * Math.exp(-((d - 21) ** 2) / 12), Pg = d => 4 + 40 * Math.exp(-((d - 21) ** 2) / 14);
    el.innerHTML = `<span class="ex-t">The 28-day menstrual cycle</span><label>Day <input type="range" min="1" max="28" value="1" data-v="d" aria-label="Day of cycle"></label><div class="btns"><button type="button" class="play">▶ Run the month</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let raf = 0;
    const draw = () => { const d = +$('[data-v=d]', el).value, X = t => 14 + (t - 1) * 7.5, line = (fn, c) => `<polyline points="${Array.from({ length: 28 }, (_, i) => `${X(i + 1)},${(100 - fn(i + 1)).toFixed(1)}`).join(" ")}" style="fill:none;stroke:${c};stroke-width:2"/>`;
      const lin = d <= 5 ? 6 : d <= 14 ? 6 + (d - 5) * 1.5 : 20; let s = `<path class="axis" d="M12 100H220"/>${line(FSH, "#8b5cf6")}${line(LH, "#ef4444")}${line(E, "#f59e0b")}${line(Pg, "#059669")}<path class="probe" d="M${X(d)} 30V130"/>`;
      s += `<rect x="14" y="${130 - (d <= 5 ? 6 : 0)}" width="${X(28) - 14}" height="6" style="fill:#f9a8d4"/><rect x="14" y="${124 - lin}" width="${X(28) - 14}" height="${lin}" style="fill:#f9a8d4;fill-opacity:.5"/><text class="tick" x="16" y="142">uterus lining</text>`;
      s += `<text class="tick" x="150" y="14" style="fill:#8b5cf6">FSH</text><text class="tick" x="178" y="14" style="fill:#ef4444">LH</text><text class="tick" x="150" y="26" style="fill:#f59e0b">oestrogen</text><text class="tick" x="196" y="14" style="fill:#059669">prog.</text>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 146" role="img" aria-label="Hormone levels and uterine lining on day ${d}">${s}</svg>`;
      const ph = d <= 5 ? "<b>Menstruation:</b> progesterone is low, so the lining breaks down." : d < 13 ? "<b>Follicular phase:</b> FSH grows a follicle; it releases oestrogen, which rebuilds the lining." : d <= 15 ? "<b>Ovulation (about day 14):</b> an LH surge releases the egg." : "<b>Luteal phase:</b> the corpus luteum makes progesterone, keeping the lining thick. No pregnancy → it breaks down and progesterone falls.";
      $(".out", el).innerHTML = `Day <b>${d}</b><br>${ph}`; };
    $('[data-v=d]', el).addEventListener("input", () => { simCancel(el, raf); draw(); });
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { const d = Math.min(28, 1 + Math.floor((n - s0) / 300)); $('[data-v=d]', el).value = d; draw(); if (d < 28) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
  bioimmune(el) {
    el.innerHTML = `<span class="ex-t">Primary and secondary immune response</span><div class="btns"><button type="button" class="play">▶ First exposure, then second exposure</button><button type="button" data-k="v" aria-pressed="false">Vaccinated first</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let t = 0, raf = 0, vac = false;
    const A = d => { const p = vac ? 15 * Math.max(0, d) ** 2 * Math.exp(-Math.max(0, d) / 3) / 2.5 : 15 * Math.max(0, d - 4) ** 2 * Math.exp(-Math.max(0, d - 4) / 3) / 2.5; const s = d > 30 ? 90 * (1 - Math.exp(-(d - 31) / 1.5)) * Math.exp(-Math.max(0, d - 38) / 12) : 0; return Math.min(100, p + (d > 30 ? s : 0)); };
    const draw = () => { const pts = []; for (let d = 0; d <= t; d += 0.5) pts.push(`${(12 + d * 3.6).toFixed(1)},${(120 - A(d)).toFixed(1)}`);
      let s = `<path class="axis" d="M12 120H222M12 10V120"/><text class="tick" x="14" y="12">antibody level</text><text class="tick" x="220" y="134" text-anchor="end">days</text><path class="probe" d="M12 112v12"/><text class="tick" x="14" y="134">${vac ? "vaccine" : "1st"}</text><path class="probe" d="M${12 + 30 * 3.6} 112v12"/><text class="tick" x="${12 + 30 * 3.6}" y="134" text-anchor="middle">${vac ? "real virus" : "2nd"}</text>`;
      if (pts.length > 1) s += `<polyline class="curve" points="${pts.join(" ")}"/>`;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="Antibody levels after first and second exposure">${s}</svg>`;
      $(".out", el).innerHTML = `Day <b>${Math.round(t)}</b><br>${t < 30 ? `<b>Primary response:</b> slow (lag of about ${vac ? "a week" : "1–2 weeks"}) and small. B cells are selected, plasma cells make antibodies, and <b>memory cells</b> are left behind.${vac ? " The vaccine antigen is harmless, so you do not get ill." : " You may be ill during the lag."}` : `<b>Secondary response:</b> memory cells react at once: faster, bigger and longer-lasting. The pathogen is usually destroyed before you feel ill.`}`; };
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); t = 0; const s0 = simNow(el); const step = n => { t = Math.min(58, (n - s0) / 110); draw(); if (t < 58) raf = simRAF(el, step); }; raf = simRAF(el, step); });
    $('[data-k=v]', el).addEventListener("click", e => { vac = !vac; e.currentTarget.setAttribute("aria-pressed", vac); draw(); }); draw();
  },

  biomitosis(el) {
    const S = [["Interphase", "The cell grows and copies its DNA (S phase). Chromosomes are long and thin."], ["Prophase", "Chromosomes condense into X shapes (two sister chromatids). The nuclear envelope breaks down; spindle forms."], ["Metaphase", "Chromosomes line up across the middle (metaphase plate), attached to spindle fibres at the centromere."], ["Anaphase", "Sister chromatids separate and are pulled to opposite poles."], ["Telophase + cytokinesis", "Nuclear envelopes re-form; the cytoplasm divides (cleavage furrow in animals, cell plate in plants)."]];
    el.innerHTML = `<span class="ex-t">Mitosis step by step (2n = 4)</span><div class="btns"><button type="button" class="play">▶ Play</button><button type="button" data-k="n">Step ▶</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let k = 0, f = 1, raf = 0;
    const C = ["#059669", "#2563eb"], X = (x, y, c, sep = 0) => `<path d="M${x - 5 - sep} ${y - 8}l10 16M${x + 5 + sep} ${y - 8}l-10 16" style="stroke:${c};stroke-width:3.5;stroke-linecap:round;fill:none"/>`;
    const draw = () => { let s = ""; const pinch = k === 4 ? 30 * f : 0;
      s += k === 4 ? `<path class="obj" d="M20 70q0-55 95-55q95 0 95 55q0 55-95 55q-95 0-95-55z" style="fill-opacity:.08"/><path class="wire" d="M115 ${15 + pinch}V${125 - pinch}" style="stroke-dasharray:4 3"/>` : `<ellipse class="obj" cx="115" cy="70" rx="95" ry="55" style="fill-opacity:.08"/>`;
      if (k === 0) s += `<circle class="solid" cx="115" cy="70" r="34"/>` + [0, 1, 2, 3].map(i => `<path d="M${95 + i * 12} 50q8 20 -4 40" style="stroke:${C[i % 2]};stroke-width:2;fill:none"/>`).join("");
      if (k === 1) s += `<circle cx="115" cy="70" r="34" style="fill:none;stroke:var(--s-soft);stroke-dasharray:4 4;opacity:${1 - f}"/>` + [[90, 55], [135, 55], [95, 88], [138, 86]].map(([x, y], i) => X(x, y, C[i % 2])).join("");
      if (k >= 2 && k <= 3) { s += `<path class="thin" d="M24 70L${115} 40M24 70L115 100M206 70L115 40M206 70L115 100"/>`; [40, 60, 80, 100].forEach((y, i) => { const sep = k === 3 ? 60 * f : 0; s += k === 2 ? X(115, y, C[i % 2]) : `<path d="M${115 - sep} ${y}l-6 -8m6 8l-6 8" style="stroke:${C[i % 2]};stroke-width:3.5;fill:none"/><path d="M${115 + sep} ${y}l6 -8m-6 8l6 8" style="stroke:${C[i % 2]};stroke-width:3.5;fill:none"/>`; }); }
      if (k === 4) [62, 168].forEach(cx => { s += `<circle class="solid" cx="${cx}" cy="70" r="28"/>`; [0, 1, 2, 3].forEach(i => { s += `<path d="M${cx - 12 + i * 8} 56l3 28" style="stroke:${C[i % 2]};stroke-width:3;fill:none"/>`; }); });
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 140" role="img" aria-label="${S[k][0]}">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${S[k][0]}</b><br>${S[k][1]}<br><small class="muted">Memory: IPMAT. Result: two identical cells, each 2n = 4.</small>`; };
    const go = j => { simCancel(el, raf); k = j; f = 0; const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 1100); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); };
    $('[data-k=n]', el).addEventListener("click", () => go((k + 1) % 5));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); const s0 = simNow(el); const step = n => { const t = (n - s0) / 1500; k = Math.min(4, Math.floor(t)); f = Math.min(1, t - k); draw(); if (t < 5) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
  biopunnett(el) {
    const G = ["TT", "Tt", "tt"], opt = s => G.map(g => `<option${g === s ? " selected" : ""}>${g}</option>`).join("");
    el.innerHTML = `<span class="ex-t">Punnett square: T = tall (dominant), t = short</span><label>Parent 1 <select data-v="a" aria-label="Parent 1 genotype">${opt("Tt")}</select></label><label>Parent 2 <select data-v="b" aria-label="Parent 2 genotype">${opt("Tt")}</select></label><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    const draw = () => { const a = $('[data-v=a]', el).value, b = $('[data-v=b]', el).value, cells = []; let s = "";
      [...b].forEach((x, i) => s += `<text class="lab big" x="${96 + i * 60}" y="22" text-anchor="middle">${x}</text>`); [...a].forEach((y, j) => s += `<text class="lab big" x="40" y="${62 + j * 50}" text-anchor="middle">${y}</text>`);
      [...a].forEach((y, j) => [...b].forEach((x, i) => { const g = [y, x].sort().join(""), dom = g.includes("T"); cells.push(g); s += `<rect class="${dom ? "obj" : "solid"}" x="${66 + i * 60}" y="${32 + j * 50}" width="60" height="50"/><text class="lab big" x="${96 + i * 60}" y="${62 + j * 50}" text-anchor="middle">${g}</text>`; }));
      const c = g => cells.filter(x => x === g).length, tall = cells.filter(x => x.includes("T")).length;
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 200 136" role="img" aria-label="Punnett square for ${a} by ${b}">${s}</svg>`;
      $(".out", el).innerHTML = `Genotypes: <b>TT ${c("TT")} : Tt ${c("Tt")} : tt ${c("tt")}</b> (out of 4)<br>Phenotypes: <b>${tall} tall : ${4 - tall} short</b><br>Chance of a short plant: <b>${4 - tall}/4</b><br><small class="muted">Each parent gives one allele per gamete (law of segregation). ${a === "tt" || b === "tt" ? "Crossing with tt is a test cross: it reveals the other parent's genotype." : ""}</small>`; };
    $$("select", el).forEach(x => x.addEventListener("change", draw)); draw();
  },
  biocross(el) {
    const M = { blood: { name: "ABO blood groups (codominance)", p: ["IᴬIᴬ", "Iᴬi", "IᴮIᴮ", "Iᴮi", "IᴬIᴮ", "ii"], split: g => g === "ii" ? ["i", "i"] : g.match(/I[ᴬᴮ]|i/g), ph: g => g.includes("ᴬ") && g.includes("ᴮ") ? "AB" : g.includes("ᴬ") ? "A" : g.includes("ᴮ") ? "B" : "O", def: ["Iᴬi", "Iᴮi"] },
      x: { name: "Haemophilia (X-linked recessive)", p: ["XᴴXᴴ", "XᴴXʰ", "XʰXʰ", "XᴴY", "XʰY"], split: g => g.match(/X[ᴴʰ]|Y/g), ph: g => { const m = g.includes("Y"), h = (g.match(/Xʰ/g) || []).length; return m ? (h ? "affected son" : "healthy son") : h === 2 ? "affected daughter" : h ? "carrier daughter" : "healthy daughter"; }, def: ["XᴴXʰ", "XᴴY"] } };
    el.innerHTML = `<span class="ex-t">Crosses beyond Mendel</span><div class="btns"><button type="button" data-m="blood" aria-pressed="true">Blood groups</button><button type="button" data-m="x" aria-pressed="false">Sex-linked</button></div><label>Mother <select data-v="a" aria-label="Mother genotype"></select></label><label>Father <select data-v="b" aria-label="Father genotype"></select></label><p class="out"></p>`;
    let cur = "blood";
    const fill = () => { const m = M[cur], fem = cur === "x" ? m.p.filter(g => !g.includes("Y")) : m.p, mal = cur === "x" ? m.p.filter(g => g.includes("Y")) : m.p;
      $('[data-v=a]', el).innerHTML = fem.map(g => `<option${g === m.def[0] ? " selected" : ""}>${g}</option>`).join(""); $('[data-v=b]', el).innerHTML = mal.map(g => `<option${g === m.def[1] ? " selected" : ""}>${g}</option>`).join(""); draw(); };
    const draw = () => { const m = M[cur], A = m.split($('[data-v=a]', el).value), B = m.split($('[data-v=b]', el).value), out = {};
      A.forEach(x => B.forEach(y => { const g = cur === "x" ? (y === "Y" ? x + "Y" : [x, y].sort((p, q) => p === "Xᴴ" ? -1 : 1).join("")) : [x, y].sort((p, q) => (p === "i") - (q === "i") || p.localeCompare(q)).join(""), k = m.ph(g); out[k] = out[k] || []; out[k].push(g); }));
      $(".out", el).innerHTML = `<b>${m.name}</b><br>` + Object.entries(out).map(([k, v]) => `${k}: <b>${v.length}/4</b> <small class="muted">(${[...new Set(v)].join(", ")})</small>`).join("<br>") + `<br><small class="muted">${cur === "x" ? "Sons get their only X from their mother, so a carrier mother passes haemophilia to half her sons." : "Iᴬ and Iᴮ are codominant; i is recessive. Group O is ii."}</small>`; };
    $$("[data-m]", el).forEach(b => b.addEventListener("click", () => { cur = b.dataset.m; $$("[data-m]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); fill(); }));
    $$("select", el).forEach(x => x.addEventListener("change", draw)); fill();
  },
  biotranslate(el) {
    const T = { AUG: "Met", UUU: "Phe", UUC: "Phe", GGA: "Gly", GGC: "Gly", GAA: "Glu", GAG: "Glu", GUA: "Val", GUG: "Val", CAU: "His", CUC: "Leu", CCU: "Pro", ACU: "Thr", UGG: "Trp", AAA: "Lys", UAA: "STOP", UAG: "STOP", UGA: "STOP", GCU: "Ala", UCC: "Ser", CAC: "His", ACC: "Thr", CCG: "Pro", UUG: "Leu", AGG: "Arg", GAC: "Asp", UGC: "Cys", GCC: "Ala", CUU: "Leu", UCU: "Ser", AUC: "Ile", GAU: "Asp" };
    const BASE = "TACCTCCTTAAAACT", pair = { A: "U", T: "A", G: "C", C: "G" };
    el.innerHTML = `<span class="ex-t">DNA → mRNA → protein</span><div class="btns"><button type="button" data-k="o">Original gene</button><button type="button" data-k="s">Change base 5</button><button type="button" data-k="d">Delete base 8</button><button type="button" class="play">▶ Translate</button></div><div class="ex-row"><div class="pic"></div><p class="out"></p></div>`;
    let dna = BASE, f = 1, raf = 0, label = "Original gene";
    const draw = () => { const m = [...dna].map(b => pair[b]).join(""), cod = m.match(/.{1,3}/g) || [], aa = []; for (const c of cod) { if (c.length < 3) break; const a = T[c] || "?"; aa.push(a); if (a === "STOP") break; }
      const shown = Math.ceil(aa.length * f); let s = `<text class="tick" x="4" y="22">DNA</text><text class="tick" x="4" y="52">mRNA</text><text class="tick" x="4" y="92">protein</text>`;
      [...dna].forEach((b, i) => { s += `<text class="lab" x="${44 + i * 12}" y="22" text-anchor="middle">${b}</text><text class="lab" x="${44 + i * 12}" y="52" text-anchor="middle" style="fill:var(--subj)">${pair[b]}</text>`; });
      cod.forEach((c, i) => { if (c.length === 3) s += `<rect class="thin" x="${38 + i * 36}" y="38" width="35" height="20" rx="4"/>`; });
      aa.slice(0, shown).forEach((a, i) => { s += `<circle class="${a === "STOP" ? "solid" : "obj"}" cx="${56 + i * 36}" cy="88" r="15"/><text class="tick" x="${56 + i * 36}" y="92" text-anchor="middle">${a}</text>`; if (i) s += `<path class="wire" d="M${56 + i * 36 - 21} 88h6"/>`; });
      $(".pic", el).innerHTML = `<svg class="fig" viewBox="0 0 230 112" role="img" aria-label="Transcription and translation of a short gene">${s}</svg>`;
      $(".out", el).innerHTML = `<b>${label}</b><br>mRNA codons: ${cod.filter(c => c.length === 3).join(" ")}<br>Protein: <b>${aa.join(" – ")}</b><br><small class="muted">Transcription (nucleus): DNA template → mRNA, with U instead of T. Translation (ribosome): each codon is read by a tRNA anticodon and adds one amino acid, from AUG (start) to a stop codon.</small>`; };
    const set = (d, l) => { simCancel(el, raf); dna = d; label = l; f = 1; draw(); };
    $('[data-k=o]', el).addEventListener("click", () => set(BASE, "Original gene"));
    $('[data-k=s]', el).addEventListener("click", () => set(BASE.slice(0, 4) + "A" + BASE.slice(5), "Substitution: one codon changes (GAG → GUG), so one amino acid changes: Glu → Val, as in sickle-cell haemoglobin."));
    $('[data-k=d]', el).addEventListener("click", () => set(BASE.slice(0, 7) + BASE.slice(8), "Deletion: every codon after it shifts (frameshift), so the rest of the protein changes."));
    $(".play", el).addEventListener("click", () => { simCancel(el, raf); f = 0; const s0 = simNow(el); const step = n => { f = Math.min(1, (n - s0) / 2500); draw(); if (f < 1) raf = simRAF(el, step); }; raf = simRAF(el, step); }); draw();
  },
};
$$(".explore[data-explore]", unitEl).forEach(el => { const f = EX[el.dataset.explore]; if (f) { f(el); if (/simRAF/.test(f.toString())) simBar(el); } });
})();
