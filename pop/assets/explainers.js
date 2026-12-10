/* Interactive explainers. Each one teaches the single idea of its lesson; nothing moves until the student acts. */
{
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const F = c => `style="fill:var(--${c})"`;
const S = (c, w = 2) => `style="stroke:var(--${c});stroke-width:${w}px;fill:none"`;
const fmt = n => (Math.round(n * 100) / 100).toLocaleString("en-US");

function shell(el, title, hint, inner) {
  el.innerHTML = `<div class="card"><div class="ex-head"><span class="eyebrow">Try it · ${title}</span><p class="muted small">${hint}</p></div><div class="ex-body">${inner}</div></div>`;
  return el;
}
function segButtons(items, cur) {
  return `<div class="seg" role="group">${items.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}">${t}</button>`).join("")}</div>`;
}
function bindSeg(el, fn) {
  el.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => {
    b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    fn(+b.dataset.i);
  }));
}

const X = {};

/* ---- Sentence completion: signal words ---- */
X.signal = el => {
  const sig = [["so", 1], ["and", 1], ["as a result,", 1], ["although", 0], ["but", 0], ["yet", 0]];
  shell(el, "Signal-word spotter", "Pick a signal word. See whether it keeps the sentence going the same way or turns it around, and which word the blank then needs.",
    `${segButtons(sig.map(s => s[0]), 0)}
    <svg viewBox="0 0 560 130" aria-hidden="true"><g id="sg"></g></svg>
    <p class="readout" id="ss" style="font-family:var(--body);font-weight:600;font-size:20px"></p><p class="muted" id="sn"></p>`);
  const draw = i => {
    const [w, same] = sig[i];
    const word = `<b style="background:var(--warnbg);padding:0 6px;border-radius:6px">${same ? "passed" : "failed"}</b>`;
    $("#ss", el).innerHTML = w === "although" ? `Although Fahad studied every night, he ${word} the exam.` : `Fahad studied every night, ${w} he ${word} the exam.`;
    $("#sn", el).textContent = same ? `"${w.replace(",", "")}" is a continuation signal: the second half agrees with the first, so the blank is the expected, positive word.`
      : `"${w}" is a contrast signal: the second half turns against the first, so the blank flips to the unexpected word.`;
    $("#sg", el).innerHTML = `<rect x="10" y="40" width="200" height="40" rx="10" ${F("soft")}/><text x="110" y="66" text-anchor="middle" font-size="16" ${F("ink")}>studied every night</text>` + (same
      ? `<path d="M220 60 H330" ${S("good", 5)}/><path d="M318 46 L336 60 L318 74" ${S("good", 5)}/>
         <text x="275" y="34" text-anchor="middle" font-size="15" font-weight="700" ${F("good")}>${w.replace(",", "")}</text>
         <rect x="345" y="40" width="205" height="40" rx="10" ${F("goodbg")}/><text x="447" y="66" text-anchor="middle" font-size="15" ${F("ink")}>same way: expected result</text>`
      : `<path d="M220 60 H300 Q330 60 330 88 Q330 112 300 112 H262" ${S("sand", 5)}/><path d="M276 100 L258 112 L276 124" ${S("sand", 5)}/>
         <text x="275" y="34" text-anchor="middle" font-size="15" font-weight="700" ${F("sand")}>${w}</text>
         <rect x="345" y="40" width="205" height="40" rx="10" ${F("badbg")}/><text x="447" y="66" text-anchor="middle" font-size="15" ${F("ink")}>turn: unexpected result</text>`);
  };
  bindSeg(el, draw); draw(0);
};

/* ---- Contextual error: flip the word ---- */
X.flip = el => {
  const SS = [
    ["Because the street was ", ["bright", "dark", 1], ", Ali ", ["switched on", "switched off", 0], " his torch and walked ", ["carefully", "carelessly", 0], " so that he would not fall."],
    ["The medicine was so ", ["effective", "useless", 0], " that the patient ", ["recovered", "got worse", 0], " ", ["slowly", "quickly", 1], " and ", ["left", "stayed in", 0], " the hospital within two days."],
    ["To make the water boil ", ["faster", "slower", 0], ", the cook ", ["lowered", "raised", 1], " the heat, which ", ["saved", "wasted", 0], " time."],
  ];
  let k = 0, flipped = null;
  shell(el, "Flip the word", "Tap a highlighted word to swap it for its opposite. The sentence turns green only when you flip the word that was spoiling its meaning.",
    `${segButtons(["Sentence 1", "Sentence 2", "Sentence 3"], 0)}<p id="fs" style="font-weight:600;font-size:20px;line-height:1.8"></p><p id="fn" class="muted"></p>`);
  const draw = () => {
    const s = SS[k];
    $("#fs", el).innerHTML = s.map((p, i) => typeof p === "string" ? p :
      `<button type="button" data-i="${i}" style="font:inherit;cursor:pointer;color:var(--ink);padding:1px 8px;border-radius:6px;border:1.5px solid transparent;background:${flipped === i ? (p[2] ? "var(--goodbg)" : "var(--badbg)") : "var(--warnbg)"}">${flipped === i ? p[1] : p[0]}</button>`).join("");
    const ok = flipped !== null && s[flipped][2];
    $("#fs", el).style.color = ok ? "var(--good)" : "";
    $("#fn", el).textContent = flipped === null ? "Read the whole sentence for its direction first. Which word fights the rest?"
      : ok ? "Now the sentence makes sense. That word was the contextual error." : "That made it worse, so this word was fine. Tap it again to flip it back.";
    el.querySelectorAll("#fs button").forEach(b => b.addEventListener("click", () => { const i = +b.dataset.i; flipped = flipped === i ? null : i; draw(); }));
  };
  bindSeg(el, i => { k = i; flipped = null; draw(); }); draw();
};

/* ---- Reading: passage map ---- */
X.map = el => {
  const P = ["Many cities are planting more trees along their streets, and the reasons go far beyond beauty. A single large tree can lower the temperature of the air around it by several degrees on a hot afternoon.",
    "Trees cool a street in two ways. First, their leaves block sunlight before it reaches the pavement. Second, the leaves release water into the air, and this process takes heat away from the surroundings, much as sweat cools the skin.",
    "The benefits do not end with cooler air. Shaded streets attract more people on foot, which helps local shops. Buildings beside trees need less air conditioning, so their owners pay smaller electricity bills.",
    "Planting is the easy part, however. Young trees often die within a few years because nobody waters them. A city that plants ten thousand trees and then neglects them has wasted its money. Careful planning matters more than impressive numbers."];
  const LBL = ["Cities plant trees; trees cool", "Two ways trees cool", "Other benefits: shops, bills", "Warning: trees need care"];
  const Q = [["How much can one tree cool the air?", 0], ["How do leaves take heat away?", 1], ["Who pays smaller bills?", 2], ["Why do young trees die?", 3]];
  let fold = false, hit = -1;
  shell(el, "Passage map", "Fold the passage into its map of labels, then pick a question. The map tells you which paragraph to open.",
    `<div class="row"><button class="btn" type="button" id="mf">Fold to labels</button></div>${segButtons(Q.map(q => q[0]), -1)}<div id="mp" style="display:grid;gap:8px"></div>`);
  const draw = () => {
    $("#mf", el).textContent = fold ? "Unfold the paragraphs" : "Fold to labels";
    $("#mp", el).innerHTML = P.map((p, i) => `<div style="border:1.5px solid ${hit === i ? "var(--accent)" : "var(--line)"};background:${hit === i ? "var(--goodbg)" : "var(--card)"};border-radius:10px;padding:10px 12px;transition:background .3s">
      <b>(${i + 1})${fold ? " " + LBL[i] : ""}</b> ${fold && hit !== i ? "" : p}</div>`).join("");
  };
  $("#mf", el).addEventListener("click", () => { fold = !fold; draw(); });
  bindSeg(el, i => { hit = Q[i][1]; draw(); }); draw();
};

/* ---- Arithmetic: percent bar ---- */
X.percent = el => {
  shell(el, "Percent bar", "Raise a price of 100 riyals by a percent, then lower it by the same percent. Does it come back to where it started?",
    `<label class="small" for="pp">Percent change: <b id="pv">20</b>%</label><input id="pp" type="range" min="5" max="60" step="5" value="20">
     <svg viewBox="0 0 560 220" aria-hidden="true" id="ps"></svg><p class="readout" id="pr"></p><p class="muted" id="pn"></p>`);
  const draw = () => {
    const p = +$("#pp", el).value, b = 100 * (1 + p / 100), c = b * (1 - p / 100), sc = 160 / 160;
    $("#pv", el).textContent = p;
    const bar = (x, v, lab, col) => `<rect x="${x}" y="${195 - v * sc}" width="110" height="${v * sc}" rx="6" ${F(col)}/>
      <text x="${x + 55}" y="${187 - v * sc}" text-anchor="middle" font-size="16" font-weight="700" ${F("ink")}>${fmt(v)}</text>
      <text x="${x + 55}" y="214" text-anchor="middle" font-size="14" ${F("muted")}>${lab}</text>`;
    $("#ps", el).innerHTML = `<line x1="20" x2="540" y1="${195 - 100 * sc}" y2="${195 - 100 * sc}" ${S("sand", 2)} stroke-dasharray="6 5"/>
      ${bar(40, 100, "start", "c4")}${bar(225, b, `+${p}%`, "c3")}${bar(410, c, `then −${p}%`, "c1")}`;
    $("#pr", el).textContent = `100 → ${fmt(b)} → ${fmt(c)}`;
    $("#pn", el).textContent = `The second ${p}% is taken from ${fmt(b)}, a bigger number, so it removes more than the first ${p}% added. You end ${fmt(100 - c)}% below the start, which is ${p}% of ${p}%.`;
  };
  $("#pp", el).addEventListener("input", draw); draw();
};

/* ---- Arithmetic: ratio blocks ---- */
X.ratio = el => {
  let a = 2, b = 3;
  shell(el, "Ratio blocks", "Share an amount in a ratio. Change the ratio and the total: the method never changes. Count the parts, find one part, then multiply.",
    `<div class="row"><span>Ratio</span><button class="btn" type="button" data-d="a-" aria-label="Fewer parts for Sara">−</button><b id="ra" class="readout">2</b><button class="btn" type="button" data-d="a+" aria-label="More parts for Sara">+</button>
     <span class="readout">:</span><button class="btn" type="button" data-d="b-" aria-label="Fewer parts for Huda">−</button><b id="rb" class="readout">3</b><button class="btn" type="button" data-d="b+" aria-label="More parts for Huda">+</button></div>
     <label class="small" for="rt">Amount to share: <b id="rtv"></b> riyals</label><input id="rt" type="range" min="60" max="600" step="30" value="300">
     <svg viewBox="0 0 560 120" aria-hidden="true" id="rs"></svg><p class="readout" id="rr"></p>`);
  const draw = () => {
    const T = +$("#rt", el).value, n = a + b, one = T / n, w = 520 / n;
    $("#ra", el).textContent = a; $("#rb", el).textContent = b; $("#rtv", el).textContent = T.toLocaleString("en-US");
    let g = "";
    for (let i = 0; i < n; i++) g += `<rect x="${20 + i * w + 2}" y="30" width="${w - 4}" height="50" rx="6" ${F(i < a ? "c1" : "c2")}/><text x="${20 + i * w + w / 2}" y="61" text-anchor="middle" font-size="${w > 60 ? 15 : 12}" font-weight="700" style="fill:var(--card)">${fmt(one)}</text>`;
    g += `<text x="20" y="22" font-size="15" font-weight="700" ${F("c1")}>Sara: ${a} parts = ${fmt(one * a)}</text><text x="540" y="22" text-anchor="end" font-size="15" font-weight="700" ${F("c2")}>Huda: ${b} parts = ${fmt(one * b)}</text>
      <text x="280" y="108" text-anchor="middle" font-size="15" ${F("muted")}>${n} parts in all · one part = ${T} ÷ ${n} = ${fmt(one)}</text>`;
    $("#rs", el).innerHTML = g;
    $("#rr", el).textContent = `${T} in the ratio ${a} : ${b} gives ${fmt(one * a)} and ${fmt(one * b)}`;
  };
  el.querySelectorAll("[data-d]").forEach(btn => btn.addEventListener("click", () => {
    const d = btn.dataset.d; if (d === "a+" && a < 6) a++; if (d === "a-" && a > 1) a--; if (d === "b+" && b < 6) b++; if (d === "b-" && b > 1) b--; draw(); }));
  $("#rt", el).addEventListener("input", draw); draw();
};

/* ---- Arithmetic: rate track ---- */
X.rate = el => {
  shell(el, "Rate track", "Two cars leave Riyadh at the same moment on the same road. Move the clock and watch distance = speed × time for each car.",
    `<label class="small" for="tt">Time since leaving: <b id="tv"></b> hours</label><input id="tt" type="range" min="0" max="3" step="0.25" value="1">
     <svg viewBox="0 0 560 150" aria-hidden="true" id="ts"></svg><p class="readout" id="tr"></p><p class="muted" id="tn"></p>`);
  const car = (x, y, c) => `<g transform="translate(${x} ${y})"><rect x="-26" y="-12" width="44" height="18" rx="5" ${F(c)}/><rect x="-14" y="-22" width="22" height="12" rx="4" ${F(c)}/><circle cx="-14" cy="8" r="5" ${F("ink")}/><circle cx="8" cy="8" r="5" ${F("ink")}/></g>`;
  const draw = () => {
    const t = +$("#tt", el).value, sx = 480 / 300, d1 = 80 * t, d2 = 100 * t;
    $("#tv", el).textContent = t;
    let g = `<line x1="40" x2="530" y1="66" y2="66" ${S("line", 2)}/><line x1="40" x2="530" y1="122" y2="122" ${S("line", 2)}/>`;
    for (let k = 0; k <= 300; k += 50) g += `<text x="${40 + k * sx}" y="145" text-anchor="middle" font-size="12" ${F("muted")}>${k} km</text>`;
    g += car(40 + d1 * sx, 54, "c2") + car(40 + d2 * sx, 110, "c1");
    g += `<text x="40" y="22" font-size="14" font-weight="700" ${F("c2")}>Car A · 80 km/h</text><text x="300" y="22" font-size="14" font-weight="700" ${F("c1")}>Car B · 100 km/h</text>`;
    $("#ts", el).innerHTML = g;
    $("#tr", el).textContent = `A: 80 × ${t} = ${fmt(d1)} km · B: 100 × ${t} = ${fmt(d2)} km`;
    $("#tn", el).textContent = `The gap grows by 100 − 80 = 20 km every hour, so after ${t} hours it is ${fmt(20 * t)} km. Use the difference of speeds when cars go the same way, and the sum when they drive towards each other.`;
  };
  $("#tt", el).addEventListener("input", draw); draw();
};

/* ---- Geometry: triangle angles (drag the top corner) ---- */
X.angles = el => {
  shell(el, "Move-it triangle", "Drag the top corner anywhere. The three angles change, but their sum never does.",
    `<svg viewBox="0 0 560 280" id="as" style="touch-action:none;cursor:grab" role="img" aria-label="Triangle with a draggable top corner"></svg><p class="readout" id="ar"></p>
     <p class="muted small">Keyboard: focus the drawing and use the arrow keys.</p>`);
  const svg = $("#as", el); svg.setAttribute("tabindex", "0");
  const A = [80, 250], B = [480, 250]; let C = [230, 70];
  const ang = (p, q, r) => { const v1 = [q[0] - p[0], q[1] - p[1]], v2 = [r[0] - p[0], r[1] - p[1]];
    return Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2))) * 180 / Math.PI; };
  const lab = (p, q, r, v, col) => { const m = [(q[0] + r[0]) / 2 - p[0], (q[1] + r[1]) / 2 - p[1]], L = Math.hypot(...m) || 1;
    return `<text x="${p[0] + m[0] / L * 46}" y="${p[1] + m[1] / L * 46 + 6}" text-anchor="middle" font-size="18" font-weight="800" ${F(col)}>${v}°</text>`; };
  const draw = () => {
    const a = Math.round(ang(A, B, C)), b = Math.round(ang(B, A, C)), c = 180 - a - b;
    svg.innerHTML = `<polygon points="${A} ${B} ${C}" style="fill:var(--soft);stroke:var(--ink);stroke-width:3px;stroke-linejoin:round"/>
      ${lab(A, B, C, a, "c1")}${lab(B, A, C, b, "c3")}${lab(C, A, B, c, "c5")}
      <circle cx="${C[0]}" cy="${C[1]}" r="14" style="fill:var(--sand);stroke:var(--card);stroke-width:3px"/>`;
    $("#ar", el).textContent = `${a}° + ${b}° + ${c}° = 180°`;
  };
  let drag = false;
  const clamp = p => [Math.min(540, Math.max(20, p[0])), Math.min(215, Math.max(15, p[1]))];
  const move = e => { if (!drag) return; const r = svg.getBoundingClientRect(), s = 560 / r.width;
    C = clamp([(e.clientX - r.left) * s, (e.clientY - r.top) * s]); draw(); };
  svg.addEventListener("pointerdown", e => { drag = true; svg.setPointerCapture(e.pointerId); move(e); });
  svg.addEventListener("pointermove", move);
  svg.addEventListener("pointerup", () => { drag = false; });
  svg.addEventListener("keydown", e => { const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (d) { e.preventDefault(); C = clamp([C[0] + d[0], C[1] + d[1]]); draw(); } });
  draw();
};

/* ---- Geometry: scale a square ---- */
X.scale = el => {
  shell(el, "Scale it up", "Multiply every side of a square by k. The perimeter is multiplied by k, but the area is multiplied by k × k.",
    `<label class="small" for="kk">Scale factor k = <b id="kv"></b></label><input id="kk" type="range" min="1" max="4" step="1" value="2">
     <svg viewBox="0 0 560 230" aria-hidden="true" id="ks"></svg><p class="readout" id="kr"></p>`);
  const draw = () => {
    const k = +$("#kk", el).value, u = 44; $("#kv", el).textContent = k;
    let g = `<rect x="30" y="${200 - u}" width="${u}" height="${u}" rx="2" ${F("c2")}/><text x="${30 + u / 2}" y="222" text-anchor="middle" font-size="13" ${F("muted")}>side 1</text>`;
    const s = u, x0 = 120;
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) g += `<rect x="${x0 + i * s}" y="${200 - (j + 1) * s}" width="${s - 2}" height="${s - 2}" rx="2" ${F(i === 0 && j === 0 ? "c2" : "c4")}/>`;
    g += `<text x="${x0 + k * s / 2}" y="222" text-anchor="middle" font-size="13" ${F("muted")}>side ${k}</text>`;
    const tx = x0 + 4 * s + 24;
    g += `<text x="${tx}" y="100" font-size="17" ${F("ink")}>Perimeter: 4 → ${4 * k}  (× ${k})</text><text x="${tx}" y="134" font-size="17" font-weight="700" ${F("ink")}>Area: 1 → ${k * k}  (× ${k * k})</text>`;
    $("#ks", el).innerHTML = g;
    $("#kr", el).textContent = `Count the copies of the small square: ${k * k}.`;
  };
  $("#kk", el).addEventListener("input", draw); draw();
};

/* ---- Algebra: balance scale ---- */
X.balance = el => {
  const EQ = [{ a: 3, b: 4, c: 19 }, { a: 2, b: 6, c: 14 }, { a: 4, b: 3, c: 23 }];
  let e = 0, step = 0;
  shell(el, "Balance scale", "An equation is a balanced scale. Whatever you do to one pan, do to the other. Press the step button to solve.",
    `${segButtons(EQ.map(q => `${q.a}x + ${q.b} = ${q.c}`), 0)}<svg viewBox="0 0 560 220" aria-hidden="true" id="bs"></svg>
     <p class="readout" id="br"></p><div class="row"><button class="btn primary" type="button" id="bn"></button><button class="btn" type="button" id="bz">Start again</button></div>`);
  const draw = () => {
    const q = EQ[e], x = (q.c - q.b) / q.a;
    const L = step === 0 ? [q.a, q.b] : step === 1 ? [q.a, 0] : [1, 0], R = step === 0 ? q.c : step === 1 ? q.c - q.b : x;
    const pan = (cx, boxes, ones) => { let g = `<path d="M${cx - 96} 150 h192 l-20 22 h-152 z" style="fill:var(--soft);stroke:var(--line);stroke-width:2px"/>`;
      let i = 0; const pos = i => [cx - 84 + (i % 7) * 25, 124 - Math.floor(i / 7) * 25];
      for (let k = 0; k < boxes; k++, i++) { const [x0, y0] = pos(i); g += `<rect x="${x0}" y="${y0}" width="22" height="22" rx="4" ${F("c1")}/><text x="${x0 + 11}" y="${y0 + 16}" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--card)">x</text>`; }
      for (let k = 0; k < ones; k++, i++) { const [x0, y0] = pos(i); g += `<circle cx="${x0 + 11}" cy="${y0 + 12}" r="10" ${F("c2")}/>`; }
      return g; };
    $("#bs", el).innerHTML = `<polygon points="280,196 262,214 298,214" ${F("ink")}/><line x1="280" y1="196" x2="280" y2="150" ${S("ink", 4)}/><line x1="120" y1="150" x2="440" y2="150" ${S("ink", 4)}/>
      ${pan(150, L[0], L[1])}${pan(410, 0, R)}<text x="150" y="196" text-anchor="middle" font-size="14" ${F("muted")}>left pan</text><text x="410" y="196" text-anchor="middle" font-size="14" ${F("muted")}>${R} unit${R === 1 ? "" : "s"}</text>`;
    const eqs = [`${q.a}x + ${q.b} = ${q.c}`, `${q.a}x = ${q.c - q.b}`, `x = ${x}`];
    $("#br", el).textContent = eqs.slice(0, step + 1).join("  →  ");
    $("#bn", el).textContent = step === 0 ? `Take ${q.b} from both pans` : step === 1 ? `Split both pans into ${q.a} equal groups` : "Solved";
    $("#bn", el).disabled = step === 2;
  };
  $("#bn", el).addEventListener("click", () => { step = Math.min(2, step + 1); draw(); });
  $("#bz", el).addEventListener("click", () => { step = 0; draw(); });
  bindSeg(el, i => { e = i; step = 0; draw(); }); draw();
};

