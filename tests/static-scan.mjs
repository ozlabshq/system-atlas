import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function scanHtml(html) {
  const failures = [];
  const checks = [
    [/\bfetch\s*\(/i, 'fetch'],
    [/\bXMLHttpRequest\b/i, 'XMLHttpRequest'],
    [/\bWebSocket\b/i, 'WebSocket'],
    [/\bsendBeacon\b/i, 'sendBeacon'],
    [/\bEventSource\b/i, 'EventSource'],
    [/<script\b[^>]*\bsrc\s*=/i, 'external script'],
    [/<link\b[^>]*\bhref\s*=/i, 'external stylesheet or preload'],
    [/@import\b/i, 'CSS import'],
    [/(?:src|href)\s*=\s*["']\s*(?:https?:)?\/\//i, 'remote URL attribute'],
    [/url\(\s*["']?(?:https?:)?\/\//i, 'remote CSS URL']
  ];
  for (const [pattern, label] of checks) if (pattern.test(html)) failures.push(label);
  if (!/Content-Security-Policy[^>]+default-src 'none'/.test(html)) failures.push("CSP default-src 'none'");
  if (!/connect-src 'none'/.test(html)) failures.push("CSP connect-src 'none'");
  if (!/<script id="atlas-data" type="application\/json">/.test(html)) failures.push('inert data block');
  return failures;
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('usage: node tests/static-scan.mjs <atlas.html>');
  const failures = scanHtml(await readFile(file, 'utf8'));
  if (failures.length) throw new Error(`external-runtime scan failed: ${failures.join(', ')}`);
  console.log(`external-runtime scan passed: ${file}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
