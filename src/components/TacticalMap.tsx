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
      y: Math.round((z.y + 4.8 + v * Math.max(2, z.h - 9.2)) * 10) / 10,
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
    <figure className="map-box">
      <div className="map-head">
        <strong>{mapId === 'ALL' ? `${schematic.name} (all maps)` : schematic.name}</strong>
        {selectedZoneId ? (
          <button type="button" className="link-btn" onClick={() => onSelectZone(null)}>
            clear zone
          </button>
        ) : (
          <span className="muted">click zone to filter</span>
        )}
      </div>

      <div className="map-stage" onMouseLeave={() => setHover(null)}>
        <svg viewBox="0 0 100 96" className="map-svg" role="img" aria-label={schematic.name}>
          <rect x="0" y="0" width="100" height="96" fill="#f8f9fa" />

          <line x1="16" y1="38" x2="16" y2="48" stroke="#c5cad0" strokeWidth="1" />
          <line x1="84" y1="38" x2="84" y2="48" stroke="#c5cad0" strokeWidth="1" />
          <line x1="25" y1="28" x2="42" y2="44" stroke="#d4d8dd" strokeWidth="0.6" />
          <line x1="75" y1="28" x2="58" y2="44" stroke="#d4d8dd" strokeWidth="0.6" />

          {schematic.walls.map((w, idx) => (
            <rect
              key={`wall-${idx}`}
              x={w.x}
              y={w.y}
              width={w.w}
              height={w.h}
              fill="#cfd5db"
              stroke="#9aa2aa"
              strokeWidth="0.4"
            />
          ))}

          {schematic.zones.map((z) => {
            const cluster = clusterByZone.get(z.id);
            const isSelected = selectedZoneId === z.id;
            const share = cluster ? cluster.utilityCount / maxUtilCount : 0;
            const fill = z.kind === 'SITE' ? '#e6eaee' : z.kind === 'SPAWN' ? '#ffffff' : '#eef1f4';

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
                      ? `${cluster.utilityCount} casts, ${cluster.roundHits} rds, ${cluster.winRatePct}% win, ${cluster.avgCastTimeSec}s`
                      : 'no casts here',
                  })
                }
              >
                <rect
                  x={z.x}
                  y={z.y}
                  width={z.w}
                  height={z.h}
                  fill={fill}
                  stroke={isSelected ? '#0b5394' : z.kind === 'SITE' ? '#4f5a65' : '#9aa2aa'}
                  strokeWidth={isSelected ? 1.2 : z.kind === 'SITE' ? 0.65 : 0.45}
                />
                {cluster && (
                  <rect
                    x={z.x + 0.3}
                    y={z.y + 0.3}
                    width={z.w - 0.6}
                    height={z.h - 0.6}
                    fill="#1d5f8c"
                    fillOpacity={Math.min(0.16, 0.02 + share * 0.12)}
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {utilPins.map((pin) => (
            <circle
              key={pin.id}
              cx={pin.x}
              cy={pin.y}
              r={pin.placeable ? 1.05 : 0.85}
              fill={pin.placeable ? '#1d5f8c' : '#ffffff'}
              stroke={pin.placeable ? '#f8f9fa' : '#57606a'}
              strokeWidth={pin.placeable ? 0.25 : 0.42}
              onMouseEnter={() =>
                setHover({
                  x: pin.x,
                  y: pin.y,
                  title: `${pin.kind.toLowerCase()} (${pin.player})`,
                  detail: `${pin.timeSec}s, ${pin.zoneId.replace('_', ' ').toLowerCase()}, ${pin.won ? 'won' : 'lost'}`,
                })
              }
            />
          ))}

          {weaponPins.map((pin) =>
            pin.weapon === 'OPERATOR' ? (
              <polygon
                key={pin.id}
                points={`${pin.x},${pin.y - 1.9} ${pin.x + 1.9},${pin.y} ${pin.x},${pin.y + 1.9} ${pin.x - 1.9},${pin.y}`}
                fill="#b3261e"
                stroke="#ffffff"
                strokeWidth="0.35"
                onMouseEnter={() =>
                  setHover({
                    x: pin.x,
                    y: pin.y,
                    title: `Op (${pin.holder})`,
                    detail: `${pin.side} ${pin.zoneId.replace('_', ' ').toLowerCase()}, ${pin.firstContactSec}s, ${pin.won ? 'won' : 'lost'}`,
                  })
                }
              />
            ) : (
              <rect
                key={pin.id}
                x={pin.x - 1.45}
                y={pin.y - 1.45}
                width="2.9"
                height="2.9"
                fill="#8a5300"
                stroke="#ffffff"
                strokeWidth="0.35"
                onMouseEnter={() =>
                  setHover({
                    x: pin.x,
                    y: pin.y,
                    title: `Odin (${pin.holder})`,
                    detail: `${pin.side} ${pin.zoneId.replace('_', ' ').toLowerCase()}, ${pin.firstContactSec}s, ${pin.won ? 'won' : 'lost'}`,
                  })
                }
              />
            ),
          )}

          {schematic.zones.map((z) => {
            const cluster = clusterByZone.get(z.id);
            const isSelected = selectedZoneId === z.id;
            return (
              <g key={`lbl-${z.id}`} pointerEvents="none">
                <text
                  x={z.x + z.w / 2}
                  y={z.y + 3.4}
                  textAnchor="middle"
                  fontSize="2.5"
                  fontWeight={isSelected ? '700' : '600'}
                  fill={isSelected ? '#0b5394' : '#1f2328'}
                  stroke="#f8f9fa"
                  strokeWidth="1.0"
                  paintOrder="stroke"
                >
                  {z.label}
                </text>
                {cluster && (
                  <text
                    x={z.x + z.w / 2}
                    y={z.y + z.h - 1.5}
                    textAnchor="middle"
                    fontSize="2.1"
                    fill="#1f2328"
                    fontFamily="Consolas, monospace"
                    stroke="#f8f9fa"
                    strokeWidth="1.2"
                    paintOrder="stroke"
                  >
                    {cluster.roundHits}r / {cluster.winRatePct}%
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hover && (
          <div
            className="map-tip"
            style={{
              left: `${Math.min(68, Math.max(3, hover.x))}%`,
              top: `${Math.max(3, Math.min(82, hover.y))}%`,
            }}
          >
            <strong>{hover.title}</strong>
            <div>{hover.detail}</div>
          </div>
        )}
      </div>

      <figcaption className="map-legend">
        {showWeapons && (
          <>
            <span>
              <i className="mk mk-op" /> Op ({weaponPins.filter((p) => p.weapon === 'OPERATOR').length})
            </span>
            <span>
              <i className="mk mk-odin" /> Odin ({weaponPins.filter((p) => p.weapon === 'ODIN').length})
            </span>
          </>
        )}
        {showUtility && (
          <>
            <span>
              <i className="mk mk-trap" /> traps/walls ({utilPins.filter((p) => p.placeable).length})
            </span>
            <span>
              <i className="mk mk-util" /> smoke/recon/flash ({utilPins.filter((p) => !p.placeable).length})
            </span>
          </>
        )}
      </figcaption>
    </figure>
  );
}
