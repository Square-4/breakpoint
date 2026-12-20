import type { MapSchematic } from '../types';

// Abstract 2-site layouts drawn from scratch (no Riot map art or names).
export const MAPS: MapSchematic[] = [
  {
    id: 'harborline',
    name: 'Dock',
    tagline: 'Long A lane, tight B choke, mid link.',
    walls: [
      { x: 28, y: 21, w: 11, h: 16 },
      { x: 61, y: 21, w: 11, h: 16 },
      { x: 28, y: 58, w: 12, h: 13 },
      { x: 60, y: 58, w: 12, h: 13 },
    ],
    zones: [
      { id: 'DEF_SPAWN', label: 'DEF spawn', x: 40, y: 5, w: 20, h: 10, lane: 'SPAWN', kind: 'SPAWN' },
      { id: 'A_SITE', label: 'A site', x: 7, y: 18, w: 18, h: 20, lane: 'A', kind: 'SITE' },
      { id: 'A_HEAVEN', label: 'A upper', x: 27, y: 9, w: 11, h: 8, lane: 'A', kind: 'LANE' },
      { id: 'A_MAIN', label: 'A main', x: 7, y: 48, w: 18, h: 20, lane: 'A', kind: 'CHOKE' },
      { id: 'MID_LINK', label: 'Mid arch', x: 42, y: 35, w: 16, h: 20, lane: 'MID', kind: 'CHOKE' },
      { id: 'B_SITE', label: 'B site', x: 75, y: 18, w: 18, h: 20, lane: 'B', kind: 'SITE' },
      { id: 'B_MAIN', label: 'B main', x: 75, y: 48, w: 18, h: 20, lane: 'B', kind: 'CHOKE' },
      { id: 'ATK_SPAWN', label: 'ATK spawn', x: 36, y: 80, w: 28, h: 12, lane: 'SPAWN', kind: 'SPAWN' },
    ],
  },
  {
    id: 'spire',
    name: 'Tower',
    tagline: 'Mid window, high A ramp, garage into B.',
    walls: [
      { x: 27, y: 24, w: 12, h: 24 },
      { x: 61, y: 24, w: 12, h: 24 },
    ],
    zones: [
      { id: 'DEF_SPAWN', label: 'DEF spawn', x: 40, y: 5, w: 20, h: 10, lane: 'SPAWN', kind: 'SPAWN' },
      { id: 'A_SITE', label: 'A site', x: 7, y: 18, w: 18, h: 20, lane: 'A', kind: 'SITE' },
      { id: 'A_HEAVEN', label: 'A ramp', x: 27, y: 10, w: 11, h: 8, lane: 'A', kind: 'LANE' },
      { id: 'A_MAIN', label: 'A long', x: 7, y: 48, w: 18, h: 22, lane: 'A', kind: 'CHOKE' },
      { id: 'MID_LINK', label: 'Mid window', x: 42, y: 32, w: 16, h: 24, lane: 'MID', kind: 'CHOKE' },
      { id: 'B_SITE', label: 'B site', x: 75, y: 18, w: 18, h: 20, lane: 'B', kind: 'SITE' },
      { id: 'B_MAIN', label: 'B garage', x: 75, y: 48, w: 18, h: 22, lane: 'B', kind: 'CHOKE' },
      { id: 'ATK_SPAWN', label: 'ATK spawn', x: 36, y: 80, w: 28, h: 12, lane: 'SPAWN', kind: 'SPAWN' },
    ],
  },
  {
    id: 'foundry',
    name: 'Mill',
    tagline: 'Wide anchors, split courtyard, tunnel on B.',
    walls: [
      { x: 25, y: 20, w: 10, h: 14 },
      { x: 30, y: 56, w: 10, h: 15 },
      { x: 60, y: 56, w: 10, h: 15 },
      { x: 65, y: 20, w: 10, h: 14 },
    ],
    zones: [
      { id: 'DEF_SPAWN', label: 'DEF spawn', x: 40, y: 5, w: 20, h: 10, lane: 'SPAWN', kind: 'SPAWN' },
      { id: 'A_SITE', label: 'A site', x: 6, y: 18, w: 17, h: 22, lane: 'A', kind: 'SITE' },
      { id: 'A_HEAVEN', label: 'A cat', x: 27, y: 38, w: 13, h: 10, lane: 'A', kind: 'LANE' },
      { id: 'A_MAIN', label: 'A main', x: 7, y: 50, w: 18, h: 20, lane: 'A', kind: 'CHOKE' },
      { id: 'MID_LINK', label: 'Courtyard', x: 42, y: 28, w: 16, h: 24, lane: 'MID', kind: 'CHOKE' },
      { id: 'B_SITE', label: 'B site', x: 77, y: 18, w: 17, h: 22, lane: 'B', kind: 'SITE' },
      { id: 'B_MAIN', label: 'B tunnel', x: 75, y: 50, w: 18, h: 20, lane: 'B', kind: 'CHOKE' },
      { id: 'ATK_SPAWN', label: 'ATK spawn', x: 36, y: 80, w: 28, h: 12, lane: 'SPAWN', kind: 'SPAWN' },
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
