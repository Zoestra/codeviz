// timeline: vertical event sequence (builds, request traces, incident logs).
import { esc } from "../util.mjs";

const KINDS = new Set(["info", "ok", "warn", "error", "start", "end"]);

export function timeline(spec, ctx) {
  const events = spec.events;
  const items = events
    .map((ev, i) => {
      const kind = KINDS.has(ev.kind) ? ev.kind : "info";
      return (
        `<div class="tl-item k-${kind}" style="--i:${i}">` +
        `<div class="tl-time">${esc(ev.time ?? "")}</div>` +
        `<div class="tl-rail" aria-hidden="true"><span class="tl-dot"></span></div>` +
        `<div><div class="tl-label">${esc(ev.label)}</div>` +
        (ev.detail ? `<div class="tl-detail">${esc(ev.detail)}</div>` : "") +
        `</div></div>`
      );
    })
    .join("");

  return {
    body: `<div class="timeline" role="img" aria-label="${esc(ctx.alt)}">${items}</div>`,
  };
}
