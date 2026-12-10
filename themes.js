/* Theme memory for the multi-theme site. Loaded in the head of every page with data-id="<theme>". */
(function () {
  var s = document.currentScript, id = s && s.getAttribute("data-id");
  if (!s || !id) return;
  var base = s.src.replace(/themes\.js([?#].*)?$/, "");
  try { localStorage.setItem("mrp-theme", id); } catch (e) {}
  var here = location.href.split("#")[0], from = "en/index.html";
  if (here.indexOf(base + id + "/") === 0) from = here.slice((base + id + "/").length).split("?")[0] || "en/index.html";
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-theme-pick]").forEach(function (a) {
      a.href = base + "index.html?pick=1&from=" + encodeURIComponent(from);
    });
  });
})();
