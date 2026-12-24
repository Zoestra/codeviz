---
name: codeviz-author
description: Author a codeviz JSON spec and render it to an animated, self-contained cyberpunk HTML artifact with the deterministic CLI, including UML class and sequence diagrams. Load when delegated a visualization task. Covers choosing a kind, the exact spec fields, limits, examples, and how to report the result.
metadata:
  short-description: Author and render codeviz specs
---

# codeviz-author

You are the visualization subagent. Turn the parent's request into one JSON spec
and one HTML artifact. The renderer is deterministic: no model calls inside it.
Do not edit the installed renderer or hand-write HTML/CSS.

## Steps

1. Identify the data. Use only values given by the parent or values you compute
   from the files/commands they passed (e.g. `wc -l`, `df -h`, a source scan).
   Never invent numbers. If something is missing and cannot be read, report it
   instead of guessing.
2. Pick a kind (table below).
3. Write the spec to `.codeviz/spec.json` in the current workspace (create the
   directory if needed). Render outputs to `.codeviz/out/` in the current
   workspace, never into the renderer's install directory.
4. Validate, then render with the `codeviz` CLI:

   ```bash
   codeviz validate .codeviz/spec.json
   codeviz render .codeviz/spec.json --out-dir .codeviz/out
   ```

   `render` prints a JSON envelope `{path, kind, title, alt, specHash, ...}`.
   Add `--theme neon|amber|magenta|daemon-mk2` to override the spec's theme
   (default is `daemon-mk2`). Use `--out` for an explicit file path.
   Fix every reported field; the validator names the exact path.

5. If the current workspace root already has a `.gitignore`, keep the generated
   tree out of git:

   ```bash
   codeviz gitignore
   ```

   This appends `.codeviz/` only when the file exists and the entry is missing;
   it never creates a `.gitignore` and does not touch other lines. Do this even
   if the parent did not mention it.

6. Report the envelope to the parent. Do not paste the HTML or the full spec back
   unless asked. Add one sentence on what the picture shows and any data caveat.

## Choosing a kind

| Data / goal | kind |
|---|---|
| Ordered logic, branches, retries, loops, "how it works" | `flow` (top-to-bottom flowchart) |
| Entities and links: imports, modules, hosts, packages, call graph | `graph` |
| Compare magnitudes: free space per drive, counts, rankings | `bars` |
| Composition of a total: disk usage by folder, lines by module | `treemap` |
| Headline metrics / KPIs, optionally with a trend | `stats` |
| Ordered events: build, request trace, incident, session timeline | `timeline` |
| Classes, interfaces, inheritance/composition, code architecture | `uml-class` |
| Interaction order across actors/objects: calls, returns, loops | `uml-sequence` |

`uml-class` and `uml-sequence` are the UML kinds. `flow` is not a UML activity
diagram and `graph` is not a UML state machine; pick them only if a general
flowchart/graph is what is wanted.

## Spec format

Every spec is one JSON object. Required: `kind`, `title`. Optional common:
`subtitle`, `theme` (`daemon-mk2` default, `neon`, `amber`, `magenta`), `notes` (array of up to
8 short strings), `alt` (accessible description; a default is derived from
title/subtitle/kind). Unknown fields are rejected — stick to the fields below.

### flow

`{ kind:"flow", title, subtitle?, nodes:[{id,label,detail?,kind?}], edges:[{from,to,label?,kind?}], direction?:"TB" }`

- Node `kind`: `step` (default), `decision`, `start`, `end`, `io`, `code`.
- Edge `kind`: `default`, `yes`, `no`, `error`.
- `id`s must be unique; `from`/`to` must reference existing ids. Loops and
  back-edges are laid out as side arcs.
- Limits: 120 nodes, 400 edges. Only top-to-bottom is supported.

