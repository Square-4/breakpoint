import { useMemo, useState } from 'react';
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
  '{"seriesId":"LOCAL-01","timestamp":"2026-12-01T18:01:02Z","type":"player-used-ability","state":{"currentRound":1,"teams":[{"teamId":"t1","name":"Local Test Five","side":"DEF","score":{"currentMoney":4000}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":4000}}]},"event":{"player":{"name":"anchor1"},"ability":{"name":"Trapwire"},"castLocation":{"x":78,"y":28},"roundTimeSec":1.4}}',
  '{"seriesId":"LOCAL-01","timestamp":"2026-12-01T18:01:18Z","type":"round-ended","state":{"currentRound":1,"teams":[{"teamId":"t1","name":"Local Test Five","side":"DEF","score":{"currentMoney":4000}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":4000}}]},"event":{"winnerTeamName":"Local Test Five"}}',
  '{"seriesId":"LOCAL-01","timestamp":"2026-12-01T18:03:05Z","type":"player-used-ability","state":{"currentRound":4,"teams":[{"teamId":"t1","name":"Local Test Five","side":"DEF","score":{"currentMoney":21500}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":19200}}]},"event":{"player":{"name":"anchor1"},"ability":{"name":"Alarmbot"},"castLocation":{"x":16,"y":24},"roundTimeSec":1.2}}',
  '{"seriesId":"LOCAL-01","timestamp":"2026-12-01T18:03:11Z","type":"player-killed-player","state":{"currentRound":4,"teams":[{"teamId":"t1","name":"Local Test Five","side":"DEF","score":{"currentMoney":21500}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":19200}}]},"event":{"attacker":{"name":"awper1"},"weapon":{"name":"Operator"},"attackerLocation":{"x":18,"y":54}}}',
  '{"seriesId":"LOCAL-01","timestamp":"2026-12-01T18:03:19Z","type":"round-ended","state":{"currentRound":4,"teams":[{"teamId":"t1","name":"Local Test Five","side":"DEF","score":{"currentMoney":21500}},{"teamId":"t2","name":"Opponent","side":"ATK","score":{"currentMoney":19200}}]},"event":{"winnerTeamName":"Local Test Five"}}',
].join('\n');

function uniqueTeams(rounds: RoundRecord[]): string[] {
  return Array.from(new Set(rounds.map((r) => r.team)));
}

function catClass(category: string): string {
  if (category === 'OPERATOR') return 'c-op';
  if (category === 'ODIN') return 'c-odin';
  if (category === 'UTILITY') return 'c-util';
  return '';
}

