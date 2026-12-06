import test from 'node:test';
import assert from 'node:assert';
import { FlagAuditor } from '../core/flagAuditor.js';
import { RolloutSimulator } from '../core/rolloutSimulator.js';
import { StudioServer } from '../studio/server.js';

test('FlagAuditor: detects stale 100% flags, missing kill-switches, and combinatorial explosion', () => {
  const [sprawling, clean] = FlagAuditor.getBuiltInBundles();

  const r1 = FlagAuditor.audit(sprawling);
  assert.ok(r1.findings.some((f) => f.ruleId === 'FF-001'));
  assert.ok(r1.findings.some((f) => f.ruleId === 'FF-002'));
  assert.ok(r1.findings.some((f) => f.ruleId === 'FF-003'));
  assert.ok(r1.findings.some((f) => f.ruleId === 'FF-004'));
  assert.strictEqual(r1.grade, 'F');

  const r2 = FlagAuditor.audit(clean);
  assert.strictEqual(r2.grade, 'A+');
  assert.strictEqual(r2.findings.length, 0);

  const md = FlagAuditor.toMarkdown(r1);
  assert.ok(md.includes('FlagForge Audit'));
});

test('RolloutSimulator: triggers auto-rollback on error spike before 100% blast radius', () => {
  const rollback = RolloutSimulator.simulate('ai-copilot-beta', 25, 100_000);
  const healthy = RolloutSimulator.simulate('smart-search-ranking', null, 100_000);

  assert.strictEqual(rollback.aborted, true);
  assert.strictEqual(rollback.finalRolloutPct, 0);
  assert.strictEqual(healthy.aborted, false);
  assert.strictEqual(healthy.finalRolloutPct, 100);
});

test('StudioServer: serves Bento Grid UI and /api/simulate endpoint', async () => {
  const studio = new StudioServer(7979);
  await studio.start();
  try {
    const health = await fetch('http://localhost:7979/api/health');
    assert.strictEqual(health.status, 200);

    const html = await fetch('http://localhost:7979/');
    const body = await html.text();
    assert.ok(body.includes('FlagForge'));

    const simRes = await fetch('http://localhost:7979/api/simulate', {
      method: 'POST',
      body: JSON.stringify({ flagKey: 'test-flag', regressionAtPct: 25 })
    });
    const sim = (await simRes.json()) as { aborted: boolean };
    assert.strictEqual(sim.aborted, true);
  } finally {
    await studio.stop();
  }
});
