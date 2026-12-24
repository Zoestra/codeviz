// Deterministic DAG layering shared by the flow and graph kinds.

// Returns { rank: Map<id, number>, backEdges: Set<"from>to"> }.
// Cycles are broken by marking DFS back edges; everything else gets a
// longest-path rank. Node input order is the tie-breaker, so output is stable.
export function rankNodes(nodes, edges) {
  const ids = nodes.map((n) => n.id);
  const adjacency = new Map(ids.map((id) => [id, []]));
  for (const e of edges) {
    if (e.from === e.to) continue;
    adjacency.get(e.from).push(e.to);
  }

  const state = new Map();
  const backEdges = new Set();
  const visit = (u) => {
    state.set(u, 1);
    for (const v of adjacency.get(u)) {
      const s = state.get(v) ?? 0;
      if (s === 0) visit(v);
      else if (s === 1) backEdges.add(`${u}>${v}`);
    }
    state.set(u, 2);
  };
  for (const id of ids) if (!state.has(id)) visit(id);

  const index = new Map(ids.map((id, i) => [id, i]));
  const dag = edges
    .filter((e) => e.from !== e.to && !backEdges.has(`${e.from}>${e.to}`))
    .sort((a, b) => index.get(a.from) - index.get(b.from) || index.get(a.to) - index.get(b.to));

  const indegree = new Map(ids.map((id) => [id, 0]));
  const out = new Map(ids.map((id) => [id, []]));
  for (const e of dag) {
    indegree.set(e.to, indegree.get(e.to) + 1);
    out.get(e.from).push(e.to);
  }

  const rank = new Map(ids.map((id) => [id, 0]));
  const queue = ids.filter((id) => indegree.get(id) === 0);
  const order = [];
  for (let qi = 0; qi < queue.length; qi += 1) {
    const u = queue[qi];
    order.push(u);
    for (const v of out.get(u)) {
      rank.set(v, Math.max(rank.get(v), rank.get(u) + 1));
      indegree.set(v, indegree.get(v) - 1);
      if (indegree.get(v) === 0) queue.push(v);
    }
  }
  // Defensive: a malformed graph still gets stable ranks.
  if (order.length !== ids.length) {
    for (const id of ids) if (!order.includes(id)) order.push(id);
  }

  return { rank, backEdges, rankOf: (id) => rank.get(id) ?? 0 };
}
