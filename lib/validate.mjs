// Spec validation. Errors are plain strings so a subagent can fix them in one pass.
import { THEME_NAMES } from "./theme.mjs";

export const COLOR_TOKENS = ["green", "cyan", "magenta", "amber", "red", "violet"];

export const LIMITS = {
  flowNodes: 120,
  flowEdges: 400,
  graphNodes: 300,
  graphEdges: 1500,
  ringNodes: 80,
  bars: 60,
  treemapLeaves: 400,
  treemapDepth: 6,
  stats: 12,
  timeline: 100,
  umlClasses: 80,
  umlRelationships: 200,
  umlParticipants: 15,
  umlMessages: 80,
  umlFragments: 20,
};

export const KIND_FIELDS = {
  flow: ["nodes", "edges", "direction"],
  graph: ["nodes", "edges", "layout", "directed"],
  bars: ["items", "max"],
  treemap: ["root", "unit"],
  stats: ["items"],
  timeline: ["events"],
  "uml-class": ["classes", "relationships"],
  "uml-sequence": ["participants", "messages", "fragments"],
};

export const KIND_SUMMARY = {
  flow: "top-to-bottom flowchart / code logic flow",
  graph: "node-link graph (force, ring, grid, or layered layout)",
  bars: "horizontal bar chart",
  treemap: "nested squarified treemap",
  stats: "KPI tiles with optional sparklines",
  timeline: "vertical event sequence",
  "uml-class": "UML class diagram with compartments and typed relationships",
  "uml-sequence": "UML sequence diagram with lifelines, messages, and frames",
};

const COMMON_FIELDS = ["kind", "title", "subtitle", "theme", "notes", "alt"];
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function checkKeys(value, allowed, path, errors) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      errors.push(`${path}.${key}: unknown field; allowed: ${allowed.join(", ")}`);
    }
  }
}

function checkString(value, path, errors, { required = false, max = 200 } = {}) {
  if (value === undefined || value === null) {
    if (required) errors.push(`${path}: required string`);
    return;
  }
  if (typeof value !== "string") {
    errors.push(`${path}: expected string`);
    return;
  }
  if (!value.trim()) errors.push(`${path}: must not be empty`);
  if (value.length > max) errors.push(`${path}: longer than ${max} characters`);
}

function checkNumber(value, path, errors, { required = false, min = -Infinity, max = Infinity } = {}) {
  if (value === undefined || value === null) {
    if (required) errors.push(`${path}: required number`);
    return;
  }
  if (typeof value !== "number" || !Number.isFinite(value)) {
    errors.push(`${path}: expected finite number`);
    return;
  }
  if (value < min) errors.push(`${path}: must be >= ${min}`);
  if (value > max) errors.push(`${path}: must be <= ${max}`);
}

function checkEnum(value, allowed, path, errors, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) errors.push(`${path}: required (one of ${allowed.join(", ")})`);
    return;
  }
  if (!allowed.includes(value)) errors.push(`${path}: must be one of ${allowed.join(", ")}`);
}

function checkArray(value, path, errors, { required = true, min = 0, max = Infinity } = {}) {
  if (value === undefined || value === null) {
    if (required) errors.push(`${path}: required array`);
    return false;
  }
  if (!Array.isArray(value)) {
    errors.push(`${path}: expected array`);
    return false;
  }
  if (value.length < min) errors.push(`${path}: needs at least ${min} item(s)`);
  if (value.length > max) errors.push(`${path}: at most ${max} item(s) allowed`);
  return true;
}

function checkNodesBase(nodes, path, errors, { maxNodes, extraKeys = [] }) {
  if (!checkArray(nodes, path, errors, { required: true, min: 1, max: maxNodes })) return new Set();
  const ids = new Set();
  nodes.forEach((node, i) => {
    const p = `${path}[${i}]`;
    if (!isObject(node)) {
      errors.push(`${p}: expected object`);
      return;
    }
    checkKeys(node, ["id", "label", "detail", ...extraKeys], p, errors);
    checkString(node.id, `${p}.id`, errors, { required: true, max: 64 });
    checkString(node.label, `${p}.label`, errors, { required: true, max: 160 });
    checkString(node.detail, `${p}.detail`, errors, { max: 300 });
    if (typeof node.id === "string") {
      if (ids.has(node.id)) errors.push(`${p}.id: duplicate id "${node.id}"`);
      ids.add(node.id);
    }
  });
  return ids;
}

