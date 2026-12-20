import { useMemo, useState } from 'react';
import { MAP_BY_ID, MAPS } from '../data/maps';
import { PLACEABLE_UTILITY } from '../engine/analytics';
import type { RoundRecord, UtilityKind, ZoneCluster } from '../types';

interface TacticalMapProps {
  mapId: string;
  rounds: RoundRecord[];
  zoneClusters: ZoneCluster[];
  selectedZoneId: string | null;
  utilityFilter: 'ALL' | UtilityKind;
  showUtility?: boolean;
  showWeapons?: boolean;
  onSelectZone: (zoneId: string | null) => void;
}

interface HoverInfo {
  x: number;
  y: number;
  title: string;
  detail: string;
}

export function TacticalMap({
  mapId,
  rounds,
  zoneClusters,
  selectedZoneId,
  utilityFilter,
  showUtility = true,
  showWeapons = true,
  onSelectZone,
}: TacticalMapProps) {
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const schematic = MAP_BY_ID[mapId] ?? MAPS[0];

  const clusterByZone = useMemo(
    () => new Map(zoneClusters.map((z) => [z.zoneId, z])),
    [zoneClusters],
  );

  const visibleRounds = useMemo(
    () => (mapId === 'ALL' ? rounds : rounds.filter((r) => r.mapId === mapId)),
    [rounds, mapId],
  );

  const maxUtilCount = useMemo(
    () => Math.max(1, ...zoneClusters.map((z) => z.utilityCount)),
    [zoneClusters],
  );

  // When combining multiple schematics onto one reference layout, project pins into the matching zone box.
  function projectPin(rawX: number, rawY: number, zoneId: string, roundMapId: string, seedStr: string) {
    if (mapId !== 'ALL' || roundMapId === schematic.id) {
      return { x: rawX, y: rawY };
    }
    const z = schematic.zones.find((item) => item.id === zoneId);
    if (!z) return { x: rawX, y: rawY };
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const u = ((h >>> 0) % 1000) / 1000;
    const v = (((h >>> 10) ^ (h >>> 4)) % 1000) / 1000;
    return {
      x: Math.round((z.x + 2 + u * Math.max(2, z.w - 4)) * 10) / 10,
      y: Math.round((z.y + 4.8 + v * Math.max(2, z.h - 9.4)) * 10) / 10,
    };
  }

  const utilPins = useMemo(() => {
    if (!showUtility) return [];
    const pins: Array<{
      id: string;
      x: number;
      y: number;
      kind: UtilityKind;
      placeable: boolean;
      player: string;
      zoneId: string;
      timeSec: number;
      won: boolean;
    }> = [];
    for (const r of visibleRounds) {
      r.utility.forEach((u, idx) => {
        if (utilityFilter !== 'ALL' && u.kind !== utilityFilter) return;
        const id = `${r.id}-u${idx}`;
        const pos = projectPin(u.x, u.y, u.zoneId, r.mapId, id);
        pins.push({
          id,
          x: pos.x,
          y: pos.y,
          kind: u.kind,
          placeable: PLACEABLE_UTILITY.has(u.kind),
          player: u.player,
          zoneId: u.zoneId,
          timeSec: u.timeSec,
          won: r.won,
        });
      });
    }
    return pins;
  }, [visibleRounds, showUtility, utilityFilter, mapId, schematic]);

  const weaponPins = useMemo(() => {
    if (!showWeapons) return [];
    return visibleRounds
      .filter((r) => r.specialWeapon !== 'NONE' && r.specialPos)
      .map((r) => {
        const id = `${r.id}-w`;
        const zId = r.specialZoneId ?? 'MID_LINK';
        const pos = projectPin(r.specialPos!.x, r.specialPos!.y, zId, r.mapId, id);
        return {
          id,
          x: pos.x,
          y: pos.y,
          weapon: r.specialWeapon as 'OPERATOR' | 'ODIN',
          holder: r.specialHolder ?? 'unknown',
          zoneId: zId,
          won: r.won,
          side: r.side,
          firstContactSec: r.firstContactSec,
        };
      });
  }, [visibleRounds, showWeapons, mapId, schematic]);

  return (
    <div className="map-shell">
      <div className="map-header">
        <div>
          <strong>{mapId === 'ALL' ? `${schematic.name} (combined geometry)` : schematic.name}</strong>
          <span className="muted map-sub">{schematic.tagline}</span>
        </div>
        {selectedZoneId && (
          <button type="button" className="btn btn-sm" onClick={() => onSelectZone(null)}>
            Clear zone
          </button>
        )}
      </div>

      <div className="map-stage" onMouseLeave={() => setHover(null)}>
        <svg viewBox="0 0 100 96" className="map-svg" role="img" aria-label={schematic.name}>
          <defs>
            <pattern id="bp-wall-hatch" width="3" height="3" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="3" stroke="#cbd5e1" strokeWidth="0.7" />
            </pattern>
            <pattern id="bp-grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#eef1f5" strokeWidth="0.3" />
            </pattern>
          </defs>

          <rect x="0" y="0" width="100" height="96" fill="#fcfcfd" />
          <rect x="0" y="0" width="100" height="96" fill="url(#bp-grid)" />

          {/* Connecting lane guide lines */}
          <line x1="17" y1="38" x2="17" y2="46" stroke="#d9dde3" strokeWidth="0.6" strokeDasharray="1.5 1.5" />
          <line x1="83" y1="38" x2="83" y2="46" stroke="#d9dde3" strokeWidth="0.6" strokeDasharray="1.5 1.5" />
          <line x1="26" y1="28" x2="42" y2="44" stroke="#e2e6ec" strokeWidth="0.5" strokeDasharray="1.5 1.5" />
          <line x1="74" y1="28" x2="58" y2="44" stroke="#e2e6ec" strokeWidth="0.5" strokeDasharray="1.5 1.5" />

          {/* Architectural cover blocks */}
          {schematic.walls.map((w, idx) => (
            <rect
              key={`wall-${idx}`}
              x={w.x}
              y={w.y}
              width={w.w}
              height={w.h}
              rx="1"
              fill="url(#bp-wall-hatch)"
              stroke="#b8c0cc"
              strokeWidth="0.45"
            />
          ))}

          {/* Clickable tactical zones */}
          {schematic.zones.map((z) => {
            const cluster = clusterByZone.get(z.id);
            const isSelected = selectedZoneId === z.id;
            const intensity = cluster ? cluster.utilityCount / maxUtilCount : 0;
            const baseFill =
              z.kind === 'SITE'
                ? '#f1f5f9'
                : z.kind === 'SPAWN'
                  ? '#f8fafc'
                  : '#f4f6f9';
            const heatOpacity = cluster ? Math.min(0.28, 0.05 + intensity * 0.22) : 0;

            return (
              <g
                key={z.id}
                className="map-zone"
                onClick={() => onSelectZone(isSelected ? null : z.id)}
                onMouseEnter={() =>
                  setHover({
                    x: z.x + z.w / 2,
                    y: z.y,
                    title: `${z.label}${cluster ? ` (${cluster.confidence.label})` : ''}`,
                    detail: cluster
                      ? `${cluster.utilityCount} casts across ${cluster.roundHits} rounds, ${cluster.winRatePct}% win rate, avg ${cluster.avgCastTimeSec}s`
                      : 'Click to filter rounds touching this zone',
                  })
                }
              >
                <rect
                  x={z.x}
                  y={z.y}
                  width={z.w}
                  height={z.h}
                  rx="1.2"
                  fill={baseFill}
                  stroke={isSelected ? '#1d4ed8' : z.kind === 'SITE' ? '#64748b' : '#b8c0cc'}
                  strokeWidth={isSelected ? 1.1 : z.kind === 'SITE' ? 0.65 : 0.45}
                />
                {heatOpacity > 0 && (
                  <rect
                    x={z.x + 0.4}
                    y={z.y + 0.4}
                    width={z.w - 0.8}
                    height={z.h - 0.8}
                    rx="0.9"
                    fill={isSelected ? '#1d4ed8' : '#0f766e'}
                    fillOpacity={heatOpacity}
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {/* Utility cast locations */}
          {utilPins.map((pin) => (
            <circle
              key={pin.id}
              cx={pin.x}
              cy={pin.y}
              r={pin.placeable ? 1.15 : 0.9}
              fill={pin.placeable ? '#0f766e' : '#64748b'}
              fillOpacity={pin.placeable ? 0.85 : 0.55}
              stroke="#ffffff"
              strokeWidth="0.28"
              onMouseEnter={() =>
                setHover({
                  x: pin.x,
                  y: pin.y,
                  title: `${pin.kind} · ${pin.player}`,
                  detail: `Cast at ${pin.timeSec}s in ${pin.zoneId.replace('_', ' ')} (${pin.won ? 'Round win' : 'Round loss'})`,
                })
              }
            />
          ))}

          {/* Operator (diamond) & Odin (square) position markers */}
          {weaponPins.map((pin) =>
            pin.weapon === 'OPERATOR' ? (
              <polygon
                key={pin.id}
                points={`${pin.x},${pin.y - 2.0} ${pin.x + 2.0},${pin.y} ${pin.x},${pin.y + 2.0} ${pin.x - 2.0},${pin.y}`}
                fill="#b91c1c"
                fillOpacity="0.92"
                stroke="#ffffff"
                strokeWidth="0.35"
                onMouseEnter={() =>
                  setHover({
                    x: pin.x,
                    y: pin.y,
                    title: `OPERATOR · ${pin.holder}`,
                    detail: `${pin.side} hold at ${pin.zoneId.replace('_', ' ')}, contact ${pin.firstContactSec}s (${pin.won ? 'Win' : 'Loss'})`,
                  })
                }
              />
            ) : (
              <rect
                key={pin.id}
                x={pin.x - 1.55}
                y={pin.y - 1.55}
                width="3.1"
                height="3.1"
                rx="0.35"
                fill="#92400e"
                fillOpacity="0.92"
                stroke="#ffffff"
                strokeWidth="0.35"
                onMouseEnter={() =>
                  setHover({
                    x: pin.x,
                    y: pin.y,
                    title: `ODIN · ${pin.holder}`,
                    detail: `${pin.side} spam angle at ${pin.zoneId.replace('_', ' ')}, contact ${pin.firstContactSec}s (${pin.won ? 'Win' : 'Loss'})`,
                  })
                }
              />
            ),
          )}

          {/* Zone label pills rendered on top so pins never obscure readable text */}
          {schematic.zones.map((z) => {
            const cluster = clusterByZone.get(z.id);
            const isSelected = selectedZoneId === z.id;
            const labelW = Math.min(z.w - 1, Math.max(8, z.label.length * 1.48 + 2.2));
            const statText = cluster ? `${cluster.roundHits}r · ${cluster.winRatePct}%` : '';
            const statW = Math.min(z.w - 1, Math.max(9, statText.length * 1.25 + 2.2));
            return (
              <g key={`lbl-${z.id}`} pointerEvents="none">
                <rect
                  x={z.x + (z.w - labelW) / 2}
                  y={z.y + 0.8}
                  width={labelW}
                  height={3.6}
                  rx="0.7"
                  fill="#ffffff"
                  fillOpacity="0.92"
                  stroke={isSelected ? '#1d4ed8' : '#cbd5e1'}
                  strokeWidth="0.22"
                />
                <text
                  x={z.x + z.w / 2}
                  y={z.y + 3.45}
                  textAnchor="middle"
                  fontSize="2.35"
                  fontWeight={isSelected ? '700' : '600'}
                  fill={isSelected ? '#1d4ed8' : '#1e293b'}
                >
                  {z.label}
                </text>
                {cluster && (
                  <>
                    <rect
                      x={z.x + (z.w - statW) / 2}
                      y={z.y + z.h - 4.1}
                      width={statW}
                      height={3.2}
                      rx="0.6"
                      fill="#ffffff"
                      fillOpacity="0.92"
                      stroke="#cbd5e1"
                      strokeWidth="0.2"
                    />
                    <text
                      x={z.x + z.w / 2}
                      y={z.y + z.h - 1.75}
                      textAnchor="middle"
                      fontSize="1.95"
                      fill="#334155"
                      fontFamily="ui-monospace, SFMono-Regular, Consolas, monospace"
                    >
                      {statText}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {hover && (
          <div
            className="map-tooltip"
            style={{
              left: `${Math.min(72, Math.max(4, hover.x))}%`,
              top: `${Math.max(4, Math.min(82, hover.y))}%`,
            }}
          >
            <div className="map-tooltip-title">{hover.title}</div>
            <div className="map-tooltip-detail">{hover.detail}</div>
          </div>
        )}
      </div>

      <div className="map-legend">
        {showWeapons && (
          <>
            <span className="legend-item">
              <span className="legend-shape legend-diamond" />
              Operator ({weaponPins.filter((p) => p.weapon === 'OPERATOR').length})
            </span>
            <span className="legend-item">
              <span className="legend-shape legend-square" />
              Odin ({weaponPins.filter((p) => p.weapon === 'ODIN').length})
            </span>
          </>
        )}
        {showUtility && (
          <>
            <span className="legend-item">
              <span className="legend-shape legend-teal" />
              Placeable utility ({utilPins.filter((p) => p.placeable).length})
            </span>
            <span className="legend-item">
              <span className="legend-shape legend-slate" />
              Smoke / recon / flash ({utilPins.filter((p) => !p.placeable).length})
            </span>
          </>
        )}
        <span className="muted legend-hint">Click any zone to filter</span>
      </div>
    </div>
  );
}
