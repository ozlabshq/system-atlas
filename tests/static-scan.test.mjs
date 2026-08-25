import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '../skills/system-atlas/assets/build.mjs';
import { scanHtml } from './static-scan.mjs';

test('generated example has no network APIs or external resource loads', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'system-atlas-scan-'));
  await generate({
    inputPath: fileURLToPath(new URL('../examples/agent-recorder/atlas/data.json', import.meta.url)),
    outputRoot: root,
  });
  const html = await readFile(path.join(root, 'atlas.html'), 'utf8');
  assert.deepEqual(scanHtml(html), []);
});

test('static scan detects every prohibited request surface', () => {
  const unsafe = '<link href="https://x"><script src="//x"></script><style>@import "//x";a{background:url(https://x)}</style><script>fetch("x");new XMLHttpRequest();new WebSocket("x");navigator.sendBeacon("x");new EventSource("x")</script>';
  assert.deepEqual(scanHtml(unsafe), ['fetch', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'EventSource', 'external script', 'external stylesheet or preload', 'CSS import', 'remote URL attribute', 'remote CSS URL', "CSP default-src 'none'", "CSP connect-src 'none'", 'inert data block']);
});