function checkEdges(edges, ids, path, errors, { maxEdges, allowedKeys }) {
  if (edges === undefined) return;
  if (!checkArray(edges, path, errors, { required: false, max: maxEdges })) return;
  edges.forEach((edge, i) => {
    const p = `${path}[${i}]`;
    if (!isObject(edge)) {
      errors.push(`${p}: expected object`);
      return;
    }
    checkKeys(edge, allowedKeys, p, errors);
    checkString(edge.from, `${p}.from`, errors, { required: true, max: 64 });
    checkString(edge.to, `${p}.to`, errors, { required: true, max: 64 });
    if (typeof edge.from === "string" && ids.size && !ids.has(edge.from)) {
      errors.push(`${p}.from: unknown node id "${edge.from}"`);
    }
    if (typeof edge.to === "string" && ids.size && !ids.has(edge.to)) {
      errors.push(`${p}.to: unknown node id "${edge.to}"`);
    }
    checkString(edge.label, `${p}.label`, errors, { max: 80 });
  });
}

function validateFlow(spec, errors) {
  checkArray(spec.nodes, "nodes", errors, { required: true, min: 1, max: LIMITS.flowNodes });
  const ids = checkNodesBase(spec.nodes, "nodes", errors, { maxNodes: LIMITS.flowNodes, extraKeys: ["kind"] });
  if (Array.isArray(spec.nodes)) {
    spec.nodes.forEach((node, i) => {
      if (!isObject(node)) return;
      checkEnum(node.kind, ["step", "decision", "start", "end", "io", "code"], `nodes[${i}].kind`, errors);
    });
  }
  if (spec.edges !== undefined) {
    checkEdges(spec.edges, ids, "edges", errors, {
      maxEdges: LIMITS.flowEdges,
      allowedKeys: ["from", "to", "label", "kind"],
    });
    if (Array.isArray(spec.edges)) {
      spec.edges.forEach((edge, i) => {
        if (!isObject(edge)) return;
        checkEnum(edge.kind, ["default", "yes", "no", "error"], `edges[${i}].kind`, errors);
      });
    }
  }
  if (spec.direction !== undefined && spec.direction !== "TB") {
    errors.push("direction: only \"TB\" (top-to-bottom) is supported");
  }
}

function validateGraph(spec, errors) {
  checkArray(spec.nodes, "nodes", errors, { required: true, min: 1, max: LIMITS.graphNodes });
  const ids = checkNodesBase(spec.nodes, "nodes", errors, {
    maxNodes: LIMITS.graphNodes,
    extraKeys: ["group", "size"],
  });
  if (Array.isArray(spec.nodes)) {
    spec.nodes.forEach((node, i) => {
      if (!isObject(node)) return;
      checkString(node.group, `nodes[${i}].group`, errors, { max: 60 });
      checkNumber(node.size, `nodes[${i}].size`, errors, { min: 0.5, max: 3 });
    });
  }
  if (spec.edges !== undefined) {
    checkEdges(spec.edges, ids, "edges", errors, {
      maxEdges: LIMITS.graphEdges,
      allowedKeys: ["from", "to", "label", "weight"],
    });
    if (Array.isArray(spec.edges)) {
      spec.edges.forEach((edge, i) => {
        if (!isObject(edge)) return;
        if (typeof edge.weight !== "undefined") {
          checkNumber(edge.weight, `edges[${i}].weight`, errors, { min: 0.3, max: 6 });
        }
      });
    }
  }
  const layout = spec.layout ?? "force";
  if (!["force", "ring", "grid", "layered"].includes(layout)) {
    errors.push('layout: must be one of "force", "ring", "grid", "layered"');
  }
  if (layout === "ring" && Array.isArray(spec.nodes) && spec.nodes.length > LIMITS.ringNodes) {
    errors.push(`layout ring: at most ${LIMITS.ringNodes} nodes; use force/grid for larger graphs`);
  }
  if (typeof spec.directed !== "undefined" && typeof spec.directed !== "boolean") {
    errors.push("directed: expected boolean");
  }
}

