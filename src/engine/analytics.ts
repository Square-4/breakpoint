import { zoneCenter, zoneLabel } from '../data/maps';
import type {
  AnalysisSummary,
  ConfidenceBadge,
  EconBreakdownRow,
  EconTier,
  FilterState,
  RoundRecord,
  TendencyInsight,
  UtilityKind,
  WeaponProfileRow,
  ZoneCluster,
} from '../types';

export const PLACEABLE_UTILITY = new Set<UtilityKind>(['TRIP', 'ALARM', 'WALL', 'TURRET']);

export function confidenceFor(n: number): ConfidenceBadge {
  if (n >= 15) {
    return { level: 'HIGH', n, label: `n=${n}`, weight: 1.0 };
  }
  if (n >= 8) {
    return { level: 'MODERATE', n, label: `n=${n} · okay`, weight: 0.7 };
  }
  return { level: 'LOW', n, label: `n=${n} · thin`, weight: 0.35 };
}

function pct(num: number, den: number): number {
  if (den <= 0) return 0;
  return Math.round((num / den) * 1000) / 10;
}

function avg(values: number[]): number {
  if (!values.length) return 0;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function filterRounds(rounds: RoundRecord[], filter: FilterState): RoundRecord[] {
  return rounds.filter((r) => {
    if (filter.team && r.team !== filter.team) return false;
    if (filter.mapId !== 'ALL' && r.mapId !== filter.mapId) return false;
    if (filter.side !== 'ALL' && r.side !== filter.side) return false;
    if (filter.econ !== 'ALL' && r.econTier !== filter.econ) return false;
    if (filter.weapon === 'OPERATOR' && r.specialWeapon !== 'OPERATOR') return false;
    if (filter.weapon === 'ODIN' && r.specialWeapon !== 'ODIN') return false;
    if (filter.weapon === 'NO_SNIPER' && r.specialWeapon !== 'NONE') return false;
    if (filter.utilityKind !== 'ALL' && !r.utility.some((u) => u.kind === filter.utilityKind)) {
      return false;
    }
    if (
      filter.zoneId &&
      r.specialZoneId !== filter.zoneId &&
      r.firstContactZoneId !== filter.zoneId &&
      !r.utility.some((u) => u.zoneId === filter.zoneId)
    ) {
      return false;
    }
    return true;
  });
}

function buildWeaponProfile(
  rounds: RoundRecord[],
  weapon: 'OPERATOR' | 'ODIN',
  mapId: string,
): WeaponProfileRow | null {
  const matched = rounds.filter((r) => r.specialWeapon === weapon);
  if (!matched.length) return null;

  const holderCounts = new Map<string, number>();
  const zoneMap = new Map<string, { wins: number; count: number; times: number[]; mapId: string }>();

  for (const r of matched) {
    const h = r.specialHolder ?? 'unknown';
    holderCounts.set(h, (holderCounts.get(h) ?? 0) + 1);
    const z = r.specialZoneId ?? 'MID_LINK';
    const entry = zoneMap.get(z) ?? { wins: 0, count: 0, times: [], mapId: r.mapId };
    entry.count += 1;
    if (r.won) entry.wins += 1;
    entry.times.push(r.firstContactSec);
    zoneMap.set(z, entry);
  }

  const topHolders = Array.from(holderCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([player, count]) => ({
      player,
      rounds: count,
      sharePct: pct(count, matched.length),
    }));

  const topZones = Array.from(zoneMap.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .map(([zoneId, info]) => ({
      zoneId,
      label: zoneLabel(mapId === 'ALL' ? info.mapId : mapId, zoneId),
      rounds: info.count,
      winRatePct: pct(info.wins, info.count),
      avgTimeSec: avg(info.times),
    }));

  return {
    weapon,
    roundsBought: matched.length,
    buyRatePct: pct(matched.length, rounds.length),
    winRatePct: pct(matched.filter((r) => r.won).length, matched.length),
    avgEconWhenBought: Math.round(avg(matched.map((r) => r.teamCredits))),
    firstKillRatePct: pct(matched.filter((r) => !r.firstDeath).length, matched.length),
    topHolders,
    topZones,
    confidence: confidenceFor(matched.length),
  };
}

function buildZoneClusters(rounds: RoundRecord[], mapId: string): ZoneCluster[] {
  const refMapId = mapId === 'ALL' ? 'harborline' : mapId;
  const buckets = new Map<
    string,
    {
      utilityCount: number;
      placeableCount: number;
      times: number[];
      kinds: Map<UtilityKind, number>;
      roundIds: Set<string>;
      wins: Set<string>;
    }
  >();

  for (const r of rounds) {
    for (const u of r.utility) {
      const b = buckets.get(u.zoneId) ?? {
        utilityCount: 0,
        placeableCount: 0,
        times: [],
        kinds: new Map<UtilityKind, number>(),
        roundIds: new Set<string>(),
        wins: new Set<string>(),
      };
      b.utilityCount += 1;
      if (PLACEABLE_UTILITY.has(u.kind)) b.placeableCount += 1;
      b.times.push(u.timeSec);
      b.kinds.set(u.kind, (b.kinds.get(u.kind) ?? 0) + 1);
      b.roundIds.add(r.id);
      if (r.won) b.wins.add(r.id);
      buckets.set(u.zoneId, b);
    }
  }

  return Array.from(buckets.entries())
    .map(([zoneId, b]) => {
      const topItems = Array.from(b.kinds.entries())
        .sort((a, c) => c[1] - a[1])
        .map(([kind, count]) => ({ kind, count }));
      const center = zoneCenter(refMapId, zoneId);
      const roundHits = b.roundIds.size;
      return {
        zoneId,
        label: zoneLabel(refMapId, zoneId),
        x: center.x,
        y: center.y,
        utilityCount: b.utilityCount,
        roundHits,
        placeableCount: b.placeableCount,
        dominantKind: topItems[0]?.kind ?? null,
        avgCastTimeSec: avg(b.times),
        winRatePct: pct(b.wins.size, roundHits),
        confidence: confidenceFor(roundHits),
        topItems,
      };
    })
    .sort((a, b) => b.utilityCount - a.utilityCount);
}

function buildEconRows(rounds: RoundRecord[]): EconBreakdownRow[] {
  const tiers: EconTier[] = ['PISTOL', 'ECO', 'FORCE', 'FULL'];
  return tiers
    .map((tier) => {
      const subset = rounds.filter((r) => r.econTier === tier);
      if (!subset.length) return null;
      return {
        tier,
        rounds: subset.length,
        winRatePct: pct(subset.filter((r) => r.won).length, subset.length),
        avgCredits: Math.round(avg(subset.map((r) => r.teamCredits))),
        operatorRounds: subset.filter((r) => r.specialWeapon === 'OPERATOR').length,
        odinRounds: subset.filter((r) => r.specialWeapon === 'ODIN').length,
        avgFirstContactSec: avg(subset.map((r) => r.firstContactSec)),
        confidence: confidenceFor(subset.length),
      };
    })
    .filter((row): row is EconBreakdownRow => row !== null);
}

function generateTendencies(
  rounds: RoundRecord[],
  baselineWinPct: number,
  weaponProfiles: WeaponProfileRow[],
  zoneClusters: ZoneCluster[],
  econRows: EconBreakdownRow[],
): TendencyInsight[] {
  const insights: TendencyInsight[] = [];
  const total = rounds.length;
  if (!total) return insights;

  for (const wp of weaponProfiles) {
    const topZone = wp.topZones[0];
    const topHolder = wp.topHolders[0];
    if (!topZone || !topHolder) continue;
    const delta = Math.round((wp.winRatePct - baselineWinPct) * 10) / 10;
    const isOp = wp.weapon === 'OPERATOR';
    insights.push({
      id: `weapon-${wp.weapon.toLowerCase()}`,
      title: isOp
        ? `${topHolder.player} holds ${topZone.label} with Op (${plural(wp.roundsBought, 'rd')})`
        : `${topHolder.player} ran Odin at ${topZone.label} (${plural(wp.roundsBought, 'rd')})`,
      category: wp.weapon,
      winRatePct: wp.winRatePct,
      baselineWinPct,
      winDeltaPct: delta,
      roundsMatched: wp.roundsBought,
      roundsTotal: total,
      zoneId: topZone.zoneId,
      zoneLabel: topZone.label,
      avgTimeSec: topZone.avgTimeSec,
      confidence: wp.confidence,
      counterCall: isOp
        ? `Smoke or flash deep into ${topZone.label} before ${Math.max(2, Math.round(topZone.avgTimeSec - 1))}s, or just hit the other site.`
        : `Don't dry-walk ${topZone.label}. Jump-peek to draw spam, then swing on reload.`,
      caveat:
        wp.confidence.level === 'LOW'
          ? 'Too few rounds to read much into this yet. Check VODs first.'
          : wp.topHolders.length > 1
            ? `${wp.topHolders[1].player} picks it up ${wp.topHolders[1].sharePct}% of the time too.`
            : 'Mostly one player. If their team econ drops below 19k it disappears.',
      score: Math.round((Math.abs(delta) + wp.buyRatePct * 0.4) * wp.confidence.weight * 10) / 10,
    });
  }

  const topPlaceable = zoneClusters
    .filter((z) => z.placeableCount >= 3)
    .sort((a, b) => b.placeableCount - a.placeableCount)[0];
  if (topPlaceable) {
    const delta = Math.round((topPlaceable.winRatePct - baselineWinPct) * 10) / 10;
    const utilName = (topPlaceable.dominantKind ?? 'trap').toLowerCase();
    insights.push({
      id: `trap-${topPlaceable.zoneId}`,
      title: `Heavy ${utilName} use on ${topPlaceable.label} (${plural(topPlaceable.placeableCount, 'cast')})`,
      category: 'UTILITY',
      winRatePct: topPlaceable.winRatePct,
      baselineWinPct,
      winDeltaPct: delta,
      roundsMatched: topPlaceable.roundHits,
      roundsTotal: total,
      zoneId: topPlaceable.zoneId,
      zoneLabel: topPlaceable.label,
      avgTimeSec: topPlaceable.avgCastTimeSec,
      confidence: topPlaceable.confidence,
      counterCall: `Clear ${topPlaceable.label} with recon or util before walking in. Goes down around ${topPlaceable.avgCastTimeSec}s.`,
      caveat:
        topPlaceable.confidence.level === 'LOW'
          ? 'Only a handful of rounds here so far.'
          : 'Watch if they switch anchor setups after losing twice in a row.',
      score: Math.round((topPlaceable.placeableCount * 1.1 + Math.abs(delta)) * topPlaceable.confidence.weight * 10) / 10,
    });
  }

  const forceRow = econRows.find((e) => e.tier === 'FORCE');
  if (forceRow && forceRow.rounds >= 2) {
    const delta = Math.round((forceRow.winRatePct - baselineWinPct) * 10) / 10;
    const isDangerous = forceRow.winRatePct >= 45;
    insights.push({
      id: 'econ-force',
      title: isDangerous
        ? `Watch their force buys (${forceRow.winRatePct}% in ${plural(forceRow.rounds, 'rd')})`
        : `Their force buys haven't worked (${forceRow.winRatePct}% in ${plural(forceRow.rounds, 'rd')})`,
      category: 'ECON',
      winRatePct: forceRow.winRatePct,
      baselineWinPct,
      winDeltaPct: delta,
      roundsMatched: forceRow.rounds,
      roundsTotal: total,
      zoneId: null,
      zoneLabel: 'All lanes',
      avgTimeSec: forceRow.avgFirstContactSec,
      confidence: forceRow.confidence,
      counterCall: isDangerous
        ? `Respect the anti-eco and hold long lines after pistol. Contact comes around ${forceRow.avgFirstContactSec}s.`
        : 'Stay grouped for trades and keep fights at mid range after winning pistol.',
      caveat:
        forceRow.confidence.level === 'LOW'
          ? 'Thin sample. Check their live creds before assuming.'
          : 'Check HUD creds in round 2 just to be sure they actually forced.',
      score: Math.round((Math.abs(delta) + 12) * forceRow.confidence.weight * 10) / 10,
    });
  }

  const avgTempo = avg(rounds.map((r) => r.firstContactSec));
  const fastRounds = rounds.filter((r) => r.firstContactSec <= 8.0);
  if (fastRounds.length >= 2) {
    const fastWinPct = pct(fastRounds.filter((r) => r.won).length, fastRounds.length);
    const delta = Math.round((fastWinPct - baselineWinPct) * 10) / 10;
    insights.push({
      id: 'tempo-fast',
      title:
        avgTempo <= 9.5
          ? `Fast openers (${avgTempo}s avg, ${fastRounds.length} under 8s)`
          : `Occasional early peeks (${plural(fastRounds.length, 'rd')} under 8s)`,
      category: 'TEMPO',
      winRatePct: fastWinPct,
      baselineWinPct,
      winDeltaPct: delta,
      roundsMatched: fastRounds.length,
      roundsTotal: total,
      zoneId: null,
      zoneLabel: 'First 8s',
      avgTimeSec: avg(fastRounds.map((r) => r.firstContactSec)),
      confidence: confidenceFor(fastRounds.length),
      counterCall:
        fastWinPct >= baselineWinPct
          ? 'Wait out the first 8 seconds on passive angles instead of gifting an early pick.'
          : 'Flash-peek back early; they tend to lose rounds where the opening fight gets shut down.',
      caveat:
        fastRounds.length < 8
          ? 'Small subset of fast rounds, take it lightly.'
          : 'Timed from barrier drop to first contact.',
      score: Math.round((Math.abs(delta) + 8) * confidenceFor(fastRounds.length).weight * 10) / 10,
    });
  }

  return insights.sort((a, b) => b.score - a.score);
}

export function analyzeRounds(rounds: RoundRecord[], mapId: string): AnalysisSummary {
  const total = rounds.length;
  const wins = rounds.filter((r) => r.won).length;
  const winRatePct = pct(wins, total);

  const utilMap = new Map<UtilityKind, number>();
  let totalUtil = 0;
  let placeableUtil = 0;
  for (const r of rounds) {
    for (const u of r.utility) {
      totalUtil += 1;
      if (PLACEABLE_UTILITY.has(u.kind)) placeableUtil += 1;
      utilMap.set(u.kind, (utilMap.get(u.kind) ?? 0) + 1);
    }
  }

  const weaponProfiles = [
    buildWeaponProfile(rounds, 'OPERATOR', mapId),
    buildWeaponProfile(rounds, 'ODIN', mapId),
  ].filter((x): x is WeaponProfileRow => x !== null);

  const zoneClusters = buildZoneClusters(rounds, mapId);
  const econRows = buildEconRows(rounds);
  const tendencies = generateTendencies(rounds, winRatePct, weaponProfiles, zoneClusters, econRows);

  const utilityCounts = Array.from(utilMap.entries())
    .map(([kind, count]) => ({ kind, count, placeable: PLACEABLE_UTILITY.has(kind) }))
    .sort((a, b) => b.count - a.count);

  return {
    totalRounds: total,
    wins,
    winRatePct,
    avgFirstContactSec: avg(rounds.map((r) => r.firstContactSec)),
    firstDeathRatePct: pct(rounds.filter((r) => r.firstDeath).length, total),
    operatorRounds: rounds.filter((r) => r.specialWeapon === 'OPERATOR').length,
    odinRounds: rounds.filter((r) => r.specialWeapon === 'ODIN').length,
    placeableSharePct: pct(placeableUtil, totalUtil),
    confidence: confidenceFor(total),
    tendencies,
    weaponProfiles,
    zoneClusters,
    econRows,
    utilityCounts,
    lowSampleWarningCount: tendencies.filter((t) => t.confidence.level === 'LOW').length,
  };
}