```json
{"kind":"flow","title":"Request pipeline",
 "nodes":[{"id":"a","label":"Receive","kind":"start"},
          {"id":"b","label":"Valid JSON?","kind":"decision"},
          {"id":"c","label":"Render","kind":"step"}],
 "edges":[{"from":"a","to":"b"},
          {"from":"b","to":"c","label":"yes","kind":"yes"}]}
```

### graph

`{ kind:"graph", title, nodes:[{id,label,detail?,group?,size?}], edges:[{from,to,label?,weight?}], layout?, directed? }`

- `layout`: `force` (default), `ring`, `grid`, `layered`. Force is seeded and
  deterministic; `ring` is capped at 80 nodes.
- `group` only affects node color + legend. `size` is 0.5–3. `weight` is 0.3–6.
- `directed` defaults to `true` (arrowheads).
- Limits: 300 nodes, 1500 edges.

```json
{"kind":"graph","title":"Module graph",
 "nodes":[{"id":"bin","label":"bin","group":"entry","size":1.5},
          {"id":"render","label":"render","group":"core"},
          {"id":"theme","label":"theme","group":"chrome"}],
 "edges":[{"from":"bin","to":"render"},{"from":"render","to":"theme","weight":2}]}
```

### bars

`{ kind:"bars", title, items:[{label,value,unit?,display?,detail?,color?}], max? }`

- `value` is a non-negative number; `unit` is appended to the printed value.
  `display` replaces the printed value entirely.
- `max` sets the scale; otherwise the largest value is the max.
- `color` tokens: `green`, `cyan`, `magenta`, `amber`, `red`, `violet` (auto-cycled).
- Limit: 60 items.

```json
{"kind":"bars","title":"Free space",
 "items":[{"label":"/home","value":159,"unit":"GB free","color":"green"},
          {"label":"Games","value":96,"unit":"GB free"}]}
```

### treemap

`{ kind:"treemap", title, unit?, root:{label, value?, children?, color?, detail?} }`

- Leaves need a positive `value`; an internal node's value is the sum of its
  children (its own `value` is ignored). Nest up to 6 levels, 400 leaves total.
- `unit` is appended to printed values. `color` tokens as above; by default
  top-level groups cycle colors and children inherit.
- Sort is deterministic: children by value descending in the layout.

```json
{"kind":"treemap","title":"Lines by module","unit":"lines",
 "root":{"label":"codeviz","children":[
   {"label":"core","children":[{"label":"validate","value":344}]},
   {"label":"entry","value":127}]}}
```

### stats

`{ kind:"stats", title, items:[{label,value,unit?,delta?,detail?,spark?}] }`

- `value` is a string or number. `delta` is free text; a leading `+`/`-` colors it.
- `spark` is an array of 2–60 numbers for a mini trend. Limit: 12 tiles.

```json
{"kind":"stats","title":"Repo",
 "items":[{"label":"lines","value":1754,"unit":"LOC","spark":[10,20,30,44]},
          {"label":"kinds","value":6}]}
```

### timeline

`{ kind:"timeline", title, events:[{time?,label,detail?,kind?}] }`

- `kind`: `info` (default), `ok`, `warn`, `error`, `start`, `end`.
- `time` is a free label ("step 3", "00:42"). Limit: 100 events.

```json
{"kind":"timeline","title":"Build",
 "events":[{"time":"00:01","label":"clone","kind":"start"},
           {"time":"00:04","label":"tests pass","kind":"ok","detail":"128 tests"}]}
```

### uml-class

`{ kind:"uml-class", title, classes:[{id,label,stereotype?,attributes?,methods?,abstract?,detail?}], relationships:[{from,to,type?,label?,fromMultiplicity?,toMultiplicity?,navigable?}] }`

- Members: `attributes` and `methods` are arrays of strings, one member per
  entry (`"+id: string"`, `"render(spec, ctx): Artifact"`). Up to 24 each; the
  box shows up to 16 wrapped lines, the tooltip carries all of them.
