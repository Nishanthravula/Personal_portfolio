// The command console (⌘K, Ctrl+K or /) and the header clock.
// A small shell over the page: it navigates, opens case studies, switches theme and
// prints short answers. Everything it can do is also a plain link or button on the page.

(() => {
  "use strict";

  // ---------- clock: local time in Texas ----------
  const clock = document.getElementById("clock");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const tick = () => (clock.textContent = `TX ${fmt.format(new Date())}`);
    tick();
    setInterval(tick, 1000);
  }

  const dlg = document.getElementById("console");
  const out = document.getElementById("con-out");
  const form = document.getElementById("con-form");
  const input = document.getElementById("con-input");
  if (!dlg || !out || !form || !input || typeof dlg.showModal !== "function") {
    document.querySelectorAll("[data-console]").forEach((b) => (b.hidden = true));
    return;
  }

  const CASES = {
    rstad: "RSTAD: self-supervised anomaly detection for retail time series",
    audit: "Responsible AI audits",
    guard: "mcp-guardrail",
    serve: "Snapshot analytical layer",
    agents: "Agent tooling on the Model Context Protocol",
  };
  const SECTIONS = {
    profile: "about",
    about: "about",
    runlog: "experience",
    experience: "experience",
    deployments: "work",
    projects: "work",
    work: "work",
    stack: "skills",
    skills: "skills",
    uplink: "contact",
    contact: "contact",
  };

  const HELP = [
    ["whoami", "who I am, in one line"],
    ["ls", "what's on this page"],
    ["cd <section>", "go to profile, runlog, deployments, stack or uplink"],
    ["open <project>", "open a case study: rstad, audit, guard, serve, agents"],
    ["experience", "my roles, newest first"],
    ["skills", "the stack, grouped"],
    ["resume", "open the résumé  (cv downloads the PDF)"],
    ["email | linkedin | github", "get in touch"],
    ["theme [dark|light]", "switch theme"],
    ["clear", "clear the screen"],
    ["exit", "close the console"],
  ];
  const COMMANDS = [
    "help", "whoami", "ls", "cd", "open", "experience", "skills", "resume", "cv",
    "email", "linkedin", "github", "theme", "clear", "exit",
    ...Object.keys(SECTIONS), ...Object.keys(CASES).map((c) => `open ${c}`),
  ];

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function print(html, cls = "") {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.innerHTML = html;
    out.appendChild(p);
    out.scrollTop = out.scrollHeight;
  }
  const table = (rows) =>
    rows.map(([a, b]) => `<span class="k">${esc(a.padEnd(26, " "))}</span>${esc(b)}`).join("\n");

  function go(id) {
    dlg.close();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      history.replaceState(null, "", `#${id}`);
    }
  }
  function openCase(name) {
    const btn = document.querySelector(`[data-case="${name}"]`);
    if (!btn) return false;
    dlg.close();
    setTimeout(() => btn.click(), 60);
    return true;
  }
  function setTheme(want) {
    const cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    if (want && want === cur) return cur;
    document.querySelector("[data-theme-toggle]")?.click();
    return cur === "dark" ? "light" : "dark";
  }

  function run(raw) {
    const line = raw.trim();
    print(`<span class="u">nishanth@portfolio</span>:<span class="p">~</span>$ ${esc(line)}`, "echo");
    if (!line) return;
    const [cmd, ...rest] = line.toLowerCase().split(/\s+/);
    const arg = rest.join(" ");

    switch (cmd) {
      case "help":
      case "?":
        print(table(HELP));
        break;
      case "whoami":
        print(
          "Nishanth Ravula. Software and ML engineer at Dollar General (anomaly detection, data systems).\n" +
            "PhD student in AI. MS in Computer Science, University at Buffalo. Texas, open to relocation.\n" +
            '<span class="ok">status: open to ML and software engineering roles</span>'
        );
        break;
      case "ls":
        print(
          table([
            ["profile/", "who I am, results, a live detector"],
            ["runlog/", "experience, drawn as one signal"],
            ["deployments/", "rstad  audit  guard  serve  agents"],
            ["stack/", "languages, data, ML, delivery"],
            ["uplink/", "contact"],
            ["resume.pdf", "one page"],
          ])
        );
        break;
      case "cd": {
        const id = SECTIONS[arg.replace(/[/~.]/g, "")];
        if (id) go(id);
        else print(`cd: no such section: ${esc(arg || "(none)")}. Try <b>ls</b>.`, "err");
        break;
      }
      case "open":
        if (CASES[arg]) {
          if (!openCase(arg)) print("open: could not open that case study.", "err");
        } else print(`open: choose one of ${Object.keys(CASES).join(", ")}`, "err");
        break;
      case "experience":
        print(
          table([
            ["2024-04 → now", "Dollar General · Software Developer"],
            ["2022 → 2023", "University at Buffalo · MS, Computer Science"],
            ["2021-07 → 2022-07", "Tata Consultancy Services · Assistant System Engineer"],
            ["2020-02 → 2021-06", "Halfway · Web Developer"],
            ["2019-10 → 2020-01", "PrimeFort · Frontend Developer intern"],
          ]) + '\n<span class="dim">cd runlog for the details</span>'
        );
        break;
      case "skills":
      case "stack":
        if (cmd === "stack" && !arg) {
          go("skills");
          break;
        }
        print(
          table([
            ["ml", "PyTorch, TensorFlow, scikit-learn, MLflow, Azure ML"],
            ["data", "Oracle, PL/SQL, DuckDB, Parquet, MongoDB, PostgreSQL"],
            ["backend", "Python, FastAPI, Flask, Django, Node.js"],
            ["frontend", "TypeScript, React, Next.js, Redux"],
            ["agents", "Model Context Protocol, OAuth 2.0, LLM evaluation"],
            ["delivery", "Docker, Jenkins, Git, CI/CD, GCP, Azure"],
            ["governance", "EU AI Act, GDPR, NIST AI RMF, fairness metrics"],
          ])
        );
        break;
      case "resume":
        print("opening /resume/ …");
        setTimeout(() => (location.href = "/resume/"), 250);
        break;
      case "cv": {
        const a = document.createElement("a");
        a.href = "/resume.pdf";
        a.download = "";
        a.click();
        print("downloading resume.pdf");
        break;
      }
      case "email":
        print('<a href="mailto:nishanth.ravula@outlook.com">nishanth.ravula@outlook.com</a>');
        break;
      case "linkedin":
        print('<a href="https://www.linkedin.com/in/ravula-nishanth-0716/">linkedin.com/in/ravula-nishanth-0716</a>');
        break;
      case "github":
        print('<a href="https://github.com/Nishanthravula">github.com/Nishanthravula</a>');
        break;
      case "theme":
        print(`theme: ${setTheme(arg === "dark" || arg === "light" ? arg : "")}`);
        break;
      case "clear":
        out.textContent = "";
        break;
      case "exit":
      case "quit":
        dlg.close();
        break;
      case "sudo":
        print("nice try. this incident will be reported (to no one).", "err");
        break;
      default:
        if (SECTIONS[cmd]) go(SECTIONS[cmd]);
        else if (CASES[cmd]) openCase(cmd);
        else print(`command not found: ${esc(cmd)}. Type <b>help</b>.`, "err");
    }
  }

  // ---------- history and completion ----------
  const hist = [];
  let hi = 0;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    if (v.trim()) hist.push(v);
    hi = hist.length;
    input.value = "";
    run(v);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && hist.length) {
      e.preventDefault();
      hi = Math.max(0, hi - 1);
      input.value = hist[hi];
    } else if (e.key === "ArrowDown" && hist.length) {
      e.preventDefault();
      hi = Math.min(hist.length, hi + 1);
      input.value = hist[hi] || "";
    } else if (e.key === "Tab") {
      e.preventDefault();
      const v = input.value.toLowerCase();
      if (!v) return;
      const hits = COMMANDS.filter((c) => c.startsWith(v));
      if (hits.length === 1) input.value = hits[0] + (hits[0].includes(" ") ? "" : " ");
      else if (hits.length > 1) print(hits.join("   "), "dim");
    }
  });

  // ---------- open and close ----------
  let greeted = false;
  function open() {
    if (dlg.open) return;
    dlg.showModal();
    if (!greeted) {
      greeted = true;
      print('nr//portfolio shell. Type <b>help</b> for commands, <b>ls</b> to look around.', "dim");
    }
    setTimeout(() => input.focus(), 30);
  }
  document.querySelectorAll("[data-console]").forEach((b) => b.addEventListener("click", open));
  dlg.querySelector("[data-console-close]")?.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.querySelectorAll("[data-cmd]").forEach((b) =>
    b.addEventListener("click", () => {
      run(b.dataset.cmd);
      input.focus();
    })
  );
  document.addEventListener("keydown", (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      dlg.open ? dlg.close() : open();
    } else if (e.key === "/" && !typing && !document.querySelector("dialog[open]")) {
      e.preventDefault();
      open();
    }
  });
  // show the right shortcut on non-Mac keyboards
  if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
    document.querySelectorAll("kbd").forEach((k) => {
      if (k.textContent === "⌘K") k.textContent = "Ctrl K";
    });
  }
})();
