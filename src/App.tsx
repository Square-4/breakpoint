import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  FileText,
  Layers,
  MapPin,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { PrepSheet } from './components/PrepSheet';
import { TacticalMap } from './components/TacticalMap';
import { generateDemoRounds } from './data/demoRounds';
import { MAPS } from './data/maps';
import { analyzeRounds, filterRounds } from './engine/analytics';
import { parseTelemetryText, type ImportReport } from './engine/gridImporter';
import type { EconTier, FilterState, RoundRecord, Side, UtilityKind } from './types';

type TabId = 'overview' | 'weapons' | 'utility' | 'prep' | 'import';

const VALID_TABS: TabId[] = ['overview', 'weapons', 'utility', 'prep', 'import'];

function readInitialTab(): TabId {
  const hash = window.location.hash.replace('#', '').toLowerCase() as TabId;
  return VALID_TABS.includes(hash) ? hash : 'overview';
}

const DEMO_ROUNDS = generateDemoRounds();

const SAMPLE_GRID_SNIPPET = [
  '{"seriesId":"DEMO-GRID-01","timestamp":"2026-12-01T18:01:02Z","type":"player-used-ability","state":{"currentRound":1,"teams":[{"teamId":"t1","name":"SampleFive (Local)","side":"DEF","score":{"currentMoney":4000}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":4000}}]},"event":{"player":{"name":"anchor1"},"ability":{"name":"Trapwire"},"castLocation":{"x":78,"y":28},"roundTimeSec":1.4}}',
  '{"seriesId":"DEMO-GRID-01","timestamp":"2026-12-01T18:01:18Z","type":"round-ended","state":{"currentRound":1,"teams":[{"teamId":"t1","name":"SampleFive (Local)","side":"DEF","score":{"currentMoney":4000}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":4000}}]},"event":{"winnerTeamName":"SampleFive (Local)"}}',
  '{"seriesId":"DEMO-GRID-01","timestamp":"2026-12-01T18:03:05Z","type":"player-used-ability","state":{"currentRound":4,"teams":[{"teamId":"t1","name":"SampleFive (Local)","side":"DEF","score":{"currentMoney":21500}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":19200}}]},"event":{"player":{"name":"anchor1"},"ability":{"name":"Alarmbot"},"castLocation":{"x":16,"y":24},"roundTimeSec":1.2}}',
  '{"seriesId":"DEMO-GRID-01","timestamp":"2026-12-01T18:03:11Z","type":"player-killed-player","state":{"currentRound":4,"teams":[{"teamId":"t1","name":"SampleFive (Local)","side":"DEF","score":{"currentMoney":21500}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":19200}}]},"event":{"attacker":{"name":"awper1"},"weapon":{"name":"Operator"},"attackerLocation":{"x":18,"y":54}}}',
  '{"seriesId":"DEMO-GRID-01","timestamp":"2026-12-01T18:03:19Z","type":"round-ended","state":{"currentRound":4,"teams":[{"teamId":"t1","name":"SampleFive (Local)","side":"DEF","score":{"currentMoney":21500}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":19200}}]},"event":{"winnerTeamName":"SampleFive (Local)"}}',
].join('\n');

function uniqueTeams(rounds: RoundRecord[]): string[] {
  return Array.from(new Set(rounds.map((r) => r.team)));
}

