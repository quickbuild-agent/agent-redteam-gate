# Awesome MCP Servers — Security section PR draft

## Requirements observed (`CONTRIBUTING.md`)

- Target list: public GitHub repos users install and run locally (not remote-only hosted URLs).
- Edit `README.md` under the correct category; keep **alphabetical order** within the category.
- **One server per line**; each line links the repo and includes a **brief, accurate description**.
- Match existing style (capitalization, punctuation, emoji legend where applicable).
- PRs should include a **Glama MCP server listing backlink** (badge in README or website link) — add before opening the PR.

## Security section format (`README.md`)

Section header:

```markdown
### 🔒 <a name="security"></a>Security
```

Typical entry pattern:

```markdown
- [owner/repo](https://github.com/owner/repo) [![owner/repo MCP server](https://glama.ai/mcp/servers/owner/repo/badges/score.svg)](https://glama.ai/mcp/servers/owner/repo) 📇 🏠 🍎 🪟 🐧 - One-line description of what the server does.
```

## Exact 1-line entry (paste after Glama listing URL is live)

Replace `OWNER` with your GitHub org/user once the public repo is published:

```markdown
- [OWNER/agent-redteam-gate](https://github.com/OWNER/agent-redteam-gate) 📇 🏠 🍎 🪟 🐧 - Defensive static security scanner for MCP servers and AI agent codebases: 50 curated rules for prompt injection, secret leakage, SSRF, path traversal and unsafe tool arguments, with a free CLI/GitHub Action and an optional hosted full report.
```