function validateBars(spec, errors) {
  if (!checkArray(spec.items, "items", errors, { required: true, min: 1, max: LIMITS.bars })) return;
  spec.items.forEach((item, i) => {
    const p = `items[${i}]`;
    if (!isObject(item)) {
      errors.push(`${p}: expected object`);
      return;
    }
    checkKeys(item, ["label", "value", "unit", "display", "detail", "color"], p, errors);
    checkString(item.label, `${p}.label`, errors, { required: true, max: 120 });
    checkNumber(item.value, `${p}.value`, errors, { required: true, min: 0, max: 1e15 });
    checkString(item.unit, `${p}.unit`, errors, { max: 20 });
    checkString(item.display, `${p}.display`, errors, { max: 40 });
    checkString(item.detail, `${p}.detail`, errors, { max: 300 });
    checkEnum(item.color, COLOR_TOKENS, `${p}.color`, errors);
  });
  if (spec.max !== undefined) checkNumber(spec.max, "max", errors, { min: 0.000001 });
}

function validateTreemapNode(node, path, errors, state, inheritedColor, depth = 1) {
  if (!isObject(node)) {
    errors.push(`${path}: expected object`);
    return;
  }
  checkKeys(node, ["label", "value", "children", "color", "detail"], path, errors);
  checkString(node.label, `${path}.label`, errors, { required: true, max: 120 });
  checkString(node.detail, `${path}.detail`, errors, { max: 300 });
  checkEnum(node.color, COLOR_TOKENS, `${path}.color`, errors);
  const color = node.color ?? inheritedColor;
  if (Array.isArray(node.children)) {
    if (node.children.length === 0) errors.push(`${path}.children: must not be empty; omit it for a leaf`);
    if (depth >= LIMITS.treemapDepth) {
      errors.push(`${path}: nesting deeper than ${LIMITS.treemapDepth} levels`);
      return;
    }
    node.children.forEach((child, i) =>
      validateTreemapNode(child, `${path}.children[${i}]`, errors, state, color, depth + 1),
    );
  } else if (node.children !== undefined) {
    errors.push(`${path}.children: expected array`);
  } else {
    state.leaves += 1;
    checkNumber(node.value, `${path}.value`, errors, { required: true, min: 0.000001, max: 1e15 });
    if (node.value !== undefined && typeof node.value === "number" && !(node.value > 0)) {
      errors.push(`${path}.value: leaf value must be positive`);
    }
  }
}

function validateTreemap(spec, errors) {
  if (!isObject(spec.root)) {
    errors.push("root: required object { label, value?, children? }");
    return;
  }
  const state = { leaves: 0 };
  validateTreemapNode(spec.root, "root", errors, state, null, 1);
  if (state.leaves < 1) errors.push("root: needs at least one leaf with a positive value");
  if (state.leaves > LIMITS.treemapLeaves) {
    errors.push(`root: at most ${LIMITS.treemapLeaves} leaves allowed (got ${state.leaves})`);
  }
  checkString(spec.unit, "unit", errors, { max: 20 });
}

function validateStats(spec, errors) {
  if (!checkArray(spec.items, "items", errors, { required: true, min: 1, max: LIMITS.stats })) return;
  spec.items.forEach((item, i) => {
    const p = `items[${i}]`;
    if (!isObject(item)) {
      errors.push(`${p}: expected object`);
      return;
    }
    checkKeys(item, ["label", "value", "unit", "delta", "detail", "spark"], p, errors);
    checkString(item.label, `${p}.label`, errors, { required: true, max: 60 });
    if (item.value === undefined || item.value === null) {
      errors.push(`${p}.value: required string or number`);
    } else if (typeof item.value === "number") {
      checkNumber(item.value, `${p}.value`, errors);
    } else {
      checkString(item.value, `${p}.value`, errors, { max: 60 });
    }
    checkString(item.unit, `${p}.unit`, errors, { max: 20 });
    checkString(item.delta, `${p}.delta`, errors, { max: 24 });
    checkString(item.detail, `${p}.detail`, errors, { max: 200 });
    if (item.spark !== undefined) {
      if (!Array.isArray(item.spark) || item.spark.length < 2 || item.spark.length > 60) {
        errors.push(`${p}.spark: expected array of 2-60 numbers`);
      } else {
        item.spark.forEach((v, j) => checkNumber(v, `${p}.spark[${j}]`, errors));
      }
    }
  });
}

