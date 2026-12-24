#!/usr/bin/env node
import path from 'path';
import { scanRepo, formatFreeResponse, formatFullResponse } from '../src/scanner.mjs';

function usage() {
  console.error(`Usage: redteam-gate scan <repo-path> [--mode free|full] [--rules <path>] [--json]`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { mode: 'free', json: false, rules: undefined, repo: undefined };
  const rest = [...argv];
  if (!rest.length || rest[0] === '--help' || rest[0] === '-h') usage();
  if (rest[0] === 'scan') rest.shift();
  else usage();
  if (!rest[0] || rest[0].startsWith('-')) usage();
  args.repo = rest.shift();
  while (rest.length) {
    const a = rest.shift();
    if (a === '--mode') args.mode = rest.shift();
    else if (a === '--rules') args.rules = rest.shift();
    else if (a === '--json') args.json = true;
    else usage();
  }
  if (!['free', 'full'].includes(args.mode)) usage();
  return args;
}

const args = parseArgs(process.argv.slice(2));
const started = Date.now();
const result = scanRepo(path.resolve(args.repo), { rulesPath: args.rules });
const out =
  args.mode === 'full'
    ? formatFullResponse(result.findings)
    : formatFreeResponse(result.findings);
const payload = {
  ...out,
  rulesSource: result.rulePack.source,
  filesScanned: result.filesScanned,
  elapsedMs: Date.now() - started,
};
if (args.json) console.log(JSON.stringify(payload, null, 2));
else {
  if (args.mode === 'free') {
    if (payload.sample) {
      console.log(`[${payload.sample.severity}] ${payload.sample.ruleId} ${payload.sample.file}:${payload.sample.line}`);
      console.log(payload.sample.message);
      console.log(`  snippet: ${payload.sample.snippet}`);
      console.log(`  verify: ${payload.sample.verifySafe}`);
      console.log(`  fix: ${payload.sample.fix}`);
    } else console.log('No findings.');
    console.log(`\n${payload.lockedFindings} more finding(s) locked. Unlock full report: ${payload.unlock.priceUsdc} USDC on Base to ${payload.unlock.payTo}`);
  } else {
    console.log(`Full scan: ${payload.totalFindings} finding(s)`);
    console.log('By severity:', payload.stats.bySeverity);
    for (const f of payload.findings) {
      console.log(`- [${f.severity}] ${f.ruleId} ${f.file}:${f.line} — ${f.message}`);
    }
  }
  console.log(`\nScanned ${payload.filesScanned} file(s) in ${payload.elapsedMs}ms`);
}
if (payload.elapsedMs > 30_000) {
  console.error('Warning: scan exceeded 30s target');
  process.exit(2);
}