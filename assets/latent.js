// Hero: a slowly turning latent space, drawn with raw WebGL.
// Five clusters of simulated embeddings stand for the areas I've worked in; one point sits far
// from all of them and is flagged as the outlier, with a HUD reticle tracking it on screen.
// No library. Pauses when the hero is off screen or the tab is hidden; one still frame under
// reduced motion; the page works the same without WebGL (the canvas just stays empty).

(() => {
  "use strict";

  const canvas = document.getElementById("latent");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
  const hero = canvas.closest(".hero");
  const reticle = document.getElementById("reticle");
  const rotEl = document.getElementById("rot");
  if (!gl) {
    hero?.classList.add("no-gl");
    return;
  }

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");

  // ---------- data: deterministic, so the scene is the same on every visit ----------
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const gauss = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = rnd();
    while (v === 0) v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const CLUSTERS = [
    { name: "web", c: [-0.95, 0.3, -0.25], s: [0.2, 0.13, 0.18], n: 620 },
    { name: "perception", c: [-0.35, -0.5, 0.55], s: [0.24, 0.15, 0.17], n: 820 },
    { name: "data systems", c: [0.55, 0.05, -0.5], s: [0.26, 0.2, 0.22], n: 1180 },
    { name: "fairness", c: [0.45, -0.6, 0.15], s: [0.15, 0.11, 0.17], n: 560 },
    { name: "agents", c: [-0.25, 0.6, 0.45], s: [0.17, 0.11, 0.15], n: 640 },
  ];
  const OUTLIER = [0.95, 0.62, 0.35];
  const N = CLUSTERS.reduce((a, c) => a + c.n, 0);
  const data = new Float32Array(N * 4);
  let k = 0;
  for (const C of CLUSTERS) {
    for (let i = 0; i < C.n; i++) {
      // a few strands per cluster, so it reads as structure rather than fog
      const t = gauss();
      data[k++] = C.c[0] + gauss() * C.s[0] + t * 0.08;
      data[k++] = C.c[1] + gauss() * C.s[1] + t * 0.05;
      data[k++] = C.c[2] + gauss() * C.s[2] - t * 0.06;
      data[k++] = rnd();
    }
  }
  const hud = document.querySelector(".hud");
  const tags = CLUSTERS.map((C) => {
    const t = document.createElement("span");
    t.className = "c-tag mono";
    t.textContent = C.name;
    hud?.appendChild(t);
    return t;
  });
  const countEl = document.getElementById("pt-count");
  if (countEl) countEl.textContent = N.toLocaleString("en-US");

  // ---------- GL setup ----------
  const VS = `
    attribute vec4 a;
    uniform mat3 rot;
    uniform vec2 aspectOff;   // x: aspect, y: horizontal offset in clip space
    uniform float time, dpr, scale, big;
    varying float vA;
    void main() {
      float s = a.w;
      vec3 p = a.xyz + 0.018 * vec3(sin(time * 0.7 + s * 40.0), cos(time * 0.55 + s * 23.0), sin(time * 0.45 + s * 17.0));
      p = rot * p;
      float z = p.z + 3.4;
      vec2 xy = p.xy * 3.0 / z * scale;
      xy.x /= aspectOff.x;
      xy.x += aspectOff.y;
      gl_Position = vec4(xy, 0.0, 1.0);
      gl_PointSize = big > 0.0 ? big * dpr : (1.8 + 3.0 * fract(s * 13.7)) * dpr * 3.4 / z * scale;
      vA = clamp(1.35 - (z - 2.4) * 0.55, 0.18, 1.0);
    }`;
  const FS = `
    precision mediump float;
    uniform vec3 col;
    uniform float alpha, ring;
    varying float vA;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float d = length(c);
      float a = ring > 0.0 ? smoothstep(0.5, 0.3, d) * (0.35 + 0.65 * smoothstep(0.2, 0.0, d)) : smoothstep(0.5, 0.05, d);
      a *= vA * alpha;
      gl_FragColor = vec4(col * a, a);
    }`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    hero?.classList.add("no-gl");
    return;
  }
  gl.useProgram(prog);
  const U = {};
  ["rot", "aspectOff", "time", "dpr", "scale", "big", "col", "alpha", "ring"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
  const aLoc = gl.getAttribLocation(prog, "a");

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const obuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, obuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...OUTLIER, 0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(aLoc);
  gl.enable(gl.BLEND);

  // ---------- colours from the page's tokens ----------
  let colors = null;
  const hex = (v) => {
    const m = /#([0-9a-f]{6})/i.exec(v || "");
    if (!m) return [0.3, 0.88, 1];
    const n = parseInt(m[1], 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  function readColors() {
    const cs = getComputedStyle(root);
    const light = root.getAttribute("data-theme") === "light";
    colors = { trace: hex(cs.getPropertyValue("--trace")), anomaly: hex(cs.getPropertyValue("--anomaly")), light };
    gl.blendFunc(gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
  }

  // ---------- sizing ----------
  let W = 1;
  let H = 1;
  let dpr = 1;
  let off = 0;
  let scale = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const wide = W / H > 1.15 && W > 900;
    off = wide ? 0.4 : 0; // sit to the right of the copy on wide screens
    scale = wide ? 0.95 : W < 600 ? 0.9 : 1;
    hero?.classList.toggle("gl-wide", wide);
  }

  // ---------- rotation ----------
  let theta = 0.6;
  let phi = 0.32;
  let tPhi = phi;
  let tYaw = 0;
  let yaw = 0;
  function rotMat(th, ph) {
    const cy = Math.cos(th);
    const sy = Math.sin(th);
    const cx = Math.cos(ph);
    const sx = Math.sin(ph);
    // R = Rx(ph) * Ry(th), column-major for uniformMatrix3fv
    return new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
  }
  function project(m, p) {
    const x = m[0] * p[0] + m[3] * p[1] + m[6] * p[2];
    const y = m[1] * p[0] + m[4] * p[1] + m[7] * p[2];
    const z = m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + 3.4;
    const aspect = W / H;
    const cx = (x * 3.0 / z * scale) / aspect + off;
    const cy = (y * 3.0 / z) * scale;
    return [((cx + 1) / 2) * W, ((1 - cy) / 2) * H];
  }

  let time = 0;
  function frame(dt) {
    time += dt;
    theta += dt * 0.06;
    yaw += (tYaw - yaw) * 0.05;
    phi += (tPhi - phi) * 0.05;
    const m = rotMat(theta + yaw, phi);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix3fv(U.rot, false, m);
    gl.uniform2f(U.aspectOff, W / H, off);
    gl.uniform1f(U.time, time);
    gl.uniform1f(U.dpr, dpr);
    gl.uniform1f(U.scale, scale);

    // the clusters
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(aLoc, 4, gl.FLOAT, false, 0, 0);
    gl.uniform1f(U.big, 0);
    gl.uniform1f(U.ring, 0);
    gl.uniform3fv(U.col, colors.trace);
    gl.uniform1f(U.alpha, colors.light ? 0.85 : 0.8);
    gl.drawArrays(gl.POINTS, 0, N);

    // the outlier: a glow and a core
    gl.bindBuffer(gl.ARRAY_BUFFER, obuf);
    gl.vertexAttribPointer(aLoc, 4, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(U.col, colors.anomaly);
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
    gl.uniform1f(U.ring, 1);
    gl.uniform1f(U.big, 40 + pulse * 18);
    gl.uniform1f(U.alpha, 0.55);
    gl.drawArrays(gl.POINTS, 0, 1);
    gl.uniform1f(U.ring, 0);
    gl.uniform1f(U.big, 10);
    gl.uniform1f(U.alpha, 1);
    gl.drawArrays(gl.POINTS, 0, 1);

    // HUD
    CLUSTERS.forEach((C, i) => {
      const [tx, ty] = project(m, [C.c[0], C.c[1] + C.s[1] * 2.2, C.c[2]]);
      tags[i].style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
    });
    const [rx, ry] = project(m, OUTLIER);
    if (reticle) {
      reticle.classList.toggle("flip", rx > W - 260);
      reticle.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
      reticle.classList.add("on");
    }
    if (rotEl) {
      const deg = ((((theta + yaw) * 180) / Math.PI) % 360 + 360) % 360;
      rotEl.textContent = `${deg.toFixed(1).padStart(5, "0")}°`;
    }
  }

  let raf = 0;
  let last = 0;
  let visible = true;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    frame(dt);
  }
  function start() {
    cancelAnimationFrame(raf);
    last = 0;
    if (reduce.matches || document.hidden || !visible) {
      frame(0);
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  readColors();
  resize();
  start();
  hero?.classList.add("gl-on");

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", start);
  reduce.addEventListener?.("change", start);
  document.addEventListener("themechange", () => {
    readColors();
    frame(0);
  });
  let rt = 0;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      resize();
      frame(0);
    }, 100);
  });
  if (fine.matches) {
    hero?.addEventListener(
      "pointermove",
      (e) => {
        const r = hero.getBoundingClientRect();
        tYaw = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
        tPhi = 0.32 + ((e.clientY - r.top) / r.height - 0.5) * 0.35;
      },
      { passive: true }
    );
  }
})();
