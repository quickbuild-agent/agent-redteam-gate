# Agent Red-Team Gate

Defensive **static** security scanner for [MCP](https://modelcontextprotocol.io) servers and AI agent codebases. It matches 50 curated patterns (prompt injection, path traversal, SSRF, command injection, secret leakage, schema poisoning, and unsafe tool-arg handling) against your source — no exploit execution, no outbound attack traffic.

## Quick start

### 1-click web scan

Open **[agent-redteam-gate.quynguyenbac.workers.dev](https://agent-redteam-gate.quynguyenbac.workers.dev)**, paste a public GitHub repo URL or upload files, and run a **free sample** scan in the browser.

### Local CLI (&lt;30s)

```bash
npm install
npx redteam-gate scan ./your-mcp-repo --mode free
# Full local report (all rules, no paywall in CLI):
npx redteam-gate scan ./your-mcp-repo --mode full
```

Custom rule pack:

```bash
npx redteam-gate scan . --mode full --rules ./rules/scenarios-50.json
```

### GitHub Action

```yaml
- uses: ./path-to-agent-redteam-gate   # or your fork after publish
  with:
    target: .
```

The action runs the **free** scan, writes the top finding and summary to the job summary, and links to unlock the **full 50-scenario** report on the hosted API.

## Free vs full

| | Free | Full (50 scenarios) |
|---|------|---------------------|
| **Hosted API** | 1 sample finding + locked count | All findings, severity/category stats |
| **Price** | $0 | **2 USDC** on Base |
| **Pay** | — | x402 on the web UI, or send USDC to the address shown and submit your tx hash |

**CLI** `--mode full` runs all rules locally at no cost (useful in CI before you adopt the hosted report).

## What it is / isn't

- **Is:** Regex-based static analysis tuned for MCP/agent footguns; safe for CI and pre-release checks.
- **Isn't:** A substitute for manual review, fuzzing, or runtime penetration testing. Expect false positives and false negatives — use findings as a triage signal.

## Development

```bash
npm test
```

Rules live in [`rules/scenarios-50.json`](rules/scenarios-50.json). The Cloudflare Worker embeds the same file at deploy time.

## License

MIT