/* Shared behaviour: practice sets with instant feedback, progress on index pages, data charts. */
{
"use strict";
const KEY = "mrp-saudi-en-practice-v1";
const store = {
  all(){ try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch(e){ return {}; } },
  save(o){ try { localStorage.setItem(KEY, JSON.stringify(o)); } catch(e){} }
};
const L = "ABCD";
const DAYS = "mrp-saudi-days-v1";
const today = () => { const d = new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const days = () => { try { return JSON.parse(localStorage.getItem(DAYS) || "[]"); } catch(e){ return []; } };
function markDay(){ try { const a = days(), t = today(); if (!a.includes(t)) { a.push(t); localStorage.setItem(DAYS, JSON.stringify(a.slice(-400))); } } catch(e){} showStreak(); }
function streak(){
  const set = new Set(days()); let n = 0; const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate()-1);   // the streak still counts until today ends
  for (;;) { const k = d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); if (!set.has(k)) break; n++; d.setDate(d.getDate()-1); }
  return n;
}
function showStreak(){
  const n = streak(), el = document.getElementById("streak");
  if (el) { el.hidden = n < 1; el.querySelector("span").textContent = n; el.title = n + (n === 1 ? " day" : " days") + " in a row of practice"; }
  document.querySelectorAll('[data-stat="streak"]').forEach(b => b.textContent = n);
}
function confetti(){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden","true");
  const cs = getComputedStyle(document.documentElement), col = ["--course-accent","--spark","--c3","--c5","--hl"].map(v => cs.getPropertyValue(v).trim() || "#0B6E4F");
  for (let i = 0; i < 90; i++) { const c = document.createElement("i"); c.style.left = Math.random()*100 + "%"; c.style.background = col[i % col.length];
    c.style.animationDelay = (Math.random()*0.5) + "s"; c.style.animationDuration = (1.3 + Math.random()*1.1) + "s"; c.style.transform = "rotate(" + (Math.random()*360) + "deg)"; box.appendChild(c); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
}

/* ---------- practice ---------- */
const dataEl = document.getElementById("quiz-data");
if (dataEl) {
  const Q = JSON.parse(dataEl.textContent);
  const list = document.getElementById("qlist");
  const all = store.all();
  let mine = all[Q.id] || {};
  const CMP = ["Column A is greater","Column B is greater","The two quantities are equal","The relationship cannot be determined"];

  const stemHtml = it => {
    if (it.kind === "cmp") return `${it.given ? `<p class="stem">${it.given}</p>` : ""}
      <div class="cmp"><div><span class="lab">Column A</span><span class="val">${it.colA}</span></div><div><span class="lab">Column B</span><span class="val">${it.colB}</span></div></div>`;
    if (it.kind === "ana") return `<p class="ana">${it.stem}</p>`;
    return `<p class="stem">${it.stem}</p>`;
  };
  const optsOf = it => it.kind === "cmp" ? CMP : it.opts;
  const longOpts = it => optsOf(it).some(o => o.replace(/<[^>]+>/g,"").length > 34);

  list.innerHTML = Q.items.map((it,k) => `
    <article class="q" id="q${it.n}" data-k="${k}">
      <span class="qn">Question ${it.n}${it.tag ? ` · ${it.tag}` : ""}</span>
      ${stemHtml(it)}
      <div class="opts ${longOpts(it) ? "one" : ""}" role="group" aria-label="Options for question ${it.n}">
        ${optsOf(it).map((o,i) => `<button class="opt" data-i="${i}"><span class="let">${L[i]}</span><span>${o}</span></button>`).join("")}
      </div>
      <div class="sol" hidden></div>
    </article>`).join("");

  const show = (card, it, pick) => {
    const right = it.ans, ok = pick === right;
    card.querySelectorAll(".opt").forEach(b => {
      const i = +b.dataset.i; b.disabled = true;
      b.classList.toggle("right", i === right);
      b.classList.toggle("wrong", i === pick && !ok);
      b.classList.toggle("dim", i !== right && i !== pick);
    });
    const sol = card.querySelector(".sol");
    sol.hidden = false;
    sol.innerHTML = `<p class="verdict ${ok ? "g" : "b"}">${ok ? "Correct." : `Not quite. The answer is ${L[right]}.`}</p>` +
      it.sol.map(([lab, txt]) => `<p>${lab ? `<b>${lab}.</b> ` : ""}${txt}</p>`).join("");
  };
  const tally = () => {
    const done = Object.keys(mine).length, good = Q.items.filter(it => mine[it.n] === it.ans).length, n = Q.items.length;
    document.getElementById("tally").textContent = `${good} correct · ${done} of ${n} answered`;
    document.getElementById("mg").style.width = (100*good/n) + "%";
    document.getElementById("mb").style.width = (100*(done-good)/n) + "%";
    const res = document.getElementById("result");
    if (res) {
      res.classList.toggle("show", done === n);
      if (done === n) {
        const pct = Math.round(100*good/n);
        let h = res.querySelector(".hand");
        if (!h) { h = document.createElement("p"); h.className = "hand"; res.insertBefore(h, res.firstChild); }
        h.textContent = pct >= 80 ? "Nailed it! 🎉" : pct >= 60 ? "Nearly there, keep going" : "Good try. Round two?";
        res.querySelector("[data-score]").textContent = `${good} out of ${n} (${pct}%)`;
        res.querySelector("[data-advice]").textContent = pct >= 80
          ? "Strong. Move on to the next skill, or try this set again in a few days to keep it fresh."
          : pct >= 60 ? "Good start. Read the solutions to the ones you missed, then reset and try again tomorrow."
          : "Go back to the lesson above, especially the traps, then reset and try the set again.";
      }
    }
  };
  Q.items.forEach(it => {
    const card = document.getElementById("q"+it.n);
    if (mine[it.n] !== undefined) show(card, it, mine[it.n]);
    card.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
      const pick = +b.dataset.i;
      mine[it.n] = pick;
      const a = store.all(); a[Q.id] = mine; store.save(a);
      show(card, it, pick); tally(); markDay();
      if (Object.keys(mine).length === Q.items.length && Q.items.filter(x => mine[x.n] === x.ans).length >= 0.8*Q.items.length) confetti();
    }));
  });
  document.getElementById("reset").addEventListener("click", () => {
    mine = {}; const a = store.all(); delete a[Q.id]; store.save(a);
    Q.items.forEach(it => {
      const card = document.getElementById("q"+it.n);
      card.querySelectorAll(".opt").forEach(b => { b.disabled = false; b.className = "opt"; });
      card.querySelector(".sol").hidden = true;
    });
    tally(); list.scrollIntoView({block:"start"});
  });
  tally();
}

