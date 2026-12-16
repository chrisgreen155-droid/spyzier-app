// web-kit · movie — minimal interactions, no dependencies.
(function () {
  "use strict";

  // Smooth-scroll for in-page anchors (honors prefers-reduced-motion via CSS).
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

  // Trailer placeholder: replace .player__frame innerHTML with your embed,
  // or set data-embed on #player to a YouTube/Vimeo URL and this will insert it.
  var player = document.getElementById("player");
  if (player) {
    function mount() {
      var url = player.getAttribute("data-embed");
      if (!url) return; // leave placeholder; author pastes their own embed
      var frame = player.querySelector(".player__frame");
      frame.innerHTML =
        '<iframe src="' + url + '" title="Trailer" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    }
    player.addEventListener("click", mount);
    player.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mount(); }
    });
  }

  // Reveal-on-scroll for sections.
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.style.opacity = 1; en.target.style.transform = "none"; io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".section .wrap").forEach(function (el) {
      el.style.opacity = 0; el.style.transform = "translateY(20px)";
      el.style.transition = "opacity .7s ease, transform .7s ease";
      io.observe(el);
    });
  }
})();
