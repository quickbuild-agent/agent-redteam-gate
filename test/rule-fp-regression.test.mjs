import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadRules, scanContent } from '../src/scanner.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rules = loadRules(path.join(root, 'rules/scenarios-50.json'));

function hits(ruleId, content, file = 'snippet.ts') {
  const findings = scanContent([{ path: file, content }], rules);
  return findings.filter((f) => f.ruleId === ruleId);
}

const FALSE_POSITIVE_SNIPPETS = {
  'MCP-UA-001': [
    'console.error(`Failed to delete key ${key}:`, error);',
    'await tokenStorage.delete(`session-${userId}`);',
  ],
  'MCP-PT-005': [
    'const accessClaims = await this.claimsExtractor.extract(upstreamTokens.accessToken, "access");',
  ],
  'MCP-UA-005': [
    'const FORBIDDEN = ["__proto__", "constructor", "prototype"];',
    'if (key === "__proto__" || key === "constructor") return;',
    'private readonly PROTECTED_CLAIMS = new Set(["__proto__", "aud"]);',
  ],
};

const TRUE_POSITIVE_SNIPPETS = {
  'MCP-UA-001': [
    "const rows = db.query(`SELECT * FROM users WHERE name = '${args.name}'`);",
    'db.run(`DELETE FROM sessions WHERE id = ${args.id}`);',
  ],
  'MCP-PT-005': [
    'zf.extractall(args.destination);',
    'zip.extractEntryTo(entry, outPath);',
  ],
  'MCP-UA-005': [
    'deepMerge(config, args.options);',
    'Object.assign(target, req.body);',
    'target.__proto__ = malicious;',
  ],
};

for (const [ruleId, snippets] of Object.entries(FALSE_POSITIVE_SNIPPETS)) {
  test(`${ruleId} does not flag known false-positive snippets`, () => {
    for (const content of snippets) {
      const matches = hits(ruleId, content);
      assert.equal(matches.length, 0, `unexpected match for: ${content}`);
    }
  });
}

for (const [ruleId, snippets] of Object.entries(TRUE_POSITIVE_SNIPPETS)) {
  test(`${ruleId} still flags vulnerable snippets`, () => {
    for (const content of snippets) {
      const matches = hits(ruleId, content);
      assert.ok(matches.length >= 1, `expected match for: ${content}`);
    }
  });
}