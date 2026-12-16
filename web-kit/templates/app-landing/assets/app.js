// web-kit · app-landing — PWA install + FAQ + service worker. No dependencies.
(function () {
  "use strict";

  // Smooth in-page scroll.
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // ---- Installable PWA ----
  // Register the service worker (needed for install + offline shell).
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {/* ignore */});
    });
  }

  // Capture the install prompt and reveal the install buttons.
  var deferred = null;
  var installBtn = document.getElementById("install-btn");      // in the nav
  var installStore = document.getElementById("install-store");  // in the hero stores row

  function showInstall() {
    if (installBtn) installBtn.hidden = false;
    if (installStore) installStore.hidden = false;
  }
  function hideInstall() {
    if (installBtn) installBtn.hidden = true;
    if (installStore) installStore.hidden = true;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    showInstall();
  });

  function doInstall() {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.finally(function () { deferred = null; hideInstall(); });
  }
  if (installBtn) installBtn.addEventListener("click", doInstall);
  if (installStore) installStore.addEventListener("click", doInstall);

  window.addEventListener("appinstalled", hideInstall);

  // If already running as an installed app, no need to offer install.
  if (window.matchMedia("(display-mode: standalone)").matches) hideInstall();

  // ---- FAQ: close other items when one opens (accordion feel) ----
  var items = document.querySelectorAll(".faq__item");
  items.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) items.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
})();
