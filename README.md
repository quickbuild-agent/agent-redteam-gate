# Agent Red-Team Gate

Defensive **static** security scanner for [MCP](https://modelcontextprotocol.io) servers and AI agent codebases. It matches 50 curated patterns (prompt injection, path traversal, SSRF, command injection, secret leakage, schema poisoning, and unsafe tool-arg handling) against your source — no exploit execution, no outbound attack traffic.

**Hosted API:** [agent-redteam-gate.quynguyenbac.workers.dev](https://agent-redteam-gate.quynguyenbac.workers.dev)

## Quick start

### 1-click web scan

Open the hosted site, paste a public GitHub repo URL or upload files, and run a **free sample** scan in the browser. Use **Generate Key** on the landing page for Ko-fi credits.

### Local CLI (&lt;30s)

```bash
git clone https://github.com/quickbuild-agent/agent-redteam-gate
cd agent-redteam-gate
npm install
node bin/redteam-gate.mjs scan ./your-mcp-repo --mode free --json
# Full local report (all rules, no paywall in CLI):
node bin/redteam-gate.mjs scan ./your-mcp-repo --mode full --json
```

Custom rule pack:

```bash
node bin/redteam-gate.mjs scan . --mode full --rules ./rules/scenarios-50.json
```

### GitHub Action

```yaml
- uses: quickbuild-agent/agent-redteam-gate@main
  with:
    target: .
    api_url: https://agent-redteam-gate.quynguyenbac.workers.dev
```

The action runs the **free** scan, writes the top finding and summary to the job summary, and links to unlock the **full 50-scenario** report on the hosted API.

## Free vs full (hosted API)

| | Free | Full (50 scenarios) |
|---|------|---------------------|
| **Route** | `POST /api/scan/free` | `POST /api/scan/full` |
| **Hosted result** | 1 sample finding + locked count | All findings, severity/category stats |
| **Price** | $0 | **$2** per full scan |

**CLI** `--mode full` runs all rules locally at no cost (useful in CI before you adopt the hosted report).

## Pay for a hosted full scan (pick one)

### Card / PayPal (no crypto) via Ko-fi

1. On [agent-redteam-gate.quynguyenbac.workers.dev](https://agent-redteam-gate.quynguyenbac.workers.dev), click **Generate Key** to get an `arg_...` API key (or use your own `arg_` + 12–32 alphanumeric characters).
2. Support at [ko-fi.com/quynb51448](https://ko-fi.com/quynb51448) and paste the key in the **Message** box on checkout (**$2 = 1 Full Scan**, **$5 = 3 Full Scans**).
3. Check balance: `GET /api/kofi/status?key=arg_...`
4. Scan: `POST /api/scan/full` with header `X-API-Key: arg_...` (or `Authorization: Bearer arg_...`). Responses include `X-Credits-Remaining` and `X-Payment-Method: kofi-credits`.

### x402 Base USDC (AI agents)

- **$2 USDC** on Base per full scan via [x402](https://www.x402.org/) (`extensions.bazaar` on the `POST /api/scan/full` challenge).
- Unpaid valid body → **HTTP 402** + `PAYMENT-REQUIRED` (settle with an x402 client, retry with `PAYMENT-RESPONSE`).
- Or pay **2 USDC** on Base to the address shown in discovery/`agents.md` and call full scan with `X-Payment-Tx: 0x<hash>`.

### Agent discovery (5/5)

Machine-readable integration docs on the hosted worker:

| Endpoint | Purpose |
|----------|---------|
| `GET /.well-known/x402` | x402 resource hints |
| `GET /.well-known/x402.json` | x402 v2 manifest + priced resources |
| `GET /llms.txt` | LLM-oriented API summary |
| `GET /agents.md` | Agent integration (payments, bodies, errors) |
| `GET /skill.md` | Skill-style workflow for autonomous agents |

## API examples (`curl`)

Replace the base URL if you self-host. Example body uses inline `files[]`; you may use `"repoUrl": "https://github.com/owner/repo"` instead.

**Free scan**

```bash
curl -sS -X POST 'https://agent-redteam-gate.quynguyenbac.workers.dev/api/scan/free' \
  -H 'Content-Type: application/json' \
  -d '{"repoUrl":"https://github.com/modelcontextprotocol/create-python-server"}'
```

**Ko-fi credits — check balance**

```bash
curl -sS 'https://agent-redteam-gate.quynguyenbac.workers.dev/api/kofi/status?key=arg_your_key_here'
```

**Ko-fi credits — full scan**

```bash
curl -sS -X POST 'https://agent-redteam-gate.quynguyenbac.workers.dev/api/scan/full' \
  -H 'Content-Type: application/json' \
  -H 'X-API-Key: arg_your_key_here' \
  -d '{"files":[{"path":"src/server.js","content":"const x = process.env.SECRET;"}]}'
```

**x402 — discover challenge (unpaid full scan)**

```bash
curl -sS -D - -o /dev/null -X POST 'https://agent-redteam-gate.quynguyenbac.workers.dev/api/scan/full' \
  -H 'Content-Type: application/json' \
  -d '{"repoUrl":"https://github.com/owner/repo"}'
# Expect HTTP 402, PAYMENT-REQUIRED (x402 v2 + extensions.bazaar). Settle with your x402 wallet/agent, then retry with PAYMENT-RESPONSE.
```

**x402 manifest**

```bash
curl -sS 'https://agent-redteam-gate.quynguyenbac.workers.dev/.well-known/x402.json'
```

## What it is / isn't

- **Is:** Regex-based static analysis tuned for MCP/agent footguns; safe for CI and pre-release checks.
- **Isn't:** A substitute for manual review, fuzzing, or runtime penetration testing. Expect false positives and false negatives — use findings as a triage signal.

## Development

```bash
npm test
```

Rules live in [`rules/scenarios-50.json`](rules/scenarios-50.json). The Cloudflare Worker (private deploy repo) embeds the same file at deploy time.

## License

MIT