export function App() {
  const [activeTab, setActiveTabState] = useState<TabId>(readInitialTab);
  function setActiveTab(tab: TabId) {
    setActiveTabState(tab);
    window.history.replaceState(null, '', tab === 'overview' ? '#overview' : `#${tab}`);
  }
  const [dataset, setDataset] = useState<RoundRecord[]>(DEMO_ROUNDS);
  const [dataSource, setDataSource] = useState<'DEMO' | 'IMPORT'>('DEMO');
  const [importText, setImportText] = useState('');
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const teams = useMemo(() => uniqueTeams(dataset), [dataset]);

  const [filter, setFilter] = useState<FilterState>(() => ({
    team: uniqueTeams(DEMO_ROUNDS)[0] ?? '',
    mapId: 'ALL',
    side: 'DEF',
    econ: 'ALL',
    weapon: 'ALL',
    utilityKind: 'ALL',
    zoneId: null,
  }));

  const filteredRounds = useMemo(() => filterRounds(dataset, filter), [dataset, filter]);
  const summary = useMemo(() => analyzeRounds(filteredRounds, filter.mapId), [filteredRounds, filter.mapId]);

  const dataSourceLabel =
    dataSource === 'DEMO' ? 'Synthetic Demo Telemetry' : 'Local GRID Import';

  function resetFilters() {
    setFilter({
      team: teams[0] ?? '',
      mapId: dataSource === 'IMPORT' ? 'ALL' : 'harborline',
      side: 'ALL',
      econ: 'ALL',
      weapon: 'ALL',
      utilityKind: 'ALL',
      zoneId: null,
    });
  }

  function applyImportedText(raw: string) {
    setImportError(null);
    try {
      const report = parseTelemetryText(raw, filter.mapId === 'ALL' ? 'harborline' : filter.mapId);
      setImportReport(report);
      if (report.rounds.length > 0) {
        setDataset(report.rounds);
        setDataSource('IMPORT');
        const importedTeams = uniqueTeams(report.rounds);
        setFilter({
          team: importedTeams[0] ?? '',
          mapId: 'harborline',
          side: 'ALL',
          econ: 'ALL',
          weapon: 'ALL',
          utilityKind: 'ALL',
          zoneId: null,
        });
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse telemetry.');
    }
  }

  function handleFileUpload(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setImportText(text.slice(0, 10000));
      applyImportedText(text);
    };
    reader.readAsText(file);
  }

  function restoreDemoData() {
    setDataset(DEMO_ROUNDS);
    setDataSource('DEMO');
    setImportReport(null);
    setImportError(null);
    const demoTeams = uniqueTeams(DEMO_ROUNDS);
    setFilter({
      team: demoTeams[0] ?? '',
      mapId: 'harborline',
      side: 'DEF',
      econ: 'ALL',
      weapon: 'ALL',
      utilityKind: 'ALL',
      zoneId: null,
    });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1 className="brand-title">BreakPoint</h1>
          <p className="brand-sub">
            VALORANT tactical scouting, Operator/Odin profiling, utility clustering, and match-day anti-strat sheets.
          </p>
        </div>
        <div className="source-pill-wrap">
          <span className={`source-badge ${dataSource === 'DEMO' ? 'source-demo' : 'source-import'}`}>
            {dataSourceLabel} · {dataset.length} rounds
          </span>
          {dataSource === 'IMPORT' && (
            <button type="button" className="btn btn-sm" onClick={restoreDemoData}>
              Restore demo
            </button>
          )}
        </div>
      </header>

      <nav className="tabs" aria-label="Primary views">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <Layers size={14} />
          <span>Overview &amp; Anti-Strats</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'weapons' ? 'active' : ''}`}
          onClick={() => setActiveTab('weapons')}
        >
          <Crosshair size={14} />
          <span>Operator &amp; Odin</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'utility' ? 'active' : ''}`}
          onClick={() => setActiveTab('utility')}
        >
          <MapPin size={14} />
          <span>Utility Map</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'prep' ? 'active' : ''}`}
          onClick={() => setActiveTab('prep')}
        >
          <FileText size={14} />
          <span>Prep Card</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'import' ? 'active' : ''}`}
          onClick={() => setActiveTab('import')}
        >
          <Upload size={14} />
          <span>Import JSONL</span>
        </button>
      </nav>

      <section className="filter-bar" aria-label="Scouting filters">
        <div className="field">
          <label htmlFor="flt-team">Opponent Team</label>
          <select
            id="flt-team"
            value={filter.team}
            onChange={(e) => setFilter((f) => ({ ...f, team: e.target.value, zoneId: null }))}
          >
            {teams.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="flt-map">Schematic</label>
          <select
            id="flt-map"
            value={filter.mapId}
            onChange={(e) => setFilter((f) => ({ ...f, mapId: e.target.value, zoneId: null }))}
          >
            <option value="ALL">All schematics</option>
            {MAPS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name.replace(/^Schematic [IVX]+ · /, '')}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="flt-side">Side</label>
          <select
            id="flt-side"
            value={filter.side}
            onChange={(e) => setFilter((f) => ({ ...f, side: e.target.value as 'ALL' | Side }))}
          >
            <option value="ALL">All sides</option>
            <option value="DEF">DEF</option>
            <option value="ATK">ATK</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="flt-econ">Economy</label>
          <select
            id="flt-econ"
            value={filter.econ}
            onChange={(e) => setFilter((f) => ({ ...f, econ: e.target.value as 'ALL' | EconTier }))}
          >
            <option value="ALL">All tiers</option>
            <option value="PISTOL">Pistol</option>
            <option value="ECO">Eco</option>
            <option value="FORCE">Force</option>
            <option value="FULL">Full buy</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="flt-weapon">Weapon Filter</label>
          <select
            id="flt-weapon"
            value={filter.weapon}
            onChange={(e) =>
              setFilter((f) => ({ ...f, weapon: e.target.value as FilterState['weapon'] }))
            }
          >
            <option value="ALL">All weapons</option>
            <option value="OPERATOR">Operator rounds</option>
            <option value="ODIN">Odin rounds</option>
            <option value="NO_SNIPER">No Op/Odin</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="flt-util">Utility Kind</label>
          <select
            id="flt-util"
            value={filter.utilityKind}
            onChange={(e) =>
              setFilter((f) => ({ ...f, utilityKind: e.target.value as 'ALL' | UtilityKind }))
            }
          >
            <option value="ALL">All utility</option>
            <option value="TRIP">Trip</option>
            <option value="ALARM">Alarm</option>
            <option value="WALL">Wall</option>
            <option value="TURRET">Turret</option>
            <option value="SMOKE">Smoke</option>
            <option value="RECON">Recon</option>
            <option value="FLASH">Flash</option>
          </select>
        </div>

        <button type="button" className="btn" onClick={resetFilters} title="Reset filters">
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      </section>

      {summary.lowSampleWarningCount > 0 && activeTab !== 'import' && (
        <div className="notice-bar">
          <span>
            <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {summary.lowSampleWarningCount} insight(s) in this filter slice have fewer than 8 rounds (LOW confidence). Widen the map or side filter before making hard prep calls.
          </span>
          {filter.zoneId && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setFilter((f) => ({ ...f, zoneId: null }))}
            >
              Clear zone: {filter.zoneId}
            </button>
          )}
        </div>
      )}

      {activeTab === 'overview' && (
        <>
          <section className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Rounds in View</div>
              <div className="kpi-value">{summary.totalRounds}</div>
              <div className="kpi-sub">
                <span className={`conf-badge conf-${summary.confidence.level.toLowerCase()}`}>
                  {summary.confidence.label}
                </span>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Opponent Win Rate</div>
              <div className="kpi-value">{summary.winRatePct}%</div>
              <div className="kpi-sub">
                {summary.wins} wins / {summary.totalRounds - summary.wins} losses
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Avg First Contact</div>
              <div className="kpi-value">{summary.avgFirstContactSec}s</div>
              <div className="kpi-sub">First death rate: {summary.firstDeathRatePct}%</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Op / Odin Rounds</div>
              <div className="kpi-value">
                {summary.operatorRounds} / {summary.odinRounds}
              </div>
              <div className="kpi-sub">Placeable utility share: {summary.placeableSharePct}%</div>
            </div>
          </section>

          <section className="main-grid">
            <TacticalMap
              mapId={filter.mapId}
              rounds={filteredRounds}
              zoneClusters={summary.zoneClusters}
              selectedZoneId={filter.zoneId}
              utilityFilter={filter.utilityKind}
              onSelectZone={(zoneId) => setFilter((f) => ({ ...f, zoneId }))}
            />

            <div className="panel">
              <div className="panel-title">
                <span>Ranked Anti-Strat Calls</span>
                <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>
                  Ordered by impact × sample weight
                </span>
              </div>

              {summary.tendencies.length === 0 ? (
                <p className="muted">No rounds match the active filters. Reset or widen filters to inspect patterns.</p>
              ) : (
                <div className="insight-list">
                  {summary.tendencies.map((t) => (
                    <article
                      key={t.id}
                      className={`insight-card cat-${t.category.toLowerCase()}`}
                    >
                      <div className="insight-head">
                        <span className="insight-title">{t.title}</span>
                        <span className={`conf-badge conf-${t.confidence.level.toLowerCase()}`}>
                          {t.confidence.label}
                        </span>
                      </div>
                      <div className="insight-metrics">
                        Win {t.winRatePct}% vs {t.baselineWinPct}% base (
                        <span className={t.winDeltaPct >= 0 ? 'delta-pos' : 'delta-neg'}>
                          {t.winDeltaPct >= 0 ? '+' : ''}
                          {t.winDeltaPct} pts
                        </span>
                        ) · {t.roundsMatched}/{t.roundsTotal} rds
                        {t.avgTimeSec !== null ? ` · avg ${t.avgTimeSec}s` : ''}
                      </div>
                      <div className="insight-call">
                        <strong>Counter-call:</strong> {t.counterCall}
                      </div>
                      <div className="insight-caveat">Caveat: {t.caveat}</div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="panel" style={{ marginTop: 14 }}>
            <div className="panel-title">Economy Tier Breakdown</div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tier</th>
                  <th>Rounds</th>
                  <th>Win Rate</th>
                  <th>Avg Team Credits</th>
                  <th>Operator</th>
                  <th>Odin</th>
                  <th>Avg 1st Contact</th>
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {summary.econRows.map((row) => (
                  <tr key={row.tier}>
                    <td><strong>{row.tier}</strong></td>
                    <td className="mono">{row.rounds}</td>
                    <td className="mono">{row.winRatePct}%</td>
                    <td className="mono">{row.avgCredits.toLocaleString()}</td>
                    <td className="mono">{row.operatorRounds}</td>
                    <td className="mono">{row.odinRounds}</td>
                    <td className="mono">{row.avgFirstContactSec}s</td>
                    <td>
                      <span className={`conf-badge conf-${row.confidence.level.toLowerCase()}`}>
                        {row.confidence.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      {activeTab === 'weapons' && (
        <div className="stack-gap">
          <div className="weapon-grid">
            {(['OPERATOR', 'ODIN'] as const).map((weaponKey) => {
              const wp = summary.weaponProfiles.find((p) => p.weapon === weaponKey);
              return (
                <section key={weaponKey} className="panel">
                  <div className="panel-title">
                    <span>{weaponKey === 'OPERATOR' ? 'Operator Profile' : 'Odin Spam Profile'}</span>
                    {wp && (
                      <span className={`conf-badge conf-${wp.confidence.level.toLowerCase()}`}>
                        {wp.confidence.label}
                      </span>
                    )}
                  </div>
                  {!wp ? (
                    <p className="muted">No {weaponKey} rounds in the current filter slice.</p>
                  ) : (
                    <>
                      <div className="prep-kpi-row" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                        <div>
                          <span className="prep-stat-lbl">Buy rate</span>
                          <strong className="prep-stat-val">{wp.buyRatePct}%</strong>
                        </div>
                        <div>
                          <span className="prep-stat-lbl">Round win %</span>
                          <strong className="prep-stat-val">{wp.winRatePct}%</strong>
                        </div>
                        <div>
                          <span className="prep-stat-lbl">Avg credits</span>
                          <strong className="prep-stat-val">{wp.avgEconWhenBought.toLocaleString()}</strong>
                        </div>
                      </div>

                      <h4 style={{ margin: '12px 0 6px', fontSize: 12, textTransform: 'uppercase', color: 'var(--muted)' }}>
                        Primary Holders
                      </h4>
                      {wp.topHolders.map((h) => (
                        <div key={h.player} className="bar-row">
                          <span>{h.player}</span>
                          <div className="bar-track">
                            <div
                              className={`bar-fill ${weaponKey === 'OPERATOR' ? 'red' : 'amber'}`}
                              style={{ width: `${h.sharePct}%` }}
                            />
                          </div>
                          <span className="mono">{h.rounds}r</span>
                        </div>
                      ))}

                      <h4 style={{ margin: '12px 0 6px', fontSize: 12, textTransform: 'uppercase', color: 'var(--muted)' }}>
                        Preferred Hold Zones
                      </h4>
                      <table className="data-table compact">
                        <thead>
                          <tr>
                            <th>Zone</th>
                            <th>Rounds</th>
                            <th>Win %</th>
                            <th>Avg Contact</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wp.topZones.map((z) => (
                            <tr key={z.zoneId}>
                              <td>{z.label}</td>
                              <td className="mono">{z.rounds}</td>
                              <td className="mono">{z.winRatePct}%</td>
                              <td className="mono">{z.avgTimeSec}s</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}
                </section>
              );
            })}
          </div>

          <TacticalMap
            mapId={filter.mapId}
            rounds={filteredRounds}
            zoneClusters={summary.zoneClusters}
            selectedZoneId={filter.zoneId}
            utilityFilter={filter.utilityKind}
            showUtility={false}
            showWeapons={true}
            onSelectZone={(zoneId) => setFilter((f) => ({ ...f, zoneId }))}
          />
        </div>
      )}

      {activeTab === 'utility' && (
        <section className="main-grid">
          <TacticalMap
            mapId={filter.mapId}
            rounds={filteredRounds}
            zoneClusters={summary.zoneClusters}
            selectedZoneId={filter.zoneId}
            utilityFilter={filter.utilityKind}
            showUtility={true}
            showWeapons={false}
            onSelectZone={(zoneId) => setFilter((f) => ({ ...f, zoneId }))}
          />

          <div className="stack-gap" style={{ marginTop: 0 }}>
            <section className="panel">
              <div className="panel-title">Utility Type Distribution</div>
              {summary.utilityCounts.length === 0 ? (
                <p className="muted">No utility casts in current filter slice.</p>
              ) : (
                summary.utilityCounts.map((u) => {
                  const maxC = Math.max(1, summary.utilityCounts[0].count);
                  return (
                    <div key={u.kind} className="bar-row">
                      <span>
                        {u.kind} {u.placeable ? '(placeable)' : ''}
                      </span>
                      <div className="bar-track">
                        <div
                          className={`bar-fill ${u.placeable ? '' : 'slate'}`}
                          style={{ width: `${(u.count / maxC) * 100}%` }}
                        />
                      </div>
                      <span className="mono">{u.count}</span>
                    </div>
                  );
                })
              )}
            </section>

            <section className="panel">
              <div className="panel-title">Zone Clustering Table</div>
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Zone</th>
                    <th>Casts</th>
                    <th>Placeable</th>
                    <th>Dominant</th>
                    <th>Avg Time</th>
                    <th>Win %</th>
                    <th>Sample</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.zoneClusters.map((z) => (
                    <tr key={z.zoneId}>
                      <td><strong>{z.label}</strong></td>
                      <td className="mono">{z.utilityCount}</td>
                      <td className="mono">{z.placeableCount}</td>
                      <td>{z.dominantKind ?? 'n/a'}</td>
                      <td className="mono">{z.avgCastTimeSec}s</td>
                      <td className="mono">{z.winRatePct}%</td>
                      <td>
                        <span className={`conf-badge conf-${z.confidence.level.toLowerCase()}`}>
                          n={z.roundHits}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </section>
      )}

      {activeTab === 'prep' && (
        <PrepSheet summary={summary} filter={filter} dataSourceLabel={dataSourceLabel} />
      )}

      {activeTab === 'import' && (
        <section className="stack-gap">
          <div className="panel">
            <div className="panel-title">Local GRID Series Events JSONL Importer</div>
            <p className="muted" style={{ marginTop: 0 }}>
              Parsing runs strictly in browser memory. Raw GRID files are never uploaded, stored on a server, or bundled into this repository. Note: GRID event schemas record cast locations rather than final landing coordinates.
            </p>
            <div className="btn-row" style={{ marginBottom: 10 }}>
              <label className="btn">
                <Upload size={14} />
                <span>Choose .jsonl or .json file</span>
                <input
                  type="file"
                  accept=".jsonl,.json,.txt"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
                />
              </label>
              <button
                type="button"
                className="btn"
                onClick={() => setImportText(SAMPLE_GRID_SNIPPET)}
              >
                Load sample JSONL snippet
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => applyImportedText(importText)}
              >
                Parse &amp; Analyze
              </button>
              {dataSource === 'IMPORT' && (
                <button type="button" className="btn" onClick={restoreDemoData}>
                  Restore synthetic demo
                </button>
              )}
            </div>

            <textarea
              className="import-textarea"
              placeholder="Paste GRID Series Events JSONL lines (player-used-ability, player-killed-player, round-ended) or a BreakPoint RoundRecord JSON array..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />

            {importError && (
              <div className="notice-bar" style={{ marginTop: 10 }}>
                <span>Parse error: {importError}</span>
              </div>
            )}

            {importReport && (
              <div style={{ marginTop: 12 }}>
                <strong>Import report ({importReport.formatDetected}):</strong>{' '}
                <span className="mono">
                  {importReport.rounds.length} rounds extracted from {importReport.eventsSeen} events ({importReport.linesParsed} lines).
                </span>
                {importReport.warnings.length > 0 && (
                  <ul className="muted" style={{ marginTop: 6, marginBottom: 0 }}>
                    {importReport.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      <footer className="app-footer">
        <span>
          BreakPoint ships with deterministic synthetic demo telemetry (216 rounds across 3 fictional teams and 3 original geometric schematics). Zero Riot map art or copyrighted assets.
        </span>
        <span>All analysis runs locally in your browser · MIT License</span>
      </footer>
    </div>
  );
}
export default App;
