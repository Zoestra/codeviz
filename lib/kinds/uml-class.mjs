// uml-class: class diagram with compartments and typed relationships.
// Deterministic layered layout: parents above children for inheritance and
// realization; other relationships follow their from -> to direction.
import { esc, clamp } from "../util.mjs";
import { wrapText, textWidth } from "../svg.mjs";
import { rankNodes } from "../layout.mjs";

const REL_TYPES = new Set([
  "association",
  "inheritance",
  "realization",
  "composition",
  "aggregation",
  "dependency",
]);

function cubicAt(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

export function umlClass(spec, ctx) {
  const classes = spec.classes;
  const rels = spec.relationships ?? [];

  const measured = classes.map((c, index) => {
    const stereo = c.stereotype ? `\u00AB${c.stereotype}\u00BB` : "";
    const labelLines = wrapText(c.label, 26).slice(0, 2);
    const attrAll = (c.attributes ?? []).flatMap((a) => wrapText(a, 34));
    const methodAll = (c.methods ?? []).flatMap((m) => wrapText(m, 34));
    const attrLines = attrAll.length > 16 ? [...attrAll.slice(0, 15), "\u2026"] : attrAll;
    const methodLines = methodAll.length > 16 ? [...methodAll.slice(0, 15), "\u2026"] : methodAll;
    const headerH = 9 + (stereo ? 13 : 0) + labelLines.length * 18 + 9;
    const attrH = attrLines.length ? 12 + attrLines.length * 15 : 0;
    const methodH = methodLines.length ? 12 + methodLines.length * 15 : 0;
    const h = headerH + attrH + methodH;
    const widths = [
      60,
      ...labelLines.map((l) => textWidth(l, 13)),
      ...(stereo ? [textWidth(stereo, 10)] : []),
      ...attrLines.map((l) => textWidth(l, 11)),
      ...methodLines.map((l) => textWidth(l, 11)),
    ];
    const w = clamp(Math.max(...widths) + 26, 150, 320);
    return {
      ...c,
      index,
      stereo,
      labelLines,
      attrLines,
      methodLines,
      fullAttrs: c.attributes ?? [],
      fullMethods: c.methods ?? [],
      w,
      h,
      headerH,
      attrH,
      methodH,
    };
  });

  // Layout edges: parent above child for inheritance/realization; otherwise
  // keep the author's from -> to direction.
  const layoutEdges = rels.map((r) =>
    r.type === "inheritance" || r.type === "realization"
      ? { from: r.to, to: r.from }
      : { from: r.from, to: r.to },
  );
  const { rankOf } = rankNodes(measured, layoutEdges);
  const ranks = [...new Set(measured.map((c) => rankOf(c.id)))].sort((a, b) => a - b);
  const rows = ranks.map((r) => measured.filter((c) => rankOf(c.id) === r));

  const pad = 36;
  const gapX = 66;
  const gapY = 96;
  const hasSelf = rels.some((r) => r.from === r.to);
  const rightExt = hasSelf ? 110 : 0;
  const rowWidths = rows.map((row) => row.reduce((s, c) => s + c.w, 0) + (row.length - 1) * gapX);
  const maxRowW = Math.max(0, ...rowWidths);
  const W = Math.max(760, maxRowW + pad * 2 + rightExt);
  const contentW = W - pad * 2 - rightExt;

  let y = pad;
  for (const row of rows) {
    const rowH = Math.max(0, ...row.map((c) => c.h));
    const rowW = row.reduce((s, c) => s + c.w, 0) + (row.length - 1) * gapX;
    let x = pad + (contentW - rowW) / 2;
    for (const c of row) {
      c.cx = x + c.w / 2;
      c.cy = y + rowH / 2;
      x += c.w + gapX;
    }
    y += rowH + gapY;
  }
  const H = Math.max(300, y - gapY + pad);

  const byId = new Map(measured.map((c) => [c.id, c]));
  const edgeMarkup = [];
  const labelMarkup = [];
  const multMarkup = [];

  rels.forEach((r, i) => {
    const a = byId.get(r.from);
    const b = byId.get(r.to);
    if (!a || !b) return;
    const type = REL_TYPES.has(r.type) ? r.type : "association";

    let markerStart = "";
    let markerEnd = "";
    if (type === "inheritance" || type === "realization") {
      markerEnd = "uml-tri";
    } else if (type === "composition") {
      markerStart = "uml-diamond-filled";
      if (r.navigable) markerEnd = "uml-open";
    } else if (type === "aggregation") {
      markerStart = "uml-diamond-hollow";
      if (r.navigable) markerEnd = "uml-open";
    } else if (type === "dependency") {
      markerEnd = "uml-open";
    } else if (r.navigable) {
      markerEnd = "uml-open";
    }
    const dashed = type === "realization" || type === "dependency";

    let d;
    let labelPos;
    let fromPos = null;
    let toPos = null;
    let multAnchor = "start";

    if (r.from === r.to) {
      const sx = a.cx + a.w / 2;
      const sy0 = a.cy - a.h * 0.22;
      const sy1 = a.cy + a.h * 0.22;
      const bulge = sx + 58;
      d = `M ${sx} ${sy0} C ${bulge} ${a.cy - a.h * 0.4}, ${bulge} ${a.cy + a.h * 0.4}, ${sx} ${sy1}`;
      labelPos = { x: sx + 66, y: a.cy };
      multAnchor = "start";
    } else if (rankOf(b.id) > rankOf(a.id)) {
      const p0 = { x: a.cx, y: a.cy + a.h / 2 };
      const p3 = { x: b.cx, y: b.cy - b.h / 2 };
      const dy = p3.y - p0.y;
      const p1 = { x: p0.x, y: p0.y + dy * 0.45 };
      const p2 = { x: p3.x, y: p3.y - dy * 0.45 };
      d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
      labelPos = cubicAt(p0, p1, p2, p3, 0.5);
      fromPos = { x: p0.x + 8, y: p0.y + 15 };
      toPos = { x: p3.x + 8, y: p3.y - 7 };
    } else if (rankOf(b.id) < rankOf(a.id)) {
      const p0 = { x: a.cx, y: a.cy - a.h / 2 };
      const p3 = { x: b.cx, y: b.cy + b.h / 2 };
      const dy = p3.y - p0.y;
      const p1 = { x: p0.x, y: p0.y + dy * 0.45 };
      const p2 = { x: p3.x, y: p3.y - dy * 0.45 };
      d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
      labelPos = cubicAt(p0, p1, p2, p3, 0.5);
      fromPos = { x: p0.x + 8, y: p0.y - 7 };
      toPos = { x: p3.x + 8, y: p3.y + 15 };
    } else {
      const forward = b.cx >= a.cx;
      const p0 = { x: a.cx + (forward ? a.w / 2 : -a.w / 2), y: a.cy };
      const p3 = { x: b.cx + (forward ? -b.w / 2 : b.w / 2), y: b.cy };
      const dx = Math.abs(p3.x - p0.x) * 0.4;
      const p1 = { x: p0.x + (forward ? dx : -dx), y: p0.y - 22 };
      const p2 = { x: p3.x - (forward ? dx : -dx), y: p3.y - 22 };
      d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
      labelPos = cubicAt(p0, p1, p2, p3, 0.5);
      fromPos = { x: p0.x, y: p0.y - 9 };
      toPos = { x: p3.x, y: p3.y - 9 };
      multAnchor = "middle";
    }

    edgeMarkup.push(
      `<path class="edge uml-rel rel-${type}${dashed ? " uml-dashed" : ""}" d="${d}"` +
        (markerStart ? ` marker-start="url(#${markerStart})"` : "") +
        (markerEnd ? ` marker-end="url(#${markerEnd})"` : "") +
        (dashed ? "" : ' pathLength="1"') +
        ` data-edge="${i}" data-source="${esc(r.from)}" data-target="${esc(r.to)}" style="--i:${i}">` +
        `<title>${esc(`${type}${r.label ? ": " + r.label : ""}`)}</title></path>`,
    );

    if (r.label) {
      const text = String(r.label);
      const bw = textWidth(text, 10.5) + 12;
      const bh = 16;
      labelMarkup.push(
        `<g class="elabel-g"><rect class="elabel-bg" x="${labelPos.x - bw / 2}" y="${labelPos.y - bh / 2 - 1}" width="${bw}" height="${bh}" rx="2"/>` +
          `<text class="elabel" x="${labelPos.x}" y="${labelPos.y + 3.5}" text-anchor="middle">${esc(text)}</text></g>`,
      );
    }
    if (r.fromMultiplicity && fromPos) {
      multMarkup.push(
        `<text class="uml-mult" x="${fromPos.x}" y="${fromPos.y}" text-anchor="${multAnchor}">${esc(r.fromMultiplicity)}</text>`,
      );
    }
    if (r.toMultiplicity && toPos) {
      multMarkup.push(
        `<text class="uml-mult" x="${toPos.x}" y="${toPos.y}" text-anchor="${multAnchor}">${esc(r.toMultiplicity)}</text>`,
      );
    }
  });

  const nodeMarkup = measured
    .map((c) => {
      const top = -c.h / 2;
      let cursor = top + 9;
      const stereo = c.stereo
        ? `<text class="uml-stereo" x="${-c.w / 2 + 12}" y="${cursor + 9}">${esc(c.stereo)}</text>`
        : "";
      if (c.stereo) cursor += 13;
      const name = c.labelLines
        .map(
          (line, i) =>
            `<text class="uml-name${c.abstract ? " abstract" : ""}" x="${-c.w / 2 + 12}" y="${cursor + 14 + i * 18}">${esc(line)}</text>`,
        )
        .join("");
      const attrsTop = top + c.headerH;
      const attrs = c.attrLines
        .map(
          (line, i) =>
            `<text class="uml-member" x="${-c.w / 2 + 12}" y="${attrsTop + 17 + i * 15}">${esc(line)}</text>`,
        )
        .join("");
      const methodsTop = attrsTop + c.attrH;
      const methods = c.methodLines
        .map(
          (line, i) =>
            `<text class="uml-member" x="${-c.w / 2 + 12}" y="${methodsTop + 17 + i * 15}">${esc(line)}</text>`,
        )
        .join("");
      const sep1 = c.attrH ? `<line class="uml-sep" x1="${-c.w / 2}" x2="${c.w / 2}" y1="${attrsTop}" y2="${attrsTop}"/>` : "";
      const sep2 = c.methodH
        ? `<line class="uml-sep" x1="${-c.w / 2}" x2="${c.w / 2}" y1="${methodsTop}" y2="${methodsTop}"/>`
        : "";
      const titleParts = [`${c.label}${c.stereotype ? " \u00AB" + c.stereotype + "\u00BB" : ""}`];
      if (c.fullAttrs.length) titleParts.push(c.fullAttrs.join("\n"));
      if (c.fullMethods.length) titleParts.push(c.fullMethods.join("\n"));
      if (c.detail) titleParts.push(c.detail);
      return (
        `<g class="node uml-box" data-node="${esc(c.id)}" transform="translate(${c.cx} ${c.cy})" style="--i:${c.index}">` +
        `<title>${esc(titleParts.join("\n\n"))}</title>` +
        `<rect class="shape" x="${-c.w / 2}" y="${-c.h / 2}" width="${c.w}" height="${c.h}" rx="5"/>` +
        `<rect class="uml-head" x="${-c.w / 2 + 1}" y="${top + 1}" width="${c.w - 2}" height="${c.headerH - 1}" rx="4"/>` +
        stereo +
        name +
        sep1 +
        attrs +
        sep2 +
        methods +
        `</g>`
      );
    })
    .join("");

  const defs =
    `<defs>` +
    `<filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<marker id="uml-tri" viewBox="0 0 10 8" refX="10" refY="4" markerWidth="10" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,4 L0,8 Z" fill="var(--bg)" stroke="context-stroke" stroke-width="1.2"/></marker>` +
    `<marker id="uml-open" viewBox="0 0 10 8" refX="10" refY="4" markerWidth="10" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,4 L0,8" fill="none" stroke="context-stroke" stroke-width="1.4"/></marker>` +
    `<marker id="uml-diamond-filled" viewBox="0 0 10 8" refX="0" refY="4" markerWidth="10" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,4 L5,0 L10,4 L5,8 Z" fill="context-stroke"/></marker>` +
    `<marker id="uml-diamond-hollow" viewBox="0 0 10 8" refX="0" refY="4" markerWidth="10" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,4 L5,0 L10,4 L5,8 Z" fill="var(--bg)" stroke="context-stroke" stroke-width="1.2"/></marker>` +
    `</defs>`;

  const body = `<svg data-graph class="uml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ctx.alt)}" preserveAspectRatio="xMidYMid meet">${defs}${edgeMarkup.join("")}${labelMarkup.join("")}${multMarkup.join("")}${nodeMarkup}</svg>`;
  return { body, width: W, height: H };
}
