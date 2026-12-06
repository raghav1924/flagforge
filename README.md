# FlagForge

> **Developer-First OpenFeature Stale-Flag Debt Linter, Combinatorial Blast-Radius Analyzer & Progressive Rollout Simulator with Embedded Bento Grid Studio**  
> Built with **zero external runtime dependencies** in TypeScript & Node.js.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript: 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6.svg)](https://www.typescriptlang.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-10b981.svg)](package.json)
[![Author](https://img.shields.io/badge/Architect-Jatin%20Sharma-10b981.svg)](https://jatinsh.netlify.app/)

---

## Why FlagForge?

Feature flags decouple deployment from release, but forgotten **stale 100% flags**, missing **kill-switches**, **vendor-locked SDK calls**, and **combinatorial state explosions (`2^N`)** silently accumulate massive technical debt. **FlagForge** audits flag registries, simulates progressive canary auto-rollbacks, and generates CNCF OpenFeature migration code.

- **Stale-Flag & Governance Linter (`FF-001`–`FF-008`):** Detects stale 100% release flags, orphaned registry entries, missing kill-switches, vendor-locked SDKs, chained flag dependencies, and `2^N` state explosions.
- **Progressive Rollout & Auto-Rollback Simulator:** Models `1% -> 10% -> 25% -> 50% -> 100%` canary cohorts with automated rollback on error spikes.
- **OpenFeature Migration Codegen:** Generates vendor-agnostic `@openfeature/server-sdk` evaluation code.
- **Embedded Bento Grid Studio (`Port 7878`):** Dark-mode glassmorphic UI with Circular SVG Health Gauge, combinatorial state counter, rollout simulator, and JSON export.

---

## Installation & Quickstart

```bash
git clone https://github.com/raghav1924/flagforge.git
cd flagforge
npm install
npm test
```

### Launch the Bento Grid Studio

```bash
npm run studio
# Live at http://localhost:7878
```

### CLI Usage

```bash
node dist/cli.js presets
node dist/cli.js audit sprawling-legacy-flags --fail-under 80
node dist/cli.js simulate ai-copilot-beta
```

---

## License

MIT License. Crafted by **[Jatin Sharma](https://jatinsh.netlify.app/)**.