/* ---------- progress on index pages ---------- */
document.querySelectorAll("[data-progress]").forEach(el => {
  const ids = el.dataset.progress.split(","), n = +el.dataset.total || 15, a = store.all();
  let done = 0, good = 0;
  ids.forEach(id => { const r = a[id]; if (r) done += Object.keys(r).length; });
  const goodMap = window.__ANS || {};
  ids.forEach(id => { const r = a[id], key = goodMap[id]; if (r && key) Object.entries(r).forEach(([q,p]) => { if (key[q-1] === p) good++; }); });
  if (el.hasAttribute("data-pct")) { el.textContent = Math.min(100, Math.round(100*done/n)) + "%"; return; }
  if (!done) return;
  if (el.hasAttribute("data-ring")) { el.style.setProperty("--p", Math.min(100, 100*done/n)); el.classList.toggle("full", done >= n); return; }
  if (el.tagName === "I") { el.style.width = Math.min(100, 100*done/n) + "%"; return; }
  el.textContent = done >= n ? `${good}/${n} correct` : `${done}/${n} answered`;
  el.classList.toggle("done", done >= n);
});

/* ---------- week dots and study plan (Pop and Planner themes) ---------- */
document.querySelectorAll("[data-week]").forEach(box => {
  const set = new Set(days()), d = new Date(), out = [];
  d.setDate(d.getDate() - 6);
  for (let i = 0; i < 7; i++) {
    const k = d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    const lab = d.toLocaleDateString("en", { weekday: "short" }).slice(0, 2);
    out.push(`<span class="wk${set.has(k) ? " on" : ""}${i === 6 ? " today" : ""}" title="${k}${set.has(k) ? ": practised" : ""}"><i></i>${lab}</span>`);
    d.setDate(d.getDate() + 1);
  }
  box.innerHTML = out.join("");
});
document.querySelectorAll("[data-plan]").forEach(list => {
  let data = []; try { data = JSON.parse(document.getElementById("plan-data").textContent); } catch(e) {}
  const a = store.all(), todo = data.filter(x => !a[x.id] || Object.keys(a[x.id]).length < x.n).slice(0, 3);
  list.innerHTML = todo.length ? todo.map((x, i) => { const done = a[x.id] ? Object.keys(a[x.id]).length : 0;
    return `<li><a href="${x.h}"><span class="pl-code">${x.code}</span><span class="pl-plan-t"><b>${x.t}</b><small>${done ? done + " of " + x.n + " answered" : x.n + " questions · about 15 minutes"}</small></span><span class="pl-go">${done ? "Continue" : "Start"}</span></a></li>`; }).join("")
    : '<li class="pl-plan-done">Every practice set is answered. Sit a full mock next.</li>';
});


