import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateAtlas, ValidationError } from '../skills/system-atlas/assets/validate.mjs';

const source = new URL('../examples/agent-recorder/atlas/data.json', import.meta.url);
const fresh = async () => JSON.parse(await readFile(source, 'utf8'));
const rejects = (mutate, pattern) => test(pattern.source, async () => {
  const data = await fresh();
  mutate(data);
  assert.throws(() => validateAtlas(data), (error) => error instanceof ValidationError && pattern.test(error.message));
});

test('bundled declarative example validates and is cloned', async () => {
  const data = await fresh();
  const validated = validateAtlas(data);
  assert.notEqual(validated, data);
  assert.equal(validated.nodes.length, 7);
  assert.equal(validated.flows.flatMap((flow) => flow.hops).length, 9);
});

rejects((data) => { data.nodes[1].id = data.nodes[0].id; }, /duplicate id/);
rejects((data) => { data.flows[0].hops[0].to = 'missing'; }, /unknown node "missing"/);
rejects((data) => { data.chapters[0].reveal.push('trace', 'artifacts'); }, /expected 0\.\.3 items/);
rejects((data) => { data.nodes[0].unexpected = true; }, /unknown key "unexpected"/);
rejects((data) => { data.flows[0].hops[0].payload = { api_key: 'not-public' }; }, /credential-like payload keys/);
rejects((data) => { data.flows[0].hops[0].payload = { path: '/Users/example/private.txt' }; }, /local user paths are forbidden/);
rejects((data) => { data.flows[0].hops[0].payload = { source: 'https:\/\/example.invalid/x' }; }, /URL-bearing payload values are forbidden/);
rejects((data) => { data.flows[0].hops[0].evidence[0].path = '../escape.py'; }, /traversal, dot, and empty segments/);
rejects((data) => { data.chapters.at(-1).flowIds.pop(); }, /final chapter must reference every flow/);

test('direct validation rejects accessors before reading them', async () => {
  const data = await fresh();
  Object.defineProperty(data.meta, 'trap', { enumerable: true, get() { throw new Error('must not run'); } });
  assert.throws(() => validateAtlas(data), /accessors are forbidden/);
});
