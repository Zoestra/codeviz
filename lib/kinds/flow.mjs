// flow: deterministic top-to-bottom flowchart / code logic flow.
import { esc, clamp } from "../util.mjs";
import { wrapText, textWidth } from "../svg.mjs";
import { rankNodes } from "../layout.mjs";

const NODE_KINDS = new Set(["step", "decision", "start", "end", "io", "code"]);
const EDGE_KINDS = new Set(["default", "yes", "no", "error"]);

function shapeFor(kind, w, h) {
  const halfW = w / 2;
  const halfH = h / 2;
  switch (kind) {
    case "decision": {
      const s = Math.min(20, w / 4);
      const pts = [
        [-halfW + s, -halfH],
        [halfW - s, -halfH],
        [halfW, 0],
        [halfW - s, halfH],
        [-halfW + s, halfH],
        [-halfW, 0],
      ]
        .map((p) => `${p[0]},${p[1]}`)
        .join(" ");
      return `<polygon class="shape" points="${pts}"/>`;
    }
    case "io": {
      const s = Math.min(14, w / 6);
      const pts = [
        [-halfW + s, -halfH],
        [halfW, -halfH],
        [halfW - s, halfH],
        [-halfW, halfH],
      ]
        .map((p) => `${p[0]},${p[1]}`)
        .join(" ");
      return `<polygon class="shape" points="${pts}"/>`;
    }
    case "start":
    case "end":
      return `<rect class="shape" x="${-halfW}" y="${-halfH}" width="${w}" height="${h}" rx="${halfH}"/>`;
    default:
      return `<rect class="shape" x="${-halfW}" y="${-halfH}" width="${w}" height="${h}" rx="7"/>`;
  }
}