/* ---------- worked examples: tap an option, then see the steps ---------- */
document.querySelectorAll(".ex-card").forEach(card => {
  const ans = card.dataset.ans, sol = card.querySelector(".ex-sol"), chips = card.querySelectorAll(".ex-chip");
  const reveal = () => { chips.forEach(c => { c.disabled = true; if (c.dataset.l === ans) c.classList.add("right"); }); };
  chips.forEach(c => c.addEventListener("click", () => {
    if (c.dataset.l !== ans) c.classList.add("wrong");
    card.classList.add(c.dataset.l === ans ? "got" : "missed");
    reveal(); if (sol) sol.open = true;
  }));
  if (sol) sol.addEventListener("toggle", () => { if (sol.open && ans) reveal(); });
});

/* ---------- embedded tools grow to their content ---------- */
document.querySelectorAll(".explainer iframe").forEach(f => {
  const fit = () => { try { const d = f.contentDocument; if (d && d.body) f.style.height = (d.documentElement.scrollHeight + 4) + "px"; } catch(e) {} };
  f.addEventListener("load", () => { fit(); try { new ResizeObserver(fit).observe(f.contentDocument.body); } catch(e) {} });
});

/* ---------- charts for data sets ---------- */
const NS = "http://www.w3.org/2000/svg";
const num = s => parseFloat(String(s).replace(/,/g,""));
document.querySelectorAll("figure.dataset[data-chart]").forEach(fig => {
  const kind = fig.dataset.chart, t = fig.querySelector("table");
  if (!t) return;
  const rows = [...t.rows].map(r => [...r.cells].map(c => c.textContent.trim()));
  const box = document.createElement("div"); box.className = "chart";
  let svg = "";
  const col = i => `var(--c${i%5+1})`;
  if (kind === "pie") {
    const labels = rows[0].slice(1), raw = rows[1].slice(1), v = raw.map(num), tot = v.reduce((a,b)=>a+b,0);
    let a = -Math.PI/2, out = "";
    v.forEach((x,i) => { const b = a + 2*Math.PI*x/tot, r = 92,
      x1 = 110+r*Math.cos(a), y1 = 110+r*Math.sin(a), x2 = 110+r*Math.cos(b), y2 = 110+r*Math.sin(b),
      m = (a+b)/2, lx = 110+58*Math.cos(m), ly = 110+58*Math.sin(m);
      out += `<path d="M110 110 L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${x/tot>.5?1:0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" style="fill:${col(i)};stroke:var(--card);stroke-width:2px"/>`;
      out += `<text x="${lx.toFixed(1)}" y="${(ly+5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--card)">${raw[i]}</text>`;
      a = b; });
    svg = `<svg viewBox="0 0 220 220" style="max-width:260px" role="img" aria-label="Pie chart">${out}</svg>
      <div class="legend">${labels.map((l,i) => `<span><span class="sw" style="background:${col(i)}"></span>${l}</span>`).join("")}</div>`;
  } else {
    // series: bar/line = one data row; dbar = columns 1.. are series, rows are categories
    let cats, series, names;
    if (kind === "dbar") { cats = rows.slice(1).map(r => r[0]); names = rows[0].slice(1); series = names.map((_,j) => rows.slice(1).map(r => num(r[j+1]))); }
    else { cats = rows[0].slice(1); names = [rows[1][0]]; series = [rows[1].slice(1).map(num)]; }
    const W = 560, H = 300, L0 = 44, B = 40, T = 16, R = 10, max = Math.max(...series.flat()), step = max > 40 ? 10 : 5, top = Math.ceil(max/step)*step + step;
    const y = v => T + (H-T-B)*(1 - v/top), cw = (W-L0-R)/cats.length;
    let g = "";
    for (let v = 0; v <= top; v += step) g += `<line x1="${L0}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)"/><text x="${L0-6}" y="${y(v)+5}" text-anchor="end" font-size="13">${v}</text>`;
    cats.forEach((c,i) => g += `<text x="${L0+cw*i+cw/2}" y="${H-B+22}" text-anchor="middle" font-size="13">${c.length>9 ? c.slice(0,3) : c}</text>`);
    if (kind === "line") {
      const pts = series[0].map((v,i) => `${L0+cw*i+cw/2},${y(v)}`);
      g += `<polyline points="${pts.join(" ")}" style="fill:none;stroke:var(--c1);stroke-width:3px"/>`;
      series[0].forEach((v,i) => g += `<circle cx="${L0+cw*i+cw/2}" cy="${y(v)}" r="5" style="fill:var(--c2)"/><text x="${L0+cw*i+cw/2}" y="${y(v)-10}" text-anchor="middle" font-size="13" font-weight="700">${v}</text>`);
    } else {
      const k = series.length, bw = Math.min(46, (cw-14)/k);
      series.forEach((s,j) => s.forEach((v,i) => { const x = L0+cw*i+(cw-bw*k)/2+bw*j;
        g += `<rect x="${x}" y="${y(v)}" width="${bw-3}" height="${y(0)-y(v)}" rx="3" style="fill:${col(j)}"/><text x="${x+(bw-3)/2}" y="${y(v)-6}" text-anchor="middle" font-size="12" font-weight="700">${v}</text>`; }));
    }
    svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kind === "line" ? "Line graph" : "Bar chart"}">${g}</svg>` +
      (series.length > 1 ? `<div class="legend">${names.map((n,j) => `<span><span class="sw" style="background:${col(j)}"></span>${n}</span>`).join("")}</div>` : "");
  }
  box.innerHTML = svg;
  const det = document.createElement("details"); det.className = "reveal";
  det.innerHTML = "<summary>Show the numbers as a table</summary>";
  const tw = t.closest(".tablewrap") || t;
  tw.parentNode.insertBefore(box, tw);
  tw.parentNode.insertBefore(det, tw); det.appendChild(tw);
});

