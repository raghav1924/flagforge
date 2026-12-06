/**
 * Progressive Delivery & Blast-Radius Auto-Rollback Simulator
 * Author: Jatin Sharma (https://jatinsh.netlify.app/)
 */

import { RolloutSimResult, RolloutStage } from '../types.js';

export class RolloutSimulator {
  static simulate(
    flagKey: string,
    simulateRegressionAtPct: number | null = 25,
    totalUsers = 100_000
  ): RolloutSimResult {
    const stagesConfig = [
      { stage: 'Canary 1%', pct: 1, baseErr: 0.12 },
      { stage: 'Early Cohort 10%', pct: 10, baseErr: 0.15 },
      { stage: 'Expanded Cohort 25%', pct: 25, baseErr: 0.18 },
      { stage: 'Half Fleet 50%', pct: 50, baseErr: 0.14 },
      { stage: 'General Availability 100%', pct: 100, baseErr: 0.11 }
    ];

    const stages: RolloutStage[] = [];
    let aborted = false;
    let finalRolloutPct = 0;

    for (const cfg of stagesConfig) {
      const hitRegression = simulateRegressionAtPct !== null && cfg.pct >= simulateRegressionAtPct;
      const errorRatePct = hitRegression ? 4.8 : cfg.baseErr;
      const action: RolloutStage['action'] = hitRegression
        ? 'auto-rollback'
        : cfg.pct === 100
          ? 'complete'
          : 'proceed';

      stages.push({
        stage: cfg.stage,
        rolloutPct: cfg.pct,
        usersExposed: Math.round((totalUsers * cfg.pct) / 100),
        errorRatePct,
        action
      });

      if (hitRegression) {
        aborted = true;
        finalRolloutPct = 0;
        break;
      }
      finalRolloutPct = cfg.pct;
    }

    return { flagKey, aborted, finalRolloutPct, stages };
  }
}
