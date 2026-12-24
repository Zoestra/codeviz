# codeviz

Deterministic, self-contained, animated "cyberpunk" HTML visualizations for
agent-delegated diagrams — including UML class and sequence diagrams. A calling
agent never writes HTML or CSS: it passes data to a subagent, and the subagent
emits a small JSON spec that this renderer turns into one offline HTML file.

No runtime dependencies beyond Node.js 20. No network, no clock, no RNG.

| flow | graph |
|---|---|
| ![flow example](docs/flow.png) | ![graph example](docs/graph.png) |
| **treemap** | **stats** |
| ![treemap example](docs/treemap.png) | ![stats example](docs/stats.png) |
| **bars** | **timeline** |
| ![bars example](docs/bars.png) | ![timeline example](docs/timeline.png) |
| **uml-class** | **uml-sequence** |
| ![uml class example](docs/uml-class.png) | ![uml sequence example](docs/uml-sequence.png) |

## Install

Requires Node.js 20 or newer. Clone the repository, then put the CLI on `PATH`:

```bash
git clone <repository-url> codeviz
cd codeviz
mkdir -p ~/.local/bin
ln -s "$PWD/bin/codeviz.mjs" ~/.local/bin/codeviz
```

`~/.local/bin` must be on your `PATH`. Without the symlink, run the CLI directly:

```bash
node bin/codeviz.mjs kinds
```

### Agent skills

The two skills in `skills/` follow the `SKILL.md` format and target agent
harnesses that discover user-level skills under `~/.agents/skills/` (DeepSeek
Harness). The skills call `codeviz` from `PATH`, so install the CLI first:

```bash
mkdir -p ~/.agents/skills
ln -s "$PWD/skills/codeviz"        ~/.agents/skills/codeviz
ln -s "$PWD/skills/codeviz-author" ~/.agents/skills/codeviz-author
```

With the skills installed, an agent hands the request and data to one subagent;
the subagent writes `.codeviz/spec.json` and renders into `.codeviz/out/` in the
calling workspace. The renderer's own directory stays read-only. After
rendering, the subagent runs `codeviz gitignore`, which appends `.codeviz/` to
the workspace root's `.gitignore` only if that file already exists and the entry
is missing; it never creates a `.gitignore`.

## Quick start

```bash
codeviz kinds
codeviz validate examples/flow-pipeline.json
codeviz render examples/flow-pipeline.json
codeviz render - < spec.json --out-dir .codeviz/out
codeviz gitignore
```

`render` prints a JSON envelope:

```json
{
  "ok": true,
  "path": "/path/to/codeviz/out/flow-how-a-codeviz-spec-becomes-an-artifact-75cc148f.html",
  "kind": "flow",
  "title": "How a codeviz spec becomes an artifact",
  "theme": "neon",
  "alt": "How a codeviz spec becomes an artifact. ...",
  "specHash": "75cc148f",
  "bytes": 26710
}
```

The path, theme, hash, and byte count depend on the spec and current renderer.
Default output is the renderer's own `out/` directory
(`out/<kind>-<slug>-<specHash>.html`). Pass `--out-dir <dir>` to keep the
hash-named file in another directory, or `--out <file>` for an explicit path.

Each HTML file is fully self-contained (inline CSS and vanilla JS, system
monospace fonts), works from `file://`, and includes:

- a `motion: on/off` button (CSS animations, no JS required for content),
- hover highlighting of nodes and incident edges (flow/graph),
- `<details>` "agent view" with the pretty-printed spec,
- `<script type="application/json" id="codeviz-spec">` with the exact spec, so
  agents can read the picture's source data without parsing SVG,
- `aria-label`/`role="img"` plus `<title>` tooltips on every node/leaf.

## Kinds

| kind | use it for | spec fields (beyond common) |
|---|---|---|
| `flow` | ordered logic, branches, retries, "how it works" | `nodes`, `edges`, `direction` |
| `graph` | entities + links: imports, modules, hosts, call graphs | `nodes`, `edges`, `layout`, `directed` |
| `bars` | magnitude comparisons, rankings, free space by drive | `items`, `max` |
| `treemap` | composition of a total: folder sizes, lines by module | `root`, `unit` |
| `stats` | headline KPIs, optional sparklines | `items` |
| `timeline` | ordered events: build, request trace, incident | `events` |
| `uml-class` | classes, interfaces, inheritance/composition, architecture | `classes`, `relationships` |
| `uml-sequence` | interaction order across actors/objects, calls + returns | `participants`, `messages`, `fragments` |

