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
};
$$(".explore[data-explore]", unitEl).forEach(el => { const f = EX[el.dataset.explore]; if (f) f(el); });
})();