/* ---- Data: pie chart to counts ---- */
X.pie = el => {
  const D = [["Football", 40], ["Basketball", 25], ["Swimming", 20], ["Tennis", 15]];
  shell(el, "Chart to count", "A pie chart shows shares, not numbers. Change the number of students and watch each share turn into a count.",
    `<label class="small" for="pt">Students asked: <b id="ptv"></b></label><input id="pt" type="range" min="40" max="400" step="20" value="200">
     <div class="row" style="gap:20px"><svg viewBox="0 0 220 220" style="max-width:200px" id="pc" aria-hidden="true"></svg><div id="pl" style="display:grid;gap:6px"></div></div>
     <p class="muted" id="pn"></p>`);
  const draw = () => {
    const T = +$("#pt", el).value; $("#ptv", el).textContent = T;
    let a = -Math.PI / 2, g = "";
    D.forEach(([n, p], i) => { const b = a + 2 * Math.PI * p / 100, r = 100;
      g += `<path d="M110 110 L${110 + r * Math.cos(a)} ${110 + r * Math.sin(a)} A${r} ${r} 0 0 1 ${110 + r * Math.cos(b)} ${110 + r * Math.sin(b)} Z" style="fill:var(--c${i + 1});stroke:var(--card);stroke-width:2px"/>`;
      const m = (a + b) / 2; g += `<text x="${110 + 62 * Math.cos(m)}" y="${116 + 62 * Math.sin(m)}" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--card)">${p}%</text>`; a = b; });
    $("#pc", el).innerHTML = g;
    $("#pl", el).innerHTML = D.map(([n, p], i) => `<div><span class="sw" style="background:var(--c${i + 1})"></span>${n}: ${p}% of ${T} = <b>${fmt(p * T / 100)}</b> students · angle ${fmt(p * 3.6)}°</div>`).join("");
    $("#pn", el).textContent = "The angles never change: a share of p% is always p × 3.6 degrees. Only the counts depend on the total.";
  };
  $("#pt", el).addEventListener("input", draw); draw();
};