The canonical spec grammar, limits, and examples are in
[`skills/codeviz-author/SKILL.md`](skills/codeviz-author/SKILL.md).
Example specs (one per kind plus extra theme samples) are in `examples/`;
their rendered artifacts are in `out/`.

## Themes

- `daemon-mk2` (default) — Daemon MK2-inspired: deep maroon surfaces, `#5df4fe`
  cyan phosphor, `#fb3048` red rails and structural accents, yellow warnings,
  angular cards, Orbitron/Rajdhani headings with a FiraCode Nerd Font monospace
  fallback, and a restrained scanline wash.
- `neon` — green/cyan CRT.
- `amber` — warm amber phosphor.
- `magenta` — hot magenta with cyan/green accents.

![daemon-mk2 example](docs/daemon-mk2.png)

Set the theme per spec with `"theme": "neon"`, or override at render time with
`--theme neon|amber|magenta|daemon-mk2`.

## Agent integration

The skills live in `skills/` and are symlinked into `~/.agents/skills/`, a
user-wide discovery root:

- **`codeviz`** (primary agent): thin. Tells the caller to spawn one subagent
  and pass the data + intent; nothing about specs. The primary never reads the
  spec grammar, so its context only sees the brief and the returned envelope.
- **`codeviz-author`** (subagent): full spec grammar, kind selection, limits,
  validation/rendering commands, reporting rules.

The split means spec-authoring tokens are spent in the subagent's context, not
the caller's. The renderer itself contains no LLM call.

Per-workspace state is limited to `.codeviz/` (spec scratch and rendered
artifacts). Deleting that directory loses only generated artifacts; the
installed renderer and skills are untouched.

## Layout

```text
bin/codeviz.mjs          CLI: render, validate, kinds, gitignore
lib/render.mjs           registry + validate -> art -> page pipeline
lib/validate.mjs         strict field validation with exact error paths
lib/page.mjs             HTML shell, embedded spec, motion toggle
lib/theme.mjs            shared stylesheet + colorways + hover JS
lib/layout.mjs           DFS back-edge breaking + longest-path ranks
lib/svg.mjs, util.mjs    text wrapping, escaping, hashing
lib/kinds/*.mjs          one module per visual kind
skills/*/SKILL.md        agent skills
examples/*.json          specimen per kind
out/                     generated example artifacts
docs/                    screenshots used by this README
```

### Adding a kind

1. `lib/kinds/<name>.mjs` exports `function <name>(spec, ctx)` returning
   `{ body, width?, height? }` where `body` is HTML (inline SVG allowed).
2. Register it in `lib/render.mjs` (`RENDERERS`, and `CATALOG` is derived).
3. Add a validator in `lib/validate.mjs` + `KIND_FIELDS`/`KIND_SUMMARY`.
4. Add CSS to `lib/theme.mjs`.
5. Add `examples/<name>-*.json` and document the fields in both SKILL.md files.

Layouts have to stay deterministic: no `Math.random()`, no `Date`, fixed
iteration schedules, and stable ordering from the spec's array order.

## Determinism

- Spec hash = first 8 hex chars of SHA-1 over key-sorted JSON, used in the file
  name. Same spec + same renderer => same path and bytes.
- Force graph layout: phyllotaxis start positions, fixed iteration count,
  deterministic cooling, normalized bounding box; no RNG.
- Flow: DFS back-edge detection, longest-path ranks, array-order tie breaks.
- Treemap: squarified layout with value-descending, order tie break.
- UML class diagrams: layered layout, parents/owners above children/parts;
  relationship routing uses a fixed cubic per rank relation.
- UML sequence diagrams: fixed lifeline pitch derived from header widths,
  message rows stacked in spec order, frames computed from message indices.
- Animations are CSS keyframes driven by element index, not time.

## Checks

```bash
bash selftest.sh
```

Validates and renders every example twice, asserting byte-identical output and
a passing validation result. It also checks that a malformed spec exits non-zero.