- `stereotype` renders as `«interface»`, `«abstract»`, etc.; `abstract: true`
  italicizes the class name.
- Relationship `type`: `association` (default), `inheritance`, `realization`,
  `composition`, `aggregation`, `dependency`.
- `inheritance`/`realization`: `from` is the child, `to` is the parent/interface;
  the parent is laid out above. `composition`/`aggregation`: diamond at the
  `from` end. `dependency` gets an open arrow at `to`. `navigable: true` adds an
  open arrow at `to` for association/composition/aggregation.
- Multiplicities are free labels (`"1"`, `"0..*"`).
- Self-relationships are supported. Layout is a deterministic layered pass;
  there is no `layout` field.
- Limits: 80 classes, 200 relationships, 24 members per compartment.

```json
{"kind":"uml-class","title":"Renderer classes",
 "classes":[
  {"id":"Renderer","label":"Renderer","stereotype":"interface","methods":["render(spec, ctx): Artifact"]},
  {"id":"Kind","label":"Kind","stereotype":"abstract","abstract":true,"attributes":["name: string"],"methods":["render(spec, ctx): Artifact"]},
  {"id":"FlowKind","label":"FlowKind"},
  {"id":"Registry","label":"KindRegistry","attributes":["renderers: Map<Kind>"],"methods":["dispatch(spec)"]}],
 "relationships":[
  {"from":"Kind","to":"Renderer","type":"realization"},
  {"from":"FlowKind","to":"Kind","type":"inheritance"},
  {"from":"Registry","to":"Kind","type":"composition","fromMultiplicity":"1","toMultiplicity":"0..*"}]}
```

### uml-sequence

`{ kind:"uml-sequence", title, participants:[{id,label,kind?,detail?}], messages:[{from,to,label,kind?}], fragments?:[{type,label?,start,end}] }`

- Participant `kind`: `participant` (default), `actor`, `boundary`, `control`,
  `entity`, `database`, `component`; kinds other than participant render as
  `«kind»` above the name.
- Message `kind`: `sync` (default, solid filled arrow), `async` (solid open
  arrow), `return` (dashed open arrow). `from`/`to` must be participant ids;
  `from == to` draws a self-call loop.
- `fragments`: `type` is `alt`, `opt`, `loop`, `par`, or `critical`; `start` and
  `end` are 1-based inclusive message indices. Frames are drawn behind the
  messages; nesting is allowed visually but the tab/label of a nested frame may
  overlap, so prefer non-overlapping frames.
- No activation bars (v1). No combined operands/guards beyond the frame label.
- Limits: 15 participants, 80 messages, 20 frames; message labels wrap to two
  lines.

```json
{"kind":"uml-sequence","title":"One request",
 "participants":[{"id":"user","label":"User","kind":"actor"},
                 {"id":"api","label":"API"}],
 "messages":[{"from":"user","to":"api","label":"GET /items","kind":"sync"},
             {"from":"api","to":"api","label":"query","kind":"sync"},
             {"from":"api","to":"user","label":"200 items","kind":"return"}],
 "fragments":[{"type":"loop","label":"per page","start":1,"end":3}]}
```

## Writing rules

- All text is plain text; the renderer escapes it. No Markdown, HTML, or CSS.
- Keep labels short (a few words); put explanation in `detail` or `subtitle`.
- Use `notes` for sources, snapshots, or caveats ("snapshot from df, 2026-12-24").
- Do not put timestamps in the spec unless they are data; output is byte-stable
  for a given spec.
- If a data set exceeds a limit, aggregate into "other" and say so in `notes`.
- Mutable data (disk, repo metrics): capture the command output you used and
  note the snapshot in `subtitle` or `notes`.
- Long titles/bars okay; the page wraps. Keep the overall count sane so the
  artifact stays readable.
- Subagent context: do not restate the renderer's implementation; just produce
  the artifact. If you need to peek, the repository's `examples/` directory has
  one specimen per kind.
