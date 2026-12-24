#!/usr/bin/env node
// codeviz CLI. All output is deterministic for a given spec.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { renderSpec, validateSpec, specHash, CATALOG, SpecError } from "../lib/render.mjs";
import { slugify } from "../lib/util.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function usage() {
  console.log(`codeviz — deterministic cyberpunk HTML visualizations

Usage:
  codeviz render <spec.json | -> [--out file.html | --out-dir dir] [--theme name] [--print]
  codeviz validate <spec.json | ->
  codeviz gitignore
  codeviz kinds

  render   validate a spec and write a self-contained HTML artifact.
           Prints a JSON envelope {path, kind, title, alt, bytes, specHash}.
           --out-dir writes the default hash-named file into dir (default:
           the renderer's own out/ directory).
           --print emits the HTML on stdout instead (no envelope).
  validate  print "ok" or the validation errors (exit 1 on errors).
  gitignore ensure .codeviz/ is in this directory's .gitignore when that
           file already exists; never creates one.
  kinds     JSON catalogue of kinds, fields, themes, and limits.
`);
}

function fail(message, errors = []) {
  console.error(`codeviz: ${message}`);
  for (const e of errors.slice(0, 30)) console.error(`  - ${e}`);
  if (errors.length > 30) console.error(`  ... and ${errors.length - 30} more`);
  process.exit(1);
}

function parseArgs(argv) {
  const positional = [];
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--out") opts.out = argv[++i];
    else if (a === "--out-dir") opts.outDir = argv[++i];
    else if (a === "--theme") opts.theme = argv[++i];
    else if (a === "--print") opts.print = true;
    else if (a === "--json") opts.json = true;
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (a.startsWith("--")) fail(`unknown option ${a}`);
    else positional.push(a);
  }
  return { positional, opts };
}

function readSpec(source) {
  let text;
  if (!source || source === "-") {
    text = fs.readFileSync(0, "utf8");
  } else {
    const full = path.resolve(process.cwd(), source);
    if (!fs.existsSync(full)) fail(`spec file not found: ${full}`);
    text = fs.readFileSync(full, "utf8");
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    fail(`could not parse spec JSON: ${err.message}`);
  }
}

const { positional, opts } = parseArgs(process.argv.slice(2));
const cmd = positional[0] ?? "help";

if (opts.help || cmd === "help") {
  usage();
  process.exit(0);
}

if (cmd === "gitignore") {
  const file = path.resolve(process.cwd(), ".gitignore");
  if (!fs.existsSync(file)) {
    console.log(JSON.stringify({ ok: true, gitignore: false, added: false, path: file }));
    process.exit(0);
  }
  const text = fs.readFileSync(file, "utf8");
  const present = text.split(/\r?\n/).some((line) => {
    const entry = line.trim();
    return entry === ".codeviz" || entry === ".codeviz/" || entry === "/.codeviz" || entry === "/.codeviz/";
  });
  if (present) {
    console.log(JSON.stringify({ ok: true, gitignore: true, added: false, path: file }));
    process.exit(0);
  }
  const separator = text.length === 0 || text.endsWith("\n") ? "" : "\n";
  fs.appendFileSync(file, `${separator}.codeviz/\n`);
  console.log(JSON.stringify({ ok: true, gitignore: true, added: true, path: file }));
  process.exit(0);
}

if (cmd === "kinds") {
  console.log(JSON.stringify(CATALOG, null, 2));
  process.exit(0);
}

if (cmd === "validate") {
  const spec = readSpec(positional[1]);
  const errors = validateSpec(spec);
  if (errors.length) fail(`${errors.length} validation problem(s)`, errors);
  console.log("ok");
  process.exit(0);
}

if (cmd === "render") {
  const spec = readSpec(positional[1]);
  let result;
  try {
    result = renderSpec(spec, { theme: opts.theme });
  } catch (err) {
    if (err instanceof SpecError) fail(err.message, err.errors);
    fail(err?.message ?? String(err));
  }

  if (opts.print) {
    process.stdout.write(result.html);
    process.exit(0);
  }

  if (opts.out && opts.outDir) fail("use either --out or --out-dir, not both");
  const fileName = `${result.kind}-${slugify(result.title)}-${specHash(spec)}.html`;
  const outPath = opts.out
    ? path.resolve(process.cwd(), opts.out)
    : path.join(
        opts.outDir ? path.resolve(process.cwd(), opts.outDir) : path.join(ROOT, "out"),
        fileName,
      );
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, result.html);
  console.log(
    JSON.stringify(
      {
        ok: true,
        path: outPath,
        kind: result.kind,
        title: result.title,
        theme: result.theme,
        alt: result.alt,
        specHash: result.hash,
        bytes: Buffer.byteLength(result.html),
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

fail(`unknown command "${cmd}" (try: codeviz help)`);
