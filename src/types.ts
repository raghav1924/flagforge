/**
 * FlagForge Core Domain Types
 * Author: Jatin Sharma (https://jatinsh.netlify.app/)
 */

export type FlagKind = 'release' | 'experiment' | 'ops' | 'permission';

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface FlagDefinition {
  key: string;
  kind: FlagKind;
  rolloutPct: number;
  ageDays: number;
  owner?: string;
  hasKillSwitch: boolean;
  openFeatureStandard: boolean;
  dependencies: string[];
  staleThresholdDays: number;
}

export interface FlagBundle {
  name: string;
  provider: 'openfeature-flagd' | 'launchdarkly' | 'unleash';
  flags: FlagDefinition[];
  codeReferences: Record<string, number>;
}

export interface FlagFinding {
  id: string;
  ruleId: string;
  severity: Severity;
  flagKey: string;
  title: string;
  description: string;
  remediation: string;
}

export interface FlagAuditReport {
  name: string;
  healthScore: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'F';
  totalFlags: number;
  staleCount: number;
  combinatorialStates: number;
  findings: FlagFinding[];
  openFeatureMigrationCode: string;
}

export interface RolloutStage {
  stage: string;
  rolloutPct: number;
  usersExposed: number;
  errorRatePct: number;
  action: 'proceed' | 'auto-rollback' | 'complete';
}

export interface RolloutSimResult {
  flagKey: string;
  aborted: boolean;
  finalRolloutPct: number;
  stages: RolloutStage[];
}
