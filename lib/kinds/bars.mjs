// bars: horizontal bar chart (disk usage, counts, rankings).
import { esc, fmtNum, clamp } from "../util.mjs";

const TOKENS = ["green", "cyan", "magenta", "amber", "violet", "red"];

export function bars(spec, ctx) {
  const items = spec.items;
  const max = typeof spec.max === "number" && spec.max > 0 ? spec.max : Math.max(...items.map((i) => i.value), 1);
  const rows = items
    .map((it, i) => {
      const color = TOKENS.includes(it.color) ? it.color : TOKENS[i % TOKENS.length];
      const pct = clamp((it.value / max) * 100, 0, 100);
      const display = it.display ?? (it.unit ? `${fmtNum(it.value)} ${it.unit}` : fmtNum(it.value));
      const title = `${it.label}${it.detail ? " \u2014 " + it.detail : ""}: ${display}`;
      return (
        `<div class="bar-row c-${color}" style="--i:${i}" title="${esc(title)}">` +
        `<div class="bar-label">${esc(it.label)}${it.detail ? `<span class="bar-detail">${esc(it.detail)}</span>` : ""}</div>` +
        `<div class="bar-track" role="presentation"><div class="bar-fill" style="--w:${pct.toFixed(2)}%"></div></div>` +
        `<div class="bar-val">${esc(display)}</div>` +
        `</div>`
      );
    })
    .join("");

  return {
    body: `<div class="bars" role="img" aria-label="${esc(ctx.alt)}">${rows}</div>`,
  };
}
