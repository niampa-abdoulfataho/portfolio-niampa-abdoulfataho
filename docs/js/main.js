/* Portfolio : langue, graphique de régression piloté par le scroll, pile de cartes. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var html = document.documentElement;
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------------- langue ---------------- */
  var dict = window.I18N || { fr: {}, en: {} };
  var current = "fr";
  function applyLang(lang) {
    current = lang;
    html.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = dict[lang][el.getAttribute("data-i18n")];
      if (v == null) return;
      // les titres découpés en mots sont reconstruits après traduction
      if (el.hasAttribute("data-split")) { el.textContent = v; el.removeAttribute("data-split-done"); }
      else el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = dict[lang][el.getAttribute("data-i18n-aria")];
      if (v) el.setAttribute("aria-label", v);
    });
    var chart = document.getElementById("chart");
    if (chart) chart.setAttribute("aria-label", dict[lang]["chart.aria"]);
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    try { localStorage.setItem("lang", lang); } catch (e) {}
    updateR2Text();
    if (window.gsap && !reduce) splitHeadings();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { applyLang(b.dataset.lang); });
  });

  /* ---------------- données simulées + moindres carrés ---------------- */
  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var N = 60, rand = rng(2027);
  function gauss() { return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()); }
  var data = [];
  for (var i = 0; i < N; i++) {
    var x = rand();
    var y = 0.12 + 0.74 * x + 0.085 * gauss();
    data.push({ x: x, y: Math.min(0.98, Math.max(0.02, y)) });
  }
  var mx = 0, my = 0;
  data.forEach(function (d) { mx += d.x; my += d.y; }); mx /= N; my /= N;
  var sxy = 0, sxx = 0, sst = 0;
  data.forEach(function (d) { sxy += (d.x - mx) * (d.y - my); sxx += (d.x - mx) * (d.x - mx); sst += (d.y - my) * (d.y - my); });
  var slope = sxy / sxx, icpt = my - slope * mx, sse = 0;
  data.forEach(function (d) { var e = d.y - (icpt + slope * d.x); sse += e * e; });
  var R2 = 1 - sse / sst;

  /* ---------------- dessin du graphique ---------------- */
  var svg = document.getElementById("chart");
  var NS = "http://www.w3.org/2000/svg";
  var W = 560, H = 440, P = { l: 46, r: 16, t: 16, b: 40 };
  function sx(v) { return P.l + v * (W - P.l - P.r); }
  function sy(v) { return H - P.b - v * (H - P.t - P.b); }
  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e); return e;
  }
  for (var g = 0; g <= 4; g++) {
    el("line", { x1: sx(0), x2: sx(1), y1: sy(g / 4), y2: sy(g / 4), class: "tick" });
    el("line", { x1: sx(g / 4), x2: sx(g / 4), y1: sy(0), y2: sy(1), class: "tick" });
  }
  el("line", { x1: sx(0), x2: sx(1), y1: sy(0), y2: sy(0), class: "ax" });
  el("line", { x1: sx(0), x2: sx(0), y1: sy(0), y2: sy(1), class: "ax" });
  var resEls = data.map(function (d) {
    var yh = icpt + slope * d.x;
    return el("line", { x1: sx(d.x), x2: sx(d.x), y1: sy(d.y), y2: sy(yh), class: "res" });
  });
  var fitEl = el("line", { x1: sx(0), y1: sy(icpt), x2: sx(1), y2: sy(icpt + slope), class: "fit" });
  var ptEls = data.map(function (d) {
    return el("circle", { cx: sx(d.x), cy: sy(d.y), r: 5.5, class: "pt" });
  });
  var fitLen = Math.hypot(sx(1) - sx(0), sy(icpt + slope) - sy(icpt));

  var readN = document.getElementById("read-n");
  var readR2 = document.getElementById("read-r2");
  function fmt(v) { return v.toFixed(2).replace(".", current === "fr" ? "," : "."); }
  function updateR2Text() { readR2.textContent = fmt(shownR2); }
  var shownR2 = R2;

  function setProgress(p) { // p de 0 à 1 : points, droite, résidus
    var pts = Math.min(1, p / 0.55), line = Math.min(1, Math.max(0, (p - 0.55) / 0.2)), res = Math.min(1, Math.max(0, (p - 0.75) / 0.2));
    var shown = Math.round(pts * N);
    ptEls.forEach(function (c, i) {
      var a = Math.min(1, Math.max(0, pts * N - i));
      c.style.opacity = a; c.setAttribute("r", (5.5 * a).toFixed(2));
    });
    fitEl.style.strokeDasharray = fitLen; fitEl.style.strokeDashoffset = fitLen * (1 - line);
    resEls.forEach(function (r) { r.style.opacity = res; });
    readN.textContent = shown;
    shownR2 = R2 * line;
    updateR2Text();
  }

  function finalState() { setProgress(1); }

  /* ---------------- titres découpés en mots ---------------- */
  function splitHeadings() {
    document.querySelectorAll("[data-split]").forEach(function (h) {
      if (h.getAttribute("data-split-done")) return;
      var text = h.textContent; h.textContent = ""; h.setAttribute("aria-label", text);
      text.split(/(\s+)/).forEach(function (part) {
        if (!part.trim()) { h.appendChild(document.createTextNode(part)); return; }
        var m = document.createElement("span"), w = document.createElement("span");
        m.className = "split-mask"; w.className = "split-word"; w.textContent = part;
        m.setAttribute("aria-hidden", "true"); m.appendChild(w); h.appendChild(m);
      });
      h.setAttribute("data-split-done", "1");
      var words = h.querySelectorAll(".split-word");
      gsap.fromTo(words, { yPercent: 110 }, {
        yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.05,
        scrollTrigger: { trigger: h, start: "top 88%", once: true }
      });
    });
  }

  /* ---------------- animation ---------------- */
  function initMotion() {
    if (reduce || !window.gsap || !window.ScrollTrigger) { finalState(); return; }
    gsap.registerPlugin(ScrollTrigger);
    var desktop = window.matchMedia("(min-width: 861px)").matches;

    if (desktop && window.Lenis) {
      var lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
          var target = document.querySelector(a.getAttribute("href"));
          if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -20 }); }
        });
      });
    }

    var state = { p: 0 };
    setProgress(0);
    if (desktop) {
      // la scène est épinglée, le scroll construit la régression
      gsap.to(state, {
        p: 1, ease: "none",
        scrollTrigger: {
          trigger: "[data-hero]", start: "top top", end: "+=130%", scrub: 0.8, pin: true, anticipatePin: 1,
        },
        onUpdate: function () { setProgress(state.p); }
      });
    } else {
      // mobile : pas d'épinglage, animation courte jouée une fois
      gsap.to(state, { p: 1, duration: 2.4, ease: "power2.inOut", delay: 0.3, onUpdate: function () { setProgress(state.p); } });
    }

    splitHeadings();

    if (desktop) {
      // pile de cartes : chaque carte recule quand la suivante arrive
      var cards = gsap.utils.toArray("[data-stack-card]");
      cards.forEach(function (card, i) {
        var next = cards[i + 1];
        if (!next) return;
        gsap.to(card, {
          scale: 0.94 + i * 0.012, y: -16, ease: "none",
          scrollTrigger: { trigger: next, start: "top 80%", end: "top 24%", scrub: true, invalidateOnRefresh: true }
        });
      });
    }
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  /* ---------------- email protégé des robots ---------------- */
  var btn = document.getElementById("mail-btn");
  if (btn) btn.addEventListener("click", function () {
    var user = ["niampa", "abdoulfataho565"].join(""), host = ["gmail", "com"].join(".");
    window.location.href = "mai" + "lto:" + user + "@" + host + "?subject=" + encodeURIComponent("Contact depuis votre portfolio");
  });

  /* ---------------- démarrage ---------------- */
  var saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  if (saved === "en") { applyLang("en"); } else { updateR2Text(); }
  initMotion();
  if (saved === "en" && window.gsap && !reduce) { /* titres déjà découpés par initMotion */ }
})();
