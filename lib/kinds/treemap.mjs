// treemap: nested squarified treemap (disk usage, code size by module).
import { esc, fmtNum } from "../util.mjs";
import { truncate } from "../svg.mjs";

const W = 1000;
const H = 540;
const PALETTE = ["green", "cyan", "magenta", "amber", "violet", "red"];

function prepare(root) {
  const counter = { n: 0 };
  const walk = (node, depth, inherited) => {
    const children = Array.isArray(node.children) ? node.children : [];
    let colorToken;
    if (depth === 0) {
      colorToken = node.color ?? "green";
    } else if (depth === 1) {
      colorToken = node.color ?? PALETTE[counter.n % PALETTE.length];
      counter.n += 1;
    } else {
      colorToken = node.color ?? inherited;
    }
    const out = {
      label: node.label,
      detail: node.detail,
      depth,
      color: colorToken,
      children: [],
    };
    if (children.length) {
      out.children = children.map((c) => walk(c, depth + 1, colorToken));
      out.value = out.children.reduce((s, c) => s + c.value, 0);
    } else {
      out.value = node.value;
    }
    return out;
  };
  return walk(root, 0, "green");
}

function worst(row, side) {
  const sum = row.reduce((s, r) => s + r.area, 0);
  let max = 0;
  let min = Infinity;
  for (const r of row) {
    if (r.area > max) max = r.area;
    if (r.area < min) min = r.area;
  }
  return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
}

function squarify(items, x, y, w, h) {
  const totalValue = items.reduce((s, i) => s + i.value, 0);
  if (!(totalValue > 0) || w <= 0 || h <= 0) return [];
  const scale = (w * h) / totalValue;
  const remaining = items.map((item) => ({ child: item, area: item.value * scale }));
  const out = [];
  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;
  while (remaining.length) {
    const side = Math.min(rw, rh);
    if (side <= 0) break;
    const row = [remaining.shift()];
    let rowSum = row[0].area;
    while (remaining.length) {
      const cand = [...row, remaining[0]];
      if (worst(cand, side) < worst(row, side)) {
        const next = remaining.shift();
        row.push(next);
        rowSum += next.area;
      } else {
        break;
      }
    }
    if (rw >= rh) {
      const colW = rowSum / rh;
      let yy = ry;
      for (const r of row) {
        const hh = (r.area / rowSum) * rh;
        out.push({ child: r.child, x: rx, y: yy, w: colW, h: hh });
        yy += hh;
      }
      rx += colW;
      rw -= colW;
    } else {
      const rowH = rowSum / rw;
      let xx = rx;
      for (const r of row) {
        const ww = (r.area / rowSum) * rw;
        out.push({ child: r.child, x: xx, y: ry, w: ww, h: rowH });
        xx += ww;
      }
      ry += rowH;
      rh -= rowH;
    }
  }
  return out;
}

export function treemap(spec, ctx) {
  const root = prepare(spec.root);
  const leaves = [];
  const frames = [];

  const layout = (node, x, y, w, h) => {
    if (!node.children || !node.children.length) {
      leaves.push({ node, x, y, w, h });
      return;
    }
    const header = node.depth === 0 ? 0 : 20;
    frames.push({ node, x, y, w, h });
    const inner = {
      x: x + (node.depth === 0 ? 0 : 2),
      y: y + header,
      w: w - (node.depth === 0 ? 0 : 4),
      h: h - header - 2,
    };
    if (inner.w <= 0 || inner.h <= 0) return;
    const kids = [...node.children].sort((a, b) => b.value - a.value || a.order - b.order);
    for (const rect of squarify(kids, inner.x, inner.y, inner.w, inner.h)) {
      layout(rect.child, rect.x, rect.y, rect.w, rect.h);
    }
  };
  layout(root, 0, 0, W, H);

  const leafMarkup = leaves
    .map((leaf, i) => {
      const { node, x, y, w, h } = leaf;
      const unit = spec.unit ? ` ${spec.unit}` : "";
      const valueText = `${fmtNum(Math.round(node.value * 100) / 100)}${unit}`;
      const pad = 7;
      const chars = Math.floor((w - pad * 2) / 6.9);
      const label = chars >= 3 ? truncate(node.label, chars) : "";
      const showVal = h >= 38 && w >= 78;
      const title = `${node.label}: ${valueText}${node.detail ? " \u2014 " + node.detail : ""}`;
      return (
        `<g class="tm-cell" style="--i:${i}">` +
        `<title>${esc(title)}</title>` +
        `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0, w).toFixed(2)}" height="${Math.max(0, h).toFixed(2)}" fill="var(--c-${node.color})" fill-opacity="${node.depth >= 2 ? 0.24 : 0.34}" stroke="rgba(2,5,7,.75)" stroke-width="1.5"/>` +
        (label && h >= 20
          ? `<text class="tm-leaf-label" x="${x + pad}" y="${y + 17}">${esc(label)}</text>`
          : "") +
        (showVal ? `<text class="tm-leaf-val" x="${x + pad}" y="${y + 32}">${esc(valueText)}</text>` : "") +
        `</g>`
      );
    })
    .join("");

  const frameMarkup = frames
    .slice()
    .sort((a, b) => a.node.depth - b.node.depth)
    .map((frame) => {
      const { node, x, y, w, h } = frame;
      const label =
        node.depth > 0 && w > 70 && h > 24
          ? `<text class="tm-group-label" x="${x + 6}" y="${y + 14}">${esc(truncate(node.label, Math.floor((w - 12) / 7)))}</text>`
          : "";
      return (
        `<g>` +
        `<rect class="tm-frame" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0, w).toFixed(2)}" height="${Math.max(0, h).toFixed(2)}"/>` +
        label +
        `</g>`
      );
    })
    .join("");

  const body =
    `<svg class="tm-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ctx.alt)}" preserveAspectRatio="xMidYMid meet">` +
    leafMarkup +
    frameMarkup +
    `</svg>`;

  return { body, width: W, height: H };
}
