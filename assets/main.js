/* FIH website: the page is a dive (every part has its own water and depth), the scenes of the game
   run while they are in sight, the water's light net moves on every frame and panel, bubbles rise,
   the trailer plays, the game's windows open big.
   No cookies, no tracking, nothing loaded from other servers. */
(function () {
  "use strict";
  var root = document.documentElement;
  var data = { zones: [] };
  try { data = JSON.parse(document.getElementById("fih-data").textContent); } catch (e) {}
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");

  /* ---- the sea: every part of the page brings its water and its depth (build.py, WATER); where
     two parts meet the colour goes over within half a window, and the depth runs on from one to
     the next ---- */
  var gauge = document.querySelector(".gauge");
  var gNum = gauge && gauge.querySelector(".gauge__num");
  var gZone = gauge && gauge.querySelector(".gauge__zone");
  var isHome = document.body.classList.contains("home");
  var parts = Array.prototype.map.call(document.querySelectorAll("main [data-water]"), function (el) {
    return { el: el, water: rgb(el.dataset.water), depth: +el.dataset.depth };
  });
  var netLight = 1;        // (how much sun is left down here: the light nets fade with it)
  var queued = false;

  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }

  function sea() {
    queued = false;
    document.body.classList.toggle("scrolled", window.scrollY > 60);
    if (!parts.length) return;
    var vh = window.innerHeight, line = vh * 0.55, w = parts[0].water, d = parts[0].depth, lastMid = null, lastDepth = 0;
    for (var k = 0; k < parts.length; k++) {
      var r = parts[k].el.getBoundingClientRect(), mid = (r.top + r.bottom) / 2;
      if (k) {
        var t = Math.min(1, Math.max(0, (line - r.top) / (vh * 0.5) + 0.5));
        if (t > 0) w = mix(w, parts[k].water, t * t * (3 - 2 * t));
        if (line >= lastMid) { t = Math.min(1, Math.max(0, ((line - lastMid) / Math.max(1, mid - lastMid) - 0.3) / 0.5)); d = lastDepth + (parts[k].depth - lastDepth) * t * t * (3 - 2 * t); }
      }
      lastMid = mid; lastDepth = parts[k].depth;
    }
    root.style.setProperty("--water", "rgb(" + w.map(Math.round).join(",") + ")");
    netLight = Math.max(0.3, 1 - d / 400 * 0.75);
    root.style.setProperty("--light", Math.max(0, 1 - d / 220).toFixed(3));
    if (gauge && isHome) {
      var depth = Math.max(1, Math.round(d));          // the game's first 400 depths, 40 a zone
      gNum.textContent = depth;
      gZone.textContent = data.zones[Math.min(data.zones.length - 1, Math.floor((depth - 1) / 40))].name;
      gauge.classList.toggle("on", window.scrollY > vh * 0.55);
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(sea); } }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("load", queue);
  sea();

  /* ---- the language menu closes on a click beside it and on Escape ---- */
  var menu = document.querySelector(".lang");
  if (menu) {
    document.addEventListener("click", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });
  }

  /* ---- the start picture moves: a loop without a jump, on a computer an animated picture (AVIF,
     or WebP where a browser has no AVIF), on a phone or tablet a video (below), laid over the
     still one once it has come in whole. Not with
     reduced motion or a data saver; without it (or without JavaScript) the still stays, which is
     the loop's first picture ---- */
  var loopPic = document.querySelector(".hero__vid");
  var saver = navigator.connection && navigator.connection.saveData;
  var touch = window.matchMedia("(pointer: coarse)").matches;
  var tall = window.matchMedia("(max-aspect-ratio: 4/5)").matches;
  var vid = document.createElement("video");
  if (loopPic && data.hero && !calm && !saver && (touch || tall) && vid.canPlayType('video/mp4; codecs="avc1.640028"')) {
    /* phones and tablets: the loop as a video, which their video chip plays (as an animated
       picture it stuttered on a phone); it rests while the start is out of sight, and where a
       phone plays nothing by itself (a power saver) the still stays */
    vid.className = "hero__vid";
    vid.muted = vid.defaultMuted = vid.loop = vid.playsInline = vid.autoplay = true;
    ["muted", "playsinline", "autoplay", "loop", "disablepictureinpicture"].forEach(function (a) { vid.setAttribute(a, ""); });
    vid.setAttribute("aria-hidden", "true");
    vid.tabIndex = -1;
    vid.preload = "auto";
    vid.addEventListener("playing", function () { vid.classList.add("on"); }, { once: true });
    vid.src = data.hero + (tall ? "tall" : "wide_s") + ".mp4?v=" + data.v;
    loopPic.parentNode.replaceChild(vid, loopPic);
    var go = function () { var p = vid.play(); if (p && p.catch) p.catch(function () {}); };
    go();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { if (es[0].isIntersecting) go(); else vid.pause(); }).observe(vid);
    }
  } else if (loopPic && data.hero && !calm && !saver) {
    var cut = tall ? "tall" : (window.innerWidth * (window.devicePixelRatio || 1) > 1500 ? "wide" : "wide_s");
    var pic = document.createElement("picture"), avif = document.createElement("source");
    avif.type = "image/avif";
    avif.srcset = data.hero + cut + ".avif?v=" + data.v;
    loopPic.parentNode.insertBefore(pic, loopPic);
    pic.appendChild(avif);
    pic.appendChild(loopPic);
    loopPic.addEventListener("load", function () { loopPic.classList.add("on"); }, { once: true });
    loopPic.src = data.hero + (cut === "wide" ? "wide_s" : cut) + ".webp?v=" + data.v;
  }

  /* ---- the scenes of the game: the still stands there from the start, the film is fetched when
     its part comes near and runs only while it is in sight. AV1 where the browser plays it, H.264
     elsewhere, the upright cut on a phone; with reduced motion or a data saver only the stills ---- */
  var films = Array.prototype.slice.call(document.querySelectorAll(".film"));
  if (films.length && !calm && !saver && "IntersectionObserver" in window) {
    var av1 = !touch && vid.canPlayType('video/mp4; codecs="av01.0.08M.10"') === "probably";
    var filmOf = function (el) {
      var v = document.createElement("video");
      v.muted = v.defaultMuted = v.loop = v.playsInline = true;
      ["muted", "playsinline", "loop", "disablepictureinpicture"].forEach(function (a) { v.setAttribute(a, ""); });
      v.setAttribute("aria-hidden", "true");
      v.tabIndex = -1;
      v.preload = "auto";
      v.addEventListener("playing", function () { v.classList.add("on"); }, { once: true });
      v.src = el.dataset.film + (tall ? "_tall" : av1 ? "_av1" : "") + ".mp4?v=" + data.v;
      el.appendChild(v);
      return v;
    };
    var near = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); filmOf(e.target); inSightNow.observe(e.target); } });
    }, { rootMargin: "90% 0px" });
    var inSightNow = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target.querySelector("video");
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    });
    films.forEach(function (el) { near.observe(el); });
  }

  /* ---- one answer at a time, also where the browser does not do it by itself (details name) ---- */
  var asks = Array.prototype.slice.call(document.querySelectorAll(".faq__item"));
  asks.forEach(function (d) {
    d.addEventListener("toggle", function () { if (d.open) asks.forEach(function (o) { if (o !== d) o.open = false; }); });
  });

  /* ---- the game's windows: the one under the mouse opens (style.css, .wins) ---- */
  var wins = Array.prototype.slice.call(document.querySelectorAll(".win"));
  wins.forEach(function (a) {
    var open = function () { wins.forEach(function (x) { x.classList.toggle("on", x === a); }); };
    a.addEventListener("mouseenter", open);
    a.addEventListener("focus", open);
  });

  /* ---- the water's light net on the frames and panels, as in the game (owner, 2026-12-24): the
     game's own formula (fih/assets/shaders/caustics.gdshaderinc and ui_caustics.gdshaderinc, the
     same numbers), flat on the screen, so it runs on from one panel to the next. A framed panel
     ([data-net="bar" | "panel" | "shot"]) lets it through the frame's own light picture (ui/
     <name>_light.webp, drawn by the game: the linen, the upper half of the top and the bottom rail,
     never the corals); a bare linen panel ([data-net="linen"]) takes it white. It fades with the
     light of the depth. 30 pictures a second (20 on a phone), only for what is in sight; with reduced motion one
     still picture; without WebGL 2 the panels stay as they are. ---- */
  var NET = { max: 2.38, linen: 0.42, cell: 150, sharp: 12, speed: 0.3, fps: 30 };
  var netEls = Array.prototype.slice.call(document.querySelectorAll("[data-net]"));
  (function () {
    if (!netEls.length || !data.ui) return;
    var glc = document.createElement("canvas");
    var gl = glc.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    var VS = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
    var FS = "#version 300 es\nprecision highp float;precision highp int;out vec4 o;uniform vec2 org;uniform float h,t,cell,sharp,k,px;" +
      "uint mx(uint h){h^=h>>15u;h*=0x2c1b3c6du;h^=h>>12u;h*=0x297a2d39u;h^=h>>15u;return h;}" +
      "uint lu(vec2 p){uvec2 u=uvec2(ivec2(floor(p*16.+.5)));return mx((u.x*0x27d4eb2du)^(u.y*0x165667b1u+0x9e3779b9u));}" +
      "float h1(vec2 p){return float(lu(p)>>8u)*(1./16777216.);}" +
      "vec2 h2(vec2 p){uint h=lu(p);return vec2(float(h>>16u),float(h&0xffffu))*(1./65536.);}" +
      "float ns(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);}" +
      "float ly(vec2 p,float t){vec2 n=floor(p),f=fract(p);float a=64.,b=64.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));" +
      "vec2 r=g+.5+.42*sin(t+6.2831*h2(n+g))-f;float d=dot(r,r);b=min(b,max(a,d));a=min(a,d);}float d=sqrt(b)-sqrt(a);return exp(-d*sharp)*.85+exp(-d*sharp*.27)*.15;}" +
      "void main(){vec2 q=(vec2(gl_FragCoord.x,h-gl_FragCoord.y)*px+org)/cell,p=q;vec2 w=vec2(ns(p*.45+vec2(t*.05,1.7)),ns(p*.45+vec2(4.3,-t*.05)))-.5;p+=w*1.1;" +
      "float a=ly(p,t),b=ly(p*1.37+vec2(3.1,1.7),t*1.21+2.);float c=(a*.55+b*.45+a*b*1.4)*(.45+.55*ns(q*.35+vec2(t*.06,-t*.04)));o=vec4(min(1.,c*k));}";
    var part = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var prog = gl.createProgram();
    gl.attachShader(prog, part(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ["org", "h", "t", "cell", "sharp", "k", "px"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var ART = { bar: "wood_bar", panel: "wood_panel", tall: "wood_tall", shot: "frame_shot", shot_s: "frame_shot_s" }, pics = {};
    var art = function (name) {        // (a frame's light picture, once for all panels that need it)
      if (!pics[name]) { pics[name] = new Image(); pics[name].onload = function () { nets.forEach(function (n) { n.w = 0; }); still(); }; pics[name].src = data.ui + ART[name] + "_light.webp?v=" + data.v; }
      return pics[name];
    };
    var nets = netEls.map(function (el) {
      var c = document.createElement("canvas"), n = { el: el, kind: el.dataset.net, c: c, x: c.getContext("2d"), on: true, w: 0, h: 0, mask: null };
      c.className = "net"; c.setAttribute("aria-hidden", "true");
      if (n.kind === "linen") {        // (a tall panel: the picture is as big as the window and stays in it)
        var hold = document.createElement("div"); hold.className = "nethold"; hold.setAttribute("aria-hidden", "true");
        hold.appendChild(c); el.insertBefore(hold, el.firstChild);
      } else el.appendChild(c);
      return n;
    });
    function lay(n, w, h) {            // the frame's light picture laid out as the frame itself is (style.css, .wood)
      n.c.width = w; n.c.height = h; n.w = w; n.h = h; n.mask = null;
      if (n.kind === "linen") return;
      var name = n.kind === "shot" && window.innerWidth <= 600 ? "shot_s" :
        n.el.classList.contains("wood--tall") && window.innerWidth <= 600 ? "tall" : n.kind, im = art(name);
      if (!im.complete || !im.naturalWidth) { n.w = 0; return; }
      var m = document.createElement("canvas"), x = m.getContext("2d");
      m.width = w; m.height = h;
      var wk = parseFloat(getComputedStyle(n.el).getPropertyValue("--wk")) || 1, iw = im.naturalWidth, ih = im.naturalHeight;
      if (n.kind === "shot") x.drawImage(im, 0, 0, w, h);
      else if (n.kind === "bar") {
        var hw = Math.ceil(w / 2), s = hw / wk;
        x.drawImage(im, 0, 0, s, ih, 0, 0, hw, h);
        x.drawImage(im, iw - (w - hw) / wk, 0, (w - hw) / wk, ih, hw, 0, w - hw, h);
      } else {
        // (corner by corner, each a quarter of the panel; as in the frame, a quarter may be as big as the whole picture)
        var cw = Math.ceil(w / 2), ch = Math.ceil(h / 2);
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (q) {
          var dw = q[0] ? w - cw : cw, dh = q[1] ? h - ch : ch, sw = Math.min(dw / wk, iw), sh = Math.min(dh / wk, ih), tw = sw * wk, th = sh * wk;
          var sx = q[0] ? iw - sw : 0, sy = q[1] ? ih - sh : 0, dx = q[0] ? w - tw : 0, dy = q[1] ? h - th : 0;
          x.drawImage(im, sx, sy, sw, sh, dx, dy, tw, th);
        });
      }
      n.mask = m;
    }
    function draw(n, t) {
      var r = n.c.getBoundingClientRect(), w = Math.round(n.c.offsetWidth), h = Math.round(n.c.offsetHeight);
      if (!w || !h) return;
      if (w !== n.w || h !== n.h) { lay(n, w, h); if (!n.w) return; }
      var s = touch || w * h > 500000 ? 2 : 1;       // (a big panel, and all on a phone, at half the size: the lines are soft)
      var gw = Math.ceil(w / s), gh = Math.ceil(h / s);
      if (glc.width < gw) glc.width = gw;
      if (glc.height < gh) glc.height = gh;
      gl.viewport(0, 0, gw, gh);
      gl.uniform2f(U.org, r.left, r.top); gl.uniform1f(U.h, gh); gl.uniform1f(U.px, s); gl.uniform1f(U.t, t);
      gl.uniform1f(U.cell, NET.cell); gl.uniform1f(U.sharp, NET.sharp);
      gl.uniform1f(U.k, netLight * (n.mask ? 1 / NET.max : NET.linen));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      var x = n.x;
      x.globalCompositeOperation = "copy";
      if (n.mask) { x.drawImage(n.mask, 0, 0); x.globalCompositeOperation = "destination-in"; }
      x.drawImage(glc, 0, glc.height - gh, gw, gh, 0, 0, w, h);
    }
    var t0 = 40 + Math.random() * 60, last = 0, running = false;
    function still() { if (calm) nets.forEach(function (n) { draw(n, 40); }); }
    function step(now) {
      if (document.hidden || !nets.some(function (n) { return n.on; })) { running = false; return; }
      requestAnimationFrame(step);
      if (now - last < 1000 / (touch ? 20 : NET.fps) - 4) return;
      last = now;
      for (var i = 0; i < nets.length; i++) if (nets[i].on) draw(nets[i], t0 + now / 1000 * NET.speed);
    }
    function go() { if (!running && !calm) { running = true; requestAnimationFrame(step); } }
    if (calm) { still(); window.addEventListener("resize", still); return; }
    if ("IntersectionObserver" in window) {
      var seen = new IntersectionObserver(function (es) {
        es.forEach(function (e) { nets.forEach(function (n) { if (n.el === e.target) n.on = e.isIntersecting; }); });
        go();
      }, { rootMargin: "60px" });
      nets.forEach(function (n) { n.on = false; seen.observe(n.el); });
    }
    document.addEventListener("visibilitychange", go);
    go();
  })();

  /* ---- the paper Reef Emperor talks: when he is reached his text runs in letter by letter (the
     game's timing: 55 letters a second, a stop after a comma or a full stop) while his mouth opens
     and shuts every syllable. The bubble keeps its size from the start (the rest of the text
     waits invisible), so nothing on the page moves ---- */
  var CPS = 55, SYLLABLE = 0.115, PAUSES = { ",": 0.14, ".": 0.30, "!": 0.30, "?": 0.30, ":": 0.18,
    "、": 0.14, "。": 0.30, "！": 0.30, "？": 0.30, "，": 0.14, "：": 0.18 };
  function talk(h) {
    var say = h.querySelector(".host__say");
    var text = say.textContent, chars = Array.from(text);
    var done = document.createElement("span"), rest = document.createElement("span");
    rest.className = "host__rest";
    say.textContent = ""; say.appendChild(done); say.appendChild(rest);
    say.setAttribute("aria-label", text);
    h.classList.add("talk");
    var i = 0, mouthT = 0, last = performance.now(), wait = 0.3;
    function step(now) {
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      wait -= dt;
      while (wait <= 0 && i < chars.length) {
        var c = chars[i++];
        wait += 1 / CPS + (PAUSES[c] && i < chars.length ? PAUSES[c] : 0);
      }
      done.textContent = chars.slice(0, i).join("");
      rest.textContent = chars.slice(i).join("");
      var prev = chars[i - 1] || " ";
      var talking = i < chars.length && !PAUSES[prev] && prev !== " ";
      mouthT += dt;
      if (talking && mouthT >= SYLLABLE) { mouthT = 0; h.classList.toggle("mouth"); }
      if (!talking) h.classList.remove("mouth");
      if (i < chars.length || wait > 0) requestAnimationFrame(step);
      else h.classList.remove("mouth");
    }
    requestAnimationFrame(step);
  }
  var hosts = document.querySelectorAll("[data-host]");
  if (hosts.length && "IntersectionObserver" in window && !calm) {
    var hostSeen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        hostSeen.unobserve(e.target);
        setTimeout(function () { talk(e.target); }, 450);    // (after he has come up)
      });
    }, { rootMargin: "0px 0px -18% 0px", threshold: 0.6 });
    hosts.forEach(function (h) { hostSeen.observe(h); });
  } else {
    hosts.forEach(function (h) { h.classList.add("talk"); });
  }

  /* ---- meet the fish: a tile or the normal / Shiny buttons put that fish on the stage; until
     the visitor picks one the stage shows the next fish every few seconds while it is in sight ---- */
  var stage = document.querySelector(".meet__stage");
  var meetJson = document.getElementById("meet-data");
  if (stage && meetJson) {
    var md = JSON.parse(meetJson.textContent);
    var mImg = stage.querySelector(".meet__img"), mCard = stage.querySelector(".meet__card");
    var tiles = Array.prototype.slice.call(document.querySelectorAll(".meet__tile"));
    var forms = Array.prototype.slice.call(stage.querySelectorAll(".meet__form"));
    var base = mImg.getAttribute("src").replace(/[^/]+\.webp.*$/, "");
    var ver = (mImg.getAttribute("src").match(/\?v=.*$/) || [""])[0];
    var at = Math.max(0, tiles.findIndex(function (b) { return b.classList.contains("on"); })), shiny = false, picked = false, busy = 0;
    function put(k, sh) {
      var f = md.fish[k];
      sh = sh && f.s;
      var src = base + f.id + (sh ? "_shiny" : "") + ".webp" + ver;
      var token = ++busy;
      mImg.classList.add("out"); mCard.classList.add("out");
      var pre = new Image();
      pre.onload = pre.onerror = function () {
        if (token !== busy) return;
        setTimeout(function () {
          mImg.src = src; mImg.alt = f.n;
          var r = md.rar[f.r];
          var rar = mCard.querySelector(".meet__rar");
          rar.textContent = r[0]; rar.style.setProperty("--rc", r[1]);
          var el = mCard.querySelector(".meet__el");
          el.querySelector("img").src = base.replace(/fish3d\/$/, "ui/elements/") + f.e + ".svg" + ver;
          el.lastChild.textContent = md.el[f.e];
          mCard.querySelector(".meet__name").textContent = f.n;
          mCard.querySelector(".meet__desc").textContent = f.d;
          mCard.querySelector(".meet__fact span").textContent = f.f;
          forms.forEach(function (b) { b.setAttribute("aria-pressed", String((b.dataset.shiny === "1") === sh)); });
          forms[1].hidden = !f.s;
          mImg.classList.remove("out"); mCard.classList.remove("out");
        }, 180);
      };
      pre.src = src;
      tiles.forEach(function (b, j) { b.classList.toggle("on", j === k); if (j === k) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      at = k; shiny = sh;
    }
    // the stage keeps one size whatever fish stands on it (owner, 2026-11-21: the list under it
    // jumped with every fish): the card is as tall as the longest text of any fish needs
    var sizeCard = function () {
      var probe = mCard.cloneNode(true);
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "position:absolute;visibility:hidden;left:0;top:0;min-height:0;width:" + mCard.getBoundingClientRect().width + "px";
      stage.appendChild(probe);
      var tallest = 0;
      md.fish.forEach(function (f) {
        probe.querySelector(".meet__name").textContent = f.n;
        probe.querySelector(".meet__desc").textContent = f.d;
        probe.querySelector(".meet__fact span").textContent = f.f;
        tallest = Math.max(tallest, probe.getBoundingClientRect().height);
      });
      probe.remove();
      mCard.style.minHeight = Math.ceil(tallest) + "px";
    };
    sizeCard();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeCard);
    var sizeT = 0;
    window.addEventListener("resize", function () { clearTimeout(sizeT); sizeT = setTimeout(sizeCard, 150); });
    tiles.forEach(function (b, j) { b.addEventListener("click", function () { picked = true; put(j, shiny); }); });
    forms.forEach(function (b) { b.addEventListener("click", function () { picked = true; put(at, b.dataset.shiny === "1"); }); });
    if (!calm && "IntersectionObserver" in window) {
      var inSight = false;
      new IntersectionObserver(function (es) { inSight = es[0].isIntersecting; }, { threshold: 0.4 }).observe(stage);
      setInterval(function () { if (inSight && !picked && !document.hidden) put((at + 1) % md.fish.length, false); }, 5200);
    }
  }

  /* ---- the trailers: three to pick, the first one plays by default; big screens get the sharp file ---- */
  var tabBtns = Array.prototype.slice.call(document.querySelectorAll(".tabs__b"));
  var sharp = function () { return window.innerWidth * (window.devicePixelRatio || 1) > 1700; };

  /* ---- a picture that fails to come in (a host that hiccups right after an upload) is asked
     for once more a moment later ---- */
  document.addEventListener("error", function (e) {
    var im = e.target;
    if (!im || im.tagName !== "IMG" || im.dataset.retried || !im.getAttribute("src")) return;
    im.dataset.retried = "1";
    setTimeout(function () { var u = im.getAttribute("src"); im.src = u + (u.indexOf("?") < 0 ? "?" : "&") + "r=1"; }, 1500);
  }, true);

  /* ---- bubbles ---- */
  var box = document.querySelector(".sea__bubbles");
  if (box && !calm && data.bubble) {
    var count = window.innerWidth < 700 ? 8 : 16;
    for (var b = 0; b < count; b++) {
      var im = new Image();
      im.src = data.bubble; im.alt = "";
      var size = 10 + Math.random() * 30;
      im.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "%");
      im.style.setProperty("--s", size.toFixed(0) + "px");
      im.style.setProperty("--t", (14 + Math.random() * 16).toFixed(1) + "s");
      im.style.setProperty("--d", (-Math.random() * 30).toFixed(1) + "s");
      im.style.setProperty("--w", ((Math.random() - 0.5) * 60).toFixed(0) + "px");
      box.appendChild(im);
    }
  }

  /* ---- things come in when you reach them ---- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !calm) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- the reef's music: starts on a click, loops without a gap (Web Audio), steps back for the trailer ---- */
  var mBtn = document.querySelector(".music");
  var AC = window.AudioContext || window.webkitAudioContext;
  var music = { on: false, ctx: null, gain: null, loading: false };
  function musicLevel(v, secs) {
    if (!music.gain) return;
    var t = music.ctx.currentTime;
    music.gain.gain.cancelScheduledValues(t);
    music.gain.gain.setValueAtTime(music.gain.gain.value, t);
    music.gain.gain.linearRampToValueAtTime(v, t + secs);
  }
  function musicStart() {
    if (music.ctx) { music.ctx.resume(); musicLevel(0.7, 1.2); return; }
    if (music.loading) return;
    music.loading = true;
    music.ctx = new AC();
    music.gain = music.ctx.createGain();
    music.gain.gain.value = 0;
    music.gain.connect(music.ctx.destination);
    var probe = document.createElement("audio");
    var url = probe.canPlayType('audio/ogg; codecs="opus"') ? data.music[0] : data.music[1];
    fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
      return new Promise(function (ok, bad) { music.ctx.decodeAudioData(buf, ok, bad); });
    }).then(function (audio) {
      var src = music.ctx.createBufferSource();
      src.buffer = audio; src.loop = true;
      src.connect(music.gain); src.start();
      if (music.on) musicLevel(0.7, 1.5);
    }).catch(function () { music.on = false; mBtn.setAttribute("aria-pressed", "false"); });
  }
  function musicStop() {
    if (!music.ctx) return;
    musicLevel(0, 0.6);
    setTimeout(function () { if (!music.on && music.ctx) music.ctx.suspend(); }, 700);
  }
  if (mBtn && AC && data.music) {
    mBtn.addEventListener("click", function () {
      music.on = !music.on;
      mBtn.setAttribute("aria-pressed", music.on ? "true" : "false");
      if (music.on) musicStart(); else musicStop();
    });
  } else if (mBtn) {
    mBtn.hidden = true;
  }

  /* ---- the privacy settings (the only thing they cover is YouTube; the choice itself is kept in
     this browser, nothing else is stored): shown until a choice is saved, open again from the
     footer. "Only necessary" and "Allow all" weigh the same; nothing optional is on before. ---- */
  var CKEY = "fih-consent", CVER = 1;
  var consent = null;
  try { var c0 = JSON.parse(localStorage.getItem(CKEY) || "null"); if (c0 && c0.v === CVER) consent = c0; } catch (e) {}
  var cbox = document.getElementById("consent");
  var ytOn = function () { return !!(consent && consent.yt); };
  var saveConsent = function (yt) {
    consent = { v: CVER, yt: !!yt, at: new Date().toISOString() };
    try { localStorage.setItem(CKEY, JSON.stringify(consent)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("fih-consent"));
  };
  if (cbox) {
    var copts = cbox.querySelector(".consent__opts"), cyt = cbox.querySelector('input[name="yt"]');
    var cbtn = function (k) { return cbox.querySelector('[data-c="' + k + '"]'); };
    var openBox = function (details) {
      cbox.hidden = false;
      copts.hidden = !details;
      cbtn("save").hidden = !details;
      cbtn("settings").hidden = !!details;
      cyt.checked = ytOn();
      // (the box itself takes the focus, so Tab goes on to its buttons; a ring round the first
      // button before anyone used the keyboard looked like a fault)
      (details ? cyt : cbox).focus({ preventScroll: true });
    };
    var closeBox = function () { cbox.hidden = true; };
    cbtn("necessary").addEventListener("click", function () { saveConsent(false); closeBox(); });
    cbtn("all").addEventListener("click", function () { saveConsent(true); closeBox(); });
    cbtn("settings").addEventListener("click", function () { openBox(true); });
    cbtn("save").addEventListener("click", function () { saveConsent(cyt.checked); closeBox(); });
    document.querySelectorAll("[data-consent-open]").forEach(function (b) { b.addEventListener("click", function () { openBox(true); }); });
    if (!consent) openBox(false);
  }

  /* ---- the trailer: three to pick, each on YouTube (its id in the button's data-yt): it is
     embedded only with consent (saved, or given in the notice right in the player); without it
     the notice offers to load it once, or to watch the site's own file ---- */
  var holder = document.querySelector(".shot--video");
  if (holder) {
    var video = holder.querySelector("video");
    var play = holder.querySelector(".shot__play");
    var ytBox = holder.querySelector(".yt");
    var ytLink = document.querySelector(".watch__yt a");
    var chosen = tabBtns[0];
    var frame = null;
    var load = function (btn) {
      var src = sharp() ? btn.dataset.hd : btn.dataset.src;
      if (video.currentSrc.indexOf(src.split("?")[0]) < 0) { video.src = src; }
    };
    var dropYT = function () {
      if (frame) { frame.remove(); frame = null; }
      holder.classList.remove("is-yt", "is-asking");
      if (ytBox) ytBox.hidden = true;
    };
    var autoDone = false, inView = false;
    var embedYT = function (auto) {
      autoDone = true;
      dropYT();
      video.pause();
      // (started by itself, not by a click: with sound only once the visitor has clicked or tapped
      // on the page, as browsers allow it; before that, and on a touch screen, where a phone
      // would stop it, it starts without sound and YouTube's own speaker button turns it on)
      var muted = !!auto && (touch || !(navigator.userActivation && navigator.userActivation.hasBeenActive));
      frame = document.createElement("iframe");
      frame.className = "shot__img shot__yt";
      frame.src = data.yt + chosen.dataset.yt + "?autoplay=1&rel=0&playsinline=1" + (muted ? "&mute=1" : "");
      frame.title = video.getAttribute("aria-label") || "FIH";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      holder.insertBefore(frame, video.nextSibling);
      holder.classList.add("is-playing", "is-yt");
      if (music.on) musicLevel(0, 0.5);
    };
    var playLocal = function (btn) {
      autoDone = true;
      dropYT();
      load(btn);
      holder.classList.add("is-playing");
      video.controls = true;
      var p = video.play(); if (p && p.catch) p.catch(function () {});
    };
    var start = function (btn) {
      if (btn && btn.dataset.yt && ytBox) {
        if (ytOn()) { embedYT(); return; }
        autoDone = true;
        dropYT();
        video.pause();
        holder.classList.add("is-playing", "is-asking");
        ytBox.hidden = false;
        if (calm) window.dispatchEvent(new Event("resize"));      // (its still light net is drawn now that it shows)
        ytBox.querySelector('[data-yt="load"]').focus({ preventScroll: true });
        return;
      }
      playLocal(btn);
    };
    play.addEventListener("click", function () { start(chosen); });
    if (ytBox) {
      ytBox.querySelector('[data-yt="load"]').addEventListener("click", function () {
        if (ytBox.querySelector(".yt__always input").checked) saveConsent(true);
        embedYT();
      });
      ytBox.querySelector('[data-yt="local"]').addEventListener("click", function () { playLocal(chosen); });
    }
    // with YouTube allowed the trailer starts by itself as soon as it is in sight (owner,
    // 2026-11-21: no still with a button then), once a visit; not when the visitor asked for less
    // motion, nor once they started or picked something themselves
    var autoStart = function () {
      if (autoDone || !inView || !ytOn() || calm || !chosen.dataset.yt) return;
      embedYT(true);
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; autoStart(); }, { threshold: 0.6 }).observe(holder);
    }
    // consent taken back: the embedded player goes at once; consent given with the trailer in
    // sight: it starts
    document.addEventListener("fih-consent", function () {
      if (frame && !ytOn()) { dropYT(); holder.classList.remove("is-playing"); }
      autoStart();
    });
    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn === chosen) return;
        chosen = btn;
        tabBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        if (ytLink && btn.dataset.yt) ytLink.href = data.ytw + btn.dataset.yt;
        video.pause();
        video.poster = btn.dataset.poster;
        start(btn);
      });
    });
    video.addEventListener("ended", function () { holder.classList.remove("is-playing"); video.controls = false; });
    // the trailer has its own sound: the reef's music waits meanwhile
    video.addEventListener("play", function () { if (music.on) musicLevel(0, 0.5); });
    ["pause", "ended"].forEach(function (ev) { video.addEventListener(ev, function () { if (music.on) musicLevel(0.7, 1.2); }); });
  }

  /* ---- the pictures, big ---- */
  var links = Array.prototype.slice.call(document.querySelectorAll(".win"));
  if (links.length && window.HTMLDialogElement) {
    var dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.innerHTML = '<img alt="">' +
      '<button class="lightbox__prev" type="button" aria-label="' + data.prev + '">&#8249;</button>' +
      '<button class="lightbox__next" type="button" aria-label="' + data.next + '">&#8250;</button>' +
      '<button class="lightbox__close" type="button" aria-label="' + data.close + '">&#215;</button>';
    document.body.appendChild(dlg);
    var big = dlg.querySelector("img"), at = 0;
    var show = function (k) {
      at = (k + links.length) % links.length;
      big.src = links[at].href;
      big.alt = links[at].querySelector("img").alt;
    };
    links.forEach(function (a, k) {
      a.addEventListener("click", function (e) { e.preventDefault(); show(k); dlg.showModal(); });
    });
    dlg.querySelector(".lightbox__prev").addEventListener("click", function () { show(at - 1); });
    dlg.querySelector(".lightbox__next").addEventListener("click", function () { show(at + 1); });
    dlg.querySelector(".lightbox__close").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(at - 1);
      if (e.key === "ArrowRight") show(at + 1);
    });
  }
})();