function cubicAt(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

export function flow(spec, ctx) {
  const nodes = spec.nodes;
  const edges = spec.edges ?? [];
  const { rankOf } = rankNodes(nodes, edges);

  const measured = nodes.map((n, index) => {
    const labelLines = wrapText(n.label, 26).slice(0, 5);
    const detailLines = n.detail ? wrapText(n.detail, 34).slice(0, 4) : [];
    const textW = Math.max(
      40,
      ...labelLines.map((l) => textWidth(l)),
      ...detailLines.map((l) => textWidth(l, 10.5)),
    );
    const w = clamp(textW + 44, 118, 264);
    const h = 22 + labelLines.length * 17 + (detailLines.length ? 6 + detailLines.length * 14 : 0);
    return {
      ...n,
      index,
      kind: NODE_KINDS.has(n.kind) ? n.kind : "step",
      labelLines,
      detailLines,
      w,
      h,
    };
  });

  const ranks = [...new Set(measured.map((n) => rankOf(n.id)))].sort((a, b) => a - b);
  const rows = ranks.map((r) => measured.filter((n) => rankOf(n.id) === r));

  const pad = 30;
  const gapX = 46;
  const gapY = 76;
  const hasBack = edges.some((e) => e.from !== e.to && rankOf(e.to) < rankOf(e.from));
  const hasSelf = edges.some((e) => e.from === e.to);
  const leftExt = hasBack ? 66 : 0;
  const rightExt = hasSelf ? 58 : 0;

  const rowWidths = rows.map((row) => row.reduce((s, n) => s + n.w, 0) + (row.length - 1) * gapX);
  const maxRowW = Math.max(0, ...rowWidths);
  const W = Math.max(640, maxRowW + pad * 2 + leftExt + rightExt);
  const contentX = pad + leftExt;
  const contentW = W - pad - rightExt - contentX;

  let y = pad;
  for (const row of rows) {
    const rowH = Math.max(0, ...row.map((n) => n.h));
    const rowW = row.reduce((s, n) => s + n.w, 0) + (row.length - 1) * gapX;
    let x = contentX + (contentW - rowW) / 2;
    for (const n of row) {
      n.cx = x + n.w / 2;
      n.cy = y + rowH / 2;
      x += n.w + gapX;
    }
    y += rowH + gapY;
  }
  const H = Math.max(280, y - gapY + pad);

  const byId = new Map(measured.map((n) => [n.id, n]));
  const edgeMarkup = [];
  const labelMarkup = [];

  edges.forEach((e, i) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) return;
    const kind = EDGE_KINDS.has(e.kind) ? e.kind : "default";
    const marker = kind === "no" ? "arw-warn" : kind === "error" ? "arw-bad" : kind === "yes" ? "arw" : "arw";
    let d;
    let mid;
    let cls = `edge e-${kind}`;
    let labelPos;

    if (e.from === e.to) {
      const sx = a.cx + a.w / 2;
      const sy0 = a.cy - a.h * 0.28;
      const sy1 = a.cy + a.h * 0.28;
      d = `M ${sx} ${sy0} C ${sx + 48} ${a.cy - a.h * 0.55}, ${sx + 48} ${a.cy + a.h * 0.55}, ${sx} ${sy1}`;
      mid = { x: sx + 32, y: a.cy };
      labelPos = { x: mid.x + 4, y: mid.y };
      cls += " e-back";
    } else if (rankOf(e.to) < rankOf(e.from)) {
      const sx = a.cx - a.w / 2;
      const sy = a.cy;
      const tx = b.cx - b.w / 2;
      const ty = b.cy;
      const bulge = Math.min(sx, tx) - 64;
      const p0 = { x: sx, y: sy };
      const p1 = { x: bulge, y: sy };
      const p2 = { x: bulge, y: ty };
      const p3 = { x: tx, y: ty };
      d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
      mid = cubicAt(p0, p1, p2, p3, 0.5);
      labelPos = { x: mid.x - 6, y: mid.y };
      cls += " e-back";
    } else if (rankOf(e.to) === rankOf(e.from)) {
      const forward = b.cx >= a.cx;
      const sx = a.cx + (forward ? a.w / 2 : -a.w / 2);
      const sy = a.cy;
      const tx = b.cx + (forward ? -b.w / 2 : b.w / 2);
      const ty = b.cy;
      const dx = (tx - sx) * 0.5;
      const p0 = { x: sx, y: sy };
      const p1 = { x: sx + dx, y: sy - 26 };
      const p2 = { x: tx - dx, y: ty - 26 };
      const p3 = { x: tx, y: ty };
      d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
      mid = cubicAt(p0, p1, p2, p3, 0.5);
      labelPos = { x: mid.x, y: mid.y - 8 };
    } else {
      const p0 = { x: a.cx, y: a.cy + a.h / 2 };
      const p3 = { x: b.cx, y: b.cy - b.h / 2 - 1 };
      const dy = p3.y - p0.y;
      const p1 = { x: p0.x, y: p0.y + dy * 0.45 };
      const p2 = { x: p3.x, y: p3.y - dy * 0.45 };
      d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
      mid = cubicAt(p0, p1, p2, p3, 0.5);
      labelPos = { x: mid.x, y: mid.y };
    }

    edgeMarkup.push(
      `<path class="${cls}" d="${d}" marker-end="url(#${marker})" pathLength="1" data-edge="${i}" data-source="${esc(e.from)}" data-target="${esc(e.to)}" style="--i:${i}"/>`,
    );

    if (e.label) {
      const text = String(e.label);
      const bw = textWidth(text, 10.5) + 12;
      const bh = 16;
      labelMarkup.push(
        `<g class="elabel-g"><rect class="elabel-bg" x="${labelPos.x - bw / 2}" y="${labelPos.y - bh / 2 - 1}" width="${bw}" height="${bh}" rx="2"/>` +
          `<text class="elabel" x="${labelPos.x}" y="${labelPos.y + 3.5}" text-anchor="middle">${esc(text)}</text></g>`,
      );
    }
  });

  const nodeMarkup = measured
    .map((n) => {
      const lines = n.labelLines.map(
        (line, i) => `<tspan x="0" y="${-((n.labelLines.length * 17 + (n.detailLines.length ? 6 + n.detailLines.length * 14 : 0)) / 2) + 13 + i * 17}">${esc(line)}</tspan>`,
      );
      const detail = n.detailLines.map(
        (line, j) =>
          `<tspan x="0" y="${-((n.labelLines.length * 17 + (6 + n.detailLines.length * 14)) / 2) + n.labelLines.length * 17 + 6 + 12 + j * 14}">${esc(line)}</tspan>`,
      );
      const title = `${n.label}${n.detail ? " \u2014 " + n.detail : ""}`;
      return (
        `<g class="node kind-${n.kind}" data-node="${esc(n.id)}" transform="translate(${n.cx} ${n.cy})" style="--i:${n.index}">` +
        `<title>${esc(title)}</title>` +
        shapeFor(n.kind, n.w, n.h) +
        `<text class="nlabel" text-anchor="middle">${lines.join("")}</text>` +
        (detail.length ? `<text class="ndetail" text-anchor="middle">${detail.join("")}</text>` : "") +
        `</g>`
      );
    })
    .join("");

  const defs =
    `<defs>` +
    `<filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<marker id="arw" viewBox="0 0 8 6" refX="8" refY="3" markerWidth="8" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L8,3 L0,6 Z" fill="var(--accent)"/></marker>` +
    `<marker id="arw-warn" viewBox="0 0 8 6" refX="8" refY="3" markerWidth="8" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L8,3 L0,6 Z" fill="var(--warn)"/></marker>` +
    `<marker id="arw-bad" viewBox="0 0 8 6" refX="8" refY="3" markerWidth="8" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L8,3 L0,6 Z" fill="var(--bad)"/></marker>` +
    `</defs>`;

  const body = `<svg data-graph class="flow-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ctx.alt)}" preserveAspectRatio="xMidYMid meet">${defs}${edgeMarkup.join("")}${labelMarkup.join("")}${nodeMarkup}</svg>`;
  return { body, width: W, height: H };
}
