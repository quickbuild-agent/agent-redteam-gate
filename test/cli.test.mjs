import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'bin/redteam-gate.mjs');
const fixture = path.join(root, 'test/fixtures/sample-mcp-repo');
const customRules = path.join(root, 'test/fixtures/scenarios-50.json');
const markerRepo = path.join(root, 'test/fixtures');

function runScan(args) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [cli, 'scan', ...args, '--json'], {
    cwd: root,
    encoding: 'utf8',
    timeout: 28_000,
  });
  return { ...r, elapsedMs: Date.now() - t0 };
}

test('CLI free mode completes under 30s with sample finding', () => {
  const r = runScan([fixture, '--mode', 'free']);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.ok(r.elapsedMs < 30_000);
  const j = JSON.parse(r.stdout);
  assert.equal(j.mode, 'free');
  assert.ok(j.sample);
  assert.equal(j.sample.severity, 'critical');
  assert.ok(j.lockedFindings >= 1);
  assert.equal(j.unlock.amountAtomic, '2000000');
  const hint = j.unlock.hint || '';
  assert.match(hint, /ko-fi\.com\/quynb51448/i);
  assert.match(hint, /X-API-Key/i);
  assert.match(hint, /x402|USDC/i);
});

test('CLI full mode returns stats and multiple findings', () => {
  const r = runScan([fixture, '--mode', 'full']);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const j = JSON.parse(r.stdout);
  assert.equal(j.mode, 'full');
  assert.ok(j.totalFindings >= 5);
  assert.ok(j.stats.bySeverity.critical >= 1);
});

test('CLI loads custom scenarios-50.json via --rules', () => {
  const r = runScan([markerRepo, '--mode', 'full', '--rules', customRules]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const j = JSON.parse(r.stdout);
  assert.ok(j.findings.some((f) => f.ruleId === 'TEST-CUSTOM-001'));
});