/* ---- Comparison: test-number slider ---- */
X.testnum = el => {
  const P = [["x²", "x", x => x * x, x => x], ["x³", "x²", x => x ** 3, x => x * x], ["2x", "x + 2", x => 2 * x, x => x + 2]];
  let k = 0, seen = new Set();
  shell(el, "Test-number slider", "Move x through negatives, zero, fractions and positives. If Column A wins for one x and loses for another, the answer is D.",
    `${segButtons(P.map(p => `${p[0]} vs ${p[1]}`), 0)}<label class="small" for="tx">x = <b id="txv"></b></label><input id="tx" type="range" min="-3" max="3" step="0.25" value="2">
     <div class="cmp"><div><span class="lab">Column A · <span id="ca"></span></span><span class="val readout" id="va"></span></div><div><span class="lab">Column B · <span id="cb"></span></span><span class="val readout" id="vb"></span></div></div>
     <p id="tw" style="font-weight:700"></p><p class="muted" id="tn"></p>`);
  const draw = () => {
    const [na, nb, fa, fb] = P[k], x = +$("#tx", el).value, A = fa(x), B = fb(x);
    const w = Math.abs(A - B) < 1e-9 ? "the two are equal" : A > B ? "Column A is greater" : "Column B is greater";
    seen.add(w);
    $("#txv", el).textContent = x; $("#ca", el).textContent = na; $("#cb", el).textContent = nb;
    $("#va", el).textContent = fmt(A); $("#vb", el).textContent = fmt(B);
    $("#tw", el).textContent = `At x = ${x}: ${w}.`;
    $("#tn", el).textContent = seen.size > 1 ? `You have now seen: ${[...seen].join("; ")}. The result changes with x, so when nothing limits x the answer is D.`
      : "So far only one result. Try 0, a fraction such as 0.5, and a negative number before you decide.";
  };
  $("#tx", el).addEventListener("input", draw);
  bindSeg(el, i => { k = i; seen = new Set(); draw(); }); draw();
};

