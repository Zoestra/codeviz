// uml-sequence: lifelines, ordered messages, activation-free v1, simple frames.
import { esc, clamp } from "../util.mjs";
import { wrapText, textWidth, truncate } from "../svg.mjs";

const PARTICIPANT_KINDS = [
  "participant",
  "actor",
  "boundary",
  "control",
  "entity",
  "database",
  "component",
];
const MESSAGE_KINDS = new Set(["sync", "async", "return"]);
const FRAME_TYPES = new Set(["alt", "opt", "loop", "par", "critical"]);
const PALETTE = ["green", "cyan", "magenta", "amber", "violet", "red"];

export function umlSequence(spec, ctx) {
  const participants = spec.participants;
  const messages = spec.messages;
  const fragments = spec.fragments ?? [];
  const pad = 30;
  const headerTop = 16;

  const measured = participants.map((p, index) => {
    const kind = PARTICIPANT_KINDS.includes(p.kind) ? p.kind : "participant";
    const stereo = kind === "participant" ? "" : `\u00AB${kind}\u00BB`;
    const labelLines = wrapText(p.label, 24).slice(0, 2);
    const widths = [
      64,
      ...labelLines.map((l) => textWidth(l, 13)),
      ...(stereo ? [textWidth(stereo, 10)] : []),
    ];
    return {
      ...p,
      index,
      kind,
      stereo,
      labelLines,
      w: clamp(Math.max(...widths) + 28, 110, 280),
      token: PALETTE[index % PALETTE.length],
    };
  });

  const maxW = Math.max(...measured.map((p) => p.w));
  const gap = Math.max(170, maxW + 40);
  const W = Math.max(420, pad * 2 + maxW + gap * (measured.length - 1));
  const headerH = 9 + (measured.some((p) => p.stereo) ? 13 : 0) + 2 * 18 + 9;

  const headerBottom = headerTop + headerH;
  measured.forEach((p, i) => {
    p.x = pad + maxW / 2 + i * gap;
  });
  const byId = new Map(measured.map((p) => [p.id, p]));

  const maxChars = clamp(Math.floor((gap - 30) / 7.2), 12, 36);
  // Reserve room above a frame's first message so its tab and top border do
  // not collide with the previous message's label.
  const frameStartExtra = new Map();
  for (const f of fragments) {
    if (Number.isInteger(f.start) && f.start > 1) frameStartExtra.set(f.start, 28);
  }
  let y = headerBottom + 50;
  const rows = messages.map((m, index) => {
    y += frameStartExtra.get(index + 1) ?? 0;
    let lines = wrapText(m.label, m.from === m.to ? Math.min(24, maxChars) : maxChars);
    if (lines.length > 2) lines = [lines[0], truncate(lines.slice(1).join(" "), maxChars)];
    const self = m.from === m.to;
    const kind = MESSAGE_KINDS.has(m.kind) ? m.kind : "sync";
    const row = {
      ...m,
      index,
      lines,
      self,
      kind,
      arrowY: y,
      rowH: (self ? 28 : 0) + 34 + (lines.length - 1) * 14,
    };
    y += row.rowH;
    return row;
  });
  const H = Math.max(300, y + 16);

  // Frames sit behind messages and span the lifeline area.
  const frameMarkup = fragments
    .map((f, i) => {
      if (!FRAME_TYPES.has(f.type)) return "";
      const first = rows[f.start - 1];
      const last = rows[f.end - 1];
      if (!first || !last) return "";
      const top = first.arrowY - first.lines.length * 14 - 18;
      const bottom = last.arrowY + (last.self ? 42 : 32);
      const title = `${f.type}${f.label ? " " + f.label : ""}`;
      const tabW = textWidth(title, 10.5) + 18;
      return (
        `<g class="seq-frame">` +
        `<rect class="seq-frame-border" x="${pad}" y="${top}" width="${W - pad * 2}" height="${bottom - top}"/>` +
        `<path class="seq-frame-tab" d="M${pad},${top} h${tabW} l12,16 h-${tabW + 12} Z"/>` +
        `<text class="seq-frame-title" x="${pad + 8}" y="${top + 12}">${esc(title)}</text>` +
        `</g>`
      );
    })
    .join("");

  const lifelineMarkup = measured
    .map(
      (p) =>
        `<line class="seq-lifeline" x1="${p.x}" y1="${headerBottom}" x2="${p.x}" y2="${H - 14}" style="--gc:var(--c-${p.token})"/>`,
    )
    .join("");

  const messageMarkup = rows
    .map((m) => {
      const a = byId.get(m.from);
      const b = byId.get(m.to);
      if (!a || !b) return "";
      const dashed = m.kind === "return";
      const marker = m.kind === "sync" ? "seq-arrow" : "seq-arrow-open";
      let d;
      let labelX;
      let labelY;
      let anchor = "middle";
      let i = m.index;
      if (m.self) {
        const x = a.x;
        d = `M ${x} ${m.arrowY} C ${x + 44} ${m.arrowY}, ${x + 44} ${m.arrowY + 26}, ${x} ${m.arrowY + 26}`;
        labelX = x + 14;
        labelY = m.arrowY - 8;
        anchor = "start";
      } else {
        const x1 = a.x;
        const x2 = b.x;
        d = `M ${x1} ${m.arrowY} L ${x2} ${m.arrowY}`;
        labelX = (x1 + x2) / 2;
        labelY = m.arrowY - 10;
      }
      const line =
        `<path class="edge seq-msg ${dashed ? "return" : m.kind}" d="${d}"` +
        ` marker-end="url(#${marker})"` +
        (dashed ? "" : ' pathLength="1"') +
        ` data-edge="${i}" data-source="${esc(m.from)}" data-target="${esc(m.to)}" style="--i:${i}">` +
        `<title>${esc(`${m.from} \u2192 ${m.to}: ${m.label}`)}</title></path>`;
      const labels = m.lines
        .map(
          (line, j) =>
            `<text class="seq-msg-label" x="${labelX}" y="${labelY - (m.lines.length - 1 - j) * 14}" text-anchor="${anchor}" style="--i:${i}">${esc(line)}</text>`,
        )
        .join("");
      return line + labels;
    })
    .join("");

  const headerMarkup = measured
    .map((p) => {
      const stereo = p.stereo
        ? `<text class="seq-kind" x="0" y="18">${esc(p.stereo)}</text>`
        : "";
      const nameBase = p.stereo ? 36 : 23;
      const name = p.labelLines
        .map(
          (line, i) =>
            `<text class="seq-name" x="0" y="${nameBase + i * 18}">${esc(line)}</text>`,
        )
        .join("");
      return (
        `<g class="node seq-head" data-node="${esc(p.id)}" transform="translate(${p.x} ${headerTop})" style="--i:${p.index};--gc:var(--c-${p.token})">` +
        `<title>${esc(p.label + (p.detail ? " \u2014 " + p.detail : ""))}</title>` +
        `<rect class="shape seq-box" x="${-p.w / 2}" y="0" width="${p.w}" height="${headerH}" rx="6"/>` +
        stereo +
        name +
        `</g>`
      );
    })
    .join("");

  const defs =
    `<defs>` +
    `<filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<marker id="seq-arrow" viewBox="0 0 10 8" refX="10" refY="4" markerWidth="10" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,4 L0,8 Z" fill="context-stroke"/></marker>` +
    `<marker id="seq-arrow-open" viewBox="0 0 10 8" refX="10" refY="4" markerWidth="10" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,4 L0,8" fill="none" stroke="context-stroke" stroke-width="1.5"/></marker>` +
    `</defs>`;

  const body =
    `<svg data-graph class="seq-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ctx.alt)}" preserveAspectRatio="xMidYMid meet">` +
    `${defs}${lifelineMarkup}${frameMarkup}${messageMarkup}${headerMarkup}</svg>`;

  return { body, width: W, height: H };
}
