import type { EconTier, RoundRecord, Side, SpecialWeapon, UtilityCast, UtilityKind } from '../types';

export interface ImportReport {
  rounds: RoundRecord[];
  linesParsed: number;
  eventsSeen: number;
  warnings: string[];
  formatDetected: 'GRID_JSONL' | 'BREAKPOINT_JSON';
}

function classifyAbility(name: string): UtilityKind {
  const n = name.toLowerCase();
  if (n.includes('trap') || n.includes('trip') || n.includes('trademark') || n.includes('razor')) return 'TRIP';
  if (n.includes('alarm') || n.includes('shear') || n.includes('nanoswarm')) return 'ALARM';
  if (n.includes('wall') || n.includes('barrier') || n.includes('rose')) return 'WALL';
  if (n.includes('turret')) return 'TURRET';
  if (n.includes('smoke') || n.includes('cover') || n.includes('orb') || n.includes('nebula')) return 'SMOKE';
  if (n.includes('recon') || n.includes('dart') || n.includes('haunt') || n.includes('drone') || n.includes('eye')) return 'RECON';
  return 'FLASH';
}

function inferEconTier(credits: number, roundNum: number): EconTier {
  if (roundNum === 1 || roundNum === 13) return 'PISTOL';
  if (credits >= 18000) return 'FULL';
  if (credits >= 11000) return 'FORCE';
  return 'ECO';
}

function mapCoordToZone(x: number, y: number): string {
  if (x < 34) return y < 40 ? 'A_SITE' : 'A_MAIN';
  if (x > 66) return y < 40 ? 'B_SITE' : 'B_MAIN';
  return 'MID_LINK';
}

/**
 * Parses either:
 * 1) A BreakPoint JSON array of RoundRecord objects, OR
 * 2) GRID Series Events JSONL (`player-used-ability`, `player-killed-player`, `round-ended`)
 * Strictly in browser memory — raw GRID files never leave the user's machine.
 */
