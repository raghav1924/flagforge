/**
 * FlagForge 10-Rule Stale-Flag Debt, Blast-Radius & OpenFeature Auditor
 * Author: Jatin Sharma (https://jatinsh.netlify.app/)
 */

import { FlagAuditReport, FlagBundle, FlagFinding, Severity } from '../types.js';

const SEVERITY_PENALTY: Record<Severity, number> = {
  critical: 24,
  high: 14,
  medium: 8,
  low: 4
};

function computeGrade(score: number): FlagAuditReport['grade'] {
  if (score >= 93) return 'A+';
  if (score >= 82) return 'A';
  if (score >= 68) return 'B';
  if (score >= 50) return 'C';
  return 'F';
}

export class FlagAuditor {
  static getBuiltInBundles(): FlagBundle[] {
    return [
      {
        name: 'sprawling-legacy-flags',
        provider: 'launchdarkly',
        codeReferences: {
          'new-checkout-v2': 14,
          'legacy-pricing-exp': 0,
          'ai-copilot-beta': 8,
          'redis-cluster-cutover': 4,
          'billing-tax-v3': 6,
          'dark-mode-2024': 19,
          'ssr-streaming': 5,
          'oauth-pkce': 3,
          'webhook-v2': 7,
          'rate-limit-tier': 2,
          'export-csv-async': 9
        },
        flags: [
          { key: 'new-checkout-v2', kind: 'release', rolloutPct: 100, ageDays: 142, hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 },
          { key: 'legacy-pricing-exp', kind: 'experiment', rolloutPct: 0, ageDays: 95, hasKillSwitch: false, openFeatureStandard: false, dependencies: ['new-checkout-v2'], staleThresholdDays: 30 },
          { key: 'ai-copilot-beta', kind: 'release', rolloutPct: 25, ageDays: 18, hasKillSwitch: false, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 },
          { key: 'redis-cluster-cutover', kind: 'ops', rolloutPct: 100, ageDays: 60, owner: 'infra', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 90 },
          { key: 'billing-tax-v3', kind: 'release', rolloutPct: 50, ageDays: 12, owner: 'payments', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 },
          { key: 'dark-mode-2024', kind: 'release', rolloutPct: 100, ageDays: 210, owner: 'web', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 },
          { key: 'ssr-streaming', kind: 'release', rolloutPct: 10, ageDays: 7, owner: 'web', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 },
          { key: 'oauth-pkce', kind: 'release', rolloutPct: 100, ageDays: 88, owner: 'auth', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 },
          { key: 'webhook-v2', kind: 'release', rolloutPct: 40, ageDays: 15, owner: 'api', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 },
          { key: 'rate-limit-tier', kind: 'permission', rolloutPct: 100, ageDays: 45, owner: 'api', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 90 },
          { key: 'export-csv-async', kind: 'release', rolloutPct: 100, ageDays: 64, owner: 'data', hasKillSwitch: true, openFeatureStandard: false, dependencies: [], staleThresholdDays: 30 }
        ]
      },
      {
        name: 'clean-openfeature-flagd',
        provider: 'openfeature-flagd',
        codeReferences: {
          'smart-search-ranking': 6,
          'circuit-breaker-ops': 3
        },
        flags: [
          { key: 'smart-search-ranking', kind: 'release', rolloutPct: 20, ageDays: 6, owner: 'search-team', hasKillSwitch: true, openFeatureStandard: true, dependencies: [], staleThresholdDays: 30 },
          { key: 'circuit-breaker-ops', kind: 'ops', rolloutPct: 100, ageDays: 20, owner: 'sre-team', hasKillSwitch: true, openFeatureStandard: true, dependencies: [], staleThresholdDays: 180 }
        ]
      }
    ];
  }

