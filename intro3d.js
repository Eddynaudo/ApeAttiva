/* Ape Attiva · intro 3D della home (richiede three.min.js caricato prima).
   Un plastico di terreno sospeso che si trasforma scorrendo: versante incolto → pulizia, terrazze e palificata →
   vialetto in pietra e pergolato in legno → prato, fiori, siepi e lavanda → arnia con le api.
   Alla fine la telecamera scende nel giardino ed entra nel sito. Senza WebGL resta il sito normale. */
(function () {
  "use strict";
  if (typeof THREE === "undefined") return;
  try { var tc = document.createElement("canvas"); if (!(tc.getContext("webgl2") || tc.getContext("webgl"))) return; } catch (e) { return; }
  var main = document.querySelector("main"), hero = document.getElementById("inizio");
  if (!main || !hero) return;
  if (!location.hash) { try { history.scrollRestoration = "manual"; } catch (e) {} window.scrollTo(0, 0); }

  var WA = "https://wa.me/393478409885?text=" + encodeURIComponent("Buongiorno Ape Attiva, vorrei informazioni per un intervento.");
  var CH = [
    { a: 0, b: .12, k: "Ape Attiva · Bargagli (GE)", h: "La natura ha valore. <em>Noi le diamo forma.</em>", p: "Terreni, legno e verde. Scorri e guarda la nostra squadra, operosa come uno sciame, trasformare uno spazio esterno." },
    { a: .16, b: .36, k: "01 · Territorio", h: "Recuperiamo <em>il terreno</em>.", p: "Pulizia e sistemazione dei terreni, palificate e opere di contenimento, interventi forestali: il versante torna sicuro e utilizzabile." },
    { a: .40, b: .55, k: "02 · Esterni", h: "Diamo forma <em>agli spazi</em>.", p: "Pavimentazioni esterne, vialetti e strutture in legno, con materiali che dialogano con il paesaggio." },
    { a: .58, b: .70, k: "03 · Giardini", h: "Facciamo crescere <em>il verde</em>.", p: "Realizziamo nuovi giardini e riqualifichiamo quelli esistenti: prato, siepi, fiori e piante scelte per lo spazio." },
    { a: .74, b: .85, k: "04 · Manutenzione", h: "Ce ne prendiamo cura <em>nel tempo</em>.", p: "Programmi di manutenzione personalizzati: potature, sfalci e cura del verde in ogni stagione." },
    { a: .88, b: .94, k: "Il tuo spazio", h: "Ogni spazio ha <em>un potenziale</em>.", p: "Raccontaci il tuo progetto: ti rispondiamo con una proposta concreta." }
  ];
  var sec = document.createElement("section");
  sec.className = "a3d"; sec.setAttribute("aria-label", "Cosa facciamo: introduzione animata");
  sec.innerHTML = '<div class="a3d-stage"><canvas aria-hidden="true"></canvas>' +
    CH.map(function (c, i) {
      return '<div class="a3d-ch"><span class="kicker">' + c.k.toUpperCase() + "</span><h2>" + c.h + "</h2><p>" + c.p + "</p>" +
        (i === CH.length - 1 ? '<div class="actions"><a class="btn primary" href="#inizio">Entra nel sito ↓</a><a class="btn secondary" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ↗</a></div>' : "") + "</div>";
    }).join("") +
    '<div class="a3d-bar" aria-hidden="true"><span class="a3d-n">01 / 06</span><i><b></b></i></div>' +
    '<div class="a3d-hint" aria-hidden="true"><span></span>SCORRI</div>' +
    '<a class="a3d-skip" href="#inizio">Salta l’intro ↓</a><div class="a3d-fade"></div></div>';
  main.insertBefore(sec, main.firstChild);
  var stage = sec.querySelector(".a3d-stage"), cv = sec.querySelector("canvas"), fade = sec.querySelector(".a3d-fade");
  var chEls = [].slice.call(sec.querySelectorAll(".a3d-ch")), barB = sec.querySelector(".a3d-bar b"), barN = sec.querySelector(".a3d-n"), hint = sec.querySelector(".a3d-hint");

  /* ---------------- motore ---------------- */
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; // colori fedeli
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  function isMob() { return window.innerWidth < 760 || (window.innerHeight > window.innerWidth * 1.05 && window.innerWidth < 1180); }
  var mob = isMob();
  var R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75));
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95;
  // ombre morbide ovunque, ricalcolate solo quando la scena cambia (scorrimento fluido anche su telefono)
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  var scene = new THREE.Scene();
  var cam = new THREE.PerspectiveCamera(32, 1, .1, 120);

  /* luce del cielo (ambiente) */
  (function () {
    var env = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16);
    var m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec3 vP;void main(){float h=normalize(vP).y;vec3 sky=mix(vec3(1.,.93,.80),vec3(.55,.72,.95),smoothstep(0.,.7,h));vec3 gr=vec3(.32,.36,.24);vec3 c=h>0.?sky:mix(vec3(.9,.85,.72),gr,smoothstep(0.,-.4,h));float s=pow(max(dot(normalize(vP),normalize(vec3(.6,.75,.45))),0.),64.);gl_FragColor=vec4(c+vec3(4.,3.6,3.)*s,1.);}" });
    env.add(new THREE.Mesh(g, m));
    var pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(env, .02).texture; pm.dispose();
  })();
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x56653f, .35));
  var sun = new THREE.DirectionalLight(0xffe6c2, 2.6); sun.position.set(6, 10, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); var sc = sun.shadow.camera; sc.left = -5.5; sc.right = 5.5; sc.top = 5.5; sc.bottom = -5.5; sc.near = 1; sc.far = 30;
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
  scene.add(sun);

  function noise2(x, y) {
    function h(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return h(i, j) * (1 - fx) * (1 - fy) + h(i + 1, j) * fx * (1 - fy) + h(i, j + 1) * (1 - fx) * fy + h(i + 1, j + 1) * fx * fy;
  }
  function fbm(x, y) { return noise2(x, y) * .55 + noise2(x * 2.1 + 5, y * 2.1 + 3) * .3 + noise2(x * 4.3 + 9, y * 4.3 + 1) * .15; }
  function n3(x, y, z) { return fbm(x + z * 1.7, y - z * 1.3); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(a, b, v) { var x = cl((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  var rand = (function () { var s = 7; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();

  /* ---------------- texture disegnate al volo ---------------- */
  function canvasTex(w, h, draw, rep) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = R.capabilities.getMaxAnisotropy(); return t; }
  function speckle(g, w, h, n, cols, rmin, rmax) { for (var i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.globalAlpha = .25 + Math.random() * .6; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rmin + Math.random() * (rmax - rmin), rmin + Math.random() * (rmax - rmin) * .7, Math.random() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  // dettaglio del suolo (grigio da moltiplicare ai colori del terreno) + rilievo
  var groundDetail = canvasTex(512, 512, function (g, w, h) { g.fillStyle = "#d9d9d9"; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ["#b8b8b8", "#ececec", "#a2a2a2", "#f6f6f6"], 1, 4); speckle(g, w, h, 160, ["#8f8f8f", "#ffffff"], 2, 6); }, [7, 7]);
  // strati di terra sui bordi
  var strata = canvasTex(256, 512, function (g, w, h) {
    var bands = [["#4f3a26", 0, .1], ["#6e5134", .1, .32], ["#80603f", .32, .5], ["#8a6c4b", .5, .7], ["#7d7468", .7, 1]];
    bands.forEach(function (b) { g.fillStyle = b[0]; g.fillRect(0, b[1] * h, w, (b[2] - b[1]) * h); });
    for (var y = 0; y < h; y += 3) { g.globalAlpha = .08; g.fillStyle = Math.random() > .5 ? "#000" : "#fff"; g.fillRect(0, y, w, 1 + Math.random() * 2); }
    g.globalAlpha = 1; speckle(g, w, h * .7, 260, ["#5a4632", "#a08a6c", "#3e2d1e"], 1, 3); speckle(g, w, h, 70, ["#9b9488", "#bdb6a8", "#6f685c"], 3, 9);
    for (var i = 0; i < 60; i++) { g.strokeStyle = "rgba(40,28,16,.35)"; g.lineWidth = 1; g.beginPath(); var x = Math.random() * w, yy = Math.random() * h * .25; g.moveTo(x, yy); for (var k = 0; k < 6; k++) g.lineTo(x + (Math.random() - .5) * 12, yy += 5 + Math.random() * 8); g.stroke(); } // radici
  }, [3, 1]);
  function barkTexF(base, dark, light) { return canvasTex(128, 512, function (g, w, h) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (var i = 0; i < 90; i++) { g.fillStyle = i % 3 ? dark : light; g.globalAlpha = .18 + Math.random() * .35; var x = Math.random() * w; g.fillRect(x, 0, .8 + Math.random() * 3, h); } g.globalAlpha = 1; for (i = 0; i < 40; i++) { g.fillStyle = dark; g.globalAlpha = .4; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 2); } g.globalAlpha = 1; }); }
  var bark = barkTexF("#6f4a2c", "#3a2414", "#9a7350");
  var endGrain = canvasTex(128, 128, function (g, w, h) { g.fillStyle = "#c59a64"; g.fillRect(0, 0, w, h); for (var r = 4; r < 64; r += 3 + Math.random() * 2) { g.strokeStyle = "rgba(110,70,35," + (.25 + Math.random() * .3) + ")"; g.lineWidth = 1 + Math.random(); g.beginPath(); g.arc(64 + Math.random(), 64 + Math.random(), r, 0, 7); g.stroke(); } g.strokeStyle = "#5a3a20"; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 61, 0, 7); g.stroke(); });
  var plankTex = canvasTex(512, 128, function (g, w, h) { g.fillStyle = "#b98552"; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 2) { g.strokeStyle = "rgba(" + (110 + Math.random() * 40 | 0) + ",68,34," + (.12 + Math.random() * .25) + ")"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); for (var x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .02 + y) * 1.5); g.stroke(); } speckle(g, w, h, 6, ["#6e4423"], 2, 5); });
  var stoneTex = canvasTex(256, 256, function (g, w, h) { g.fillStyle = "#c4bba8"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1400, ["#a89f8c", "#d8d0bf", "#8f8775", "#e6dfd0"], .6, 2.5); });

  /* ---------------- il plastico: terreno ---------------- */
  var S = 6, H0 = -1.6, N = coarse ? 90 : 120, WALLZ = -.45, LOW = .25, HIGH = 1.45;
  function hNat(x, z) { var s = sm(3, -3, z); return .12 + 1.55 * s + (fbm(x * .55 + 3, z * .55) - .5) * .55 + (fbm(x * 2.2, z * 2.2) - .5) * .08; }
  function hTer(x, z) {
    var lo = LOW + (fbm(x * .8, z * .8) - .5) * .05, hi = HIGH + (3 - (z + 3)) * .03 + (fbm(x * .8 + 4, z * .8) - .5) * .06;
    return lerp(lo, hi, sm(WALLZ + .12, WALLZ - .12, z));
  }
  var T = 0, G = 0, Mw = 0; // G: fronte del prato (0..7.2), Mw: falciatura
  function hAt(x, z) { return lerp(hNat(x, z), hTer(x, z), T); }
  var C = { dirt: new THREE.Color(0x6a4a30), dirtFresh: new THREE.Color(0x5e4029), dry: new THREE.Color(0x9c8f55), wild: new THREE.Color(0x6c7a3f), lawn: new THREE.Color(0x4f7d2f), lawn2: new THREE.Color(0x66923c) };
  var tGeo = new THREE.PlaneGeometry(S, S, N, N); tGeo.rotateX(-Math.PI / 2);
  var tPos = tGeo.attributes.position, tCol = new Float32Array(tPos.count * 3); tGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
  var tN1 = new Float32Array(tPos.count); for (var i = 0; i < tPos.count; i++) tN1[i] = fbm(tPos.getX(i) * 1.3 + 11, tPos.getZ(i) * 1.3 + 2);
  var terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, map: groundDetail, bumpMap: groundDetail, bumpScale: .015, roughness: .97, metalness: 0, envMapIntensity: .6 }));
  terrain.receiveShadow = true; terrain.castShadow = true;
  // bordi del plastico
  var ROWS = 6, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(4 * (N + 1) * ROWS * 3), sUV = new Float32Array(4 * (N + 1) * ROWS * 2), sIdx = [];
  for (var side = 0; side < 4; side++) { var base = side * (N + 1) * ROWS; for (var k = 0; k < N; k++) for (var r = 0; r < ROWS - 1; r++) { var a = base + k * ROWS + r, b = base + (k + 1) * ROWS + r; if (side === 0 || side === 3) sIdx.push(a, b, a + 1, b, b + 1, a + 1); else sIdx.push(a, a + 1, b, b, a + 1, b + 1); } }
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute("uv", new THREE.BufferAttribute(sUV, 2)); sGeo.setIndex(sIdx);
  var sides = new THREE.Mesh(sGeo, new THREE.MeshStandardMaterial({ map: strata, bumpMap: strata, bumpScale: .03, roughness: 1, envMapIntensity: .5 })); sides.castShadow = true; sides.receiveShadow = true;
  var bottom = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ color: 0x5c564c, roughness: 1 })); bottom.rotation.x = Math.PI / 2; bottom.position.y = H0;
  var island = new THREE.Group(); island.add(terrain); island.add(sides); island.add(bottom); scene.add(island);
  [strata, groundDetail].forEach(function (t) { t.encoding = THREE.sRGBEncoding; });

  var lastT = -1, lastG = -1, tmpc = new THREE.Color(), shadowDirty = true;
  function updateTerrain() {
    if (Math.abs(T - lastT) < .002 && Math.abs(G - lastG) < .004 && Math.abs(Mw - (updateTerrain.m || 0)) < .004) return;
    lastT = T; lastG = G; updateTerrain.m = Mw; shadowDirty = true;
    for (var i = 0; i < tPos.count; i++) {
      var x = tPos.getX(i), z = tPos.getZ(i), y = hAt(x, z); tPos.setY(i, y);
      var n = tN1[i];
      tmpc.copy(C.dirt).lerp(n > .5 ? C.wild : C.dry, cl(n * 1.6 - .1, 0, 1));
      tmpc.lerp(C.dirtFresh, T * .9);
      var steep = T * sm(WALLZ + .2, WALLZ + .05, z) * sm(WALLZ - .2, WALLZ - .05, z);
      var gl = cl((G - (x + 3)) / 1.2, 0, 1); tmpc.lerp(n > .48 ? C.lawn2 : C.lawn, gl * (1 - steep) * .92);
      if (Mw > 0 && gl > 0) { var stripe = (Math.floor((x + 3) * 2.4) % 2) ? 1.12 : .9; tmpc.multiplyScalar(lerp(1, stripe, Mw * gl * (1 - steep))); }
      tCol[i * 3] = tmpc.r; tCol[i * 3 + 1] = tmpc.g; tCol[i * 3 + 2] = tmpc.b;
    }
    tPos.needsUpdate = true; tGeo.attributes.color.needsUpdate = true; tGeo.computeVertexNormals();
    var v = 0, half = S / 2;
    for (var side = 0; side < 4; side++) for (var k = 0; k <= N; k++) {
      var t = -half + S * k / N, sx, sz;
      if (side === 0) { sx = t; sz = half; } else if (side === 1) { sx = half; sz = -t; } else if (side === 2) { sx = -t; sz = -half; } else { sx = -half; sz = t; }
      var top = hAt(sx, sz);
      for (var r = 0; r < ROWS; r++) {
        var f = r / (ROWS - 1), yy = r === 0 ? top : lerp(top, H0, f) + (r < ROWS - 1 ? (fbm(sx * 1.7 + r, sz * 1.7) - .5) * .1 : 0);
        sPos[v * 3] = sx; sPos[v * 3 + 1] = yy; sPos[v * 3 + 2] = sz; sUV[v * 2] = (k / N) * 2 + side; sUV[v * 2 + 1] = (yy - H0) / 3.4; v++;
      }
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.uv.needsUpdate = true; sGeo.computeVertexNormals();
    placeOnGround();
  }

  /* ombra morbida sotto il plastico */
  var shC = document.createElement("canvas"); shC.width = shC.height = 256;
  (function () { var g = shC.getContext("2d"), gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(40,45,28,.5)"); gr.addColorStop(1, "rgba(40,45,28,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); })();
  var shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false }));
  shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = H0 - 1.3; scene.add(shadowPlane);

  /* ---------------- materiali ---------------- */
  [bark, endGrain, plankTex, stoneTex].forEach(function (t) { t.encoding = THREE.sRGBEncoding; });
  var barkM = new THREE.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: .02, roughness: .92 });
  var logMats = [barkM, new THREE.MeshStandardMaterial({ map: endGrain, roughness: .8 }), new THREE.MeshStandardMaterial({ map: endGrain, roughness: .8 })];
  var plankM = new THREE.MeshStandardMaterial({ map: plankTex, bumpMap: plankTex, bumpScale: .01, roughness: .75 });
  var trunkM = new THREE.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: .02, roughness: 1 });
  var foliageM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .7 });

  /* chiome e cespugli: sfere deformate con colori sfumati */
  function blob(r, det, amp, cTop, cBot, seed) {
    var g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color(), ct = new THREE.Color(cTop), cb = new THREE.Color(cBot);
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); var n = v.clone().normalize(), d = n3(n.x * 2.2 + seed, n.y * 2.2, n.z * 2.2) - .5, d2 = n3(n.x * 6 + seed, n.y * 6, n.z * 6) - .5;
      v.addScaledVector(n, (d * amp + d2 * amp * .4) * r); p.setXYZ(i, v.x, v.y, v.z);
      c.copy(cb).lerp(ct, cl(n.y * .5 + .5 + d2 * .6, 0, 1)); c.multiplyScalar(.85 + Math.random() * .25); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  var PINE_HI = new THREE.Color(0x3d6a35);
  function pineGeo(seed) {
    var g = new THREE.ConeGeometry(.5, .75, 18, 5, true), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), v = new THREE.Vector3();
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var a = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z), d = (n3(Math.cos(a) * 2 + seed, v.y * 3, Math.sin(a) * 2) - .5); var k = 1 + d * .55 + (Math.sin(a * 9 + seed) * .08); v.x *= k; v.z *= k; if (rr > .1) v.y -= .08 * rr; p.setXYZ(i, v.x, v.y, v.z); c.set(0x1a3a20).lerp(PINE_HI, cl(v.y + .4 + d, 0, 1)).multiplyScalar(.85 + Math.random() * .3); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  var grounded = [];
  function ground(o, x, z, dy) { grounded.push({ o: o, x: x, z: z, dy: dy || 0 }); o.position.set(x, 0, z); return o; }
  function placeOnGround() { grounded.forEach(function (g) { g.o.position.y = hAt(g.x, g.z) + g.dy + (g.o.userData.lift || 0); }); }

  function pine(x, z, s) { var g = new THREE.Group(), sd = rand() * 9; var tr = new THREE.Mesh(new THREE.CylinderGeometry(.04, .08, .9, 8), trunkM); tr.position.y = .45; tr.castShadow = true; g.add(tr);
    for (var i = 0; i < 5; i++) { var c = new THREE.Mesh(pineGeo(sd + i), foliageM); var sc2 = 1.05 - i * .17; c.scale.set(sc2, 1, sc2); c.position.y = .55 + i * .32; c.rotation.y = rand() * 6; c.castShadow = true; g.add(c); }
    g.scale.setScalar(s); g.rotation.y = rand() * 6; island.add(g); return ground(g, x, z); }
  function leafy(x, z, s, light) { var g = new THREE.Group(), sd = rand() * 9;
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(.045, .09, .75, 8), trunkM); tr.position.y = .37; tr.castShadow = true; g.add(tr);
    [[0, .95, 0, .48], [.26, .82, .12, .34], [-.24, .86, -.1, .36], [.05, 1.2, .06, .32], [-.1, .9, .25, .28]].forEach(function (b, i) {
      var m = new THREE.Mesh(blob(b[3], coarse ? 3 : 4, .35, light ? 0x7fa64a : 0x5b8a3a, light ? 0x3b5f25 : 0x2c4a1f, sd + i), foliageM); m.position.set(b[0], b[1], b[2]); m.castShadow = true; m.receiveShadow = true; g.add(m); });
    g.scale.setScalar(s); g.rotation.y = rand() * 6; island.add(g); return ground(g, x, z); }
  [[-2.6, -2.6, 1.15], [-1.7, -2.75, .95], [-.6, -2.7, 1.2], [.6, -2.75, 1], [1.7, -2.6, 1.1], [2.65, -2.7, .9], [2.7, -1.6, .8], [-2.7, -1.5, .85]].forEach(function (p, i) { if (i % 3 === 1) leafy(p[0], p[1], p[2]); else pine(p[0], p[1], p[2]); });

  /* rovi e sterpaglie */
  var brush = [];
  for (i = 0; i < 46; i++) {
    var bx = (rand() - .5) * 5.4, bz = -2.2 + rand() * 4.9, dryB = rand() > .45;
    var b = new THREE.Mesh(blob(.18 + rand() * .2, 2, .45, dryB ? 0x8f8a4a : 0x5c7a35, dryB ? 0x4f4a26 : 0x2e4420, rand() * 9), foliageM);
    b.scale.set(1, .55 + rand() * .35, 1); b.rotation.y = rand() * 6; b.castShadow = true; island.add(b); ground(b, bx, bz, .04);
    b.userData.d = rand(); b.userData.s = b.scale.clone(); brush.push(b);
  }
  var fallen = [];
  [[1.2, .4, .3], [-1.4, -1.2, -.6]].forEach(function (f) { var m = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, 1.3, 14), logMats); m.rotation.set(0, f[2], Math.PI / 2); m.castShadow = true; island.add(m); ground(m, f[0], f[1], .1); fallen.push(m); });

  /* erba: migliaia di fili che ondeggiano (secca e alta sul versante incolto, prato fitto dopo) */
  var U = { time: { value: 0 }, mow: { value: 0 } };
  function grassMesh(count, hMin, hMax, colA, colB, pick, grow) {
    var bg = new THREE.PlaneGeometry(.035, 1, 1, 4); bg.translate(0, .5, 0);
    var bp = bg.attributes.position, bc = new Float32Array(bp.count * 3), nrm = bg.attributes.normal;
    for (var i = 0; i < bp.count; i++) { var y = bp.getY(i); bp.setX(i, bp.getX(i) * (1 - y * .92)); bp.setZ(i, y * y * .12); var k = .45 + y * .55; bc[i * 3] = k; bc[i * 3 + 1] = k; bc[i * 3 + 2] = k; nrm.setXYZ(i, 0, 1, 0); }
    bg.setAttribute("color", new THREE.BufferAttribute(bc, 3));
    var u = { value: 0 }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85, envMapIntensity: .6 });
    var growExpr = grow ? "clamp((uGrow - (ip.x + 3.0)) / 1.2, 0., 1.)" : "uGrow";
    mat.customProgramCacheKey = function () { return "grass-" + (grow ? "sweep" : "uni"); };
    mat.onBeforeCompile = function (sh) { sh.uniforms.uTime = U.time; sh.uniforms.uGrow = u; sh.uniforms.uMow = U.mow;
      sh.vertexShader = "uniform float uTime;uniform float uGrow;uniform float uMow;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vec4 ip = instanceMatrix * vec4(0.,0.,0.,1.);\n float gg = " + growExpr + ";\n float hh = position.y; transformed.y *= max(gg,0.001) * (1. - uMow * " + (grow ? ".38" : "0.") + "); transformed.x *= min(1., gg*3.);\n float w = sin(uTime*1.7 + ip.x*1.4 + ip.z*.8)*.6 + sin(uTime*3.3 + ip.x*4.1 + ip.z*3.3)*.25;\n transformed.x += w*hh*hh*.16; transformed.z += w*hh*hh*.08;"); };
    var m = new THREE.InstancedMesh(bg, mat, count), d = new THREE.Object3D(), c = new THREE.Color(), ca = new THREE.Color(colA), cb = new THREE.Color(colB), n = 0, tries = 0;
    while (n < count && tries < count * 8) { tries++; var x = (rand() - .5) * (S - .08), z = (rand() - .5) * (S - .08); if (!pick(x, z)) continue;
      d.position.set(x, 0, z); d.rotation.set((rand() - .5) * .3, rand() * 6.28, (rand() - .5) * .3); var hh = hMin + rand() * (hMax - hMin); d.scale.set(1 + rand() * .6, hh, 1); d.updateMatrix(); m.setMatrixAt(n, d.matrix);
      c.copy(ca).lerp(cb, rand()).multiplyScalar(.8 + rand() * .35); m.setColorAt(n, c); m.userData.pts = m.userData.pts || []; m.userData.pts.push([x, z, hh]); n++; }
    m.count = n; m.receiveShadow = true; m.frustumCulled = false; m.userData.u = u; island.add(m); return m;
  }
  function onPath(x, z) { for (var i = 0; i < pathPts.length; i++) { var p = pathPts[i]; if ((x - p.x) * (x - p.x) + (z - p.y) * (z - p.y) < .1) return true; } return false; }
  function onDeck(x, z) { return x > -2.7 && x < -.8 && z > .5 && z < 1.85; }
  var pathPts = [];
  (function () { var P0 = [1.5, 2.85], P1 = [1.2, 1.2], P2 = [-.4, .9], P3 = [-.9, .15]; for (var t = 0; t <= 1.0001; t += 1 / 13) { var u = 1 - t; pathPts.push(new THREE.Vector2(u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1])); } })();
  var wildGrass = grassMesh(coarse ? 4500 : 9000, .16, .42, 0xa89a5a, 0x6f7f3c, function (x, z) { return fbm(x * 1.1 + 7, z * 1.1) > .38; }, false);
  var lawnGrass = grassMesh(coarse ? 11000 : 26000, .07, .16, 0x4f8a2e, 0x86ab4a, function (x, z) { return Math.abs(z - WALLZ) > .26 && !onPath(x, z) && !onDeck(x, z) && !(z < -.8 && z > -2.3 && x < 1.3 && x > -2.6 && ((z + 1.0) / -.28) % 1 < .45); }, true);
  function placeGrass(m, tt) { var d = new THREE.Object3D(), mm = new THREE.Matrix4(); m.userData.pts.forEach(function (p, i) { m.getMatrixAt(i, mm); mm.decompose(d.position, d.quaternion, d.scale); d.position.y = lerp(hNat(p[0], p[1]), hTer(p[0], p[1]), tt) - .01; d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; }
  placeGrass(wildGrass, 0); placeGrass(lawnGrass, 1);

  /* palificata */
  var stakes = [], logs = [];
  for (i = 0; i < 12; i++) { var st = new THREE.Mesh(new THREE.CylinderGeometry(.065, .075, 1.5, 14), logMats); st.castShadow = true; st.receiveShadow = true; st.position.set(-2.75 + i * .5, LOW + .7, WALLZ + .1); st.rotation.y = rand() * 6; st.userData.y = st.position.y; island.add(st); stakes.push(st); }
  for (i = 0; i < 4; i++) { var lg = new THREE.Mesh(new THREE.CylinderGeometry(.11 + rand() * .015, .11, 5.95, 18), logMats); lg.rotation.z = Math.PI / 2; lg.rotation.x = rand() * 6; lg.castShadow = true; lg.receiveShadow = true; lg.position.set(0, LOW + .2 + i * .3, WALLZ + .2); lg.userData.y = lg.position.y; island.add(lg); logs.push(lg); }

  /* vialetto: pietre irregolari */
  var pavers = [];
  pathPts.forEach(function (p, i) {
    [-.17, .17].forEach(function (off, j) {
      var nx = i < pathPts.length - 1 ? pathPts[i + 1].x - p.x : p.x - pathPts[i - 1].x, nz = i < pathPts.length - 1 ? pathPts[i + 1].y - p.y : p.y - pathPts[i - 1].y, l = Math.hypot(nx, nz) || 1;
      var px = p.x + (-nz / l) * off + (rand() - .5) * .05, pz = p.y + (nx / l) * off + (rand() - .5) * .05;
      var g = new THREE.CylinderGeometry(.16, .17, .06, 9, 1), gp = g.attributes.position, jit = []; for (var q = 0; q < 10; q++) jit.push(.75 + rand() * .3);
      for (q = 0; q < gp.count; q++) { var ax = gp.getX(q), az = gp.getZ(q), an = Math.atan2(az, ax), seg = Math.round(((an + Math.PI) / (2 * Math.PI)) * 9) % 9; gp.setX(q, ax * jit[seg]); gp.setZ(q, az * jit[seg] * .85); if (gp.getY(q) > 0) gp.setY(q, gp.getY(q) + (rand() - .5) * .012); }
      g.computeVertexNormals();
      var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: .01, color: new THREE.Color().setHSL(.1, .12 + rand() * .1, .62 + rand() * .14), roughness: .9 }));
      m.rotation.y = rand() * 6; m.castShadow = true; m.receiveShadow = true;
      island.add(ground(m, px, pz, .02)); m.userData.k = (i * 2 + j) / (pathPts.length * 2); pavers.push(m);
    });
  });

  /* pergolato con pedana e panchina */
  var pergola = new THREE.Group(); island.add(pergola); ground(pergola, -1.75, 1.15, 0);
  var posts = [], beams = [], slats = [], planks = [];
  [[-.75, -.6], [.75, -.6], [-.75, .6], [.75, .6]].forEach(function (p) { var m = new THREE.Mesh(new THREE.BoxGeometry(.11, 1.4, .11), plankM); m.position.set(p[0], .7, p[1]); m.castShadow = true; pergola.add(m); posts.push(m); });
  [-.6, .6].forEach(function (z) { var m = new THREE.Mesh(new THREE.BoxGeometry(1.85, .12, .08), plankM); m.position.set(0, 1.42, z); m.castShadow = true; pergola.add(m); beams.push(m); });
  for (i = 0; i < 9; i++) { var s2 = new THREE.Mesh(new THREE.BoxGeometry(.06, .07, 1.6), plankM); s2.position.set(-.82 + i * .205, 1.51, 0); s2.castShadow = true; pergola.add(s2); slats.push(s2); }
  for (i = 0; i < 8; i++) { var pl = new THREE.Mesh(new THREE.BoxGeometry(1.75, .045, .165), plankM); pl.position.set(0, .03, -.62 + i * .178); pl.receiveShadow = true; pl.castShadow = true; pergola.add(pl); planks.push(pl); }
  var bench = new THREE.Mesh(new THREE.BoxGeometry(.9, .06, .32), plankM); bench.position.set(0, .36, .1); bench.castShadow = true; pergola.add(bench);
  var benchL = [-.36, .36].map(function (x) { var m = new THREE.Mesh(new THREE.BoxGeometry(.06, .33, .28), plankM); m.position.set(x, .18, .1); m.castShadow = true; pergola.add(m); return m; });
  // rampicante sul pergolato
  var vine = new THREE.Group(); pergola.add(vine);
  [-.75, .75].forEach(function (x) { for (var k = 0; k < 4; k++) { var vb = new THREE.Mesh(blob(.08, 2, .5, 0x6f9a3e, 0x2f4d1f, rand() * 9), foliageM); vb.position.set(x + .05, .25 + k * .33, -.6 + (rand() - .5) * .08); vine.add(vb); } });

  /* giardino: alberelli, siepi, fiori a gruppi, lavanda */
  var young = [[.3, 2.3, .55], [2.4, .9, .6], [-.2, -1.6, .62], [-2.2, -1.9, .5]].map(function (p) { var t = leafy(p[0], p[1], p[2], true); t.userData.s = p[2]; t.scale.setScalar(.001); return t; });
  var hedges = [], hedgeSpots = [];
  for (i = 0; i < 16; i++) { var hx = -2.75 + i * .21; if (hx > .95 && hx < 2) continue; hedgeSpots.push([hx, 2.78]); }
  for (i = 0; i < 12; i++) hedgeSpots.push([2.78, 2.45 - i * .21]);
  hedgeSpots.forEach(function (h, k) { var m = new THREE.Mesh(blob(.2, coarse ? 2 : 3, .25, 0x4f7f33, 0x223d18, k), foliageM); m.scale.set(1, 1.05, 1); m.castShadow = true; m.receiveShadow = true; island.add(ground(m, h[0], h[1], .16)); m.userData.k = k / hedgeSpots.length; m.scale.setScalar(.001); hedges.push(m); });
  // fiori: aiuole davanti e attorno al pergolato
  var FL = coarse ? 260 : 420, flGeo = new THREE.SphereGeometry(.04, 8, 6); flGeo.scale(1, .6, 1);
  var flowers = new THREE.InstancedMesh(flGeo, new THREE.MeshStandardMaterial({ roughness: .6 }), FL), flData = [], fcols = [0xe46f9d, 0xf3cf3e, 0xfaf7f0, 0xa07ad6, 0xef8a4a, 0xd94a4a];
  var beds = [[-1.2, 2.45, .9, .32], [.2, 2.5, .5, .25], [-2.5, .25, .35, .7], [-.55, 1.85, .35, .3], [2.3, 2.3, .35, .5]];
  for (i = 0; i < FL; i++) { var bd = beds[i % beds.length], fx = bd[0] + (rand() - .5) * 2 * bd[2], fz = bd[1] + (rand() - .5) * 2 * bd[3]; if (i % 9 === 0) { fx = (rand() - .5) * 5.4; fz = .1 + rand() * 2.6; if (onPath(fx, fz) || onDeck(fx, fz)) { fx = bd[0]; fz = bd[1]; } }
    flData.push({ x: fx, z: fz, d: Math.hypot(fx - 1, fz - 1.5) / 4 + rand() * .15, s: .7 + rand() * .7 }); flowers.setColorAt(i, new THREE.Color(fcols[(i * 7 + (rand() * 2 | 0)) % fcols.length])); }
  island.add(flowers);
  // lavanda: cespuglio grigio-verde + spighe viola
  var lavPlants = []; for (var rw = 0; rw < 4; rw++) for (var cc = 0; cc < 9; cc++) lavPlants.push({ x: -2.3 + cc * .4 + (rw % 2) * .2, z: -1.0 - rw * .32, d: (cc / 9) * .5 + rw * .08 });
  var lavBush = new THREE.InstancedMesh(blob(.15, 2, .3, 0x8ea383, 0x4e6146, 3), foliageM, lavPlants.length);
  var SP = 11, spGeo = new THREE.CylinderGeometry(.012, .02, .2, 5); spGeo.translate(0, .1, 0);
  var lavSpikes = new THREE.InstancedMesh(spGeo, new THREE.MeshStandardMaterial({ color: 0x7d5fbf, roughness: .8 }), lavPlants.length * SP);
  var spikeDir = []; for (i = 0; i < lavPlants.length * SP; i++) spikeDir.push([(rand() - .5) * .7, rand() * 6.28, .7 + rand() * .6, (rand() - .5) * .12, (rand() - .5) * .12]);
  lavBush.castShadow = true; island.add(lavBush); island.add(lavSpikes);
  var dm = new THREE.Object3D();
  function updateFlowers(prog) { for (var i = 0; i < flData.length; i++) { var d = flData[i], k = cl((prog - (d.x + 3) - .3 - d.d * .5) / .8, 0, 1), e = 1 - Math.pow(1 - k, 3); dm.position.set(d.x, hAt(d.x, d.z) + .1 * e + .05, d.z); dm.rotation.set(0, i, 0); dm.scale.setScalar(Math.max(.001, e * d.s)); dm.updateMatrix(); flowers.setMatrixAt(i, dm.matrix); } flowers.instanceMatrix.needsUpdate = true; }
  function updateLav(prog) {
    lavPlants.forEach(function (pl, i) { var k = cl((prog - (pl.x + 3) - .2 - pl.d * .4) / .8, 0, 1), e = 1 - Math.pow(1 - k, 3), y = hAt(pl.x, pl.z);
      dm.position.set(pl.x, y + .06, pl.z); dm.rotation.set(0, i, 0); dm.scale.set(Math.max(.001, e), Math.max(.001, e * .75), Math.max(.001, e)); dm.updateMatrix(); lavBush.setMatrixAt(i, dm.matrix);
      for (var s = 0; s < SP; s++) { var sd = spikeDir[i * SP + s]; dm.position.set(pl.x + sd[3], y + .12 * e, pl.z + sd[4]); dm.rotation.set(sd[0], sd[1], 0); dm.scale.set(1, Math.max(.001, e * sd[2] * 1.6), 1); dm.updateMatrix(); lavSpikes.setMatrixAt(i * SP + s, dm.matrix); } });
    lavBush.instanceMatrix.needsUpdate = true; lavSpikes.instanceMatrix.needsUpdate = true;
  }

  /* api */
  var beeTex = canvasTex(128, 32, function (g) { g.fillStyle = "#e9b52b"; g.fillRect(0, 0, 128, 32); g.fillStyle = "#24190f"; [30, 62, 94].forEach(function (s) { g.fillRect(s, 0, 14, 32); }); g.fillRect(118, 0, 10, 32); }); beeTex.encoding = THREE.sRGBEncoding;
  function makeBee() {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshStandardMaterial({ map: beeTex, roughness: .9 })); body.scale.set(1.55, 1, 1); body.rotation.y = Math.PI / 2; g.add(body);
    var head = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), new THREE.MeshStandardMaterial({ color: 0x24190f, roughness: .6 })); head.position.z = .11; g.add(head);
    var wm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .4, roughness: .1, metalness: .1, side: THREE.DoubleSide, depthWrite: false });
    var w1 = new THREE.Mesh(new THREE.CircleGeometry(.07, 16), wm); w1.scale.set(.55, 1, 1); w1.position.set(.045, .06, -.01); var w2 = w1.clone(); w2.position.x = -.045; g.add(w1); g.add(w2); g.userData.w = [w1, w2];
    scene.add(g); return g;
  }
  var NB = coarse ? 22 : 34, bees = [];
  for (i = 0; i < NB; i++) { var bb = makeBee(); bb.scale.setScalar(1.35); bb.position.set((rand() - .5) * 4, 2.5 + rand(), (rand() - .5) * 4); bb.userData.o = rand() * 10; bb.userData.r = .6 + rand() * 1.6; bb.userData.sp = .6 + rand() * .7; bees.push(bb); }

  /* lavori dello sciame: ogni oggetto viene portato in volo (o portato via) dalle api */
  var V3 = THREE.Vector3, jobs = [];
  function job(o, a, b, from, endFn, offs, opt) { opt = opt || {}; jobs.push({ o: o, a: a, b: b, from: from, end: endFn, offs: offs || [new V3()], lift: opt.lift || .14, remove: !!opt.remove, parent: opt.parent || null, rot0: o.rotation.clone(), spin: opt.spin || 0 }); }
  // rovi e tronchi caduti: portati via verso il bosco
  grounded = grounded.filter(function (g) { return brush.indexOf(g.o) < 0 && fallen.indexOf(g.o) < 0 && pavers.indexOf(g.o) < 0; });
  brush.forEach(function (b, i) { var st = new V3(b.position.x, hNat(b.position.x, b.position.z) + .04, b.position.z), away = new V3(st.x * .5 + (i % 2 ? 6 : -6), 4.5 + rand() * 1.5, -4 - rand() * 2), a = .16 + b.userData.d * .075;
    b.position.copy(st); job(b, a, a + .03, away, function () { return st; }, [new V3()], { remove: true, lift: .2 * b.userData.s.y }); });
  fallen.forEach(function (f, i) { var st = new V3(f.position.x, hNat(f.position.x, f.position.z) + .1, f.position.z), a = .18 + i * .02;
    job(f, a, a + .04, new V3(-6, 5, -3), function () { return st; }, [new V3(-.45, 0, 0), new V3(.45, 0, 0)], { remove: true }); });
  // palificata: pali e tronchi arrivano in volo dal bosco
  stakes.forEach(function (s, i) { var e = new V3(s.position.x, s.userData.y, s.position.z), a = .235 + i * .0045; job(s, a, a + .03, new V3(-6.5, 4, -2.5 + rand()), function () { return e; }, [new V3()], { lift: .85 }); });
  logs.forEach(function (l, i) { var e = new V3(0, l.userData.y, l.position.z), a = .29 + i * .016; job(l, a, a + .04, new V3(i % 2 ? 7 : -7, 4.2, -1.5), function () { return e; }, [new V3(-2.2, 0, 0), new V3(0, 0, 0), new V3(2.2, 0, 0)], { lift: .2 }); });
  // vialetto: una pietra alla volta
  pavers.forEach(function (m) { var gx = m.position.x, gz = m.position.z, a = .40 + m.userData.k * .095; job(m, a, a + .028, new V3(5.5, 3.2, 4.5), function () { return new V3(gx, hAt(gx, gz) + .02, gz); }, [new V3()], { lift: .1, spin: 2 }); });
  // pedana e pergolato: assi, pali, travi, listelli, panchina
  var PG = function () { return pergola.position; };
  function pj(m, a, b, offs, lift) { var e = m.position.clone(); job(m, a, b, new V3(-4.2, 3, 1.5 + rand()), function () { return e; }, offs, { parent: pergola, lift: lift || .1 }); }
  planks.forEach(function (m, i) { pj(m, .44 + i * .006, .465 + i * .006, [new V3(-.6, 0, 0), new V3(.6, 0, 0)]); });
  posts.forEach(function (m, i) { pj(m, .485 + i * .006, .51 + i * .006, [new V3()], .78); });
  beams.forEach(function (m, i) { pj(m, .515 + i * .008, .54 + i * .008, [new V3(-.6, 0, 0), new V3(.6, 0, 0)]); });
  slats.forEach(function (m, i) { pj(m, .53 + i * .003, .55 + i * .003, [new V3()]); });
  pj(bench, .552, .565, [new V3(-.3, 0, 0), new V3(.3, 0, 0)]); benchL.forEach(function (m) { pj(m, .55, .562, [new V3()], .2); });

  var tmpV = new V3(), tmpW = new V3(), ctrl = new V3(), slots = [];
  function runJobs(P) {
    slots.length = 0;
    for (var j = 0; j < jobs.length; j++) {
      var jb = jobs[j], k = sm(jb.a, jb.b, P), e = jb.remove ? k : k, end = jb.end();
      var A = jb.remove ? end : jb.from, B = jb.remove ? jb.from : end;
      var u = jb.remove ? e : e;
      ctrl.copy(A).add(B).multiplyScalar(.5); ctrl.y += 1.4;
      // curva di volo (quadratica): parte, sale, scende al suo posto
      tmpV.copy(A).multiplyScalar((1 - u) * (1 - u)).addScaledVector(ctrl, 2 * (1 - u) * u).addScaledVector(B, u * u);
      var o = jb.o;
      if (jb.parent) o.position.copy(tmpV).sub(jb.parent.position); else o.position.copy(tmpV);
      var carrying = jb.remove ? (k > .001 && k < .999) : (k > .001 && k < .995);
      o.visible = jb.remove ? k < .999 : k > .001;
      o.rotation.copy(jb.rot0); if (jb.spin && carrying) o.rotation.y += (1 - u) * jb.spin;
      if (carrying) for (var q = 0; q < jb.offs.length; q++) { tmpW.copy(tmpV).add(jb.offs[q]); tmpW.y += jb.lift + .08; slots.push(tmpW.clone()); }
      else if (!jb.remove && k <= .001) o.position.copy(jb.parent ? tmpV.copy(jb.from).sub(jb.parent.position) : jb.from);
    }
  }

  /* polline nell'aria */
  var PN = 140, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN * 3);
  for (i = 0; i < PN; i++) { pp[i * 3] = (rand() - .5) * 14; pp[i * 3 + 1] = rand() * 6 - 1; pp[i * 3 + 2] = (rand() - .5) * 12; }
  pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  var pollen = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xf5dc7a, size: .035, transparent: true, opacity: .7, depthWrite: false })); scene.add(pollen);

  /* ---------------- telecamera ---------------- */
  // [progresso, azimut°, elevazione°, distanza, punto guardato]
  var V = THREE.Vector3;
  var KF = [
    [0, 38, 30, 21, new V(0, -.1, 0)], [.13, 26, 28, 19, new V(0, 0, 0)],
    [.20, -22, 22, 15.5, new V(0, .5, -.3)], [.36, -30, 19, 14, new V(0, .6, -.4)],
    [.42, 30, 38, 14.5, new V(-.5, .3, .8)], [.55, 42, 34, 14, new V(-.6, .3, .8)],
    [.60, 58, 32, 17, new V(0, .2, .2)], [.70, 72, 30, 17, new V(0, .2, .2)],
    [.76, 48, 40, 16.5, new V(.4, .3, 1.0)], [.85, 58, 36, 16, new V(.4, .3, 1.0)],
    [.88, 22, 36, 17, new V(.2, .2, .6)], [1, 15, 78, 2.4, new V(.6, .3, 1.4)]
  ];
  var cAz, cEl, cR, cT = new V();
  function camAt(p) {
    var i = 0; while (i < KF.length - 1 && p > KF[i + 1][0]) i++;
    var a = KF[i], b = KF[Math.min(i + 1, KF.length - 1)], t = a === b ? 0 : sm(a[0], b[0], p);
    cAz = lerp(a[1], b[1], t); cEl = lerp(a[2], b[2], t); cR = lerp(a[3], b[3], t); cT.copy(a[4]).lerp(b[4], t);
  }

  /* ---------------- scorrimento ---------------- */
  var p = 0, pS = 0, mx = 0, my = 0, mxS = 0, myS = 0, vis = true, curCh = -1;
  window.addEventListener("pointermove", function (e) { mx = e.clientX / window.innerWidth - .5; my = e.clientY / window.innerHeight - .5; }, { passive: true });
  function readScroll() { var r = sec.getBoundingClientRect(), span = sec.offsetHeight - stage.clientHeight; p = cl(-r.top / (span || 1), 0, 1); vis = r.bottom > 0 && r.top < window.innerHeight; document.body.classList.toggle("a3d-on", r.bottom > window.innerHeight * .5); }
  window.addEventListener("scroll", readScroll, { passive: true });
  var W = 1, Hh = 1;
  function size() {
    mob = isMob(); W = stage.clientWidth; Hh = stage.clientHeight; R.setSize(W, Hh, false); cam.aspect = W / Hh; cam.fov = mob ? 44 : 32;
    // il plastico sta a destra del testo (computer) o in alto (telefono)
    if (mob) cam.setViewOffset(W, Hh, 0, Hh * .17, W, Hh); else cam.setViewOffset(W, Hh, -W * .17, 0, W, Hh);
    cam.updateProjectionMatrix();
  }
  var lastW = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth === lastW && coarse) return; lastW = window.innerWidth; size(); readScroll(); });
  size(); readScroll(); updateTerrain();

  var clock = new THREE.Clock(), beePrev = new V(), look = new V();
  function frame() {
    requestAnimationFrame(frame);
    if (!vis || document.hidden) return;
    var dt = Math.min(.1, clock.getDelta()), t = clock.elapsedTime, k1 = 1 - Math.exp(-dt * 5.5), k2 = 1 - Math.exp(-dt * 3);
    pS += (p - pS) * k1; if (Math.abs(p - pS) < .0004) pS = p; mxS += (mx - mxS) * k2; myS += (my - myS) * k2;
    var P = pS;

    // 1 · pulizia, terrazze e palificata (le api portano via i rovi e costruiscono)
    var clean = sm(.16, .25, P);
    wildGrass.userData.u.value = 1 - clean; wildGrass.visible = clean < .999;
    T = sm(.22, .33, P);
    // 3 · giardino: lo sciame passa come una seminatrice, il prato cresce dietro di lui
    var sweep = sm(.57, .70, P) * 7.4; G = sweep;
    // 4 · manutenzione: siepi potate e prato falciato a righe
    Mw = sm(.76, .84, P); U.mow.value = Mw;
    updateTerrain(); placeOnGround();
    runJobs(P);
    young.forEach(function (y, i) { var k = cl((sweep - (y.position.x + 3) - .2) / 1, 0, 1), e = 1 - Math.pow(1 - k, 3); y.scale.setScalar(Math.max(.001, e * y.userData.s * lerp(1.12, 1, Mw))); y.visible = k > .001; });
    hedges.forEach(function (h, i) { var k = cl((sweep - (h.position.x + 3) - .1) / .8, 0, 1), e = 1 - Math.pow(1 - k, 3), trim = sm(.76 + h.userData.k * .06, .79 + h.userData.k * .06, P);
      h.scale.set(Math.max(.001, e * lerp(1.22, .98, trim)), Math.max(.001, e * lerp(1.45, .92, trim)), Math.max(.001, e * lerp(1.22, .98, trim))); h.visible = k > .001; });
    lawnGrass.userData.u.value = sweep; lawnGrass.visible = sweep > .001;
    flowers.visible = sweep > .3; if (flowers.visible && Math.abs(sweep - (flowers.userData.l || -1)) > .004) { flowers.userData.l = sweep; updateFlowers(sweep); }
    lavBush.visible = lavSpikes.visible = sweep > .3; if (lavBush.visible && Math.abs(sweep - (lavBush.userData.l || -1)) > .004) { lavBush.userData.l = sweep; updateLav(sweep); }
    var vk = cl((sweep - 1.3) / 1.2, 0, 1); vine.visible = vk > .01; vine.scale.setScalar(Math.max(.001, vk));

    // lo sciame: chi trasporta segue il proprio carico, gli altri volano in formazione
    var kb = 1 - Math.exp(-dt * 5), kc = 1 - Math.exp(-dt * 18), mowU = sm(.76, .86, P);
    for (i = 0; i < bees.length; i++) {
      var b = bees[i], ud = b.userData, ph = t * ud.sp + ud.o, carrier = i < slots.length, tg = tmpW;
      if (carrier) { tg.copy(slots[i]); tg.x += Math.sin(t * 9 + i) * .02; tg.y += Math.sin(t * 13 + i) * .02; }
      else if (P > .565 && P < .72) { // seminatrice: una fila che attraversa il plastico
        var zz = -2.7 + (i / bees.length) * 5.4, xx = sweep - 3 - .2 + Math.sin(ph * 2) * .18; tg.set(xx, hAt(cl(xx, -2.9, 2.9), zz) + .45 + Math.sin(ph * 3) * .12, zz + Math.sin(ph) * .1);
      } else if (P > .74 && P < .87) { // manutenzione: metà sulle siepi, metà falcia il prato a zig-zag
        if (i % 2) { var hs = hedges[(i * 3 + ((t * 2) | 0)) % hedges.length]; tg.copy(hs.position); tg.y += .45 + Math.sin(ph * 4) * .08; tg.x += Math.sin(ph * 2) * .15; }
        else { var lane = Math.floor(mowU * 8), fr = (mowU * 8) % 1, lx = -2.6 + lane * .7 + (i % 3) * .12, lz = lane % 2 ? lerp(2.6, .1, fr) : lerp(.1, 2.6, fr); tg.set(lx, hAt(lx, lz) + .35 + Math.sin(ph * 5) * .05, lz + (i % 5) * .1); }
      } else { // nuvola che lavora sopra il plastico
        var cy = P < .14 ? 2.6 : P > .87 ? 3.2 : 2.3, rr = ud.r * (P < .14 ? 1.5 : 1.1);
        tg.set(Math.cos(ph * .7) * rr, cy + Math.sin(ph * 1.3) * .45, Math.sin(ph * .9) * rr * .85);
      }
      beePrev.copy(b.position); b.position.lerp(tg, carrier ? kc : kb);
      look.subVectors(b.position, beePrev); if (look.lengthSq() > 1e-7) { look.multiplyScalar(30).add(b.position); b.lookAt(look); }
      ud.w[0].rotation.z = Math.sin(t * 62 + i) * .9; ud.w[1].rotation.z = -Math.sin(t * 62 + i) * .9;
      b.visible = P < .975;
    }
    pollen.rotation.y = t * .02; pollen.position.y = Math.sin(t * .3) * .2;

    U.time.value = t;
    // ombre: ricalcolate solo quando la scena cambia
    if (shadowDirty || Math.abs(P - (R.userData_lastP || -1)) > .0012) { R.shadowMap.needsUpdate = true; R.userData_lastP = P; shadowDirty = false; }

    // telecamera
    camAt(P);
    var az = (cAz + mxS * 10) * Math.PI / 180, el = (cEl - myS * 5) * Math.PI / 180, r = cR * (mob ? lerp(1.25, 1.75, sm(.14, .2, P)) : 1) * (mob && P > .95 ? .7 : 1);
    cam.position.set(cT.x + r * Math.sin(az) * Math.cos(el), cT.y + r * Math.sin(el), cT.z + r * Math.cos(az) * Math.cos(el));
    cam.lookAt(cT);
    fade.style.opacity = sm(.93, .985, P).toFixed(3);
    R.render(scene, cam);

    // testi
    var on = -1;
    chEls.forEach(function (el, i) {
      var c = CH[i], fin = sm(c.a, c.a + .03, P), fo = i === CH.length - 1 ? sm(.93, .96, P) : sm(c.b, c.b + .03, P), o = i === 0 ? 1 - sm(.09, .12, P) : fin * (1 - fo);
      el.style.opacity = o.toFixed(3);
      var dy = ((1 - fin) * 30 - fo * 30 + (i === 0 ? -(1 - o) * 30 : 0)).toFixed(1);
      el.style.transform = mob ? "translateY(" + dy + "px)" : "translateY(calc(-50% + " + dy + "px))";
      el.classList.toggle("on", o > .5); if (o > .5) on = i;
    });
    if (on >= 0 && on !== curCh) { curCh = on; barN.textContent = "0" + (on + 1) + " / 06"; }
    barB.style.transform = "scaleX(" + P.toFixed(4) + ")";
    hint.style.opacity = P > .02 ? 0 : 1;
  }
  frame();
})();