export function parseTelemetryText(rawText: string, defaultMapId = 'harborline'): ImportReport {
  const trimmed = rawText.trim();
  const warnings: string[] = [];

  if (!trimmed) {
    return { rounds: [], linesParsed: 0, eventsSeen: 0, warnings: ['File is empty.'], formatDetected: 'GRID_JSONL' };
  }

  // Case 1: direct JSON array (BreakPoint schema).
  if (trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed) as RoundRecord[];
    if (!Array.isArray(parsed)) {
      throw new Error('Expected a JSON array of rounds.');
    }
    return {
      rounds: parsed.map((r) => ({ ...r, source: 'GRID_IMPORT' })),
      linesParsed: parsed.length,
      eventsSeen: parsed.length,
      warnings,
      formatDetected: 'BREAKPOINT_JSON',
    };
  }

  // Case 2: GRID Series Events JSONL (one JSON event per line).
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rawPoints: Array<{ x: number; y: number }> = [];
  interface Bucket {
    seriesId: string;
    team: string;
    opponent: string;
    roundNumber: number;
    side: Side;
    credits: number;
    won: boolean;
    firstDeath: boolean;
    specialWeapon: SpecialWeapon;
    specialHolder: string | null;
    rawSpecialPos: { x: number; y: number } | null;
    rawUtility: Array<{ player: string; kind: UtilityKind; x: number; y: number; timeSec: number }>;
  }
  const buckets = new Map<string, Bucket>();
  let eventsSeen = 0;

  for (let i = 0; i < lines.length; i++) {
    let ev: Record<string, any>;
    try {
      ev = JSON.parse(lines[i]);
    } catch {
      warnings.push(`Line ${i + 1}: skipped invalid JSON.`);
      continue;
    }
    eventsSeen += 1;
    const type = String(ev.type ?? '').toLowerCase();
    const state = ev.state ?? {};
    const teams = Array.isArray(state.teams) ? state.teams : [];
    const primaryTeam = teams[0]?.name ?? ev.event?.player?.teamName ?? ev.event?.attacker?.teamName ?? 'Imported Team';
    const oppTeam = teams[1]?.name ?? 'Opponent';
    const side: Side = String(teams[0]?.side ?? 'DEF').toUpperCase().startsWith('A') ? 'ATK' : 'DEF';
    const roundNumber = Number(state.currentRound ?? ev.roundNumber ?? 1);
    const seriesId = String(ev.seriesId ?? 'GRID-IMPORT');
    const key = `${seriesId}:${primaryTeam}:${roundNumber}`;
    const credits = Number(teams[0]?.score?.currentMoney ?? ev.teamCredits ?? 19000);

    const bucket = buckets.get(key) ?? {
      seriesId,
      team: String(primaryTeam),
      opponent: String(oppTeam),
      roundNumber,
      side,
      credits,
      won: Boolean(ev.won ?? false),
      firstDeath: false,
      specialWeapon: 'NONE',
      specialHolder: null,
      rawSpecialPos: null,
      rawUtility: [],
    };

    if (type.includes('ability')) {
      const loc = ev.event?.castLocation ?? ev.event?.targetLocation ?? ev.event?.player?.position;
      const x = Number(loc?.x ?? 50);
      const y = Number(loc?.y ?? 50);
      rawPoints.push({ x, y });
      bucket.rawUtility.push({
        player: String(ev.event?.player?.name ?? ev.event?.player?.characterName ?? 'player'),
        kind: classifyAbility(String(ev.event?.ability?.name ?? ev.event?.ability?.id ?? 'flash')),
        x,
        y,
        timeSec: Number(ev.event?.roundTimeSec ?? 4.0),
      });
    } else if (type.includes('kill')) {
      const weaponName = String(ev.event?.weapon?.name ?? ev.event?.weapon?.id ?? '').toLowerCase();
      const loc = ev.event?.attackerLocation ?? ev.event?.victimLocation;
      const x = Number(loc?.x ?? 50);
      const y = Number(loc?.y ?? 50);
      rawPoints.push({ x, y });
      if (weaponName.includes('operator')) {
        bucket.specialWeapon = 'OPERATOR';
        bucket.specialHolder = String(ev.event?.attacker?.name ?? ev.event?.attacker?.characterName ?? 'awper');
        bucket.rawSpecialPos = { x, y };
      } else if (weaponName.includes('odin')) {
        bucket.specialWeapon = 'ODIN';
        bucket.specialHolder = String(ev.event?.attacker?.name ?? ev.event?.attacker?.characterName ?? 'heavy');
        bucket.rawSpecialPos = { x, y };
      }
      if (ev.event?.victim?.teamId && ev.event.victim.teamId === teams[0]?.teamId && !bucket.firstDeath) {
        bucket.firstDeath = true;
      }
    } else if (type.includes('round-end') || type.includes('round_end')) {
      const winTeam = ev.event?.winnerTeamName ?? ev.event?.winner;
      if (winTeam) bucket.won = String(winTeam) === bucket.team;
      else if (typeof ev.event?.won === 'boolean') bucket.won = ev.event.won;
    }

    buckets.set(key, bucket);
  }

  // Normalize arbitrary game-world coordinates into 0..100 schematic space.
  const xs = rawPoints.map((p) => p.x);
  const ys = rawPoints.map((p) => p.y);
  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 100;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 100;
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const norm = (x: number, y: number) => ({
    x: xs.length > 1 ? Math.round(((x - minX) / spanX) * 80 + 10) : 50,
    y: ys.length > 1 ? Math.round(((y - minY) / spanY) * 80 + 10) : 50,
  });

  const rounds: RoundRecord[] = Array.from(buckets.values()).map((b) => {
    const utility: UtilityCast[] = b.rawUtility.map((u) => {
      const p = norm(u.x, u.y);
      return {
        player: u.player,
        role: 'Sentinel',
        kind: u.kind,
        zoneId: mapCoordToZone(p.x, p.y),
        x: p.x,
        y: p.y,
        timeSec: u.timeSec,
      };
    });
    const specPos = b.rawSpecialPos ? norm(b.rawSpecialPos.x, b.rawSpecialPos.y) : null;
    const specZone = specPos ? mapCoordToZone(specPos.x, specPos.y) : null;
    const firstContactZoneId = specZone ?? utility[0]?.zoneId ?? 'MID_LINK';

    return {
      id: `grid-${b.seriesId}-r${b.roundNumber}`,
      source: 'GRID_IMPORT',
      seriesId: b.seriesId,
      team: b.team,
      opponent: b.opponent,
      mapId: defaultMapId,
      roundNumber: b.roundNumber,
      side: b.side,
      econTier: inferEconTier(b.credits, b.roundNumber),
      teamCredits: b.credits,
      specialWeapon: b.specialWeapon,
      specialHolder: b.specialHolder,
      specialZoneId: specZone,
      specialPos: specPos,
      firstContactSec: utility[0]?.timeSec ?? 9.0,
      firstContactZoneId,
      firstDeath: b.firstDeath,
      won: b.won,
      postPlant: false,
      utility,
    };
  });

  if (!rounds.length) {
    warnings.push('No recognized GRID events (player-used-ability, player-killed-player, round-ended) found.');
  }
  return {
    rounds,
    linesParsed: lines.length,
    eventsSeen,
    warnings,
    formatDetected: 'GRID_JSONL',
  };
}