/* ---- Data: mean shift ---- */
X.mean = el => {
  const base = [70, 80, 90, 80];
  shell(el, "Mean shift", "Four tests average 80. Choose the fifth score and watch the average move. It moves by (new score − old average) ÷ new count.",
    `<label class="small" for="mx">Fifth test score: <b id="mxv"></b></label><input id="mx" type="range" min="30" max="100" step="5" value="100">
     <svg viewBox="0 0 560 220" aria-hidden="true" id="ms"></svg><p class="readout" id="mr"></p>`);
  const draw = () => {
    const v = +$("#mx", el).value, all = [...base, v], m = all.reduce((a, b) => a + b, 0) / 5, y = s => 205 - s * 1.8;
    $("#mxv", el).textContent = v;
    let g = all.map((s, i) => `<rect x="${40 + i * 100}" y="${y(s)}" width="64" height="${s * 1.8}" rx="5" ${F(i === 4 ? "c2" : "c4")}/><text x="${72 + i * 100}" y="${y(s) - 6}" text-anchor="middle" font-size="14" font-weight="700" ${F("ink")}>${s}</text>`).join("");
    g += `<line x1="20" x2="540" y1="${y(80)}" y2="${y(80)}" ${S("muted", 1.5)} stroke-dasharray="5 5"/><line x1="20" x2="540" y1="${y(m)}" y2="${y(m)}" ${S("c1", 3)}/>
      <text x="22" y="${y(m) + (m >= 80 ? -6 : 18)}" font-size="14" font-weight="700" ${F("c1")}>new average ${fmt(m)}</text>`;
    $("#ms", el).innerHTML = g;
    $("#mr", el).textContent = `80 + (${v} − 80) ÷ 5 = ${fmt(m)}`;
  };
  $("#mx", el).addEventListener("input", draw); draw();
};

document.querySelectorAll("[data-explainer]").forEach(el => { const f = X[el.dataset.explainer]; if (f) { try { f(el); } catch (e) { console.error(e); el.remove(); } } });
}