/* ---------- header: theme, colour, language, streak ---------- */
{
const root = document.documentElement, A = window.MRP_ACCENTS || {};
const PROPS = ["--course-accent","--course-accent-text","--course-tint","--course-on-accent"];
const MK = window.MRP_MODE_KEY || "mrp-saudi-mode", AK = window.MRP_ACCENT_KEY || "mrp-saudi-accent";
const get = k => { try { return localStorage.getItem(k); } catch(e){ return null; } };
const set = (k,v) => { try { localStorage.setItem(k, v); } catch(e){} };
const isDark = () => { const m = get(MK) || window.MRP_DEFAULT_MODE; return m === "dark" || (m !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); };
function apply(){
  const m = get(MK) || window.MRP_DEFAULT_MODE || "auto", a = A[get(AK)] ? get(AK) : window.MRP_DEFAULT, c = A[a];
  if (m === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", m);
  PROPS.forEach(p => root.style.removeProperty(p));
  if (c && a !== window.MRP_DEFAULT) { const d = isDark(); root.style.setProperty(PROPS[0], d ? c[2] : c[0]); root.style.setProperty(PROPS[1], d ? c[2] : c[0]);
    root.style.setProperty(PROPS[2], d ? c[3] : c[1]); root.style.setProperty(PROPS[3], d ? c[4] : "#FFFFFF"); }
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === m));
  document.querySelectorAll("[data-accent]").forEach(b => b.setAttribute("aria-pressed", b.dataset.accent === a));
}
document.querySelectorAll("[data-toggle-mode]").forEach(b => b.addEventListener("click", () => { set(MK, isDark() ? "light" : "dark"); apply(); }));
document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => { set(MK, b.dataset.mode); apply(); }));
document.querySelectorAll("[data-accent]").forEach(b => b.addEventListener("click", () => { set(AK, b.dataset.accent); apply(); }));
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
apply();
const pops = [...document.querySelectorAll(".pop")];
const closeAll = except => pops.forEach(p => { if (p === except) return; const b = p.querySelector("button"), m = p.querySelector(".pop-menu"); if (m) { m.hidden = true; b.setAttribute("aria-expanded","false"); } });
pops.forEach(p => { const b = p.querySelector("button"), m = p.querySelector(".pop-menu");
  b.addEventListener("click", e => { e.stopPropagation(); const open = m.hidden; closeAll(p); m.hidden = !open; b.setAttribute("aria-expanded", String(open)); }); 
  m.addEventListener("click", e => e.stopPropagation()); });
document.addEventListener("click", () => closeAll());
document.addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });
showStreak();
/* totals for the progress card */
const statEls = document.querySelectorAll("[data-stat]");
if (statEls.length) {
  const a = store.all(), key = window.__ANS || {}; let done = 0, good = 0;
  Object.entries(a).forEach(([id, r]) => { done += Object.keys(r).length; const k = key[id]; if (k) Object.entries(r).forEach(([q,p]) => { if (k[q-1] === p) good++; }); });
  document.querySelectorAll('[data-stat="answered"]').forEach(b => b.textContent = done.toLocaleString("en"));
  document.querySelectorAll('[data-stat="pct"]').forEach(b => b.textContent = done ? Math.round(100*good/done) + "%" : "–");
}
}
}

/* ---------- remember the last GAT lesson and SAAT unit opened, for "Continue" on the home page ---------- */
(function(){
  const m = location.pathname.match(/\/en\/((gat|saat)\/[\w-]+\/[\w-]+\.html)$/);
  if (!m || /\/index\.html$/.test(m[1]) || /^gat\/(mock-tests|tools)\//.test(m[1])) return;
  try { const k = "mrp-saudi-last-v1", o = JSON.parse(localStorage.getItem(k) || "{}"); o[m[2]] = { p: m[1], ts: Date.now() }; localStorage.setItem(k, JSON.stringify(o)); } catch(e){}
})();
