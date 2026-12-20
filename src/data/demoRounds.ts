import { MAP_BY_ID, MAPS, zoneCenter } from './maps';
import type { EconTier, RoundRecord, Side, SpecialWeapon, UtilityCast, UtilityKind } from '../types';

// Deterministic Mulberry32 PRNG so synthetic demo rounds are reproducible across reloads & tests.
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TeamArchetype {
  name: string;
  roster: Array<{ player: string; role: UtilityCast['role'] }>;
  opPrimary: string;
  opSecondary: string;
  odinUser: string;
  favoriteDefOpZone: string;
  favoriteTrapZone: string;
  favoriteOdinZone: string;
  defOpRate: number;
  defOdinRate: number;
  forceAfterLossRate: number;
  aggressionSec: number;
  trapKind: UtilityKind;
}

const ARCHETYPES: TeamArchetype[] = [
  {
    name: 'Apex Kinetic (Demo)',
    roster: [
      { player: 'kestrel', role: 'Duelist' },
      { player: 'marrow', role: 'Initiator' },
      { player: 'vesper', role: 'Controller' },
      { player: 'sable', role: 'Sentinel' },
      { player: 'talon', role: 'Duelist' },
    ],
    opPrimary: 'kestrel',
    opSecondary: 'talon',
    odinUser: 'sable',
    favoriteDefOpZone: 'A_MAIN',
    favoriteTrapZone: 'B_SITE',
    favoriteOdinZone: 'B_MAIN',
    defOpRate: 0.58,
    defOdinRate: 0.14,
    forceAfterLossRate: 0.42,
    aggressionSec: 8.4,
    trapKind: 'TRIP',
  },
  {
    name: 'Ironclad GC (Demo)',
    roster: [
      { player: 'nyx', role: 'Sentinel' },
      { player: 'cinder', role: 'Controller' },
      { player: 'rhea', role: 'Initiator' },
      { player: 'echo', role: 'Duelist' },
      { player: 'sol', role: 'Sentinel' },
    ],
    opPrimary: 'echo',
    opSecondary: 'nyx',
    odinUser: 'nyx',
    favoriteDefOpZone: 'MID_LINK',
    favoriteTrapZone: 'A_SITE',
    favoriteOdinZone: 'B_SITE',
    defOpRate: 0.28,
    defOdinRate: 0.44,
    forceAfterLossRate: 0.22,
    aggressionSec: 15.2,
    trapKind: 'ALARM',
  },
  {
    name: 'Helios Five (Demo)',
    roster: [
      { player: 'juno', role: 'Duelist' },
      { player: 'drift', role: 'Controller' },
      { player: 'axiom', role: 'Initiator' },
      { player: 'wren', role: 'Sentinel' },
      { player: 'vex', role: 'Initiator' },
    ],
    opPrimary: 'juno',
    opSecondary: 'drift',
    odinUser: 'wren',
    favoriteDefOpZone: 'A_HEAVEN',
    favoriteTrapZone: 'MID_LINK',
    favoriteOdinZone: 'A_SITE',
    defOpRate: 0.46,
    defOdinRate: 0.24,
    forceAfterLossRate: 0.68,
    aggressionSec: 6.8,
    trapKind: 'TURRET',
  },
];

function jitterCoord(mapId: string, zoneId: string, rng: () => number): { x: number; y: number } {
  const m = MAP_BY_ID[mapId];
  const z = m.zones.find((item) => item.id === zoneId);
  if (!z) return zoneCenter(mapId, zoneId);
  const x = Math.round((z.x + 2 + rng() * Math.max(2, z.w - 4)) * 10) / 10;
  const y = Math.round((z.y + 2 + rng() * Math.max(2, z.h - 4)) * 10) / 10;
  return { x, y };
}