function validateTimeline(spec, errors) {
  if (!checkArray(spec.events, "events", errors, { required: true, min: 1, max: LIMITS.timeline })) return;
  spec.events.forEach((ev, i) => {
    const p = `events[${i}]`;
    if (!isObject(ev)) {
      errors.push(`${p}: expected object`);
      return;
    }
    checkKeys(ev, ["time", "label", "detail", "kind"], p, errors);
    checkString(ev.time, `${p}.time`, errors, { max: 40 });
    checkString(ev.label, `${p}.label`, errors, { required: true, max: 160 });
    checkString(ev.detail, `${p}.detail`, errors, { max: 300 });
    checkEnum(ev.kind, ["info", "ok", "warn", "error", "start", "end"], `${p}.kind`, errors);
  });
}

function validateUmlClass(spec, errors) {
  const ids = new Set();
  if (
    checkArray(spec.classes, "classes", errors, {
      required: true,
      min: 1,
      max: LIMITS.umlClasses,
    })
  ) {
    spec.classes.forEach((cls, i) => {
      const p = `classes[${i}]`;
      if (!isObject(cls)) {
        errors.push(`${p}: expected object`);
        return;
      }
      checkKeys(cls, ["id", "label", "stereotype", "attributes", "methods", "abstract", "detail"], p, errors);
      checkString(cls.id, `${p}.id`, errors, { required: true, max: 64 });
      checkString(cls.label, `${p}.label`, errors, { required: true, max: 120 });
      checkString(cls.stereotype, `${p}.stereotype`, errors, { max: 40 });
      checkString(cls.detail, `${p}.detail`, errors, { max: 300 });
      if (typeof cls.id === "string") {
        if (ids.has(cls.id)) errors.push(`${p}.id: duplicate id "${cls.id}"`);
        ids.add(cls.id);
      }
      if (typeof cls.abstract !== "undefined" && typeof cls.abstract !== "boolean") {
        errors.push(`${p}.abstract: expected boolean`);
      }
      for (const key of ["attributes", "methods"]) {
        const value = cls[key];
        if (value === undefined) continue;
        if (!Array.isArray(value) || value.length > 24) {
          errors.push(`${p}.${key}: expected array of at most 24 strings`);
        } else {
          value.forEach((line, j) =>
            checkString(line, `${p}.${key}[${j}]`, errors, { required: true, max: 160 }),
          );
        }
      }
    });
  }
  if (
    spec.relationships !== undefined &&
    checkArray(spec.relationships, "relationships", errors, {
      required: false,
      max: LIMITS.umlRelationships,
    })
  ) {
    spec.relationships.forEach((rel, i) => {
      const p = `relationships[${i}]`;
      if (!isObject(rel)) {
        errors.push(`${p}: expected object`);
        return;
      }
      checkKeys(
        rel,
        ["from", "to", "type", "label", "fromMultiplicity", "toMultiplicity", "navigable"],
        p,
        errors,
      );
      checkString(rel.from, `${p}.from`, errors, { required: true, max: 64 });
      checkString(rel.to, `${p}.to`, errors, { required: true, max: 64 });
      if (typeof rel.from === "string" && ids.size && !ids.has(rel.from)) {
        errors.push(`${p}.from: unknown class id "${rel.from}"`);
      }
      if (typeof rel.to === "string" && ids.size && !ids.has(rel.to)) {
        errors.push(`${p}.to: unknown class id "${rel.to}"`);
      }
      checkEnum(
        rel.type,
        ["association", "inheritance", "realization", "composition", "aggregation", "dependency"],
        `${p}.type`,
        errors,
      );
      checkString(rel.label, `${p}.label`, errors, { max: 80 });
      checkString(rel.fromMultiplicity, `${p}.fromMultiplicity`, errors, { max: 20 });
      checkString(rel.toMultiplicity, `${p}.toMultiplicity`, errors, { max: 20 });
      if (typeof rel.navigable !== "undefined" && typeof rel.navigable !== "boolean") {
        errors.push(`${p}.navigable: expected boolean`);
      }
    });
  }
}

