import { MAP_BY_ID } from '../data/maps';
import type { AnalysisSummary, FilterState } from '../types';

interface PrepSheetProps {
  summary: AnalysisSummary;
  filter: FilterState;
  dataSourceLabel: string;
}

export function PrepSheet({ summary, filter, dataSourceLabel }: PrepSheetProps) {
  const mapName =
    filter.mapId === 'ALL' ? 'all maps' : (MAP_BY_ID[filter.mapId]?.name ?? filter.mapId);
  const topCalls = summary.tendencies.slice(0, 3);
  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="sheet-wrap">
      <div className="sheet-actions no-print">
        <span className="quiet-note">Formatted to fit one printed page or PDF.</span>
        <button type="button" className="btn btn-dark" onClick={() => window.print()}>
          Print sheet
        </button>
      </div>

      <article className="sheet">
        <header className="sheet-head">
          <div>
            <h2>{filter.team}</h2>
            <p className="sheet-sub">
              {mapName} · {filter.side.toLowerCase()} · {filter.econ === 'ALL' ? 'all buys' : `${filter.econ.toLowerCase()} buy`} · {dataSourceLabel} · {dateStr}
            </p>
          </div>
          <div className="sheet-n mono">
            {summary.totalRounds} rds
            <div className={`sample-txt sample-${summary.confidence.level.toLowerCase()}`}>
              {summary.confidence.level === 'LOW' ? 'thin sample' : summary.confidence.level === 'MODERATE' ? 'decent sample' : 'solid sample'}
            </div>
          </div>
        </header>

        <div className="stat-line" style={{ marginTop: 10 }}>
          <span><strong>{summary.winRatePct}%</strong> win ({summary.wins}-{summary.totalRounds - summary.wins})</span>
          <span><strong>{summary.avgFirstContactSec}s</strong> avg contact</span>
          <span><strong>{summary.firstDeathRatePct}%</strong> first death</span>
          <span><strong>{summary.operatorRounds}</strong> Op / <strong>{summary.odinRounds}</strong> Odin</span>
        </div>

        <section className="sheet-block">
          <h3>Things to call against them</h3>
          {topCalls.length === 0 ? (
            <p className="quiet-note">Nothing here yet. Widen your filters.</p>
          ) : (
            <ol className="sheet-list">
              {topCalls.map((t) => (
                <li key={t.id}>
                  <div className="note-head">
                    <strong>{t.title}</strong>
                    <span className={`mono sample-txt sample-${t.confidence.level.toLowerCase()}`}>
                      {t.confidence.label}
                    </span>
                  </div>
                  <p className="note-call">{t.counterCall}</p>
                  <p className="note-meta">
                    {t.winRatePct}% win vs {t.baselineWinPct}% overall ({t.winDeltaPct >= 0 ? '+' : ''}
                    {t.winDeltaPct}). {t.caveat}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="sheet-cols">
          <div>
            <h3>Op / Odin</h3>
            {summary.weaponProfiles.length === 0 ? (
              <p className="quiet-note">None in this slice.</p>
            ) : (
              <table className="tbl compact">
                <thead>
                  <tr>
                    <th>Gun</th>
                    <th>Player</th>
                    <th>Zone</th>
                    <th>Win%</th>
                    <th>n</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.weaponProfiles.map((wp) => (
                    <tr key={wp.weapon}>
                      <td>{wp.weapon === 'OPERATOR' ? 'Op' : 'Odin'}</td>
                      <td>{wp.topHolders[0]?.player ?? '-'}</td>
                      <td>{wp.topZones[0]?.label ?? '-'}</td>
                      <td className="mono">{wp.winRatePct}%</td>
                      <td className="mono">{wp.roundsBought}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h3>Buys</h3>
            <table className="tbl compact">
              <thead>
                <tr>
                  <th>Buy</th>
                  <th>Rds</th>
                  <th>Win%</th>
                  <th>Avg $</th>
                  <th>Op/Od</th>
                </tr>
              </thead>
              <tbody>
                {summary.econRows.map((row) => (
                  <tr key={row.tier}>
                    <td>{row.tier.toLowerCase()}</td>
                    <td className="mono">{row.rounds}</td>
                    <td className="mono">{row.winRatePct}%</td>
                    <td className="mono">{row.avgCredits.toLocaleString()}</td>
                    <td className="mono">
                      {row.operatorRounds}/{row.odinRounds}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="sheet-foot">
          Check live HUD creds before locking calls. Anything under 8 rounds is flagged as thin.
        </footer>
      </article>
    </div>
  );
}