function sampleClass(level: string): string {
  if (level === 'LOW') return 'c-low';
  if (level === 'MODERATE') return 'c-ok';
  return 'c-high';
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

  const dataSourceLabel = dataSource === 'DEMO' ? 'demo data' : 'local import';

  function resetFilters() {
    setFilter({
      team: teams[0] ?? '',
      mapId: 'ALL',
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
      setImportError(err instanceof Error ? err.message : 'Could not parse that file.');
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
      mapId: 'ALL',
      side: 'DEF',
      econ: 'ALL',
      weapon: 'ALL',
      utilityKind: 'ALL',
      zoneId: null,
    });
  }

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <h1 className="site-title">BreakPoint</h1>
          <nav className="nav-row" aria-label="Views">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              Notes
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'weapons' ? 'active' : ''}`}
              onClick={() => setActiveTab('weapons')}
            >
              Op / Odin
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'utility' ? 'active' : ''}`}
              onClick={() => setActiveTab('utility')}
            >
              Util map
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'prep' ? 'active' : ''}`}
              onClick={() => setActiveTab('prep')}
            >
              Print sheet
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'import' ? 'active' : ''}`}
              onClick={() => setActiveTab('import')}
            >
              Import
            </button>
          </nav>
          <div className="topbar-right">
            {dataSourceLabel} ({dataset.length} rds)
            {dataSource === 'IMPORT' && (
              <button type="button" onClick={restoreDemoData}>
                reset demo
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        <section className="filter-strip" aria-label="Filters">
          <div className="flt">
            <label htmlFor="flt-team">Team</label>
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

          <div className="flt">
            <label htmlFor="flt-map">Map</label>
            <select
              id="flt-map"
              value={filter.mapId}
              onChange={(e) => setFilter((f) => ({ ...f, mapId: e.target.value, zoneId: null }))}
            >
              <option value="ALL">All maps</option>
              {MAPS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flt">
            <label htmlFor="flt-side">Side</label>
            <select
              id="flt-side"
              value={filter.side}
              onChange={(e) => setFilter((f) => ({ ...f, side: e.target.value as 'ALL' | Side }))}
            >
              <option value="ALL">Both</option>
              <option value="DEF">DEF</option>
              <option value="ATK">ATK</option>
            </select>
          </div>

          <div className="flt">
            <label htmlFor="flt-econ">Buy</label>
            <select
              id="flt-econ"
              value={filter.econ}
              onChange={(e) => setFilter((f) => ({ ...f, econ: e.target.value as 'ALL' | EconTier }))}
            >
              <option value="ALL">All buys</option>
              <option value="PISTOL">Pistol</option>
              <option value="ECO">Eco</option>
              <option value="FORCE">Force</option>
              <option value="FULL">Full</option>
            </select>
          </div>

          <div className="flt">
            <label htmlFor="flt-weapon">Gun</label>
            <select
              id="flt-weapon"
              value={filter.weapon}
              onChange={(e) =>
                setFilter((f) => ({ ...f, weapon: e.target.value as FilterState['weapon'] }))
              }
            >
              <option value="ALL">Any</option>
              <option value="OPERATOR">Op only</option>
              <option value="ODIN">Odin only</option>
              <option value="NO_SNIPER">No Op/Odin</option>
            </select>
          </div>

          <div className="flt">
            <label htmlFor="flt-util">Util</label>
            <select
              id="flt-util"
              value={filter.utilityKind}
              onChange={(e) =>
                setFilter((f) => ({ ...f, utilityKind: e.target.value as 'ALL' | UtilityKind }))
              }
            >
              <option value="ALL">Any</option>
              <option value="TRIP">Trip</option>
              <option value="ALARM">Alarm</option>
              <option value="WALL">Wall</option>
              <option value="TURRET">Turret</option>
              <option value="SMOKE">Smoke</option>
              <option value="RECON">Recon</option>
              <option value="FLASH">Flash</option>
            </select>
          </div>

          <button type="button" className="link-btn" onClick={resetFilters}>
            reset
          </button>
        </section>

        {activeTab !== 'import' && (
          <div className="summary-bar">
            <span>Rounds: <strong>{summary.totalRounds}</strong></span>
            <span>W-L: <strong>{summary.wins}-{summary.totalRounds - summary.wins}</strong> ({summary.winRatePct}%)</span>
            <span>Avg contact: <strong>{summary.avgFirstContactSec}s</strong></span>
            <span>First death: <strong>{summary.firstDeathRatePct}%</strong></span>
            <span>Op / Odin: <strong>{summary.operatorRounds} / {summary.odinRounds}</strong></span>
            <span>Traps/walls: <strong>{summary.placeableSharePct}%</strong></span>
            {filter.zoneId && (
              <button
                type="button"
                className="link-btn"
                onClick={() => setFilter((f) => ({ ...f, zoneId: null }))}
              >
                clear {filter.zoneId.toLowerCase()}
              </button>
            )}
          </div>
        )}

        {summary.lowSampleWarningCount > 0 && activeTab !== 'import' && (
          <p className="warn-line">
            {summary.lowSampleWarningCount} row{summary.lowSampleWarningCount === 1 ? ' is' : 's are'} under 8 rounds (marked low).
          </p>
        )}

        {activeTab === 'overview' && (
          <>
            <section className="main-cols">
              <TacticalMap
                mapId={filter.mapId}
                rounds={filteredRounds}
                zoneClusters={summary.zoneClusters}
                selectedZoneId={filter.zoneId}
                utilityFilter={filter.utilityKind}
                onSelectZone={(zoneId) => setFilter((f) => ({ ...f, zoneId }))}
              />

              <div>
                <h2 className="subhead">
                  Scouting notes
                  <small>sorted by sample and win swing</small>
                </h2>

                {summary.tendencies.length === 0 ? (
                  <p className="muted">No rounds match this filter.</p>
                ) : (
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Pattern</th>
                        <th>Call</th>
                        <th className="num">Win%</th>
                        <th className="num">Diff</th>
                        <th>Sample</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.tendencies.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <span className={catClass(t.category)}>{t.title}</span>
                            <div className="note-detail">{t.caveat}</div>
                          </td>
                          <td>
                            {t.counterCall}
                            {t.avgTimeSec !== null && (
                              <div className="note-detail">avg time: {t.avgTimeSec}s</div>
                            )}
                          </td>
                          <td className="num">{t.winRatePct}%</td>
                          <td className={`num ${t.winDeltaPct >= 0 ? 'c-pos' : 'c-neg'}`}>
                            {t.winDeltaPct >= 0 ? '+' : ''}
                            {t.winDeltaPct}
                          </td>
                          <td className={`mono ${sampleClass(t.confidence.level)}`}>
                            {t.confidence.label}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>

            <section className="block-gap">
              <h2 className="subhead">By buy type</h2>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Buy</th>
                    <th className="num">Rds</th>
                    <th className="num">Win%</th>
                    <th className="num">Avg creds</th>
                    <th className="num">Op</th>
                    <th className="num">Odin</th>
                    <th className="num">1st contact</th>
                    <th>Sample</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.econRows.map((row) => (
                    <tr key={row.tier}>
                      <td>{row.tier.toLowerCase()}</td>
                      <td className="num">{row.rounds}</td>
                      <td className="num">{row.winRatePct}%</td>
                      <td className="num">{row.avgCredits.toLocaleString()}</td>
                      <td className="num">{row.operatorRounds}</td>
                      <td className="num">{row.odinRounds}</td>
                      <td className="num">{row.avgFirstContactSec}s</td>
                      <td className={`mono ${sampleClass(row.confidence.level)}`}>
                        {row.confidence.label}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}

        {activeTab === 'weapons' && (
          <>
            <div className="split-two">
              {(['OPERATOR', 'ODIN'] as const).map((weaponKey) => {
                const wp = summary.weaponProfiles.find((p) => p.weapon === weaponKey);
                return (
                  <section key={weaponKey}>
                    <h2 className="subhead">
                      {weaponKey === 'OPERATOR' ? 'Operator' : 'Odin'}
                      {wp && (
                        <small className={`mono ${sampleClass(wp.confidence.level)}`}>
                          {wp.confidence.label}
                        </small>
                      )}
                    </h2>
                    {!wp ? (
                      <p className="muted">No {weaponKey === 'OPERATOR' ? 'Op' : 'Odin'} rounds in this slice.</p>
                    ) : (
                      <>
                        <p className="mono" style={{ margin: '0 0 8px', fontSize: 12 }}>
                          buy rate {wp.buyRatePct}%, win {wp.winRatePct}%, avg creds {wp.avgEconWhenBought.toLocaleString()}
                        </p>

                        {wp.topHolders.map((h) => (
                          <div key={h.player} className="bar-row">
                            <span>{h.player}</span>
                            <div className="bar-track">
                              <div
                                className={`bar-fill ${weaponKey === 'OPERATOR' ? 'op' : 'odin'}`}
                                style={{ width: `${h.sharePct}%` }}
                              />
                            </div>
                            <span className="num">{h.rounds}r</span>
                          </div>
                        ))}

                        <table className="tbl compact" style={{ marginTop: 10 }}>
                          <thead>
                            <tr>
                              <th>Zone</th>
                              <th className="num">Rds</th>
                              <th className="num">Win%</th>
                              <th className="num">Contact</th>
                            </tr>
                          </thead>
                          <tbody>
                            {wp.topZones.map((z) => (
                              <tr key={z.zoneId}>
                                <td>{z.label}</td>
                                <td className="num">{z.rounds}</td>
                                <td className="num">{z.winRatePct}%</td>
                                <td className="num">{z.avgTimeSec}s</td>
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

            <div style={{ maxWidth: 520 }}>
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
          </>
        )}

        {activeTab === 'utility' && (
          <section className="main-cols">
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

            <div>
              <h2 className="subhead">Util counts</h2>
              {summary.utilityCounts.length === 0 ? (
                <p className="muted">No casts in this slice.</p>
              ) : (
                summary.utilityCounts.map((u) => {
                  const maxC = Math.max(1, summary.utilityCounts[0].count);
                  return (
                    <div key={u.kind} className="bar-row">
                      <span>{u.kind.toLowerCase()}</span>
                      <div className="bar-track">
                        <div
                          className={`bar-fill ${u.placeable ? '' : 'gray'}`}
                          style={{ width: `${(u.count / maxC) * 100}%` }}
                        />
                      </div>
                      <span className="num">{u.count}</span>
                    </div>
                  );
                })
              )}

              <h2 className="subhead" style={{ marginTop: 16 }}>By zone</h2>
              <table className="tbl compact">
                <thead>
                  <tr>
                    <th>Zone</th>
                    <th className="num">Casts</th>
                    <th className="num">Traps</th>
                    <th>Top</th>
                    <th className="num">Time</th>
                    <th className="num">Win%</th>
                    <th className="num">n</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.zoneClusters.map((z) => (
                    <tr key={z.zoneId}>
                      <td>{z.label}</td>
                      <td className="num">{z.utilityCount}</td>
                      <td className="num">{z.placeableCount}</td>
                      <td>{(z.dominantKind ?? '-').toLowerCase()}</td>
                      <td className="num">{z.avgCastTimeSec}s</td>
                      <td className="num">{z.winRatePct}%</td>
                      <td className={`num ${sampleClass(z.confidence.level)}`}>
                        {z.roundHits}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'prep' && (
          <PrepSheet summary={summary} filter={filter} dataSourceLabel={dataSourceLabel} />
        )}

        {activeTab === 'import' && (
          <section className="import-wrap">
            <h2 className="subhead">Load local round logs</h2>
            <p className="muted" style={{ margin: '4px 0 8px' }}>
              Files are parsed in the browser tab and never uploaded. GRID events only store cast position, not landing position for thrown util.
            </p>

            <div className="btn-row">
              <label className="btn">
                Choose .jsonl / .json
                <input
                  type="file"
                  accept=".jsonl,.json,.txt"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
                />
              </label>
              <button type="button" className="btn" onClick={() => setImportText(SAMPLE_GRID_SNIPPET)}>
                Paste sample
              </button>
              <button type="button" className="btn btn-primary" onClick={() => applyImportedText(importText)}>
                Parse
              </button>
              {dataSource === 'IMPORT' && (
                <button type="button" className="link-btn" onClick={restoreDemoData}>
                  back to demo
                </button>
              )}
            </div>

            <textarea
              className="import-ta"
              placeholder="Paste GRID jsonl lines or a BreakPoint JSON array here"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />

            {importError && <p className="warn-line">Error: {importError}</p>}

            {importReport && (
              <div style={{ marginTop: 10 }}>
                <p className="mono" style={{ margin: 0, fontSize: 12 }}>
                  Parsed {importReport.rounds.length} rounds from {importReport.eventsSeen} events ({importReport.linesParsed} lines, {importReport.formatDetected}).
                </p>
                {importReport.warnings.length > 0 && (
                  <ul className="muted" style={{ marginTop: 6 }}>
                    {importReport.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        )}

        <footer className="footer">
          <span>Demo mode uses 216 seeded sample rounds and 3 plain SVG layouts.</span>
          <span>MIT license, runs locally in browser</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
