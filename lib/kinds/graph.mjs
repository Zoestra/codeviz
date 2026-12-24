// graph: deterministic node-link diagram. Force layout is seeded (no RNG):
// phyllotaxis start positions + fixed iteration schedule, so the same spec
// always produces the same picture.
import { esc, clamp } from "../util.mjs";
import { truncate } from "../svg.mjs";
import { rankNodes } from "../layout.mjs";

const PAD = 58;
const W = 960;
const H = 620;

function forceLayout(nodes, edges) {
  const n = nodes.length;
  const cx = W / 2;
  const cy = H / 2;
  if (n === 1) return [{ x: cx, y: cy }];

  const k = Math.max(55, 0.78 * Math.sqrt(((W - 2 * PAD) * (H - 2 * PAD)) / n));
  const pos = nodes.map((node, i) => {
    const angle = i * 2.399963229728653; // golden angle, deterministic
    const radius = Math.min(W, H) * 0.32 * Math.sqrt((i + 1) / n);
    return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius, dx: 0, dy: 0 };
  });
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const E = [];
  for (const e of edges) {
    const a = index.get(e.from);
    const b = index.get(e.to);
    if (a !== undefined && b !== undefined && a !== b) E.push([a, b]);
  }

  let temp = Math.min(W, H) * 0.14;
  const iterations = n <= 90 ? 300 : 160;
  for (let it = 0; it < iterations; it += 1) {
    for (const p of pos) {
      p.dx = 0;
      p.dy = 0;
    }
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) {
          dx = 0.01;
          dy = 0.01;
          dist = 0.014;
        }
        const force = (k * k) / dist;
        const ux = dx / dist;
        const uy = dy / dist;
        pos[i].dx += ux * force;
        pos[i].dy += uy * force;
        pos[j].dx -= ux * force;
        pos[j].dy -= uy * force;
      }
    }
    for (const [a, b] of E) {
      let dx = pos[b].x - pos[a].x;
      let dy = pos[b].y - pos[a].y;
      let dist = Math.hypot(dx, dy);
      if (dist < 0.01) dist = 0.01;
      const force = (dist * dist) / k;
      const ux = dx / dist;
      const uy = dy / dist;
      pos[a].dx += ux * force;
      pos[a].dy += uy * force;
      pos[b].dx -= ux * force;
      pos[b].dy -= uy * force;
    }
    for (const p of pos) {
      p.dx += (cx - p.x) * 0.03;
      p.dy += (cy - p.y) * 0.03;
      const d = Math.hypot(p.dx, p.dy);
      if (d > 0) {
        const m = Math.min(d, temp);
        p.x += (p.dx / d) * m;
        p.y += (p.dy / d) * m;
      }
      p.x = clamp(p.x, PAD, W - PAD);
      p.y = clamp(p.y, PAD, H - PAD);
    }
    temp *= 0.985;
  }

  // Normalize the final bounding box so the picture uses the frame.
  const margin = 76;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pos) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const scale = Math.min((W - margin * 2) / spanX, (H - margin * 2) / spanY);
  return pos.map((p) => ({
    x: margin + (p.x - minX) * scale + (W - margin * 2 - spanX * scale) / 2,
    y: margin + (p.y - minY) * scale + (H - margin * 2 - spanY * scale) / 2,
  }));
}

function ringLayout(nodes) {
  const n = nodes.length;
  if (n === 1) return [{ x: W / 2, y: H / 2 }];
  const rx = (W - 190) / 2;
  const ry = (H - 170) / 2;
  return nodes.map((node, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { x: W / 2 + Math.cos(a) * rx, y: H / 2 + Math.sin(a) * ry };
  });
}

function gridLayout(nodes) {
  const n = nodes.length;
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const margin = 90;
  return nodes.map((node, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      x: margin + ((c + 0.5) / cols) * (W - margin * 2),
      y: margin + ((r + 0.5) / rows) * (H - margin * 2),
    };
  });
}

function layeredLayout(nodes, edges) {
  const { rankOf } = rankNodes(nodes, edges);
  const ranks = [...new Set(nodes.map((n) => rankOf(n.id)))].sort((a, b) => a - b);
  const rows = ranks.map((r) => nodes.filter((n) => rankOf(n.id) === r));
  const marginX = 90;
  const marginY = 70;
  const rowGap = rows.length > 1 ? (H - marginY * 2) / (rows.length - 1) : 0;
  const positions = new Map();
  rows.forEach((row, ri) => {
    const y = rows.length > 1 ? marginY + ri * rowGap : H / 2;
    const gap = (W - marginX * 2) / Math.max(1, row.length);
    row.forEach((node, i) => {
      positions.set(node.id, { x: marginX + gap * (i + 0.5), y });
    });
  });
  return nodes.map((n) => positions.get(n.id));
}

