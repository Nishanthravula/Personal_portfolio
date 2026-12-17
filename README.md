# nishanthravula.netlify.app

Personal site of Nishanth Ravula: anomaly detection, ML systems and responsible AI.

A single, hand-built page styled as an engineer's console. The hero is a slowly turning latent space
drawn in raw WebGL, with one point flagged as the outlier. A command console (⌘K, Ctrl+K or /) can
navigate the page, open case studies and print answers. Sections are system modules: 01 Profile
(results and a live detector), 02 Run log (the career drawn as one signal as you scroll, then the
detail), 03 Deployments (case studies with live demos), 04 Stack and 05 Uplink. Dark by default,
with a light theme.

Case studies have their own links: `/#rstad`, `/#audit`, `/#guard`, `/#serve`, `/#agents`.

| Path | What it is |
|---|---|
| `index.html` | The whole site |
| `resume/index.html`, `assets/resume.css` | Résumé page, printable to one Letter page |
| `resume.pdf` | The résumé as a PDF (regenerate by printing `/resume/` to PDF after edits) |
| `llms.txt` | Plain-text profile summary for AI tools |
| `assets/site.css` | Styles, light and dark themes, responsive layout (Geist and Geist Mono) |
| `assets/signal.js` | The hero's live seasonal robust z-score anomaly detector |
| `assets/figures.js` | Case-study demos: RSTAD scoring, fairness thresholds, secret redaction, request tracing |
| `assets/site.js` | Theme switch, case-study dialogs, mobile menu, section highlighting, slider fills |
| `assets/theme.js` | Applies the saved theme before first paint |
| `assets/fonts/` | Self-hosted Geist and Geist Mono |
| `assets/trace.js` | The Experience stage: draws the career signal from scroll progress |
| `assets/latent.js` | The hero's WebGL latent space and outlier reticle; pauses off screen |
| `assets/console.js` | The command console and the header clock |
| `assets/icons/` | Technology logos from devicon (MIT) for the skills section |
| `thanks/`, `404.html` | Contact-form confirmation and not-found pages |
| `netlify.toml` | Security headers, caching and redirects from old URLs |
| `scripts/stamp_assets.py` | Adds content hashes to asset URLs so browsers never use stale files |

After editing anything in `assets/`, run `python3 scripts/stamp_assets.py`.

The contact form uses Netlify Forms (`name="contact"`). Run locally with any static server, for
example `python3 -m http.server`.
