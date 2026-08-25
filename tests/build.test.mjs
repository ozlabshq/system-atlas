import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generate } from '../skills/system-atlas/assets/build.mjs';

const source = new URL('../examples/agent-recorder/atlas/data.json', import.meta.url);
const cloneData = async () => JSON.parse(await readFile(source, 'utf8'));
const tempRoot = () => mkdtemp(path.join(os.tmpdir(), 'system-atlas-test-'));
const writeInput = async (root, data) => {
  const input = path.join(root, 'data.json');
  await writeFile(input, JSON.stringify(data, null, 2) + '\n');
  return input;
};

test('generation is byte-deterministic and --check detects staleness', async () => {
  const root = await tempRoot();
  const input = await writeInput(root, await cloneData());
  await generate({ inputPath: input, outputRoot: root });
  const first = await Promise.all(['atlas.html', 'SYSTEM.md'].map((name) => readFile(path.join(root, name), 'utf8')));
  await generate({ inputPath: input, outputRoot: root });
  const second = await Promise.all(['atlas.html', 'SYSTEM.md'].map((name) => readFile(path.join(root, name), 'utf8')));
  assert.deepEqual(second, first);
  await assert.doesNotReject(() => generate({ inputPath: input, outputRoot: root, check: true }));
  const changed = await cloneData();
  changed.meta.intro += ' changed';
  await writeInput(root, changed);
  await assert.rejects(() => generate({ inputPath: input, outputRoot: root, check: true }), /stale generated output: atlas\.html, SYSTEM\.md/);
});

test('--check does not create a missing output root', async () => {
  const base = await tempRoot();
  const input = await writeInput(base, await cloneData());
  const missing = path.join(base, 'missing');
  await assert.rejects(() => generate({ inputPath: input, outputRoot: missing, check: true }), /does not exist in --check mode/);
  await assert.rejects(() => readFile(path.join(missing, 'atlas.html')));
});

test('output paths cannot traverse or follow a symlink ancestor', async () => {
  const base = await tempRoot();
  const outside = await tempRoot();
  const traversal = await cloneData();
  traversal.meta.outputs.html = '../escaped.html';
  const traversalInput = await writeInput(base, traversal);
  await assert.rejects(() => generate({ inputPath: traversalInput, outputRoot: base }), /traversal/);
  await assert.rejects(() => readFile(path.join(path.dirname(base), 'escaped.html')));

  const linked = await cloneData();
  linked.meta.outputs.html = 'linked/atlas.html';
  linked.meta.outputs.markdown = 'linked/SYSTEM.md';
  const linkedInput = await writeInput(base, linked);
  await mkdir(outside, { recursive: true });
  await symlink(outside, path.join(base, 'linked'));
  await assert.rejects(() => generate({ inputPath: linkedInput, outputRoot: base }), /symlink output ancestor rejected/);
  await assert.rejects(() => readFile(path.join(outside, 'atlas.html')));
});

test('hostile strings remain inert and cannot capture template placeholders', async () => {
  const root = await tempRoot();
  const data = await cloneData();
  const hostile = '</script><img src=x onerror="globalThis.pwned=1"> & __APP_SOURCE__ ` | [x]';
  data.meta.title = hostile;
  data.meta.intro = hostile;
  data.nodes[0].what = hostile;
  const input = await writeInput(root, data);
  await generate({ inputPath: input, outputRoot: root });
  const html = await readFile(path.join(root, 'atlas.html'), 'utf8');
  const markdown = await readFile(path.join(root, 'SYSTEM.md'), 'utf8');
  assert.equal(html.includes('</script><img'), false);
  assert.equal(html.includes('onerror='), false);
  assert.match(html, /&lt;\/script&gt;&lt;img src&#61;x onerror&#61;&quot;globalThis\.pwned&#61;1&quot;&gt;/);
  assert.match(html, /\\u003c\/script\\u003e\\u003cimg/);
  assert.match(html, /onerror\\u003d\\"globalThis\.pwned\\u003d1\\"/);
  const block = html.match(/<script id="atlas-data" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(block);
  assert.equal(JSON.parse(block[1]).nodes[0].what, hostile);
  assert.match(markdown, /&lt;\/script&gt;&lt;img src=x onerror="globalThis\.pwned=1"&gt;/);
  assert.equal((html.match(/const DATA = JSON\.parse/g) || []).length, 1);
});
