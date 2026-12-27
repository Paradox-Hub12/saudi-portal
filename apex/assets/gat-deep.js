/* GAT deep lessons (2026-12-23): quick checks inside the teaching text. Same markup as the SAAT .qc block:
   .qc > .qc-o > button.opt[data-ok] and a hidden .qc-why. One try per check; the explanation then opens. */
(() => {
  "use strict";
  document.querySelectorAll(".deep .qc").forEach(box => {
    const why = box.querySelector(".qc-why"), ok = box.querySelector(".opt[data-ok]");
    if (!ok) return;
    box.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
      if (box.dataset.done) return;
      box.dataset.done = "1";
      box.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (x !== b && x !== ok) x.classList.add("dim"); });
      if (b !== ok) b.classList.add("wrong");
      ok.classList.add("right");
      if (why) {
        const v = document.createElement("p");
        v.className = "v " + (b === ok ? "g" : "b");
        v.textContent = b === ok ? "Right." : "Not quite. The answer is " + (ok.dataset.l || "") + ".";
        why.prepend(v); why.hidden = false;
      }
    }));
  });
})();