export function graph(spec, ctx) {
  const nodes = spec.nodes;
  const edges = spec.edges ?? [];
  const layout = spec.layout ?? "force";
  const directed = spec.directed !== false;

  let positions;
  if (layout === "ring") positions = ringLayout(nodes);
  else if (layout === "grid") positions = gridLayout(nodes);
  else if (layout === "layered") positions = layeredLayout(nodes, edges);
  else positions = forceLayout(nodes, edges);

  const groupOrder = [];
  for (const n of nodes) {
    if (n.group && !groupOrder.includes(n.group)) groupOrder.push(n.group);
  }
  // First-seen group order gets distinct palette slots (stable across renders).
  const PALETTE = ["green", "cyan", "magenta", "amber", "violet", "red"];
  const groupColorOf = new Map(groupOrder.map((g, i) => [g, PALETTE[i % PALETTE.length]]));

  const meta = nodes.map((n, i) => {
    const size = typeof n.size === "number" ? clamp(n.size, 0.5, 3) : 1;
    return { ...n, r: 6 + size * 4.5, pos: positions[i], index: i };
  });
  const byId = new Map(meta.map((n) => [n.id, n]));

  const edgeMarkup = [];
  edges.forEach((e, i) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b || a === b) return;
    let dx = b.pos.x - a.pos.x;
    let dy = b.pos.y - a.pos.y;
    let dist = Math.hypot(dx, dy);
    if (dist < 0.01) dist = 0.01;
    const ux = dx / dist;
    const uy = dy / dist;
    const x1 = a.pos.x + ux * (a.r + 2);
    const y1 = a.pos.y + uy * (a.r + 2);
    const x2 = b.pos.x - ux * (b.r + 3);
    const y2 = b.pos.y - uy * (b.r + 3);
    const weight = typeof e.weight === "number" ? clamp(e.weight, 0.3, 6) : 1;
    const width = 0.8 + weight * 0.35;
    edgeMarkup.push(
      `<line class="edge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"` +
        (directed ? ' marker-end="url(#garw)"' : "") +
        ` style="stroke-width:${width}px;--i:${i}" pathLength="1" data-edge="${i}" data-source="${esc(e.from)}" data-target="${esc(e.to)}">` +
        (e.label ? `<title>${esc(e.label)}</title>` : "") +
        `</line>`,
    );
  });

  const nodeMarkup = meta
    .map((n) => {
      const token = n.group ? groupColorOf.get(n.group) : null;
      const style = `--i:${n.index}` + (token ? `;--gc:var(--c-${token})` : "");
      const label = truncate(n.label, 26);
      const title = `${n.label}${n.group ? " [" + n.group + "]" : ""}${n.detail ? " \u2014 " + n.detail : ""}`;
      return (
        `<g class="node" data-node="${esc(n.id)}" style="${style}">` +
        `<title>${esc(title)}</title>` +
        `<circle class="shape" cx="${n.pos.x}" cy="${n.pos.y}" r="${n.r}"/>` +
        `<text class="nlabel" x="${n.pos.x}" y="${n.pos.y + n.r + 15}" text-anchor="middle">${esc(label)}</text>` +
        `</g>`
      );
    })
    .join("");

  const legend =
    groupOrder.length > 0
      ? `<div class="graph-legend" aria-hidden="true">` +
        groupOrder
          .map(
            (g) =>
              `<span class="lg" style="--gc:var(--c-${groupColorOf.get(g)})"><i></i>${esc(g)}</span>`,
          )
          .join("") +
        `</div>`
      : "";

  const defs =
    `<defs>` +
    `<filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<marker id="garw" viewBox="0 0 8 6" refX="7.4" refY="3" markerWidth="7" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L8,3 L0,6 Z" fill="var(--accent)"/></marker>` +
    `</defs>`;

  const body =
    legend +
    `<svg data-graph class="graph-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ctx.alt)}" preserveAspectRatio="xMidYMid meet">` +
    `${defs}${edgeMarkup.join("")}${nodeMarkup}</svg>`;

  return { body, width: W, height: H };
}