export function generateDemoRounds(): RoundRecord[] {
  const rng = makeRng(20261220);
  const records: RoundRecord[] = [];

  for (const team of ARCHETYPES) {
    for (const map of MAPS) {
      // 24 rounds per team per map (12 DEF + 12 ATK) = 216 realistic synthetic rounds total.
      const totalRoundsOnMap = 24;
      let prevWon = true;

      for (let r = 1; r <= totalRoundsOnMap; r++) {
        const side: Side = r <= 12 ? 'DEF' : 'ATK';
        const isPistol = r === 1 || r === 13;
        let econTier: EconTier;
        let teamCredits: number;

        if (isPistol) {
          econTier = 'PISTOL';
          teamCredits = 4000;
        } else if (!prevWon && rng() < team.forceAfterLossRate) {
          econTier = 'FORCE';
          teamCredits = 11500 + Math.round(rng() * 5000);
        } else if (!prevWon && rng() < 0.72) {
          econTier = 'ECO';
          teamCredits = 6500 + Math.round(rng() * 4500);
        } else {
          econTier = 'FULL';
          teamCredits = 19500 + Math.round(rng() * 8500);
        }

        let specialWeapon: SpecialWeapon = 'NONE';
        let specialHolder: string | null = null;
        let specialZoneId: string | null = null;
        let specialPos: { x: number; y: number } | null = null;

        if (econTier === 'FULL' && side === 'DEF') {
          const roll = rng();
          if (roll < team.defOpRate) {
            specialWeapon = 'OPERATOR';
            specialHolder = rng() < 0.76 ? team.opPrimary : team.opSecondary;
            specialZoneId = rng() < 0.72 ? team.favoriteDefOpZone : 'MID_LINK';
            specialPos = jitterCoord(map.id, specialZoneId, rng);
          } else if (roll < team.defOpRate + team.defOdinRate) {
            specialWeapon = 'ODIN';
            specialHolder = team.odinUser;
            specialZoneId = rng() < 0.7 ? team.favoriteOdinZone : 'B_MAIN';
            specialPos = jitterCoord(map.id, specialZoneId, rng);
          }
        } else if (econTier === 'FULL' && side === 'ATK' && rng() < 0.24) {
          specialWeapon = 'OPERATOR';
          specialHolder = team.opPrimary;
          specialZoneId = rng() < 0.65 ? 'MID_LINK' : 'A_MAIN';
          specialPos = jitterCoord(map.id, specialZoneId, rng);
        }

        // Utility casts biased around each team's real coaching habit.
        const sentinel = team.roster.find((p) => p.role === 'Sentinel') ?? team.roster[0];
        const controller = team.roster.find((p) => p.role === 'Controller') ?? team.roster[1];
        const initiator = team.roster.find((p) => p.role === 'Initiator') ?? team.roster[2];
        const utility: UtilityCast[] = [];

        const trapZone = side === 'DEF' ? (rng() < 0.78 ? team.favoriteTrapZone : 'A_MAIN') : 'ATK_SPAWN';
        if (side === 'DEF' || rng() < 0.55) {
          const pos = jitterCoord(map.id, trapZone, rng);
          utility.push({
            player: sentinel.player,
            role: 'Sentinel',
            kind: team.trapKind,
            zoneId: trapZone,
            x: pos.x,
            y: pos.y,
            timeSec: side === 'DEF' ? 0.5 + Math.round(rng() * 15) / 10 : 9 + Math.round(rng() * 80) / 10,
          });
        }

        if (side === 'DEF' && rng() < 0.62) {
          const wallZone = rng() < 0.65 ? team.favoriteTrapZone : 'B_MAIN';
          const pos = jitterCoord(map.id, wallZone, rng);
          utility.push({
            player: sentinel.player,
            role: 'Sentinel',
            kind: 'WALL',
            zoneId: wallZone,
            x: pos.x,
            y: pos.y,
            timeSec: 1.2 + Math.round(rng() * 25) / 10,
          });
        }

        const smokeZone = specialWeapon === 'OPERATOR' && specialZoneId ? specialZoneId : rng() < 0.5 ? 'MID_LINK' : 'A_MAIN';
        const smokePos = jitterCoord(map.id, smokeZone, rng);
        utility.push({
          player: controller.player,
          role: 'Controller',
          kind: 'SMOKE',
          zoneId: smokeZone,
          x: smokePos.x,
          y: smokePos.y,
          timeSec: Math.round((3.5 + rng() * 11) * 10) / 10,
        });

        const reconZone = side === 'DEF' ? (rng() < 0.66 ? 'A_MAIN' : 'B_MAIN') : rng() < 0.5 ? 'A_SITE' : 'B_SITE';
        const reconPos = jitterCoord(map.id, reconZone, rng);
        utility.push({
          player: initiator.player,
          role: 'Initiator',
          kind: rng() < 0.55 ? 'RECON' : 'FLASH',
          zoneId: reconZone,
          x: reconPos.x,
          y: reconPos.y,
          timeSec: Math.round((2.2 + rng() * 9) * 10) / 10,
        });

        // Outcome probability reflects distinct punish windows for coaches to discover.
        let winProb = side === 'DEF' ? 0.53 : 0.47;
        if (econTier === 'ECO') winProb = 0.21;
        if (econTier === 'FORCE') winProb = team.name.startsWith('Helios') ? 0.54 : 0.31;
        if (specialWeapon === 'OPERATOR' && specialZoneId === team.favoriteDefOpZone) winProb += 0.22;
        if (specialWeapon === 'ODIN' && side === 'DEF') winProb += 0.14;
        if (econTier === 'PISTOL') winProb = side === 'DEF' ? 0.55 : 0.45;
        winProb = Math.min(0.86, Math.max(0.12, winProb));

        const won = rng() < winProb;
        const firstDeath = won ? rng() < 0.28 : rng() < 0.68;
        const firstContactSec = Math.round(
          Math.max(2.1, team.aggressionSec + (econTier === 'FORCE' ? -2.2 : 0) + (rng() - 0.5) * 6.5) * 10,
        ) / 10;
        const firstContactZoneId =
          specialZoneId && rng() < 0.65
            ? specialZoneId
            : rng() < 0.42
              ? 'A_MAIN'
              : rng() < 0.72
                ? 'MID_LINK'
                : 'B_MAIN';

        records.push({
          id: `${team.name.slice(0, 4).toLowerCase()}-${map.id}-r${r}`,
          source: 'SYNTHETIC_DEMO',
          seriesId: `DEMO-${team.name.slice(0, 4).toUpperCase()}-${map.id.toUpperCase()}`,
          team: team.name,
          opponent: 'Cloud9 (Scrim Baseline)',
          mapId: map.id,
          roundNumber: r,
          side,
          econTier,
          teamCredits,
          specialWeapon,
          specialHolder,
          specialZoneId,
          specialPos,
          firstContactSec,
          firstContactZoneId,
          firstDeath,
          won,
          postPlant: side === 'ATK' ? rng() < 0.56 : rng() < 0.32,
          utility,
        });
        prevWon = won;
      }
    }
  }
  return records;
}
