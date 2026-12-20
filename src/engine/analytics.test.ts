import { describe, expect, it } from 'vitest';
import { generateDemoRounds } from '../data/demoRounds';
import { analyzeRounds, confidenceFor, filterRounds } from './analytics';
import { parseTelemetryText } from './gridImporter';

describe('confidenceFor', () => {
  it('classifies HIGH, MODERATE, and LOW thresholds accurately', () => {
    expect(confidenceFor(18).level).toBe('HIGH');
    expect(confidenceFor(15).level).toBe('HIGH');
    expect(confidenceFor(12).level).toBe('MODERATE');
    expect(confidenceFor(8).level).toBe('MODERATE');
    expect(confidenceFor(7).level).toBe('LOW');
    expect(confidenceFor(1).level).toBe('LOW');
  });
});

describe('filterRounds & analyzeRounds', () => {
  const demo = generateDemoRounds();

  it('produces deterministic 216 synthetic rounds across 3 teams and 3 maps', () => {
    expect(demo).toHaveLength(216);
    const secondRun = generateDemoRounds();
    expect(secondRun[0]).toEqual(demo[0]);
    expect(secondRun[215]).toEqual(demo[215]);
  });

  it('profiles Operator and placeable utility habits on a team slice', () => {
    const filtered = filterRounds(demo, {
      team: 'Apex Kinetic (Demo)',
      mapId: 'harborline',
      side: 'DEF',
      econ: 'ALL',
      weapon: 'ALL',
      utilityKind: 'ALL',
      zoneId: null,
    });
    expect(filtered).toHaveLength(12);
    const summary = analyzeRounds(filtered, 'harborline');
    expect(summary.totalRounds).toBe(12);
    expect(summary.zoneClusters.length).toBeGreaterThan(0);
    expect(summary.tendencies.length).toBeGreaterThan(0);
    expect(summary.econRows.length).toBeGreaterThan(0);
  });

  it('surfaces low-sample warnings when filtered below 8 rounds', () => {
    const filtered = filterRounds(demo, {
      team: 'Apex Kinetic (Demo)',
      mapId: 'harborline',
      side: 'DEF',
      econ: 'FULL',
      weapon: 'OPERATOR',
      utilityKind: 'ALL',
      zoneId: null,
    });
    expect(filtered.length).toBeLessThan(8);
    const summary = analyzeRounds(filtered, 'harborline');
    expect(summary.confidence.level).toBe('LOW');
    expect(summary.lowSampleWarningCount).toBeGreaterThan(0);
  });
});

describe('parseTelemetryText', () => {
  it('parses GRID Series Events JSONL and skips malformed lines safely', () => {
    const jsonl = [
      'not-valid-json',
      JSON.stringify({
        seriesId: 'S1',
        type: 'player-used-ability',
        state: {
          currentRound: 2,
          teams: [{ teamId: 'a', name: 'Alpha', side: 'DEF', score: { currentMoney: 19500 } }],
        },
        event: {
          player: { name: 'sent1' },
          ability: { name: 'Trapwire' },
          castLocation: { x: 100, y: 200 },
          roundTimeSec: 1.5,
        },
      }),
      JSON.stringify({
        seriesId: 'S1',
        type: 'player-killed-player',
        state: {
          currentRound: 2,
          teams: [{ teamId: 'a', name: 'Alpha', side: 'DEF', score: { currentMoney: 19500 } }],
        },
        event: {
          attacker: { name: 'op1' },
          weapon: { name: 'Operator' },
          attackerLocation: { x: 300, y: 600 },
        },
      }),
      JSON.stringify({
        seriesId: 'S1',
        type: 'round-ended',
        state: {
          currentRound: 2,
          teams: [{ teamId: 'a', name: 'Alpha', side: 'DEF', score: { currentMoney: 19500 } }],
        },
        event: { winnerTeamName: 'Alpha' },
      }),
    ].join('\n');

    const report = parseTelemetryText(jsonl, 'harborline');
    expect(report.formatDetected).toBe('GRID_JSONL');
    expect(report.warnings.some((w) => w.includes('invalid JSON'))).toBe(true);
    expect(report.rounds).toHaveLength(1);
    const r = report.rounds[0];
    expect(r.source).toBe('GRID_IMPORT');
    expect(r.won).toBe(true);
    expect(r.specialWeapon).toBe('OPERATOR');
    expect(r.specialHolder).toBe('op1');
    expect(r.utility[0].kind).toBe('TRIP');
    expect(r.utility[0].x).toBeGreaterThanOrEqual(0);
    expect(r.utility[0].x).toBeLessThanOrEqual(100);
  });

  it('parses BreakPoint JSON arrays directly', () => {
    const sample = generateDemoRounds().slice(0, 3);
    const report = parseTelemetryText(JSON.stringify(sample), 'harborline');
    expect(report.formatDetected).toBe('BREAKPOINT_JSON');
    expect(report.rounds).toHaveLength(3);
    expect(report.rounds.every((r) => r.source === 'GRID_IMPORT')).toBe(true);
  });
});
