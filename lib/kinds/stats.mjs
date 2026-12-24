// stats: KPI tiles, optionally with sparklines.
import { esc, fmtNum } from "../util.mjs";

function sparkline(values, index) {
  if (!Array.isArray(values) || values.length < 2) return "";
  const W = 200;
  const H = 34;
  const pad = 3;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (W - pad * 2);
    const y = H - pad - ((v - min) / span) * (H - pad * 2);
    return [x, y];
  });
  const line = pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");
  const area = `M ${pts[0][0].toFixed(2)} ${H} L ${pts.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" L ")} L ${pts[pts.length - 1][0].toFixed(2)} ${H} Z`;
  return (
    `<svg class="stat-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" style="--i:${index}">` +
    `<path d="${area}"/><polyline pathLength="1" points="${line}"/></svg>`
  );
}

export function stats(spec, ctx) {
  const items = spec.items;
  const tiles = items
    .map((it, i) => {
      const rawValue = typeof it.value === "number" ? fmtNum(it.value) : String(it.value);
      const delta = it.delta ?? "";
      const deltaClass = /^[+]/.test(String(delta).trim())
        ? "up"
        : /^[-\\u2212]/.test(String(delta).trim())
          ? "down"
          : "flat";
      const longClass = rawValue.length > 8 ? " long" : "";
      return (
        `<div class="stat" style="--i:${i}">` +
        `<div class="stat-label">${esc(it.label)}</div>` +
        `<div class="stat-value${longClass}">${esc(rawValue)}${it.unit ? `<small>${esc(it.unit)}</small>` : ""}</div>` +
        (delta ? `<div class="stat-delta ${deltaClass}">${esc(delta)}</div>` : "") +
        (it.detail ? `<div class="stat-detail">${esc(it.detail)}</div>` : "") +
        sparkline(it.spark, i) +
        `</div>`
      );
    })
    .join("");

  return {
    body: `<div class="stats" role="img" aria-label="${esc(ctx.alt)}">${tiles}</div>`,
  };
}
