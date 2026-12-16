// web-kit · documentary — minimal interactions, no dependencies.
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

  // Trailer/film embed: set data-embed on #player, or paste your own embed into .player__frame.
  var player = document.getElementById("player");
  if (player) {
    var url = player.getAttribute("data-embed");
    if (url) {
      player.querySelector(".player__frame").innerHTML =
        '<iframe src="' + url + '" title="Watch" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    }
  }

  // Email signup — demo handler. Replace the body with a POST to your provider.
  var form = document.getElementById("signup-form");
  var status = document.getElementById("signup-status");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = (form.email.value || "").trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!ok) { status.textContent = "Please enter a valid email."; return; }
      // TODO: send `email` to your list provider here (fetch POST). This is a front-end stub only.
      status.textContent = "Thanks — you're on the list. (Wire this form to your provider in app.js.)";
      form.reset();
    });
  }
})();
