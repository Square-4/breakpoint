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
    <div>
      <div className="sheet-actions">
        <span className="muted">Fits one page when printed or saved to PDF.</span>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <article className="sheet">
        <header className="sheet-top">
          <div>
            <h2>{filter.team}</h2>
            <div className="sheet-meta">
              {mapName}, {filter.side.toLowerCase()}, {filter.econ === 'ALL' ? 'all buys' : `${filter.econ.toLowerCase()} buy`}, {dataSourceLabel}, {dateStr}
            </div>
          </div>
          <div className="sheet-sample">
            {summary.totalRounds} rds
            <div className={`mono ${summary.confidence.level === 'LOW' ? 'c-low' : summary.confidence.level === 'MODERATE' ? 'c-ok' : 'c-high'}`} style={{ fontSize: 11.5, fontWeight: 400 }}>
              {summary.confidence.label}
            </div>
          </div>
        </header>

        <div className="summary-bar" style={{ borderBottom: 'none', paddingTop: 0 }}>
          <span>Win rate: <strong>{summary.winRatePct}%</strong> ({summary.wins}-{summary.totalRounds - summary.wins})</span>
          <span>First contact: <strong>{summary.avgFirstContactSec}s</strong></span>
          <span>First death: <strong>{summary.firstDeathRatePct}%</strong></span>
          <span>Op/Odin: <strong>{summary.operatorRounds}/{summary.odinRounds}</strong></span>
        </div>

        <h3 className="sheet-h">Main calls</h3>
        {topCalls.length === 0 ? (
          <p className="muted">No rounds match this filter.</p>
        ) : (
          <table className="tbl compact">
            <thead>
              <tr>
                <th>#</th>
                <th>Pattern</th>
                <th>What to call</th>
                <th className="num">Win%</th>
                <th>Sample</th>
              </tr>
            </thead>
            <tbody>
              {topCalls.map((t, i) => (
                <tr key={t.id}>
                  <td className="num">{i + 1}</td>
                  <td>
                    <strong>{t.title}</strong>
                    <div className="note-detail">{t.caveat}</div>
                  </td>
                  <td>{t.counterCall}</td>
                  <td className="num">{t.winRatePct}%</td>
                  <td className={`mono ${t.confidence.level === 'LOW' ? 'c-low' : t.confidence.level === 'MODERATE' ? 'c-ok' : 'c-high'}`}>
                    {t.confidence.label}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="sheet-two">
          <div>
            <h3 className="sheet-h">Op / Odin</h3>
            {summary.weaponProfiles.length === 0 ? (
              <p className="muted">None in this slice.</p>
            ) : (
              <table className="tbl compact">
                <thead>
                  <tr>
                    <th>Gun</th>
                    <th>Player</th>
                    <th>Zone</th>
                    <th className="num">Win%</th>
                    <th className="num">n</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.weaponProfiles.map((wp) => (
                    <tr key={wp.weapon}>
                      <td>{wp.weapon === 'OPERATOR' ? 'Op' : 'Odin'}</td>
                      <td>{wp.topHolders[0]?.player ?? '-'}</td>
                      <td>{wp.topZones[0]?.label ?? '-'}</td>
                      <td className="num">{wp.winRatePct}%</td>
                      <td className="num">{wp.roundsBought}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h3 className="sheet-h">Buys</h3>
            <table className="tbl compact">
              <thead>
                <tr>
                  <th>Buy</th>
                  <th className="num">Rds</th>
                  <th className="num">Win%</th>
                  <th className="num">Avg $</th>
                  <th className="num">Op/Od</th>
                </tr>
              </thead>
              <tbody>
                {summary.econRows.map((row) => (
                  <tr key={row.tier}>
                    <td>{row.tier.toLowerCase()}</td>
                    <td className="num">{row.rounds}</td>
                    <td className="num">{row.winRatePct}%</td>
                    <td className="num">{row.avgCredits.toLocaleString()}</td>
                    <td className="num">
                      {row.operatorRounds}/{row.odinRounds}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="sheet-foot">
          Check live HUD creds before calling anti-ecos. Anything under 8 rounds is marked low.
        </footer>
      </article>
    </div>
  );
}
