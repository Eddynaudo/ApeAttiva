/* Ape Attiva · sito in movimento: comparse, titoli parola per parola, foto in parallasse, nastro dei servizi,
   metodo a scorrimento, pulsanti magnetici. Misure lette solo quando la pagina cambia (scorrimento fluido su telefono). */
(function () {
  "use strict";
  var root = document.documentElement, fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  root.classList.add("am");
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var vh = window.innerHeight, vw = window.innerWidth;

  /* barra di avanzamento */
  var prog = document.createElement("div"); prog.className = "am-prog"; prog.setAttribute("aria-hidden", "true"); document.body.appendChild(prog);

  /* titoli: parole che salgono */
  function splitWords(el) {
    var i = 0;
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            var o = document.createElement("span"); o.className = "am-w"; o.setAttribute("aria-hidden", "true");
            var s = document.createElement("span"); s.style.setProperty("--d", i++); s.textContent = w; o.appendChild(s); frag.appendChild(o);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    })(el);
  }
  $$(".hero h1, main .section h2, .banner h2").forEach(splitWords);

  /* chi entra nello schermo riceve la classe "in" / "am-in" */
  var heads = $$(".hero, .section-intro, .about-grid > div:last-child, .banner-inner > div, .contact-grid > div:first-child, .kicker");
  var reveal = $$(".service, .contact-links > a, .form, .footer-grid > div");
  reveal.forEach(function (el) { el.classList.add("am-rv"); var sib = [].filter.call(el.parentNode.children, function (c) { return c.classList.contains("am-rv"); }); el.style.setProperty("--i", Math.min(sib.indexOf(el), 5)); });
  var vals = $(".values"); if (vals) $$("span", vals).forEach(function (s, i) { s.style.setProperty("--i", i); });
  var aboutImg = $(".about-image");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; var t = e.target; t.classList.add(t.classList.contains("am-rv") || t === vals || t === aboutImg ? "in" : "am-in"); io.unobserve(t); });
    }, { rootMargin: "0px 0px -12% 0px" });
    heads.concat(reveal, [vals, aboutImg]).forEach(function (el) { if (el) io.observe(el); });
  } else heads.concat(reveal).forEach(function (el) { el.classList.add("in", "am-in"); });
  var heroS = $(".hero"); if (heroS) setTimeout(function () { if (heroS.getBoundingClientRect().top < vh) heroS.classList.add("am-in"); }, 60);

  /* nastro dei servizi dopo l'hero */
  var rows = [];
  if (heroS) {
    var w1 = ["Sistemazione terreni", "Palificate", "Interventi forestali", "Opere di contenimento", "Pulizia terreni"];
    var w2 = ["Pavimentazioni esterne", "Strutture in legno", "Giardini", "Manutenzione del verde", "Bargagli · Genova"];
    var mq = document.createElement("div"); mq.className = "am-marq"; mq.setAttribute("aria-hidden", "true");
    [w1, w2].forEach(function (ws, k) { var r = document.createElement("div"); r.className = "am-row" + (k ? " alt" : ""); var c = ws.map(function (w) { return "<span>" + w + "</span>"; }).join(""); r.innerHTML = c + c + c + c; mq.appendChild(r); rows.push({ el: r, x: k ? -400 : 0, dir: k ? 1 : -1, w: 1 }); });
    heroS.parentNode.insertBefore(mq, heroS.nextSibling);
  }

  /* paragrafo "chi siamo" che si accende parola per parola */
  var aboutP = $(".about-grid > div:last-child p"), sw = [];
  if (aboutP) {
    aboutP.setAttribute("aria-label", aboutP.textContent);
    aboutP.innerHTML = aboutP.textContent.split(/(\s+)/).map(function (w) { return /^\s*$/.test(w) ? w : '<span class="am-sw" aria-hidden="true">' + w + "</span>"; }).join("");
    sw = $$(".am-sw", aboutP);
  }

  /* luce sotto il dito o il cursore, pulsanti magnetici */
  $$(".service, .contact-links > a, .form").forEach(function (el) {
    el.classList.add("am-spot");
    el.addEventListener(fine ? "pointermove" : "pointerdown", function (e) {
      var b = el.getBoundingClientRect(); el.style.setProperty("--mx", (e.clientX - b.left) + "px"); el.style.setProperty("--my", (e.clientY - b.top) + "px");
      if (!fine) { el.classList.add("am-tap"); clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove("am-tap"); }, 700); }
    }, { passive: true });
  });
  if (fine) {
    $$(".service").forEach(function (el) {
      el.addEventListener("pointermove", function (e) { if (!el.classList.contains("in")) return; var b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; el.style.transform = "perspective(1000px) rotateX(" + (-y * 6) + "deg) rotateY(" + (x * 8) + "deg) translateY(-6px)"; el.style.transition = "transform .2s ease"; });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; el.style.transition = ""; });
    });
    $$(".hero .btn, .banner .btn, .about .btn").forEach(function (b) {
      b.classList.add("am-mag");
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .22) + "px," + ((e.clientY - r.top - r.height / 2) * .3) + "px)"; });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* misure (solo quando la pagina cambia) */
  var heroImg = $(".hero-photo img"), aboutI = aboutImg && $("img", aboutImg), banner = $(".banner"), steps = $(".steps"), stepEls = steps ? $$(":scope > div", steps) : [];
  var M = {};
  function top(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function measure() {
    vh = window.innerHeight;
    rows.forEach(function (r) { r.w = r.el.scrollWidth / 4 || 1; });
    if (heroImg) { M.hT = top(heroImg.parentNode); M.hH = heroImg.parentNode.offsetHeight; }
    if (aboutI) { M.aT = top(aboutImg); M.aH = aboutImg.offsetHeight; }
    if (banner) { M.bT = top(banner); M.bH = banner.offsetHeight; }
    if (steps) { M.sT = top(steps); M.sH = steps.offsetHeight; }
    if (aboutP) M.pT = top(aboutP);
    M.doc = document.documentElement.scrollHeight - vh;
  }
  var pend = false; function remeasure() { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; measure(); }); } }
  if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(document.body);
  window.addEventListener("load", remeasure);
  window.addEventListener("resize", function () { if (window.innerWidth === vw && !fine) return; vw = window.innerWidth; remeasure(); });
  measure();

  var lastY = window.scrollY, vel = 0, lastK = -1, lastSp = -1;
  function tick() {
    var y = window.scrollY, dy = y - lastY; lastY = y; vel += (dy - vel) * .1;
    prog.style.transform = "scaleX(" + (M.doc > 0 ? clamp(y / M.doc, 0, 1) : 0).toFixed(4) + ")";
    rows.forEach(function (r) {
      r.x += fine ? r.dir * (.6 + Math.min(Math.abs(vel) * .3, 12)) * (vel < -.5 ? -1 : 1) : r.dir * .7;
      if (r.x <= -r.w) r.x += r.w; if (r.x > 0) r.x -= r.w;
      r.el.style.transform = "translate3d(" + r.x.toFixed(1) + "px,0,0)";
    });
    function par(img, T, Hh, amt) { var c = (y + vh / 2) - (T + Hh / 2), k = clamp(c / (vh + Hh), -1, 1); img.style.setProperty("--py", (k * amt).toFixed(1) + "px"); }
    if (heroImg && y < M.hT + M.hH + vh) par(heroImg, M.hT, M.hH, -60);
    if (aboutI && Math.abs(y - M.aT) < vh * 1.5) par(aboutI, M.aT, M.aH, -50);
    if (banner && Math.abs(y - M.bT) < vh * 1.5) banner.style.setProperty("--hy", ((y - M.bT) * .15).toFixed(1) + "px");
    if (steps) {
      var sp = clamp((vh * .85 - (M.sT - y)) / (M.sH + vh * .4), 0, 1);
      if (Math.abs(sp - lastSp) > .001) { lastSp = sp; steps.style.setProperty("--p", sp.toFixed(3)); stepEls.forEach(function (s, i) { s.classList.toggle("on", sp >= (i + .25) / stepEls.length); }); }
    }
    if (sw.length) {
      var pp = clamp((vh * .9 - (M.pT - y)) / (vh * .5), 0, 1), k = Math.round(pp * sw.length);
      if (k !== lastK) { lastK = k; sw.forEach(function (s, i) { s.classList.toggle("on", i < k); }); }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
