/* Home page: fills the two "Continue" cards (GAT and SAAT) from progress saved on this device.
   Uses the last page opened (mrp-saudi-last-v1, written by site.js), else the last set answered, else the first lesson. */
(() => {
"use strict";
const dataEl = document.getElementById("hm-data");
if (!dataEl) return;
const D = JSON.parse(dataEl.textContent);
const load = k => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch (e) { return {}; } };
const ans = load("mrp-saudi-en-practice-v1"), last = load("mrp-saudi-last-v1"), stage = load("mrp-saudi-saat-stage-v1");
const doneOf = row => row[4].reduce((s, id) => s + (ans[id] ? Object.keys(ans[id]).length : 0), 0);

function pick(kind) {
  const list = D[kind];
  let i = -1;
  if (last[kind]) i = list.findIndex(r => r[1] === last[kind].p);
  if (i < 0) {   // older visitors: last set they answered (object keys keep first-answer order)
    const keys = Object.keys(ans);
    for (let k = keys.length - 1; k >= 0 && i < 0; k--) i = list.findIndex(r => r[4].includes(keys[k]));
  }
  if (i < 0 && kind === "saat") { const ks = Object.keys(stage); if (ks.length) i = list.findIndex(r => r[0] === ks[ks.length - 1]); }
  return i;
}

const g = document.querySelector(".hm-streak");
if (g) { try { if (JSON.parse(localStorage.getItem("mrp-saudi-days-v1") || "[]").length) g.hidden = false; } catch (e) {} }

document.querySelectorAll("[data-cont]").forEach(card => {
  const kind = card.dataset.cont, list = D[kind];
  let i = pick(kind), mode = "start";
  if (i >= 0) {
    mode = "cont";
    const r = list[i], done = doneOf(r);
    const st = kind === "saat" && stage[r[0]];
    const finished = r[5] && done >= r[5] && (!st || st.at >= 12);
    if (finished && i + 1 < list.length) { i += 1; mode = "next"; }
  } else i = 0;
  const r = list[i], done = doneOf(r), st = kind === "saat" ? stage[r[0]] : null;
  card.href = r[1] + (st && st.at > 1 && mode === "cont" ? "#stage-" + st.at : "");
  card.querySelector(".hm-cont-k").textContent = (mode === "start" ? "Start " : mode === "next" ? "Up next · " : "Continue ") + kind.toUpperCase() + " · " + r[3];
  card.querySelector(".hm-cont-t").textContent = r[2];
  const bits = [];
  if (st && st.at) bits.push("Step " + st.at + " of 12");
  if (r[5]) bits.push(done ? done + " of " + r[5] + " questions" : r[5] + " questions");
  card.querySelector(".hm-cont-m").textContent = mode === "start" ? (kind === "gat" ? "Your first GAT lesson" : "Your first SAAT unit") : bits.join(" · ");
  card.querySelector(".hm-bar i").style.width = r[5] ? Math.min(100, 100 * done / r[5]) + "%" : "0";
  card.querySelector(".hm-cont-go span").textContent = mode === "start" ? "Start" : mode === "next" ? "Next" : "Continue";
  card.classList.toggle("fresh", mode === "start");
});
})();
