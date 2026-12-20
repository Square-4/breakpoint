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
    <div className="page">
      <header className="masthead">
        <div className="masthead-left">
          <h1 className="site-title">BreakPoint</h1>
          <span className="site-tagline">quick Valorant scouting notes from round data</span>
        </div>
        <div className="data-note">
          {dataSourceLabel} ({dataset.length} rds)
          {dataSource === 'IMPORT' && (
            <button type="button" className="text-btn" onClick={restoreDemoData}>
              back to demo
            </button>
          )}
        </div>
      </header>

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
          Op &amp; Odin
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

      <section className="filters" aria-label="Filters">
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

        <button type="button" className="text-btn" onClick={resetFilters}>
          reset
        </button>
      </section>

      {activeTab !== 'import' && (
        <div className="stat-line">
          <span>
            <strong>{summary.totalRounds}</strong> rds
          </span>
          <span>
            <strong>
              {summary.wins}-{summary.totalRounds - summary.wins}
            </strong>{' '}
            ({summary.winRatePct}%)
          </span>
          <span>
            <strong>{summary.avgFirstContactSec}s</strong> avg contact
          </span>
          <span>
            <strong>{summary.firstDeathRatePct}%</strong> first death
          </span>
          <span>
            <strong>{summary.operatorRounds}</strong> Op / <strong>{summary.odinRounds}</strong> Odin
          </span>
          <span>
            <strong>{summary.placeableSharePct}%</strong> traps/walls
          </span>
          {filter.zoneId && (
            <button
              type="button"
              className="text-btn"
              onClick={() => setFilter((f) => ({ ...f, zoneId: null }))}
            >
              clear zone ({filter.zoneId.toLowerCase()})
            </button>
          )}
        </div>
      )}

      {summary.lowSampleWarningCount > 0 && activeTab !== 'import' && (
        <p className="thin-flag">
          Heads up: {summary.lowSampleWarningCount} note{summary.lowSampleWarningCount === 1 ? ' has' : 's have'} fewer than 8 rounds. Take thin samples lightly.
        </p>
      )}

      {activeTab === 'overview' && (
        <>
          <section className="two-col">
            <TacticalMap
              mapId={filter.mapId}
              rounds={filteredRounds}
              zoneClusters={summary.zoneClusters}
              selectedZoneId={filter.zoneId}
              utilityFilter={filter.utilityKind}
              onSelectZone={(zoneId) => setFilter((f) => ({ ...f, zoneId }))}
            />

            <div>
              <div className="section-head">
                <h2>Scouting notes</h2>
                <span className="quiet-note">sorted by sample &amp; win swing</span>
              </div>

              {summary.tendencies.length === 0 ? (
                <p className="quiet-note">Nothing matches this filter. Try resetting.</p>
              ) : (
                <ul className="notes-list">
                  {summary.tendencies.map((t) => (
                    <li key={t.id} className="note-row">
                      <div className="note-head">
                        <span className={`note-title note-title-${t.category.toLowerCase()}`}>
                          {t.title}
                        </span>
                        <span className={`mono sample-txt sample-${t.confidence.level.toLowerCase()}`}>
                          {t.confidence.label}
                        </span>
                      </div>
                      <p className="note-call">{t.counterCall}</p>
                      <p className="note-meta">
                        <span className="mono">
                          {t.winRatePct}% vs {t.baselineWinPct}% (
                          <span className={t.winDeltaPct >= 0 ? 'delta-pos' : 'delta-neg'}>
                            {t.winDeltaPct >= 0 ? '+' : ''}
                            {t.winDeltaPct}
                          </span>
                          )
                        </span>
                        {t.avgTimeSec !== null ? ` · ~${t.avgTimeSec}s` : ''} · {t.caveat}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="tbl-section">
            <div className="section-head">
              <h2>By buy type</h2>
            </div>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Buy</th>
                  <th>Rds</th>
                  <th>Win%</th>
                  <th>Avg creds</th>
                  <th>Op</th>
                  <th>Odin</th>
                  <th>1st contact</th>
                  <th>Sample</th>
                </tr>
              </thead>
              <tbody>
                {summary.econRows.map((row) => (
                  <tr key={row.tier}>
                    <td>{row.tier.toLowerCase()}</td>
                    <td className="mono">{row.rounds}</td>
                    <td className="mono">{row.winRatePct}%</td>
                    <td className="mono">{row.avgCredits.toLocaleString()}</td>
                    <td className="mono">{row.operatorRounds}</td>
                    <td className="mono">{row.odinRounds}</td>
                    <td className="mono">{row.avgFirstContactSec}s</td>
                    <td className={`mono sample-txt sample-${row.confidence.level.toLowerCase()}`}>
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
          <div className="gun-cols">
            {(['OPERATOR', 'ODIN'] as const).map((weaponKey) => {
              const wp = summary.weaponProfiles.find((p) => p.weapon === weaponKey);
              return (
                <section key={weaponKey}>
                  <div className="section-head">
                    <h2>{weaponKey === 'OPERATOR' ? 'Operator' : 'Odin'}</h2>
                    {wp && (
                      <span className={`mono sample-txt sample-${wp.confidence.level.toLowerCase()}`}>
                        {wp.confidence.label}
                      </span>
                    )}
                  </div>
                  {!wp ? (
                    <p className="quiet-note">No {weaponKey === 'OPERATOR' ? 'Op' : 'Odin'} rounds here.</p>
                  ) : (
                    <>
                      <p className="mono" style={{ margin: '6px 0 12px', fontSize: 13 }}>
                        {wp.buyRatePct}% buy rate · {wp.winRatePct}% win · avg {wp.avgEconWhenBought.toLocaleString()} creds
                      </p>

                      {wp.topHolders.map((h) => (
                        <div key={h.player} className="bar-row">
                          <span>{h.player}</span>
                          <div className="bar-track">
                            <div
                              className={`bar-fill ${weaponKey === 'OPERATOR' ? 'op-bar' : 'odin-bar'}`}
                              style={{ width: `${h.sharePct}%` }}
                            />
                          </div>
                          <span className="mono">{h.rounds}r</span>
                        </div>
                      ))}

                      <table className="tbl compact" style={{ marginTop: 12 }}>
                        <thead>
                          <tr>
                            <th>Zone</th>
                            <th>Rds</th>
                            <th>Win%</th>
                            <th>Contact</th>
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
        </>
      )}

      {activeTab === 'utility' && (
        <section className="two-col">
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
            <div className="section-head">
              <h2>Util counts</h2>
            </div>
            {summary.utilityCounts.length === 0 ? (
              <p className="quiet-note">No casts in this filter.</p>
            ) : (
              summary.utilityCounts.map((u) => {
                const maxC = Math.max(1, summary.utilityCounts[0].count);
                return (
                  <div key={u.kind} className="bar-row">
                    <span>{u.kind.toLowerCase()}</span>
                    <div className="bar-track">
                      <div
                        className={`bar-fill ${u.placeable ? '' : 'muted-bar'}`}
                        style={{ width: `${(u.count / maxC) * 100}%` }}
                      />
                    </div>
                    <span className="mono">{u.count}</span>
                  </div>
                );
              })
            )}

            <div className="section-head" style={{ marginTop: 22 }}>
              <h2>By zone</h2>
            </div>
            <table className="tbl compact">
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Casts</th>
                  <th>Traps</th>
                  <th>Top</th>
                  <th>Time</th>
                  <th>Win%</th>
                  <th>n</th>
                </tr>
              </thead>
              <tbody>
                {summary.zoneClusters.map((z) => (
                  <tr key={z.zoneId}>
                    <td>{z.label}</td>
                    <td className="mono">{z.utilityCount}</td>
                    <td className="mono">{z.placeableCount}</td>
                    <td>{(z.dominantKind ?? '-').toLowerCase()}</td>
                    <td className="mono">{z.avgCastTimeSec}s</td>
                    <td className="mono">{z.winRatePct}%</td>
                    <td className={`mono sample-txt sample-${z.confidence.level.toLowerCase()}`}>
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
        <section className="import-box">
          <div className="section-head">
            <h2>Load your own round logs</h2>
          </div>
          <p className="quiet-note" style={{ marginTop: 6 }}>
            Everything parses in this tab. Nothing is uploaded anywhere. Raw GRID files give cast location, not exact landing spot, so thrown util plots where the player threw it from.
          </p>

          <div className="btn-row">
            <label className="btn">
              Pick .jsonl / .json
              <input
                type="file"
                accept=".jsonl,.json,.txt"
                style={{ display: 'none' }}
                onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
              />
            </label>
            <button type="button" className="btn" onClick={() => setImportText(SAMPLE_GRID_SNIPPET)}>
              Paste sample lines
            </button>
            <button type="button" className="btn btn-dark" onClick={() => applyImportedText(importText)}>
              Parse
            </button>
            {dataSource === 'IMPORT' && (
              <button type="button" className="text-btn" onClick={restoreDemoData}>
                back to demo
              </button>
            )}
          </div>

          <textarea
            className="import-textarea"
            placeholder="Paste GRID Series Events JSONL lines or a JSON array of rounds..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />

          {importError && <p className="thin-flag">Error: {importError}</p>}

          {importReport && (
            <div style={{ marginTop: 12 }}>
              <p className="mono" style={{ margin: 0, fontSize: 12.5 }}>
                Read {importReport.rounds.length} rounds from {importReport.eventsSeen} events ({importReport.linesParsed} lines, {importReport.formatDetected}).
              </p>
              {importReport.warnings.length > 0 && (
                <ul className="quiet-note" style={{ marginTop: 6 }}>
                  {importReport.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      <footer className="page-foot">
        <span>Demo data uses 216 fake rounds and 3 simple box layouts (no Riot art or match files included).</span>
        <span>MIT · runs locally in browser</span>
      </footer>
    </div>
  );
}

export default App;
