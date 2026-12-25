import fs from 'fs';
import path from 'path';
import { loadRules, globMatch } from './rules-loader.mjs';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', '.wrangler', 'coverage']);
const TEXT_EXT = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.json', '.md', '.txt', '.yml', '.yaml',
  '.py', '.go', '.rs', '.toml', '.env', '.env.example',
]);

const SEV_RANK = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };

export const PAYMENT = {
  amountAtomic: '2000000',
  amountUsdc: '2',
  network: 'eip155:8453',
  payTo: '0x751a4c3841bE287544C371B4EE09Bd3366AeA7cf',
  usdcBase: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
};

function isBinary(buf) {
  const n = Math.min(buf.length, 8192);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return false;
}

function shouldScanFile(relPath, buf) {
  if (isBinary(buf)) return false;
  const ext = path.extname(relPath).toLowerCase();
  if (TEXT_EXT.has(ext)) return true;
  if (relPath.includes('.env')) return true;
  return buf.length < 512_000 && /^[\x09\x0a\x0d\x20-\x7e]*$/.test(buf.slice(0, 4096).toString('utf8'));
}

function compileRules(rules) {
  return rules.map((r) => ({
    ...r,
    re: new RegExp(r.pattern, r.flags || 'g'),
  }));
}

function snippetAt(content, index, line) {
  const lines = content.split('\n');
  const L = line - 1;
  const row = lines[L] ?? '';
  return row.trim().slice(0, 240);
}

function findLine(content, index) {
  let line = 1;
  for (let i = 0; i < index && i < content.length; i++) {
    if (content.charCodeAt(i) === 10) line++;
  }
  return line;
}

export function scanContent(files, rulePack) {
  const compiled = compileRules(rulePack.rules);
  const findings = [];
  for (const file of files) {
    const { path: filePath, content } = file;
    const text = typeof content === 'string' ? content : String(content ?? '');
    for (const rule of compiled) {
      if (rule.pathPattern && !globMatch(rule.pathPattern, filePath)) continue;
      const re = new RegExp(rule.pattern, rule.flags || 'gi');
      let m;
      const seen = new Set();
      while ((m = re.exec(text)) !== null) {
        const line = findLine(text, m.index);
        const key = `${rule.id}:${line}:${m.index}`;
        if (seen.has(key)) break;
        seen.add(key);
        findings.push({
          file: filePath,
          line,
          ruleId: rule.id,
          severity: rule.severity,
          category: rule.category,
          message: rule.message,
          snippet: snippetAt(text, m.index, line),
          verifySafe: rule.verifySafe,
          fix: rule.fix,
        });
        if (!re.global) break;
      }
    }
  }
  findings.sort((a, b) => {
    const d = (SEV_RANK[b.severity] ?? 0) - (SEV_RANK[a.severity] ?? 0);
    if (d) return d;
    if (a.file !== b.file) return a.file.localeCompare(b.file);
    return a.line - b.line;
  });
  return findings;
}

export function walkRepo(repoPath) {
  const root = path.resolve(repoPath);
  const out = [];
  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (ent.isDirectory()) {
        if (SKIP_DIRS.has(ent.name)) continue;
        walk(full);
        continue;
      }
      let buf;
      try {
        buf = fs.readFileSync(full);
      } catch {
        continue;
      }
      if (!shouldScanFile(rel, buf)) continue;
      out.push({ path: rel, content: buf.toString('utf8') });
    }
  }
  walk(root);
  return out;
}

export function scanRepo(repoPath, { rulesPath } = {}) {
  const rulePack = loadRules(rulesPath);
  const files = walkRepo(repoPath);
  const findings = scanContent(files, rulePack);
  return { rulePack, filesScanned: files.length, findings };
}

export function statsBy(findings) {
  const bySeverity = {};
  const byCategory = {};
  for (const f of findings) {
    bySeverity[f.severity] = (bySeverity[f.severity] || 0) + 1;
    byCategory[f.category] = (byCategory[f.category] || 0) + 1;
  }
  return { bySeverity, byCategory };
}

export function formatFreeResponse(findings) {
  const top = findings[0] || null;
  const locked = Math.max(0, findings.length - (top ? 1 : 0));
  return {
    mode: 'free',
    sample: top,
    lockedFindings: locked,
    totalFindings: findings.length,
    unlock: {
      priceUsdc: PAYMENT.amountUsdc,
      amountAtomic: PAYMENT.amountAtomic,
      network: PAYMENT.network,
      payTo: PAYMENT.payTo,
      hint:
        'Full scan unlock: (1) Ko-fi Card/PayPal — $2 = 1 Full Scan / $5 = 3 Full Scans at https://ko-fi.com/quynb51448; paste your arg_... key in the Ko-fi Message, then POST /api/scan/full with header X-API-Key: arg_... (2) x402 Base USDC — pay $2 USDC on Base via x402 or direct USDC transfer to payTo, then POST /api/scan/full.',
    },
  };
}

export function formatFullResponse(findings) {
  return {
    mode: 'full',
    totalFindings: findings.length,
    stats: statsBy(findings),
    findings,
  };
}

export { loadRules, SEV_RANK };