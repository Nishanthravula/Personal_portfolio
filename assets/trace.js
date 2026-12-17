// Experience, read as one signal.
// The stage is tall and its inner panel is sticky, so the screen holds while you scroll.
// Scroll progress draws a signal line across five stretches of my career, one after another.
// Where a role shipped a measurable result, the line spikes and the spike is flagged,
// the way a detector would flag it. A year counter and a caption follow the line.
// Built on the "drawn path" pattern: each stretch is its own path with pathLength=1,
// and scroll progress writes stroke-dashoffset directly (no CSS transition on it).

(() => {
  "use strict";

  const stage = document.getElementById("trace-stage");
  const svg = document.getElementById("trace-svg");
  if (!stage || !svg) return;

  const NS = "http://www.w3.org/2000/svg";
  const LEGS = [
    {
      from: 2019.8, to: 2020.1, level: 0.2,
      when: "October 2019 to January 2020",
      title: "PrimeFort · Frontend Developer intern",
      body: "Where it started: React interfaces for client websites.",
    },
    {
      from: 2020.1, to: 2021.5, level: 0.35,
      when: "February 2020 to June 2021",
      title: "Halfway · Web Developer",
      body: "Built the React and Next.js front end with Google sign-in and Maps.",
      flag: "35% faster pages",
      short: "35% faster",
    },
    {
      from: 2021.5, to: 2022.6, level: 0.5,
      when: "July 2021 to July 2022",
      title: "Tata Consultancy Services · Assistant System Engineer",
      body: "Deep learning for autonomous-vehicle perception in TensorFlow; led annotation quality control.",
      flag: "20% more accurate models",
      short: "+20% accuracy",
    },
    {
      from: 2022.6, to: 2024.3, level: 0.6,
      when: "2022 to 2023",
      title: "University at Buffalo · MS, Computer Science and Engineering",
      body: "Graduate study in machine learning and systems.",
    },
    {
      from: 2024.3, to: 2026.97, level: 0.78,
      when: "April 2024 to present",
      title: "Dollar General · Software Developer",
      body: "Anomaly detection and data systems for retail ordering across the store network. Now also a PhD student in AI.",
      flag: "40% fewer data errors",
      short: "40% fewer errors",
    },
  ];
  const FLAG_AT = 0.72; // where in its stretch a leg spikes
  const WINDOW = [0.04, 0.9]; // a little scroll to arrive and to leave

  const q = (s) => stage.querySelector(s);
  const yearEl = q(".t-year");
  const flagsEl = q(".t-flags");
  const whenEl = q(".t-when");
  const titleEl = q(".t-title");
  const bodyEl = q(".t-body");
  const steps = [...stage.querySelectorAll(".trace-steps li")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const ease = (t) => 1 - (1 - t) ** 3;

  // deterministic noise so the line looks the same on every visit
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  let legs = []; // { path, ghost, len, flag: {g, x, y} }
  let rider = null;
  let w = 0;
  let h = 0;

  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function build() {
    const box = svg.parentElement.getBoundingClientRect();
    w = Math.max(240, Math.round(box.width));
    h = Math.max(200, Math.round(box.height));
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.textContent = "";

    const phone = w < 640;
    const padX = phone ? 18 : 40;
    const top = h * 0.2;
    const bottom = h * 0.86;
    const levelY = (lv) => bottom - (bottom - top) * lv;
    const legW = (w - padX * 2) / LEGS.length;
    const step = phone ? 5 : 6;
    const amp = phone ? 5 : 8;
    const rand = rng(20191001);

    // faint grid and year ticks
    const grid = el("g", { class: "t-grid" }, svg);
    for (let i = 0; i <= LEGS.length; i++) {
      const x = padX + legW * i;
      el("line", { x1: x, y1: top - 10, x2: x, y2: bottom + 8 }, grid);
    }
    el("line", { class: "t-base", x1: padX, y1: bottom + 8, x2: w - padX, y2: bottom + 8 }, grid);
    LEGS.forEach((L, i) => {
      const t = el("text", { x: padX + legW * i + 6, y: bottom + 26, class: "t-tick" }, grid);
      t.textContent = String(Math.floor(L.from));
    });

    const ghostG = el("g", { class: "t-ghost" }, svg);
    const lineG = el("g", { class: "t-line" }, svg);
    const flagG = el("g", { class: "t-flagged" }, svg);

    let prevY = levelY(LEGS[0].level);
    legs = LEGS.map((L, i) => {
      const x0 = padX + legW * i;
      const x1 = x0 + legW;
      const base0 = prevY;
      const base1 = levelY(L.level);
      const spikeX = x0 + legW * FLAG_AT;
      const spikeH = Math.min(h * 0.34, phone ? 80 : 160);
      let d = `M${x0.toFixed(1)} ${prevY.toFixed(1)}`;
      let flag = null;
      for (let x = x0 + step; x <= x1 + 0.5; x += step) {
        const u = (x - x0) / legW;
        let y = base0 + (base1 - base0) * (u * u * (3 - 2 * u));
        y += Math.sin(x * 0.045) * amp * 0.6 + (rand() - 0.5) * amp;
        if (L.flag) {
          const dd = (x - spikeX) / step;
          y -= Math.exp(-dd * dd * 0.9) * spikeH;
          if (Math.abs(x - spikeX) < step / 2 + 0.01) flag = { x, y };
        }
        d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
        prevY = y;
      }
      const ghost = el("path", { d }, ghostG);
      const path = el("path", { d, pathLength: "1" }, lineG);
      let g = null;
      if (flag) {
        g = el("g", { class: "t-flag" }, flagG);
        el("circle", { cx: flag.x, cy: flag.y, r: 13, class: "t-ring" }, g);
        el("circle", { cx: flag.x, cy: flag.y, r: 4.5, class: "t-dot" }, g);
        const label = el("text", { class: "t-label" }, g);
        if (phone && flag.y - 20 < 14) {
          // no room above the spike: put the label beside it
          label.setAttribute("x", flag.x - 18);
          label.setAttribute("y", flag.y + 4);
          label.setAttribute("text-anchor", "end");
          label.textContent = L.short;
        } else if (phone) {
          label.setAttribute("x", flag.x);
          label.setAttribute("y", flag.y - 20);
          label.setAttribute("text-anchor", "middle");
          label.textContent = L.short;
        } else {
          const right = flag.x > w * 0.7;
          label.setAttribute("x", flag.x + (right ? -18 : 18));
          label.setAttribute("y", flag.y - 8);
          label.setAttribute("text-anchor", right ? "end" : "start");
          label.textContent = L.flag;
        }
        // keep the label inside the frame
        const bb = label.getBBox();
        const shift = bb.x < 4 ? 4 - bb.x : bb.x + bb.width > w - 4 ? w - 4 - (bb.x + bb.width) : 0;
        if (shift) label.setAttribute("x", Number(label.getAttribute("x")) + shift);
      }
      return { path, ghost, len: 0, g, flagAt: flag ? (flag.x - x0) / legW : 1 };
    });
    legs.forEach((L) => (L.len = L.path.getTotalLength()));

    rider = el("g", { class: "t-rider" }, svg);
    el("circle", { r: 11, class: "t-halo" }, rider);
    el("circle", { r: 4, class: "t-head" }, rider);
  }

  let current = -1;
  function setStep(i) {
    if (i === current) return;
    current = i;
    const L = LEGS[i];
    whenEl.textContent = L.when;
    titleEl.textContent = L.title;
    bodyEl.textContent = L.body;
    steps.forEach((s, k) => s.classList.toggle("on", k <= i));
  }

  function draw() {
    const rect = stage.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = clamp(-rect.top / Math.max(1, rect.height - vh));
    const u = range(p, WINDOW[0], WINDOW[1]) * legs.length;
    const active = clamp(Math.floor(u), 0, legs.length - 1);
    let flags = 0;

    legs.forEach((L, i) => {
      const k = ease(clamp(u - i));
      L.path.style.strokeDashoffset = String(1 - k);
      if (L.g) {
        const on = k >= L.flagAt;
        L.g.classList.toggle("on", on);
        if (on) flags++;
      }
      if (i === active && rider) {
        const pt = L.path.getPointAtLength(L.len * k);
        rider.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      }
    });

    const k = ease(clamp(u - active));
    const year = LEGS[active].from + (LEGS[active].to - LEGS[active].from) * k;
    yearEl.textContent = String(Math.min(2026, Math.floor(year)));
    flagsEl.textContent = String(flags);
    setStep(active);
    stage.classList.toggle("done", u >= legs.length - 0.001);
    document.documentElement.classList.toggle("quiet-bg", rect.top < vh && rect.bottom > 0);
  }

  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      draw();
    });
  };

  build();
  draw();
  stage.classList.add("armed");
  window.addEventListener("scroll", queue, { passive: true });
  let rt = 0;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      build();
      current = -1;
      draw();
    }, 120);
  });
  reduce.addEventListener?.("change", draw);
  // rebuild if the frame changes size for any other reason (fonts, scrollbars)
  if ("ResizeObserver" in window) {
    let last = "";
    new ResizeObserver(([e]) => {
      const key = `${Math.round(e.contentRect.width)}x${Math.round(e.contentRect.height)}`;
      if (key === last) return;
      last = key;
      build();
      current = -1;
      draw();
    }).observe(svg.parentElement);
  }
})();