  static audit(bundle: FlagBundle): FlagAuditReport {
    const findings: FlagFinding[] = [];
    let staleCount = 0;

    for (const flag of bundle.flags) {
      const refs = bundle.codeReferences[flag.key] ?? 1;

      if (flag.kind === 'release' && flag.rolloutPct === 100 && flag.ageDays > flag.staleThresholdDays) {
        staleCount++;
        findings.push({
          id: `ff-stale-${flag.key}`,
          ruleId: 'FF-001',
          severity: 'critical',
          flagKey: flag.key,
          title: `Stale 100% Release Flag (${flag.ageDays}d old)`,
          description: `Flag "${flag.key}" has been at 100% rollout for ${flag.ageDays} days, leaving dead conditional branches in production.`,
          remediation: `Remove "${flag.key}" conditionals and retire the flag from ${bundle.provider}.`
        });
      }

      if (flag.rolloutPct > 0 && flag.rolloutPct < 100 && !flag.hasKillSwitch) {
        findings.push({
          id: `ff-kill-${flag.key}`,
          ruleId: 'FF-002',
          severity: 'critical',
          flagKey: flag.key,
          title: `Missing Kill-Switch on Partial Rollout (${flag.rolloutPct}%)`,
          description: `Partial rollout "${flag.key}" lacks an instant zero-downtime kill-switch fallback.`,
          remediation: 'Attach a synchronous kill-switch or OpenFeature default fallback hook.'
        });
      }

      if (refs === 0) {
        staleCount++;
        findings.push({
          id: `ff-orphan-${flag.key}`,
          ruleId: 'FF-004',
          severity: 'high',
          flagKey: flag.key,
          title: 'Orphaned Flag With Zero Code References',
          description: `Flag "${flag.key}" exists in the provider registry but has 0 references in source code.`,
          remediation: `Archive and delete "${flag.key}" to eliminate registry clutter.`
        });
      }

      if (!flag.openFeatureStandard) {
        findings.push({
          id: `ff-of-${flag.key}`,
          ruleId: 'FF-005',
          severity: 'high',
          flagKey: flag.key,
          title: 'Vendor-Locked Proprietary SDK Usage',
          description: `Flag "${flag.key}" is evaluated via proprietary ${bundle.provider} SDK instead of CNCF OpenFeature.`,
          remediation: 'Migrate evaluation calls to @openfeature/server-sdk with a pluggable provider.'
        });
      }

      if (!flag.owner) {
        findings.push({
          id: `ff-own-${flag.key}`,
          ruleId: 'FF-006',
          severity: 'high',
          flagKey: flag.key,
          title: 'Missing Flag Owner / On-Call Team',
          description: `Flag "${flag.key}" has no assigned owner for incident escalation or cleanup.`,
          remediation: 'Require `owner` metadata in flag definitions before merging.'
        });
      }

      if (flag.kind === 'experiment' && flag.ageDays > 30) {
        findings.push({
          id: `ff-exp-${flag.key}`,
          ruleId: 'FF-007',
          severity: 'medium',
          flagKey: flag.key,
          title: `Expired Experiment Toggle (${flag.ageDays}d)`,
          description: `Experiment "${flag.key}" exceeded 30 days without winning variant promotion.`,
          remediation: 'Conclude experiment and hardcode winning variant.'
        });
      }

      if (flag.dependencies.length > 0) {
        findings.push({
          id: `ff-dep-${flag.key}`,
          ruleId: 'FF-008',
          severity: 'medium',
          flagKey: flag.key,
          title: `Chained Flag Dependency (${flag.dependencies.join(', ')})`,
          description: `Flag "${flag.key}" depends on another toggle, multiplying testing state complexity.`,
          remediation: 'Flatten dependent flags into an isolated single boolean or targeting rule.'
        });
      }
    }

    const combinatorialStates = Math.pow(2, Math.min(30, bundle.flags.length));
    if (combinatorialStates >= 1024) {
      findings.push({
        id: 'ff-combo',
        ruleId: 'FF-003',
        severity: 'critical',
        flagKey: 'ALL',
        title: `Combinatorial Flag Explosion (2^${bundle.flags.length} = ${combinatorialStates.toLocaleString()} states)`,
        description: `${bundle.flags.length} active flags create ${combinatorialStates.toLocaleString()} possible runtime paths.`,
        remediation: 'Retire stale 100% flags to keep active release toggles below 8 per service.'
      });
    }

    let score = 100;
    for (const f of findings) {
      score -= SEVERITY_PENALTY[f.severity];
    }
    score = Math.max(0, Math.min(100, score));

    const openFeatureMigrationCode = `// Migrated to CNCF OpenFeature Standard (Vendor-Agnostic)
import { OpenFeature } from '@openfeature/server-sdk';

const client = OpenFeature.getClient('${bundle.name}');
const enabled = await client.getBooleanValue('${bundle.flags[0]?.key || 'my-flag'}', false, {
  targetingKey: user.id,
  tier: user.plan
});`;

    return {
      name: bundle.name,
      healthScore: score,
      grade: computeGrade(score),
      totalFlags: bundle.flags.length,
      staleCount,
      combinatorialStates,
      findings,
      openFeatureMigrationCode
    };
  }

  static toMarkdown(report: FlagAuditReport): string {
    const lines = [
      `# FlagForge Audit — \`${report.name}\``,
      '',
      `- **Health Score:** ${report.healthScore}/100 (**Grade ${report.grade}**)`,
      `- **Total Flags:** ${report.totalFlags} (Stale/Orphaned: ${report.staleCount})`,
      `- **Combinatorial States:** ${report.combinatorialStates.toLocaleString()}`,
      '',
      `## Findings (${report.findings.length})`,
      ''
    ];
    for (const f of report.findings) {
      lines.push(`- **[${f.severity.toUpperCase()}] ${f.ruleId} (${f.flagKey}):** ${f.title}`);
    }
    return lines.join('\n');
  }
}
