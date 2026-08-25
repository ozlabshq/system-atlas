// Pure graph calculations shared by the generated atlas and Node tests.
export function buildGraph(model) {
  const nodes = new Map(model.nodes.map((node) => [node.id, node]));
  const hops = model.flows.flatMap((flow, flowIndex) =>
    flow.hops.map((hop, hopIndex) => ({ ...hop, flowId: flow.id, flowName: flow.name, flowIndex, hopIndex }))
  );
  const outgoing = new Map(model.nodes.map((node) => [node.id, []]));
  const incoming = new Map(model.nodes.map((node) => [node.id, []]));
  for (const hop of hops) {
    outgoing.get(hop.from).push(hop);
    incoming.get(hop.to).push(hop);
  }
  return { nodes, hops, outgoing, incoming };
}

function walk(startId, adjacency, nextId) {
  const nodeIds = new Set([startId]);
  const hopIds = new Set();
  const queue = [startId];
  while (queue.length) {
    const id = queue.shift();
    for (const hop of adjacency.get(id) || []) {
      hopIds.add(hop.id);
      const next = nextId(hop);
      if (!nodeIds.has(next)) {
        nodeIds.add(next);
        queue.push(next);
      }
    }
  }
  return { nodeIds, hopIds };
}

export function calculateFocus(model, startId, scope = 'full') {
  if (!['inbound', 'outbound', 'full'].includes(scope)) throw new Error(`invalid focus scope: ${scope}`);
  const graph = buildGraph(model);
  if (!graph.nodes.has(startId)) throw new Error(`unknown focus node: ${startId}`);
  const inbound = walk(startId, graph.incoming, (hop) => hop.from);
  const outbound = walk(startId, graph.outgoing, (hop) => hop.to);
  const nodeIds = new Set([startId]);
  const hopIds = new Set();
  const merge = (part) => {
    part.nodeIds.forEach((id) => nodeIds.add(id));
    part.hopIds.forEach((id) => hopIds.add(id));
  };
  if (scope !== 'outbound') merge(inbound);
  if (scope !== 'inbound') merge(outbound);
  const hops = graph.hops.filter((hop) => hopIds.has(hop.id));
  const flowIds = [...new Set(hops.map((hop) => hop.flowId))];
  return { startId, scope, nodeIds: [...nodeIds], hopIds: hops.map((hop) => hop.id), flowIds, hops };
}

export function hopsForFocus(model, startId, scope = 'full', flowId = 'all') {
  const focus = calculateFocus(model, startId, scope);
  return flowId === 'all' ? focus.hops : focus.hops.filter((hop) => hop.flowId === flowId);
}
