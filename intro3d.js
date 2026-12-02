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
    { a: 0, b: .12, k: "Ape Attiva · Bargagli (GE)", h: "La natura ha valore. <em>Noi le diamo forma.</em>", p: "Terreni, legno e verde. Scorri e guarda come trasformiamo uno spazio esterno, passo dopo passo." },
    { a: .16, b: .36, k: "01 · Territorio", h: "Recuperiamo <em>il terreno</em>.", p: "Pulizia e sistemazione dei terreni, palificate e opere di contenimento, interventi forestali: il versante torna sicuro e utilizzabile." },
    { a: .40, b: .55, k: "02 · Esterni", h: "Diamo forma <em>agli spazi</em>.", p: "Pavimentazioni esterne, vialetti e strutture in legno, con materiali che dialogano con il paesaggio." },
    { a: .58, b: .70, k: "03 · Giardini", h: "Facciamo crescere <em>il verde</em>.", p: "Nuovi giardini, riqualificazione di quelli esistenti e programmi di manutenzione su misura." },
    { a: .74, b: .85, k: "Dal 2017", h: "Nati per <em>proteggere le api</em>.", p: "Ape Attiva nasce per la salvaguardia delle api. Lo stesso rispetto per la natura lo portiamo in ogni intervento." },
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
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; // colori fedeli (niente effetto slavato)
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  function isMob() { return window.innerWidth < 760 || (window.innerHeight > window.innerWidth * 1.05 && window.innerWidth < 1180); }
  var mob = isMob();
  var R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.4 : 1.6));
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = !coarse; R.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene();
  var cam = new THREE.PerspectiveCamera(32, 1, .1, 120);

  scene.add(new THREE.HemisphereLight(0xfff3dc, 0x4a5a3c, 1.1));
  var sun = new THREE.DirectionalLight(0xffe9c9, 2.4); sun.position.set(6, 10, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536); var sc = sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 30; sun.shadow.bias = -.0008; sun.shadow.radius = 4;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(0xdfe9ff, .35); fill.position.set(-6, 4, -3); scene.add(fill);

  function noise2(x, y) { // rumore morbido deterministico
    function h(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return h(i, j) * (1 - fx) * (1 - fy) + h(i + 1, j) * fx * (1 - fy) + h(i, j + 1) * (1 - fx) * fy + h(i + 1, j + 1) * fx * fy;
  }
  function fbm(x, y) { return noise2(x, y) * .55 + noise2(x * 2.1 + 5, y * 2.1 + 3) * .3 + noise2(x * 4.3 + 9, y * 4.3 + 1) * .15; }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(a, b, v) { var x = cl((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  var rand = (function () { var s = 7; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();

  /* ---------------- il plastico: terreno ---------------- */
  var S = 6, H0 = -1.5, N = 84, WALLZ = -.45, LOW = .25, HIGH = 1.45;
  function hNat(x, z) { var s = sm(3, -3, z); return .12 + 1.55 * s + (fbm(x * .55 + 3, z * .55) - .5) * .55; }
  function hTer(x, z) {
    var lo = LOW + (fbm(x * .8, z * .8) - .5) * .05, hi = HIGH + (3 - (z + 3)) * .03 + (fbm(x * .8 + 4, z * .8) - .5) * .06;
    return lerp(lo, hi, sm(WALLZ + .12, WALLZ - .12, z));
  }
  var T = 0, G = 0; // T: terreno sistemato a terrazze, G: giardino rigoglioso
  function hAt(x, z) { return lerp(hNat(x, z), hTer(x, z), T); }

  var C = {
    dirt: new THREE.Color(0x6b4a30), dirtFresh: new THREE.Color(0x7a5636), dry: new THREE.Color(0xa59a5c), wild: new THREE.Color(0x76874a),
    lawn: new THREE.Color(0x5f9a3f), lawn2: new THREE.Color(0x7bb052), soilTop: new THREE.Color(0x5e4430), soilMid: new THREE.Color(0x7a5a3e), rock: new THREE.Color(0x8e877c)
  };
  var tGeo = new THREE.PlaneGeometry(S, S, N, N); tGeo.rotateX(-Math.PI / 2);
  var tPos = tGeo.attributes.position, tCol = new Float32Array(tPos.count * 3); tGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
  var tN1 = new Float32Array(tPos.count); for (var i = 0; i < tPos.count; i++) tN1[i] = fbm(tPos.getX(i) * 1.3 + 11, tPos.getZ(i) * 1.3 + 2);
  var terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 }));
  terrain.receiveShadow = true; terrain.castShadow = true;
  // bordi del plastico (strati di terra)
  var sideSeg = N, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(4 * (sideSeg + 1) * 4 * 3), sCol = new Float32Array(sPos.length), sIdx = [];
  var ROWS = 4, rowY = [null, .82, .35, 0]; // frazioni di discesa: erba/terra/terra/roccia
  (function () {
    var v = 0;
    for (var side = 0; side < 4; side++) {
      for (var k = 0; k <= sideSeg; k++) for (var r = 0; r < ROWS; r++) {
        var c = r === 0 ? C.soilTop : r === 1 ? C.soilMid : r === 2 ? C.soilMid : C.rock;
        var c2 = r === 1 ? C.soilTop : c;
        sCol[v * 3] = c2.r; sCol[v * 3 + 1] = c2.g; sCol[v * 3 + 2] = c2.b; v++;
      }
      var base = side * (sideSeg + 1) * ROWS;
      for (k = 0; k < sideSeg; k++) for (r = 0; r < ROWS - 1; r++) {
        var a = base + k * ROWS + r, b = base + (k + 1) * ROWS + r;
        if (side === 0 || side === 3) sIdx.push(a, b, a + 1, b, b + 1, a + 1); else sIdx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  })();
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute("color", new THREE.BufferAttribute(sCol, 3)); sGeo.setIndex(sIdx);
  var sides = new THREE.Mesh(sGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); sides.castShadow = true;
  var bottom = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ color: 0x6f6658, roughness: 1 })); bottom.rotation.x = Math.PI / 2; bottom.position.y = H0;
  var island = new THREE.Group(); island.add(terrain); island.add(sides); island.add(bottom); scene.add(island);

  var lastT = -1, lastG = -1, tmpc = new THREE.Color();
  function updateTerrain() {
    if (Math.abs(T - lastT) < .002 && Math.abs(G - lastG) < .002) return;
    lastT = T; lastG = G;
    for (var i = 0; i < tPos.count; i++) {
      var x = tPos.getX(i), z = tPos.getZ(i), y = hAt(x, z); tPos.setY(i, y);
      var n = tN1[i], wild = n > .5 ? C.wild : C.dry;
      tmpc.copy(C.dirt).lerp(wild, cl(n * 1.6 - .1, 0, 1));                      // versante incolto
      tmpc.lerp(C.dirtFresh, T * .85);                                              // terreno ripulito
      var steep = T * sm(WALLZ + .2, WALLZ + .05, z) * sm(WALLZ - .2, WALLZ - .05, z);
      tmpc.lerp(n > .48 ? C.lawn2 : C.lawn, G * (1 - steep));                       // prato
      tCol[i * 3] = tmpc.r; tCol[i * 3 + 1] = tmpc.g; tCol[i * 3 + 2] = tmpc.b;
    }
    tPos.needsUpdate = true; tGeo.attributes.color.needsUpdate = true; tGeo.computeVertexNormals();
    var v = 0, half = S / 2;
    for (var side = 0; side < 4; side++) for (var k = 0; k <= N; k++) {
      var t = -half + S * k / N, sx, sz;
      if (side === 0) { sx = t; sz = half; } else if (side === 1) { sx = half; sz = -t; } else if (side === 2) { sx = -t; sz = -half; } else { sx = -half; sz = t; }
      var top = hAt(sx, sz);
      for (var r = 0; r < ROWS; r++) { var yy = r === 0 ? top : lerp(H0, top - .12, rowY[r]) + (r < 3 ? (fbm(sx * 2 + r, sz * 2) - .5) * .12 : 0); sPos[v * 3] = sx; sPos[v * 3 + 1] = yy; sPos[v * 3 + 2] = sz; v++; }
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.computeVertexNormals();
    placeOnGround();
  }

  /* ombra morbida sotto il plastico */
  var shC = document.createElement("canvas"); shC.width = shC.height = 256;
  (function () { var g = shC.getContext("2d"), gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(40,50,30,.45)"); gr.addColorStop(1, "rgba(40,50,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); })();
  var shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false }));
  shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = H0 - 1.3; scene.add(shadowPlane);

  /* ---------------- materiali ---------------- */
  function barkTex(base, dark) {
    var c = document.createElement("canvas"); c.width = 64; c.height = 256; var g = c.getContext("2d");
    g.fillStyle = base; g.fillRect(0, 0, 64, 256);
    for (var i = 0; i < 40; i++) { g.fillStyle = dark; g.globalAlpha = .15 + Math.random() * .25; g.fillRect(Math.random() * 64, 0, 1 + Math.random() * 3, 256); }
    g.globalAlpha = 1; var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
  }
  var woodLog = new THREE.MeshStandardMaterial({ map: barkTex("#8a5a33", "#4a2e18"), roughness: .85 });
  var woodNew = new THREE.MeshStandardMaterial({ map: barkTex("#c08a55", "#8a5a33"), roughness: .7 });
  var stone = new THREE.MeshStandardMaterial({ color: 0xb3a892, roughness: .9, flatShading: true });
  var leafM = new THREE.MeshStandardMaterial({ color: 0x4d7d36, roughness: .9, flatShading: true });
  var leafM2 = new THREE.MeshStandardMaterial({ color: 0x3f6b2e, roughness: .9, flatShading: true });
  var pineM = new THREE.MeshStandardMaterial({ color: 0x2f5a35, roughness: .9, flatShading: true });
  var trunkM = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1, flatShading: true });
  var brushM = new THREE.MeshStandardMaterial({ color: 0x6f7a3c, roughness: 1, flatShading: true });

  var grounded = []; // oggetti che seguono l'altezza del terreno: {o, x, z, dy}
  function ground(o, x, z, dy) { grounded.push({ o: o, x: x, z: z, dy: dy || 0 }); o.position.set(x, 0, z); return o; }
  function placeOnGround() { grounded.forEach(function (g) { g.o.position.y = hAt(g.x, g.z) + g.dy + (g.o.userData.lift || 0); }); }

  /* alberi del bosco (sempre presenti) */
  function pine(x, z, s) { var g = new THREE.Group(); var tr = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, .5, 6), trunkM); tr.position.y = .25; tr.castShadow = true; g.add(tr);
    for (var i = 0; i < 3; i++) { var c = new THREE.Mesh(new THREE.ConeGeometry(.5 - i * .12, .7, 7), pineM); c.position.y = .6 + i * .38; c.castShadow = true; g.add(c); } g.scale.setScalar(s); island.add(g); return ground(g, x, z); }
  function leafy(x, z, s, m) { var g = new THREE.Group(); var tr = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, .6, 6), trunkM); tr.position.y = .3; tr.castShadow = true; g.add(tr);
    [[0, .85, 0, .45], [.22, .75, .1, .32], [-.2, .78, -.08, .34], [0, 1.1, .05, .3]].forEach(function (b) { var m2 = new THREE.Mesh(new THREE.IcosahedronGeometry(b[3], 1), m || leafM); m2.position.set(b[0], b[1], b[2]); m2.castShadow = true; g.add(m2); });
    g.scale.setScalar(s); island.add(g); return ground(g, x, z); }
  [[-2.6, -2.6, 1.15], [-1.7, -2.75, .95], [-.6, -2.7, 1.2], [.6, -2.75, 1], [1.7, -2.6, 1.1], [2.65, -2.7, .9], [2.7, -1.6, .8], [-2.7, -1.5, .85]].forEach(function (p, i) { (i % 3 === 1 ? leafy : pine)(p[0], p[1], p[2], leafM2); });

  /* rovi e sterpaglie sul versante (spariscono con la pulizia) */
  var brush = [];
  for (i = 0; i < 70; i++) {
    var bx = (rand() - .5) * 5.4, bz = -2.2 + rand() * 4.9;
    var b = new THREE.Mesh(new THREE.IcosahedronGeometry(.16 + rand() * .2, 0), rand() > .4 ? brushM : leafM2);
    b.scale.set(1, .6 + rand() * .5, 1); b.rotation.y = rand() * 6; b.castShadow = true; island.add(b); ground(b, bx, bz, .05);
    b.userData.d = rand(); b.userData.s = b.scale.clone(); brush.push(b);
  }
  // tronchi caduti
  var fallen = [];
  [[1.2, .4, .3], [-1.4, -1.2, -.6]].forEach(function (f) { var m = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, 1.3, 8), woodLog); m.rotation.set(0, f[2], Math.PI / 2); m.castShadow = true; island.add(m); ground(m, f[0], f[1], .1); fallen.push(m); });

  /* palificata: pali verticali e tronchi orizzontali */
  var stakes = [], logs = [];
  for (i = 0; i < 12; i++) { var st = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, 1.5, 8), woodLog); st.castShadow = true; st.receiveShadow = true; st.position.set(-2.75 + i * .5, LOW + .7, WALLZ + .1); st.userData.y = st.position.y; island.add(st); stakes.push(st); }
  for (i = 0; i < 4; i++) { var lg = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, 5.95, 10), woodLog); lg.rotation.z = Math.PI / 2; lg.castShadow = true; lg.receiveShadow = true; lg.position.set(0, LOW + .2 + i * .3, WALLZ + .2); lg.userData.y = lg.position.y; island.add(lg); logs.push(lg); }

  /* vialetto in pietra */
  var pavers = [];
  (function () {
    var pts = [], P0 = new THREE.Vector2(1.5, 2.85), P1 = new THREE.Vector2(1.2, 1.2), P2 = new THREE.Vector2(-.4, .9), P3 = new THREE.Vector2(-.9, .15);
    for (var t = 0; t <= 1.0001; t += 1 / 13) { var u = 1 - t; pts.push(new THREE.Vector2(u * u * u * P0.x + 3 * u * u * t * P1.x + 3 * u * t * t * P2.x + t * t * t * P3.x, u * u * u * P0.y + 3 * u * u * t * P1.y + 3 * u * t * t * P2.y + t * t * t * P3.y)); }
    pts.forEach(function (p, i) {
      [-.17, .17].forEach(function (off, j) {
        var nx = i < pts.length - 1 ? pts[i + 1].x - p.x : p.x - pts[i - 1].x, nz = i < pts.length - 1 ? pts[i + 1].y - p.y : p.y - pts[i - 1].y, l = Math.hypot(nx, nz) || 1;
        var px = p.x + (-nz / l) * off + (rand() - .5) * .04, pz = p.y + (nx / l) * off + (rand() - .5) * .04;
        var g = new THREE.BoxGeometry(.3, .07, .3, 1, 1, 1);
        var m = new THREE.Mesh(g, stone); m.rotation.y = Math.atan2(nx, nz) + (rand() - .5) * .3; m.castShadow = true; m.receiveShadow = true;
        island.add(ground(m, px, pz, .03)); m.userData.k = (i * 2 + j) / (pts.length * 2); pavers.push(m);
      });
    });
  })();

  /* pergolato in legno con pedana */
  var pergola = new THREE.Group(); island.add(pergola); ground(pergola, -1.75, 1.15, 0);
  var posts = [], beams = [], slats = [], planks = [];
  [[-.75, -.6], [.75, -.6], [-.75, .6], [.75, .6]].forEach(function (p) { var m = new THREE.Mesh(new THREE.BoxGeometry(.1, 1.4, .1), woodNew); m.position.set(p[0], .7, p[1]); m.castShadow = true; pergola.add(m); posts.push(m); });
  [-.6, .6].forEach(function (z) { var m = new THREE.Mesh(new THREE.BoxGeometry(1.8, .1, .08), woodNew); m.position.set(0, 1.42, z); m.castShadow = true; pergola.add(m); beams.push(m); });
  for (i = 0; i < 8; i++) { var s2 = new THREE.Mesh(new THREE.BoxGeometry(.07, .06, 1.55), woodNew); s2.position.set(-.8 + i * .228, 1.5, 0); s2.castShadow = true; pergola.add(s2); slats.push(s2); }
  for (i = 0; i < 7; i++) { var pl = new THREE.Mesh(new THREE.BoxGeometry(1.7, .05, .19), woodNew); pl.position.set(0, .04, -.6 + i * .2); pl.receiveShadow = true; pl.castShadow = true; pergola.add(pl); planks.push(pl); }
  var bench = new THREE.Mesh(new THREE.BoxGeometry(.9, .08, .3), woodLog); bench.position.set(0, .35, .1); bench.castShadow = true; pergola.add(bench);
  var benchL = [-.35, .35].map(function (x) { var m = new THREE.Mesh(new THREE.BoxGeometry(.07, .3, .26), woodLog); m.position.set(x, .18, .1); pergola.add(m); return m; });

  /* giardino: alberelli, siepi, fiori, lavanda */
  var young = [[.3, 2.3, .55], [2.4, .9, .6], [-.2, -1.6, .62], [-2.2, -1.9, .5]].map(function (p) { var t = leafy(p[0], p[1], p[2], leafM); t.userData.s = p[2]; t.scale.setScalar(.001); return t; });
  var hedges = [];
  for (i = 0; i < 9; i++) { var hz = 2.75, hx = -2.6 + i * .42; if (hx > .9 && hx < 2) continue; var hg = new THREE.Mesh(new THREE.BoxGeometry(.4, .34, .34, 2, 2, 2), leafM2); hg.castShadow = true; island.add(ground(hg, hx, hz, .17)); hg.userData.k = i / 9; hg.scale.setScalar(.001); hedges.push(hg); }
  for (i = 0; i < 6; i++) { var hg2 = new THREE.Mesh(new THREE.BoxGeometry(.34, .34, .4, 2, 2, 2), leafM2); hg2.castShadow = true; island.add(ground(hg2, 2.78, 2.3 - i * .42, .17)); hg2.userData.k = .5 + i / 12; hg2.scale.setScalar(.001); hedges.push(hg2); }
  // fiori (istanze)
  var FL = coarse ? 170 : 260, flGeo = new THREE.IcosahedronGeometry(.055, 0), flMat = new THREE.MeshStandardMaterial({ roughness: .7, flatShading: true });
  var flowers = new THREE.InstancedMesh(flGeo, flMat, FL), flData = [], fcols = [0xe887ad, 0xf2d14b, 0xffffff, 0xa58ad8, 0xf09a5b];
  for (i = 0; i < FL; i++) {
    var fx, fz; do { fx = (rand() - .5) * 5.6; fz = -.05 + rand() * 2.9; } while ((fx < -.8 && fz > .4 && fz < 1.9 && fx > -2.7) || Math.hypot(fx - .6, fz - 1.4) < .45);
    flData.push({ x: fx, z: fz, d: Math.hypot(fx - 1, fz - 1.5) / 4 + rand() * .15, s: .7 + rand() * .7 });
    flowers.setColorAt(i, new THREE.Color(fcols[i % fcols.length]));
  }
  flowers.castShadow = false; island.add(flowers);
  // lavanda sul terrazzo alto (cara alle api)
  var LV = coarse ? 90 : 140, lvGeo = new THREE.ConeGeometry(.07, .28, 5), lvMat = new THREE.MeshStandardMaterial({ color: 0x8e72c9, roughness: .8, flatShading: true });
  var lav = new THREE.InstancedMesh(lvGeo, lvMat, LV), lvData = [];
  for (i = 0; i < LV; i++) { var row = i % 5, lx = -2.4 + (Math.floor(i / 5) / (LV / 5)) * 3.6 + (rand() - .5) * .08, lz = -1.0 - row * .28 + (rand() - .5) * .05; lvData.push({ x: lx, z: lz, d: rand() * .3 + (lx + 2.4) / 9, s: .8 + rand() * .5 }); }
  island.add(lav);
  var dm = new THREE.Object3D();
  function updateInst(mesh, data, prog, yOff, grow) {
    for (var i = 0; i < data.length; i++) { var d = data[i], k = cl(prog * 1.6 - d.d, 0, 1), e = 1 - Math.pow(1 - k, 3);
      dm.position.set(d.x, hAt(d.x, d.z) + yOff * e, d.z); dm.rotation.set(0, i, 0); dm.scale.setScalar(Math.max(.001, e * d.s * (grow ? 1 : 1))); dm.updateMatrix(); mesh.setMatrixAt(i, dm.matrix); }
    mesh.instanceMatrix.needsUpdate = true;
  }

  /* arnia */
  var hive = new THREE.Group(); island.add(hive); ground(hive, 1.95, -1.55, 0);
  var hiveW = new THREE.MeshStandardMaterial({ color: 0xf4e7c4, roughness: .6 }), hiveY = new THREE.MeshStandardMaterial({ color: 0xf2c14b, roughness: .55 });
  [[0, .14, hiveW], [0, .36, hiveY], [0, .58, hiveW]].forEach(function (l) { var m = new THREE.Mesh(new THREE.BoxGeometry(.55, .2, .45), l[2]); m.position.y = l[1]; m.castShadow = true; hive.add(m); });
  var roof = new THREE.Mesh(new THREE.BoxGeometry(.64, .07, .54), new THREE.MeshStandardMaterial({ color: 0x7a5233, roughness: .7 })); roof.position.y = .72; roof.castShadow = true; hive.add(roof);
  var hStand = new THREE.Mesh(new THREE.BoxGeometry(.6, .05, .5), woodLog); hStand.position.y = .02; hive.add(hStand);
  var door = new THREE.Mesh(new THREE.BoxGeometry(.18, .03, .02), new THREE.MeshBasicMaterial({ color: 0x2a1a0e })); door.position.set(0, .07, .232); hive.add(door);
  hive.scale.setScalar(.001);

  /* api */
  function makeBee() {
    var g = new THREE.Group();
    var c = document.createElement("canvas"); c.width = 64; c.height = 16; var x = c.getContext("2d"); x.fillStyle = "#f2c230"; x.fillRect(0, 0, 64, 16); x.fillStyle = "#2a2116"; [14, 30, 46].forEach(function (s) { x.fillRect(s, 0, 7, 16); });
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    var body = new THREE.Mesh(new THREE.SphereGeometry(.08, 16, 12), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); body.scale.set(1.5, 1, 1); body.rotation.z = Math.PI / 2; body.rotation.y = Math.PI / 2; g.add(body);
    var head = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0x2a2116, roughness: .5 })); head.position.z = .12; g.add(head);
    var wm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: .2, side: THREE.DoubleSide });
    var w1 = new THREE.Mesh(new THREE.CircleGeometry(.075, 12), wm); w1.scale.set(.6, 1, 1); w1.position.set(.05, .07, 0); var w2 = w1.clone(); w2.position.x = -.05; g.add(w1); g.add(w2); g.userData.w = [w1, w2];
    scene.add(g); return g;
  }
  var mainBee = makeBee(); mainBee.scale.setScalar(1.6);
  var swarm = []; for (i = 0; i < (coarse ? 7 : 11); i++) { var bb = makeBee(); bb.userData.o = rand() * 10; bb.userData.r = .5 + rand() * 1.2; bb.userData.sp = .8 + rand() * .8; bb.visible = false; swarm.push(bb); }
  // scia dell'ape principale
  var TR = 40, trPos = new Float32Array(TR * 3), trGeo = new THREE.BufferGeometry(); trGeo.setAttribute("position", new THREE.BufferAttribute(trPos, 3));
  var trail = new THREE.Points(trGeo, new THREE.PointsMaterial({ color: 0xf2c230, size: .05, transparent: true, opacity: .7, depthWrite: false })); scene.add(trail);
  var trHist = [];

  /* polline che fluttua */
  var PN = 160, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN * 3);
  for (i = 0; i < PN; i++) { pp[i * 3] = (rand() - .5) * 14; pp[i * 3 + 1] = rand() * 6 - 1; pp[i * 3 + 2] = (rand() - .5) * 12; }
  pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  var pollen = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xf5dc7a, size: .045, transparent: true, opacity: .8, depthWrite: false })); scene.add(pollen);

  /* ---------------- telecamera ---------------- */
  // [progresso, azimut°, elevazione°, distanza, punto guardato]
  var V = THREE.Vector3;
  var KF = [
    [0, 38, 30, 21, new V(0, -.1, 0)], [.13, 26, 28, 19, new V(0, 0, 0)],
    [.20, -22, 22, 15.5, new V(0, .5, -.3)], [.36, -30, 19, 14, new V(0, .6, -.4)],
    [.42, 30, 38, 14.5, new V(-.5, .3, .8)], [.55, 42, 34, 14, new V(-.6, .3, .8)],
    [.60, 58, 32, 17, new V(0, .2, .2)], [.70, 72, 30, 17, new V(0, .2, .2)],
    [.76, -26, 34, 15.5, new V(.9, 1.1, -1.2)], [.85, -36, 31, 15, new V(1.0, 1.1, -1.2)],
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

  var clock = new THREE.Clock(), beePos = new V(), beePrev = new V(), look = new V();
  function frame() {
    requestAnimationFrame(frame);
    if (!vis || document.hidden) return;
    var dt = Math.min(.1, clock.getDelta()), t = clock.elapsedTime, k1 = 1 - Math.exp(-dt * 5.5), k2 = 1 - Math.exp(-dt * 3);
    pS += (p - pS) * k1; if (Math.abs(p - pS) < .0004) pS = p; mxS += (mx - mxS) * k2; myS += (my - myS) * k2;
    var P = pS;

    // 1 · pulizia del versante e terrazze con palificata
    var clean = sm(.16, .25, P);
    brush.forEach(function (b) { var k = cl(clean * 1.5 - b.userData.d * .5, 0, 1); b.scale.copy(b.userData.s).multiplyScalar(Math.max(.001, 1 - k)); b.visible = k < .999; });
    fallen.forEach(function (f, i) { var k = sm(.17 + i * .02, .24 + i * .02, P); f.userData.lift = k * 4; f.visible = k < .99; });
    T = sm(.22, .33, P);
    stakes.forEach(function (s, i) { var k = sm(.24 + i * .006, .29 + i * .006, P); s.position.y = s.userData.y + (1 - k) * 4.5; s.visible = k > .001; });
    logs.forEach(function (l, i) { var k = sm(.29 + i * .015, .35 + i * .015, P); l.position.x = (1 - k) * (i % 2 ? 8 : -8); l.visible = k > .001; });
    // 2 · vialetto e pergolato
    var pv = sm(.40, .52, P);
    pavers.forEach(function (m) { var k = cl(pv * 1.4 - m.userData.k * .4, 0, 1), e = k * k * (3 - 2 * k); m.userData.lift = (1 - e) * 2.5; m.visible = e > .001; m.rotation.x = (1 - e) * 1.2; });
    var pw = sm(.44, .56, P);
    planks.forEach(function (m, i) { var k = sm(i / 14, i / 14 + .3, pw); m.position.x = (1 - k) * -3; m.visible = k > .001; });
    posts.forEach(function (m, i) { var k = sm(.2 + i * .05, .45 + i * .05, pw); m.scale.y = Math.max(.001, k); m.position.y = .7 * k; m.visible = k > .001; });
    beams.forEach(function (m, i) { var k = sm(.55 + i * .05, .7 + i * .05, pw); m.position.y = 1.42 + (1 - k) * 2; m.visible = k > .001; });
    slats.forEach(function (m, i) { var k = sm(.65 + i * .03, .8 + i * .03, pw); m.position.y = 1.5 + (1 - k) * 2.5; m.visible = k > .001; });
    var bk = sm(.85, 1, pw); bench.visible = bk > .001; bench.scale.setScalar(Math.max(.001, bk)); benchL.forEach(function (m) { m.visible = bk > .001; m.scale.setScalar(Math.max(.001, bk)); });
    // 3 · giardino
    G = sm(.57, .66, P);
    updateTerrain();
    young.forEach(function (y, i) { var k = sm(.58 + i * .02, .67 + i * .02, P), e = k < 1 ? 1 - Math.pow(1 - k, 3) : 1; y.scale.setScalar(Math.max(.001, e * y.userData.s)); y.visible = k > .001; });
    hedges.forEach(function (h) { var k = sm(.58 + h.userData.k * .07, .62 + h.userData.k * .07, P); h.scale.setScalar(Math.max(.001, k)); h.visible = k > .001; });
    var fl = sm(.59, .71, P); flowers.visible = fl > .001; if (fl > .001) updateInst(flowers, flData, fl, .12, true);
    var lv = sm(.60, .72, P); lav.visible = lv > .001; if (lv > .001) updateInst(lav, lvData, lv, .14, true);
    // 4 · arnia e api
    var hv = sm(.73, .79, P); hive.visible = hv > .001; hive.scale.setScalar(Math.max(.001, hv)); hive.userData.lift = (1 - hv) * 1.5; hive.position.y = hAt(1.95, -1.55) + hive.userData.lift;
    var sw = sm(.75, .82, P) * (1 - sm(.9, .95, P));
    swarm.forEach(function (b, i) {
      b.visible = sw > .01; if (!b.visible) return;
      var u = t * b.userData.sp + b.userData.o, hx = 1.95 + (-1.2 - 1.95) * ((Math.sin(u * .35) + 1) / 2), hz = -1.55 + .35 * Math.sin(u * .5);
      var x = hx + Math.cos(u * 1.7) * b.userData.r * .5, z = hz + Math.sin(u * 2.1) * b.userData.r * .4, y = hAt(hx, hz) + .5 + Math.sin(u * 3) * .18;
      beePrev.copy(b.position); b.position.set(x, y, z); b.scale.setScalar(sw * 1.1); look.copy(b.position).add(b.position).sub(beePrev); if (beePrev.lengthSq() > 0) b.lookAt(look);
      b.userData.w[0].rotation.z = Math.sin(t * 60 + i) * .8; b.userData.w[1].rotation.z = -Math.sin(t * 60 + i) * .8;
    });
    // ape principale: vola intorno al plastico
    var ub = t * .45, br = 3.7 + Math.sin(t * .3) * .4;
    beePrev.copy(mainBee.position);
    beePos.set(Math.cos(ub) * br, 1.9 + Math.sin(t * 1.3) * .35 + Math.sin(ub * 2) * .3, Math.sin(ub) * br * .9);
    mainBee.position.copy(beePos); look.copy(beePos).add(beePos).sub(beePrev); mainBee.lookAt(look);
    mainBee.userData.w[0].rotation.z = Math.sin(t * 70) * .9; mainBee.userData.w[1].rotation.z = -Math.sin(t * 70) * .9;
    mainBee.visible = P < .9;
    trHist.unshift(beePos.clone()); if (trHist.length > TR) trHist.pop();
    for (i = 0; i < TR; i++) { var q = trHist[Math.min(i, trHist.length - 1)]; trPos[i * 3] = q.x; trPos[i * 3 + 1] = q.y - .02; trPos[i * 3 + 2] = q.z; }
    trGeo.attributes.position.needsUpdate = true; trail.visible = mainBee.visible;
    pollen.rotation.y = t * .02; pollen.position.y = Math.sin(t * .3) * .2;

    // plastico che fluttua e ruota piano
    island.position.y = Math.sin(t * .8) * .06 * (1 - sm(.88, .95, P));
    island.rotation.y = Math.sin(t * .15) * .05;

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
