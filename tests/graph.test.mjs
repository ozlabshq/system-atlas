import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph, calculateFocus, hopsForFocus } from '../skills/system-atlas/assets/graph.mjs';

const model = {
  nodes: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id })),
  flows: [
    { id: 'cycle', name: 'cycle', hops: [
      { id: 'ab', from: 'a', to: 'b' },
      { id: 'bc', from: 'b', to: 'c' },
      { id: 'ca', from: 'c', to: 'a' }
    ] },
    { id: 'fan', name: 'fan', hops: [
      { id: 'db', from: 'd', to: 'b' },
      { id: 'be', from: 'b', to: 'e' }
    ] }
  ]
};

test('graph indexes each hop once', () => {
  const graph = buildGraph(model);
  assert.equal(graph.hops.length, 5);
  assert.deepEqual(graph.outgoing.get('b').map((hop) => hop.id), ['bc', 'be']);
  assert.deepEqual(graph.incoming.get('b').map((hop) => hop.id), ['ab', 'db']);
});

test('inbound traversal terminates across fan-in and a cycle', () => {
  const focus = calculateFocus(model, 'b', 'inbound');
  assert.deepEqual(new Set(focus.nodeIds), new Set(['a', 'b', 'c', 'd']));
  assert.deepEqual(new Set(focus.hopIds), new Set(['ab', 'bc', 'ca', 'db']));
  assert.equal(focus.hopIds.length, new Set(focus.hopIds).size);
});

test('outbound and full traversal remain directional and finite', () => {
  const outbound = calculateFocus(model, 'b', 'outbound');
  assert.deepEqual(new Set(outbound.nodeIds), new Set(['a', 'b', 'c', 'e']));
  assert.deepEqual(new Set(outbound.hopIds), new Set(['ab', 'bc', 'ca', 'be']));
  const full = calculateFocus(model, 'b', 'full');
  assert.deepEqual(new Set(full.nodeIds), new Set(['a', 'b', 'c', 'd', 'e']));
  assert.deepEqual(new Set(full.hopIds), new Set(['ab', 'bc', 'ca', 'db', 'be']));
});

test('focused timelines can select one grounded flow', () => {
  assert.deepEqual(hopsForFocus(model, 'b', 'full', 'fan').map((hop) => hop.id), ['db', 'be']);
  assert.throws(() => calculateFocus(model, 'missing', 'full'), /unknown focus node/);
  assert.throws(() => calculateFocus(model, 'b', 'sideways'), /invalid focus scope/);
});
