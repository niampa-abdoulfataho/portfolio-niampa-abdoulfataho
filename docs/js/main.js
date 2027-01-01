/* Portfolio : défilement doux, titres animés, pile de cartes, email. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktop = window.matchMedia("(min-width: 861px)").matches;

  function splitHeadings() {
    document.querySelectorAll("[data-split]").forEach(function (h) {
      var text = h.textContent; h.textContent = ""; h.setAttribute("aria-label", text);
      text.split(/(\s+)/).forEach(function (part) {
        if (!part.trim()) { h.appendChild(document.createTextNode(part)); return; }
        var m = document.createElement("span"), w = document.createElement("span");
        m.className = "split-mask"; w.className = "split-word"; w.textContent = part;
        m.setAttribute("aria-hidden", "true"); m.appendChild(w); h.appendChild(m);
      });
      gsap.fromTo(h.querySelectorAll(".split-word"), { yPercent: 110 }, {
        yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.05,
        scrollTrigger: { trigger: h, start: "top 88%", once: true }
      });
    });
  }

  function initMotion() {
    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    splitHeadings();
    if (!desktop) return;
    if (window.Lenis) {
      var lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      // le lien d'évitement garde son comportement natif (déplacement du focus)
      document.querySelectorAll('a[href^="#"]:not(.skip)').forEach(function (a) {
        a.addEventListener("click", function (e) {
          var id = a.getAttribute("href"), target = document.querySelector(id);
          if (!target) return;
          e.preventDefault();
          lenis.scrollTo(target, { offset: -20 });
          history.pushState(null, "", id);
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        });
      });
    }
    var cards = gsap.utils.toArray("[data-stack-card]");
    cards.forEach(function (card, i) {
      var next = cards[i + 1];
      if (!next) return;
      gsap.to(card, { scale: 0.94 + i * 0.012, y: -16, ease: "none",
        scrollTrigger: { trigger: next, start: "top 80%", end: "top 24%", scrub: true, invalidateOnRefresh: true } });
    });
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  var btn = document.getElementById("mail-btn");
  if (btn) btn.addEventListener("click", function () {
    var user = ["niampa", "abdoulfataho565"].join(""), host = ["gmail", "com"].join(".");
    window.location.href = "mai" + "lto:" + user + "@" + host;
  });

  try { initMotion(); } catch (err) { console.warn("Animations désactivées :", err); }
})();
