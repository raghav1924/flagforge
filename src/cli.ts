#!/usr/bin/env node
/**
 * FlagForge CLI
 * Author: Jatin Sharma (https://jatinsh.netlify.app/)
 */

import fs from 'fs';
import { FlagAuditor } from './core/flagAuditor.js';
import { RolloutSimulator } from './core/rolloutSimulator.js';
import { StudioServer } from './studio/server.js';
import { FlagBundle } from './types.js';

const VERSION = '1.0.0';

function printHelp() {
  console.log(`
FlagForge v${VERSION} — OpenFeature Stale-Flag Debt Linter & Progressive Rollout Simulator

USAGE:
  flagforge <command> [options]

COMMANDS:
  studio [--port 7878]                 Launch Embedded Bento Grid Studio
  audit <bundle.json|preset-name>      Audit feature flags (--json, --md, --fail-under N)
  simulate <flag-key>                  Simulate progressive canary rollout & auto-rollback
  presets                              List built-in flag bundles
  version                              Print version
  help                                 Show help
`);
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || 'help';

  switch (cmd) {
    case 'presets': {
      console.log('\nBuilt-in FlagForge Bundles:');
      for (const b of FlagAuditor.getBuiltInBundles()) {
        console.log(`  - ${b.name} (${b.flags.length} flags)`);
      }
      console.log('');
      break;
    }
    case 'audit': {
      const target = args[1] || 'sprawling-legacy-flags';
      const preset = FlagAuditor.getBuiltInBundles().find((b) => b.name === target);
      const bundle = preset
        ? preset
        : (JSON.parse(fs.readFileSync(target, 'utf8')) as FlagBundle);
      const report = FlagAuditor.audit(bundle);

      if (args.includes('--json')) {
        console.log(JSON.stringify(report, null, 2));
      } else if (args.includes('--md')) {
        console.log(FlagAuditor.toMarkdown(report));
      } else {
        console.log(
          `\nFlagForge Audit: ${report.name} -> ${report.healthScore}/100 [Grade ${report.grade}]`
        );
        console.log(
          `Flags: ${report.totalFlags} | Stale/Orphaned: ${report.staleCount} | Combinatorial States: ${report.combinatorialStates.toLocaleString()}\n`
        );
        for (const f of report.findings.slice(0, 10)) {
          console.log(`  [${f.severity.toUpperCase()}] ${f.ruleId} (${f.flagKey}): ${f.title}`);
        }
        console.log('');
      }

      const failIdx = args.indexOf('--fail-under');
      if (failIdx !== -1 && args[failIdx + 1] && report.healthScore < Number(args[failIdx + 1])) {
        process.exit(1);
      }
      break;
    }
    case 'simulate': {
      const key = args[1] || 'ai-copilot-beta';
      console.log(JSON.stringify(RolloutSimulator.simulate(key, 25), null, 2));
      break;
    }
    case 'studio': {
      const pIdx = args.indexOf('--port');
      const port = pIdx !== -1 && args[pIdx + 1] ? parseInt(args[pIdx + 1], 10) : 7878;
      const studio = new StudioServer(port);
      await studio.start();
      console.log(`FlagForge Bento Grid Studio live at http://localhost:${port}`);
      break;
    }
    case 'version':
    case '-v':
    case '--version':
      console.log(`v${VERSION}`);
      break;
    default:
      printHelp();
      break;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
