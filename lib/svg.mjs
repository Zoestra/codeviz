// SVG text helpers. Monospace font, so width estimates are predictable.

export const CHAR_W = 7.8; // 13px monospace glyph advance

export function textWidth(text, size = 13) {
  return String(text ?? "").length * (size * 0.6);
}

export function wrapText(text, maxChars) {
  const out = [];
  for (const paragraph of String(text ?? "").split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of words) {
      if (word.length > maxChars) {
        if (line) {
          out.push(line);
          line = "";
        }
        let rest = word;
        while (rest.length > maxChars) {
          out.push(rest.slice(0, maxChars - 1) + "\u2026");
          rest = rest.slice(maxChars - 1);
        }
        line = rest;
        continue;
      }
      const next = line ? `${line} ${word}` : word;
      if (next.length > maxChars) {
        out.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
  }
  return out.length ? out : [""];
}

export function truncate(text, maxChars) {
  const s = String(text ?? "");
  return s.length > maxChars ? s.slice(0, Math.max(1, maxChars - 1)) + "\u2026" : s;
}
