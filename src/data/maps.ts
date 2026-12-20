import type { MapSchematic } from '../types';

// Original abstract geometric tactical schematics (zero Riot Games map imagery or trademarks).
export const MAPS: MapSchematic[] = [
  {
    id: 'harborline',
    name: 'Schematic I · Harborline',
    tagline: '2-site harbor geometry (long A flank, contested mid link, tight B choke)',
    walls: [
      { x: 28, y: 21, w: 11, h: 16 },
      { x: 61, y: 21, w: 11, h: 16 },
      { x: 28, y: 58, w: 12, h: 13 },
      { x: 60, y: 58, w: 12, h: 13 },
    ],
    zones: [
      { id: 'DEF_SPAWN', label: 'DEF Spawn', x: 40, y: 5, w: 20, h: 10, lane: 'SPAWN', kind: 'SPAWN' },
      { id: 'A_SITE', label: 'A Site', x: 7, y: 18, w: 18, h: 20, lane: 'A', kind: 'SITE' },
      { id: 'A_HEAVEN', label: 'A Upper', x: 27, y: 9, w: 11, h: 8, lane: 'A', kind: 'LANE' },
      { id: 'A_MAIN', label: 'A Main', x: 7, y: 48, w: 18, h: 20, lane: 'A', kind: 'CHOKE' },
      { id: 'MID_LINK', label: 'Mid Arch', x: 42, y: 35, w: 16, h: 20, lane: 'MID', kind: 'CHOKE' },
      { id: 'B_SITE', label: 'B Site', x: 75, y: 18, w: 18, h: 20, lane: 'B', kind: 'SITE' },
      { id: 'B_MAIN', label: 'B Main', x: 75, y: 48, w: 18, h: 20, lane: 'B', kind: 'CHOKE' },
      { id: 'ATK_SPAWN', label: 'ATK Spawn', x: 36, y: 80, w: 28, h: 12, lane: 'SPAWN', kind: 'SPAWN' },
    ],
  },
  {
    id: 'spire',
    name: 'Schematic II · Spire',
    tagline: 'Vertical 2-site layout (double-door mid, elevated sniper lane on A, garage B)',
    walls: [
      { x: 27, y: 24, w: 12, h: 24 },
      { x: 61, y: 24, w: 12, h: 24 },
    ],
    zones: [
      { id: 'DEF_SPAWN', label: 'DEF Spawn', x: 40, y: 5, w: 20, h: 10, lane: 'SPAWN', kind: 'SPAWN' },
      { id: 'A_SITE', label: 'A Site', x: 7, y: 18, w: 18, h: 20, lane: 'A', kind: 'SITE' },
      { id: 'A_HEAVEN', label: 'A Ramp', x: 27, y: 10, w: 11, h: 8, lane: 'A', kind: 'LANE' },
      { id: 'A_MAIN', label: 'A Long', x: 7, y: 48, w: 18, h: 22, lane: 'A', kind: 'CHOKE' },
      { id: 'MID_LINK', label: 'Mid Window', x: 42, y: 32, w: 16, h: 24, lane: 'MID', kind: 'CHOKE' },
      { id: 'B_SITE', label: 'B Site', x: 75, y: 18, w: 18, h: 20, lane: 'B', kind: 'SITE' },
      { id: 'B_MAIN', label: 'B Garage', x: 75, y: 48, w: 18, h: 22, lane: 'B', kind: 'CHOKE' },
      { id: 'ATK_SPAWN', label: 'ATK Spawn', x: 36, y: 80, w: 28, h: 12, lane: 'SPAWN', kind: 'SPAWN' },
    ],
  },
  {
    id: 'foundry',
    name: 'Schematic III · Foundry',
    tagline: 'Wide anchor layout (wall-bangable B box, split mid courtyard, deep A flank)',
    walls: [
      { x: 25, y: 20, w: 10, h: 14 },
      { x: 30, y: 56, w: 10, h: 15 },
      { x: 60, y: 56, w: 10, h: 15 },
      { x: 65, y: 20, w: 10, h: 14 },
    ],
    zones: [
      { id: 'DEF_SPAWN', label: 'DEF Spawn', x: 40, y: 5, w: 20, h: 10, lane: 'SPAWN', kind: 'SPAWN' },
      { id: 'A_SITE', label: 'A Site', x: 6, y: 18, w: 17, h: 22, lane: 'A', kind: 'SITE' },
      { id: 'A_HEAVEN', label: 'A Catwalk', x: 27, y: 38, w: 13, h: 10, lane: 'A', kind: 'LANE' },
      { id: 'A_MAIN', label: 'A Main', x: 7, y: 50, w: 18, h: 20, lane: 'A', kind: 'CHOKE' },
      { id: 'MID_LINK', label: 'Courtyard', x: 42, y: 28, w: 16, h: 24, lane: 'MID', kind: 'CHOKE' },
      { id: 'B_SITE', label: 'B Site', x: 77, y: 18, w: 17, h: 22, lane: 'B', kind: 'SITE' },
      { id: 'B_MAIN', label: 'B Tunnel', x: 75, y: 50, w: 18, h: 20, lane: 'B', kind: 'CHOKE' },
      { id: 'ATK_SPAWN', label: 'ATK Spawn', x: 36, y: 80, w: 28, h: 12, lane: 'SPAWN', kind: 'SPAWN' },
    ],
  },
];

export const MAP_BY_ID: Record<string, MapSchematic> = Object.fromEntries(MAPS.map((m) => [m.id, m]));

export function zoneCenter(mapId: string, zoneId: string): { x: number; y: number } {
  const m = MAP_BY_ID[mapId] ?? MAPS[0];
  const z = m.zones.find((item) => item.id === zoneId);
  if (!z) return { x: 50, y: 50 };
  return { x: z.x + z.w / 2, y: z.y + z.h / 2 };
}

export function zoneLabel(mapId: string, zoneId: string | null): string {
  if (!zoneId) return 'Unknown';
  const m = MAP_BY_ID[mapId] ?? MAPS[0];
  return m.zones.find((item) => item.id === zoneId)?.label ?? zoneId;
}
