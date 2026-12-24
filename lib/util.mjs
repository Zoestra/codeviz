// Small deterministic helpers shared by all codeviz modules.
import { createHash } from "node:crypto";

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function slugify(text) {
  const slug = String(text ?? "")
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return (slug || "visual").slice(0, 48);
}

export function hash8(text) {
  return createHash("sha1").update(text).digest("hex").slice(0, 8);
}

const NUM_FMT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

export function fmtNum(n) {
  if (!Number.isFinite(n)) return String(n);
  return NUM_FMT.format(n);
}

// Key-sorted JSON so the same spec always hashes to the same file name.
export function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (value && typeof value === "object") {
    const keys = Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

// Deterministic palette choice from a string (used for graph groups).
const GROUP_COLORS = ["green", "cyan", "magenta", "amber", "violet", "red"];

export function groupColor(name) {
  let h = 0;
  for (const ch of String(name ?? "")) {
    h = (h * 31 + ch.codePointAt(0)) % 1000003;
  }
  return GROUP_COLORS[h % GROUP_COLORS.length];
}
