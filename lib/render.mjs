// Registry + pipeline: validate -> layout/art -> page.
import { flow } from "./kinds/flow.mjs";
import { graph } from "./kinds/graph.mjs";
import { bars } from "./kinds/bars.mjs";
import { treemap } from "./kinds/treemap.mjs";
import { stats } from "./kinds/stats.mjs";
import { timeline } from "./kinds/timeline.mjs";
import { umlClass } from "./kinds/uml-class.mjs";
import { umlSequence } from "./kinds/uml-sequence.mjs";
import { renderPage } from "./page.mjs";
import { validateSpec, KIND_FIELDS, KIND_SUMMARY, LIMITS, COLOR_TOKENS } from "./validate.mjs";
import { hash8, stableStringify } from "./util.mjs";
import { THEME_NAMES, DEFAULT_THEME } from "./theme.mjs";

export { validateSpec };

const RENDERERS = {
  flow,
  graph,
  bars,
  treemap,
  stats,
  timeline,
  "uml-class": umlClass,
  "uml-sequence": umlSequence,
};

export class SpecError extends Error {
  constructor(errors) {
    super(`invalid spec (${errors.length} problem${errors.length === 1 ? "" : "s"})`);
    this.name = "SpecError";
    this.errors = errors;
  }
}

export function defaultAlt(spec) {
  return `${spec.title}${spec.subtitle ? ". " + spec.subtitle : ""} (${spec.kind} diagram)`;
}

export function specHash(spec) {
  return hash8(stableStringify(spec));
}

export function renderSpec(spec, { theme: themeOverride } = {}) {
  const errors = validateSpec(spec);
  if (errors.length) throw new SpecError(errors);
  const theme = themeOverride ?? spec.theme ?? DEFAULT_THEME;
  const alt = spec.alt ?? defaultAlt(spec);
  const result = RENDERERS[spec.kind](spec, { alt });
  const hash = specHash(spec);
  const html = renderPage({ spec, body: result.body, alt, theme, hash });
  return {
    html,
    alt,
    kind: spec.kind,
    title: spec.title,
    theme,
    hash,
    width: result.width,
    height: result.height,
  };
}

export const CATALOG = {
  command: "codeviz render",
  common: {
    required: ["kind", "title"],
    optional: ["subtitle", "theme", "notes", "alt"],
    themes: THEME_NAMES,
  },
  kinds: Object.fromEntries(
    Object.keys(RENDERERS).map((kind) => [
      kind,
      {
        summary: KIND_SUMMARY[kind],
        fields: KIND_FIELDS[kind],
      },
    ]),
  ),
  limits: LIMITS,
  colorTokens: COLOR_TOKENS,
};
