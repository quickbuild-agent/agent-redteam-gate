import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import defaultPack from '../rules/default-rules.json' with { type: 'json' };

let pkgRoot;
try {
  pkgRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
} catch {
  pkgRoot = null;
}

const DEFAULT_PATHS = pkgRoot
  ? [path.join(pkgRoot, 'rules/scenarios-50.json'), path.join(pkgRoot, 'rules/default-rules.json')]
  : [];

function normalizeRule(r) {
  return {
    ...r,
    message: r.message || r.description || r.name || 'Security finding',
    fix: r.fix || r.remediation || 'Review and harden this code path.',
    verifySafe:
      r.verifySafe ||
      'Static review only: confirm the match locally; do not send exploit payloads to production.',
  };
}

export function normalizePack(raw) {
  let rules;
  let version = '1';
  if (Array.isArray(raw)) rules = raw;
  else if (raw && Array.isArray(raw.rules)) {
    rules = raw.rules;
    version = raw.version || version;
  } else if (raw && Array.isArray(raw.scenarios)) {
    rules = raw.scenarios;
    version = raw.version || version;
  } else throw new Error('Rule pack must be an array or { rules: [] } or { scenarios: [] }');
  return { version, rules: rules.map(normalizeRule) };
}

export function validateRules(rules, source) {
  if (!rules.length) throw new Error(`Empty rules in ${source}`);
  for (const r of rules) {
    if (!r.id || !r.pattern || !r.severity || !r.category) {
      throw new Error(`Invalid rule in ${source}: missing id/pattern/severity/category`);
    }
    try {
      // eslint-disable-next-line no-new
      new RegExp(r.pattern, r.flags || '');
    } catch (e) {
      throw new Error(`Bad regex in rule ${r.id}: ${e.message}`);
    }
  }
}

function loadFromFs(p) {
  if (!fs.readFileSync) return null;
  if (!fs.existsSync(p)) return null;
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  const pack = normalizePack(raw);
  validateRules(pack.rules, p);
  return { ...pack, source: p };
}

export function loadRules(explicitPath) {
  if (explicitPath) {
    const resolved = path.resolve(explicitPath);
    const pack = loadFromFs(resolved);
    if (pack) return pack;
    throw new Error(`Cannot load rules from ${resolved}`);
  }

  for (const p of DEFAULT_PATHS) {
    const pack = loadFromFs(p);
    if (pack) return pack;
  }

  const embedded = normalizePack(defaultPack);
  validateRules(embedded.rules, 'embedded:default-rules.json');
  return { ...embedded, source: 'embedded:default-rules.json' };
}

export function globMatch(glob, filePath) {
  if (!glob || glob === '**/*') return true;
  const norm = filePath.replace(/\\/g, '/');
  if (glob.includes('**/*.')) {
    const ext = glob.split('**/*.')[1];
    return norm.endsWith('.' + ext);
  }
  if (glob.startsWith('**/')) {
    const rest = glob.slice(3);
    return norm.includes(rest.replace(/\*/g, '')) || norm.endsWith(rest.replace(/^\*/, ''));
  }
  const parts = glob.split('/');
  const segs = norm.split('/');
  let pi = 0;
  const matchSeg = (pat, seg) => {
    if (pat === '**') return true;
    if (pat.includes('*')) {
      const re = new RegExp('^' + pat.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$', 'i');
      return re.test(seg) || re.test(norm);
    }
    return pat === seg;
  };
  for (const seg of segs) {
    if (pi >= parts.length) break;
    if (parts[pi] === '**') {
      pi++;
      continue;
    }
    if (!matchSeg(parts[pi], seg)) return false;
    pi++;
  }
  return pi >= parts.length || parts[parts.length - 1] === '**';
}