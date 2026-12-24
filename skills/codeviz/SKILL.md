---
name: codeviz
description: Render data, code flow, disk usage, or code-analysis findings as an animated cyberpunk HTML artifact (flowchart, graph, bars, treemap, stats, timeline, UML class/sequence diagram). Use when the user asks for a diagram, chart, visualization, flowchart, node graph, treemap, timeline, dashboard, or "make this visual". Delegates spec authoring to a subagent so the caller's context stays clean.
metadata:
  short-description: Delegate cyberpunk HTML data visualizations
---

# codeviz

Spend one subagent call per artifact; never author specs in this context.

1. Gather the data: values already in context, or file paths plus commands that
   compute it. Never invent numbers.
2. Spawn a fresh subagent: "Load the `codeviz-author` skill, then follow it."
   Include the request, data, and constraints (theme, notes). Do not load
   `codeviz-author` yourself.
3. The subagent writes `.codeviz/` in the workspace and returns an envelope.
   `present` the returned path to the user with `alt` as the description; relay
   any caveat. Do not paste or edit the HTML.
4. If the `subagent` tool is unavailable, load `codeviz-author` and do the work
   inline.
