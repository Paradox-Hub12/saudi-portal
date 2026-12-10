/* My Rough Page Saudi: theme memory and the "Pick your look" panel, shared by every theme.
   Loaded in the head of every page as <root>/themes.js with data-id="<theme>".
   Saved in this browser only: mrp-theme (look), the theme's own mode and accent keys
   (window.MRP_MODE_KEY / MRP_ACCENT_KEY), mrp-size (normal|large), mrp-read (standard|easy). */
(function () {
  var s = document.currentScript, id = s && s.getAttribute("data-id");
  if (!s || !id) return;
  var base = s.src.replace(/themes\.js([?#].*)?$/, "");
  var root = document.documentElement;
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  set("mrp-theme", id);
  var here = location.href.split("#")[0], from = "en/index.html";
  if (here.indexOf(base + id + "/") === 0) from = here.slice((base + id + "/").length).split("?")[0] || "en/index.html";

  var LOOKS = [
    ["pop", "Pop", "Soft pastel tiles, bright and friendly"],
    ["notebook", "Rough Page", "Paper, pencil and highlighter"],
    ["apex", "Apex", "Dark dashboard with neon lime"]
  ];
  var FONT_EASY = "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap";

  // Text size and font apply before the page draws.
  function textOpts() {
    var size = get("mrp-size") === "large" ? "large" : "", read = get("mrp-read") === "easy" ? "easy" : "";
    if (size) root.setAttribute("data-size", size); else root.removeAttribute("data-size");
    if (read) {
      root.setAttribute("data-read", read);
      if (!document.getElementById("font-easy")) {
        var l = document.createElement("link"); l.id = "font-easy"; l.rel = "stylesheet"; l.href = FONT_EASY;
        document.head.appendChild(l);
      }
    } else root.removeAttribute("data-read");
  }
  textOpts();

  // Mode and accent use the same keys and values as site.js, so both stay in step.
  var PROPS = ["--course-accent", "--course-accent-text", "--course-tint", "--course-on-accent"];
  var A = function () { return window.MRP_ACCENTS || {}; };
  var MK = function () { return window.MRP_MODE_KEY || "mrp-saudi-mode"; };
  var AK = function () { return window.MRP_ACCENT_KEY || "mrp-saudi-accent"; };
  var mode = function () { return get(MK()) || window.MRP_DEFAULT_MODE || "auto"; };
  var accent = function () { var a = get(AK()); return A()[a] ? a : window.MRP_DEFAULT; };
  var isDark = function () { var m = mode(); return m === "dark" || (m !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); };
  function applyLook() {
    var m = mode(), a = accent(), c = A()[a];
    if (m === "dark" || m === "light") root.setAttribute("data-theme", m); else root.removeAttribute("data-theme");
    PROPS.forEach(function (p) { root.style.removeProperty(p); });
    if (c && a !== window.MRP_DEFAULT) {
      var d = isDark();
      root.style.setProperty(PROPS[0], d ? c[2] : c[0]); root.style.setProperty(PROPS[1], d ? c[2] : c[0]);
      root.style.setProperty(PROPS[2], d ? c[3] : c[1]); root.style.setProperty(PROPS[3], d ? c[4] : "#FFFFFF");
    }
    document.querySelectorAll("[data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === m)); });
    document.querySelectorAll("[data-accent]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.accent === a)); });
    textOpts();
    if (dlg) dlg.querySelectorAll("[data-k]").forEach(function (b) {
      var k = b.dataset.k, v = b.dataset.v, cur = k === "look" ? id : k === "mode" ? m : k === "acc" ? a
        : k === "size" ? (get("mrp-size") || "normal") : (get("mrp-read") || "standard");
      b.setAttribute("aria-checked", String(cur === v));
    });
  }

  var CSS = '\
.tp{border:0;padding:24px;border-radius:22px;width:min(700px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:#FFFDF8;color:#1D1B29;box-shadow:0 30px 80px rgba(10,10,30,.35);font:16px/1.45 "Lexend",system-ui,sans-serif}\
.tp::backdrop{background:rgba(12,12,24,.45)}\
html[data-theme=dark] .tp{background:#171A26;color:#EEF0F8}\
@media (prefers-color-scheme:dark){html:not([data-theme=light]) .tp{background:#171A26;color:#EEF0F8}}\
.tp h2{margin:0;font-size:22px;font-weight:700;letter-spacing:-.01em;font-family:inherit}\
.tp .sub{margin:4px 0 16px;opacity:.75;font-size:15px}\
.tp button{font:inherit;color:inherit;cursor:pointer}\
.tp .looks{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}\
.tp .look{display:grid;gap:2px;text-align:left;padding:8px 8px 12px;border-radius:16px;border:2px solid rgba(120,120,150,.25);background:transparent}\
.tp .look[aria-checked=true]{border-color:var(--course-accent,#6946D8);box-shadow:0 0 0 3px color-mix(in srgb,var(--course-accent,#6946D8) 25%,transparent)}\
.tp .look b{font-size:15px;margin-top:8px;padding:0 4px}.tp .look small{font-size:12.5px;opacity:.75;padding:0 4px;line-height:1.35}\
.tp .mini{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px;border-radius:12px;height:84px}\
.tp .mini i{border-radius:8px;display:block}\
.tp .m-pop{background:#FFF7F0}.tp .m-pop i:nth-child(1){background:#E3DAFF}.tp .m-pop i:nth-child(2){background:#FFD8C8}.tp .m-pop i:nth-child(3){background:#D7EED7}.tp .m-pop i:nth-child(4){background:#FBE8A5}\
.tp .m-notebook{background:#EEF3FB}.tp .m-notebook i{border-radius:4px;background:#FFF8DC repeating-linear-gradient(transparent 0 7px,#C9D7EE 7px 8px);border:1px solid #B9C8E4}\
.tp .m-apex{background:#101321}.tp .m-apex i{border-radius:4px;background:#191D30;border-top:2px solid #C5FF45}\
.tp .row{display:flex;flex-wrap:wrap;gap:14px 26px;align-items:center;margin-top:18px}\
.tp .grp{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\
.tp .lbl{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;opacity:.7;min-width:52px}\
.tp .dots{display:flex;gap:8px;flex-wrap:wrap}\
.tp .dots button{width:34px;height:34px;border-radius:50%;border:2px solid rgba(120,120,150,.25);padding:3px;background:transparent}\
.tp .dots button i{display:block;width:100%;height:100%;border-radius:50%}\
.tp .dots button[aria-checked=true]{border-color:currentColor;box-shadow:0 0 0 2px rgba(120,120,150,.25)}\
.tp .seg{display:inline-flex;border:1px solid rgba(120,120,150,.3);border-radius:999px;padding:3px;gap:2px}\
.tp .seg button{border:0;background:transparent;padding:7px 14px;border-radius:999px;font-size:15px;opacity:.8}\
.tp .seg button[aria-checked=true]{background:rgba(120,120,150,.16);font-weight:700;opacity:1}\
.tp .acts{display:flex;justify-content:space-between;align-items:center;margin-top:22px;gap:12px}\
.tp .tp-reset{border:0;background:none;text-decoration:underline;font-size:15px;padding:6px 4px}\
.tp .tp-go{border:0;border-radius:999px;padding:11px 24px;font-weight:700;background:var(--course-accent,#6946D8);color:var(--course-on-accent,#fff)}\
.tp .note{font-size:13px;opacity:.7;margin:8px 2px 0}\
@media (max-width:560px){.tp{padding:18px}.tp .looks{gap:8px}.tp .mini{height:58px;gap:4px;padding:6px}.tp .look small{display:none}.tp .look b{font-size:14px}.tp .lbl{min-width:0}}\
html[data-size=large] body{zoom:1.12}\
html[data-read=easy] body,html[data-read=easy] body :is(h1,h2,h3,h4,p,li,a,button,span,b,strong,em,td,th,label,input,small,summary,div){font-family:"Atkinson Hyperlegible",system-ui,sans-serif!important;letter-spacing:.01em}\
html[data-read=easy] body{line-height:1.65}';

  var dlg = null;
  var opt = function (k, v, label, extra) { return '<button type="button" role="radio" data-k="' + k + '" data-v="' + v + '" aria-checked="false" ' + (extra || "") + '>' + label + '</button>'; };
  function build() {
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    dlg = document.createElement("dialog"); dlg.className = "tp"; dlg.setAttribute("aria-labelledby", "tph");
    var acc = A(), dots = Object.keys(acc).map(function (k) {
      var c = acc[k], name = k.charAt(0).toUpperCase() + k.slice(1);
      return opt("acc", k, '<i style="background:linear-gradient(135deg,' + c[0] + ' 50%,' + c[2] + ' 50%)"></i>', 'aria-label="' + name + '" title="' + name + '"');
    }).join("");
    dlg.innerHTML = '<h2 id="tph">Pick your look</h2><p class="sub">Saved in this browser. Your progress stays the same in every look.</p>' +
      '<div class="looks" role="radiogroup" aria-label="Look">' + LOOKS.map(function (L) {
        return '<button type="button" class="look" role="radio" data-k="look" data-v="' + L[0] + '" aria-checked="false"><span class="mini m-' + L[0] + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>' + L[1] + '</b><small>' + L[2] + '</small></button>';
      }).join("") + '</div>' +
      '<div class="row"><div class="grp"><span class="lbl" id="tpc">Colour</span><div class="dots" role="radiogroup" aria-labelledby="tpc">' + dots + '</div></div>' +
      '<div class="grp"><span class="lbl" id="tpm">Mode</span><div class="seg" role="radiogroup" aria-labelledby="tpm">' + opt("mode", "light", "Light") + opt("mode", "auto", "Device") + opt("mode", "dark", "Dark") + '</div></div></div>' +
      '<div class="row"><div class="grp"><span class="lbl" id="tps">Text</span><div class="seg" role="radiogroup" aria-labelledby="tps">' + opt("size", "normal", "Normal") + opt("size", "large", "Large") + '</div></div>' +
      '<div class="grp"><span class="lbl" id="tpf">Font</span><div class="seg" role="radiogroup" aria-labelledby="tpf">' + opt("read", "standard", "Standard") + opt("read", "easy", "Easier reading") + '</div></div></div>' +
      '<div class="acts"><button type="button" class="tp-reset" id="tpreset">Reset to default</button><button type="button" class="tp-go" id="tpdone">Done</button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) { dlg.close(); return; }
      var b = e.target.closest("[data-k]"); if (!b) return;
      var k = b.dataset.k, v = b.dataset.v;
      if (k === "look") {
        if (v === id) return;
        try { sessionStorage.setItem("mrp-tp-open", "1"); } catch (x) {}
        location.href = base + v + "/" + from + location.hash;
        return;
      }
      if (k === "mode") set(MK(), v);
      if (k === "acc") set(AK(), v);
      if (k === "size") set("mrp-size", v);
      if (k === "read") set("mrp-read", v);
      applyLook();
    });
    dlg.querySelector("#tpdone").onclick = function () { dlg.close(); };
    dlg.querySelector("#tpreset").onclick = function () {
      try { localStorage.removeItem(MK()); localStorage.removeItem(AK()); localStorage.removeItem("mrp-size"); localStorage.removeItem("mrp-read"); } catch (x) {}
      applyLook();
    };
  }
  function open() {
    if (!dlg) build();
    document.querySelectorAll(".pop-menu").forEach(function (m) { m.hidden = true; });
    applyLook();
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  window.MRP_OPEN_LOOK = open;

  // Every Theme button, palette button and "change theme" link opens the panel.
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-theme-pick],.sk-theme-btn,#theme-btn,[data-theme-open]");
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation(); open();
  }, true);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (dlg && dlg.open) applyLook(); });

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-theme-pick]").forEach(function (a) {
      a.href = base + "index.html?pick=1&from=" + encodeURIComponent(from);
    });
    var again = false;
    try { again = sessionStorage.getItem("mrp-tp-open") === "1"; sessionStorage.removeItem("mrp-tp-open"); } catch (x) {}
    if (again) open();
  });
})();