function validateUmlSequence(spec, errors) {
  const ids = new Set();
  if (
    checkArray(spec.participants, "participants", errors, {
      required: true,
      min: 1,
      max: LIMITS.umlParticipants,
    })
  ) {
    spec.participants.forEach((part, i) => {
      const p = `participants[${i}]`;
      if (!isObject(part)) {
        errors.push(`${p}: expected object`);
        return;
      }
      checkKeys(part, ["id", "label", "kind", "detail"], p, errors);
      checkString(part.id, `${p}.id`, errors, { required: true, max: 64 });
      checkString(part.label, `${p}.label`, errors, { required: true, max: 120 });
      checkString(part.detail, `${p}.detail`, errors, { max: 300 });
      checkEnum(
        part.kind,
        ["participant", "actor", "boundary", "control", "entity", "database", "component"],
        `${p}.kind`,
        errors,
      );
      if (typeof part.id === "string") {
        if (ids.has(part.id)) errors.push(`${p}.id: duplicate id "${part.id}"`);
        ids.add(part.id);
      }
    });
  }
  const messageCount = Array.isArray(spec.messages) ? spec.messages.length : 0;
  if (
    checkArray(spec.messages, "messages", errors, {
      required: true,
      min: 1,
      max: LIMITS.umlMessages,
    })
  ) {
    spec.messages.forEach((msg, i) => {
      const p = `messages[${i}]`;
      if (!isObject(msg)) {
        errors.push(`${p}: expected object`);
        return;
      }
      checkKeys(msg, ["from", "to", "label", "kind"], p, errors);
      checkString(msg.from, `${p}.from`, errors, { required: true, max: 64 });
      checkString(msg.to, `${p}.to`, errors, { required: true, max: 64 });
      if (typeof msg.from === "string" && ids.size && !ids.has(msg.from)) {
        errors.push(`${p}.from: unknown participant id "${msg.from}"`);
      }
      if (typeof msg.to === "string" && ids.size && !ids.has(msg.to)) {
        errors.push(`${p}.to: unknown participant id "${msg.to}"`);
      }
      checkString(msg.label, `${p}.label`, errors, { required: true, max: 160 });
      checkEnum(msg.kind, ["sync", "async", "return"], `${p}.kind`, errors);
    });
  }
  if (
    spec.fragments !== undefined &&
    checkArray(spec.fragments, "fragments", errors, {
      required: false,
      max: LIMITS.umlFragments,
    })
  ) {
    spec.fragments.forEach((frag, i) => {
      const p = `fragments[${i}]`;
      if (!isObject(frag)) {
        errors.push(`${p}: expected object`);
        return;
      }
      checkKeys(frag, ["type", "label", "start", "end"], p, errors);
      checkEnum(frag.type, ["alt", "opt", "loop", "par", "critical"], `${p}.type`, errors, {
        required: true,
      });
      checkString(frag.label, `${p}.label`, errors, { max: 80 });
      checkNumber(frag.start, `${p}.start`, errors, { required: true, min: 1, max: messageCount });
      checkNumber(frag.end, `${p}.end`, errors, { required: true, min: 1, max: messageCount });
      if (Number.isFinite(frag.start) && Number.isFinite(frag.end)) {
        if (!Number.isInteger(frag.start)) errors.push(`${p}.start: expected integer message index`);
        if (!Number.isInteger(frag.end)) errors.push(`${p}.end: expected integer message index`);
        if (frag.start > frag.end) errors.push(`${p}: start must be <= end`);
      }
    });
  }
}

const VALIDATORS = {
  flow: validateFlow,
  graph: validateGraph,
  bars: validateBars,
  treemap: validateTreemap,
  stats: validateStats,
  timeline: validateTimeline,
  "uml-class": validateUmlClass,
  "uml-sequence": validateUmlSequence,
};

export function validateSpec(spec) {
  const errors = [];
  if (!isObject(spec)) {
    return ["spec: expected a JSON object"];
  }
  const kind = spec.kind;
  if (!KIND_FIELDS[kind]) {
    errors.push(`kind: required; one of ${Object.keys(KIND_FIELDS).join(", ")}`);
    return errors;
  }
  checkKeys(spec, [...COMMON_FIELDS, ...KIND_FIELDS[kind]], "spec", errors);
  checkString(spec.title, "title", errors, { required: true, max: 200 });
  checkString(spec.subtitle, "subtitle", errors, { max: 400 });
  checkString(spec.alt, "alt", errors, { max: 400 });
  if (spec.theme !== undefined) checkEnum(spec.theme, THEME_NAMES, "theme", errors);
  if (spec.notes !== undefined) {
    if (!Array.isArray(spec.notes) || spec.notes.length > 8) {
      errors.push("notes: expected array of at most 8 strings");
    } else {
      spec.notes.forEach((n, i) => checkString(n, `notes[${i}]`, errors, { max: 300 }));
    }
  }
  VALIDATORS[kind](spec, errors);
  return errors;
}
