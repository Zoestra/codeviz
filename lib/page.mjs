// HTML shell: header, panel, notes, agent-readable spec, hover/motion JS.
import { esc } from "./util.mjs";
import { BASE_CSS, PAGE_SCRIPT, themeVars, themeExtra } from "./theme.mjs";

export function renderPage({ spec, body, alt, theme, hash }) {
  const title = esc(spec.title);
  const subtitle = spec.subtitle ? `<p class="sub">${esc(spec.subtitle)}</p>` : "";
  const notes = Array.isArray(spec.notes) && spec.notes.length
    ? `<footer class="notes">${spec.notes.map((n) => `<span>${esc(n)}</span>`).join("")}</footer>`
    : "";
  const json = JSON.stringify(spec, null, 2);
  const embedded = JSON.stringify(spec).replace(/</g, "\\u003c");
  const css = `${themeVars(theme)}${BASE_CSS}${themeExtra(theme)}`;

  return `<!doctype html>
<html lang="en" data-theme="${esc(theme)}" data-motion="on">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(alt)}">
<style>${css}</style>
</head>
<body>
<div class="scanlines" aria-hidden="true"></div>
<div class="vignette" aria-hidden="true"></div>
<main class="wrap">
<header class="hdr">
  <div>
    <div class="eyebrow"><span>codeviz</span><span class="sep">//</span><span>${esc(spec.kind)}</span><span class="sep">//</span><span>${esc(theme)}</span></div>
    <h1>${title}</h1>
    ${subtitle}
  </div>
  <button class="btn" id="motion" type="button">motion: on</button>
</header>
<section class="panel" aria-label="${esc(alt)}">
${body}
</section>
${notes}
<div class="foot"><span>codeviz // deterministic</span><span>spec ${esc(hash)}</span></div>
<details class="spec">
  <summary>agent view // spec</summary>
  <pre>${esc(json)}</pre>
</details>
</main>
<script type="application/json" id="codeviz-spec">${embedded}</script>
<script>${PAGE_SCRIPT}</script>
</body>
</html>
`;
}
