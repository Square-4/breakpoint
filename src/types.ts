export type Side = 'ATK' | 'DEF';
export type EconTier = 'PISTOL' | 'ECO' | 'FORCE' | 'FULL';
export type UtilityKind = 'TRIP' | 'ALARM' | 'WALL' | 'TURRET' | 'SMOKE' | 'RECON' | 'FLASH';
export type SpecialWeapon = 'NONE' | 'OPERATOR' | 'ODIN';
export type ConfidenceLevel = 'HIGH' | 'MODERATE' | 'LOW';

export interface ZoneDef {
  id: string;
  label: string;
  x: number; // 0..100 normalized schematic coordinate
  y: number;
  w: number;
  h: number;
  lane: 'A' | 'MID' | 'B' | 'SPAWN';
  kind: 'SITE' | 'CHOKE' | 'LANE' | 'SPAWN';
}

export interface MapSchematic {
  id: string;
  name: string;
  tagline: string;
  zones: ZoneDef[];
  walls: Array<{ x: number; y: number; w: number; h: number }>;
}

export interface UtilityCast {
  player: string;
  role: 'Sentinel' | 'Controller' | 'Initiator' | 'Duelist';
  kind: UtilityKind;
  zoneId: string;
  x: number;
  y: number;
  timeSec: number; // seconds after barrier drops
}

export interface RoundRecord {
  id: string;
  source: 'SYNTHETIC_DEMO' | 'GRID_IMPORT';
  seriesId: string;
  team: string;
  opponent: string;
  mapId: string;
  roundNumber: number;
  side: Side;
  econTier: EconTier;
  teamCredits: number;
  specialWeapon: SpecialWeapon;
  specialHolder: string | null;
  specialZoneId: string | null;
  specialPos: { x: number; y: number } | null;
  firstContactSec: number;
  firstContactZoneId: string;
  firstDeath: boolean;
  won: boolean;
  postPlant: boolean;
  utility: UtilityCast[];
}

export interface FilterState {
  team: string;
  mapId: string;
  side: 'ALL' | Side;
  econ: 'ALL' | EconTier;
  weapon: 'ALL' | 'OPERATOR' | 'ODIN' | 'NO_SNIPER';
  utilityKind: 'ALL' | UtilityKind;
  zoneId: string | null;
}

export interface ConfidenceBadge {
  level: ConfidenceLevel;
  n: number;
  label: string;
  weight: number;
}

export interface TendencyInsight {
  id: string;
  title: string;
  category: 'OPERATOR' | 'ODIN' | 'UTILITY' | 'ECON' | 'TEMPO';
  winRatePct: number;
  baselineWinPct: number;
  winDeltaPct: number;
  roundsMatched: number;
  roundsTotal: number;
  zoneId: string | null;
  zoneLabel: string;
  avgTimeSec: number | null;
  confidence: ConfidenceBadge;
  counterCall: string;
  caveat: string;
  score: number;
}

export interface WeaponProfileRow {
  weapon: 'OPERATOR' | 'ODIN';
  roundsBought: number;
  buyRatePct: number;
  winRatePct: number;
  avgEconWhenBought: number;
  firstKillRatePct: number;
  topHolders: Array<{ player: string; rounds: number; sharePct: number }>;
  topZones: Array<{ zoneId: string; label: string; rounds: number; winRatePct: number; avgTimeSec: number }>;
  confidence: ConfidenceBadge;
}

export interface ZoneCluster {
  zoneId: string;
  label: string;
  x: number;
  y: number;
  utilityCount: number;
  roundHits: number;
  placeableCount: number;
  dominantKind: UtilityKind | null;
  avgCastTimeSec: number;
  winRatePct: number;
  confidence: ConfidenceBadge;
  topItems: Array<{ kind: UtilityKind; count: number }>;
}

export interface EconBreakdownRow {
  tier: EconTier;
  rounds: number;
  winRatePct: number;
  avgCredits: number;
  operatorRounds: number;
  odinRounds: number;
  avgFirstContactSec: number;
  confidence: ConfidenceBadge;
}

export interface AnalysisSummary {
  totalRounds: number;
  wins: number;
  winRatePct: number;
  avgFirstContactSec: number;
  firstDeathRatePct: number;
  operatorRounds: number;
  odinRounds: number;
  placeableSharePct: number;
  confidence: ConfidenceBadge;
  tendencies: TendencyInsight[];
  weaponProfiles: WeaponProfileRow[];
  zoneClusters: ZoneCluster[];
  econRows: EconBreakdownRow[];
  utilityCounts: Array<{ kind: UtilityKind; count: number; placeable: boolean }>;
  lowSampleWarningCount: number;
}
