import { Printer } from 'lucide-react';
import { MAP_BY_ID } from '../data/maps';
import type { AnalysisSummary, FilterState } from '../types';

interface PrepSheetProps {
  summary: AnalysisSummary;
  filter: FilterState;
  dataSourceLabel: string;
}

export function PrepSheet({ summary, filter, dataSourceLabel }: PrepSheetProps) {
  const mapName =
    filter.mapId === 'ALL' ? 'All schematics (combined)' : (MAP_BY_ID[filter.mapId]?.name ?? filter.mapId);
  const topCalls = summary.tendencies.slice(0, 3);
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="prep-wrap">
      <div className="prep-toolbar no-print">
        <div>
          <strong>Match-Day Prep Card</strong>
          <span className="muted"> One-page printable briefing generated strictly from the active filter slice.</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={15} />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <article className="prep-sheet">
        <header className="prep-sheet-head">
          <div>
            <div className="prep-kicker">BREAKPOINT SCOUTING BRIEF · {dataSourceLabel.toUpperCase()}</div>
            <h2 className="prep-title">{filter.team}</h2>
            <p className="muted prep-meta">
              Map: {mapName} | Side: {filter.side} | Econ: {filter.econ} | Weapon: {filter.weapon} | Generated {dateStr}
            </p>
          </div>
          <div className="prep-sample-box">
            <div className="prep-sample-num">{summary.totalRounds}</div>
            <div className="prep-sample-lbl">Rounds sampled</div>
            <span className={`conf-badge conf-${summary.confidence.level.toLowerCase()}`}>
              {summary.confidence.label}
            </span>
          </div>
        </header>

        <section className="prep-kpi-row">
          <div>
            <span className="prep-stat-lbl">Round win rate</span>
            <strong className="prep-stat-val">{summary.winRatePct}%</strong>
          </div>
          <div>
            <span className="prep-stat-lbl">Avg first contact</span>
            <strong className="prep-stat-val">{summary.avgFirstContactSec}s</strong>
          </div>
          <div>
            <span className="prep-stat-lbl">First death rate</span>
            <strong className="prep-stat-val">{summary.firstDeathRatePct}%</strong>
          </div>
          <div>
            <span className="prep-stat-lbl">Operator / Odin rounds</span>
            <strong className="prep-stat-val">
              {summary.operatorRounds} / {summary.odinRounds}
            </strong>
          </div>
        </section>

        <section className="prep-section">
          <h3>Top 3 Counter-Calls</h3>
          {topCalls.length === 0 ? (
            <p className="muted">Not enough rounds in this slice to generate counter-calls.</p>
          ) : (
            <ol className="prep-calls">
              {topCalls.map((t) => (
                <li key={t.id} className="prep-call-item">
                  <div className="prep-call-head">
                    <strong>{t.title}</strong>
                    <span className={`conf-badge conf-${t.confidence.level.toLowerCase()}`}>
                      {t.confidence.label}
                    </span>
                  </div>
                  <div className="prep-call-action">
                    <strong>Call:</strong> {t.counterCall}
                  </div>
                  <div className="prep-call-meta">
                    Win rate in pattern: {t.winRatePct}% (baseline {t.baselineWinPct}%, delta {t.winDeltaPct >= 0 ? '+' : ''}
                    {t.winDeltaPct} pts). Caveat: {t.caveat}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="prep-two-col">
          <div>
            <h3>Operator &amp; Odin Watchlist</h3>
            {summary.weaponProfiles.length === 0 ? (
              <p className="muted">No Operator or Odin rounds recorded in current filter.</p>
            ) : (
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Weapon</th>
                    <th>Holder</th>
                    <th>Top Zone</th>
                    <th>Win %</th>
                    <th>Sample</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.weaponProfiles.map((wp) => (
                    <tr key={wp.weapon}>
                      <td>{wp.weapon}</td>
                      <td>{wp.topHolders[0]?.player ?? 'n/a'}</td>
                      <td>{wp.topZones[0]?.label ?? 'n/a'}</td>
                      <td className="mono">{wp.winRatePct}%</td>
                      <td>
                        <span className={`conf-badge conf-${wp.confidence.level.toLowerCase()}`}>
                          n={wp.roundsBought}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h3>Economy Snapshot</h3>
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>Tier</th>
                  <th>Rounds</th>
                  <th>Win %</th>
                  <th>Avg Credits</th>
                  <th>Op/Odin</th>
                </tr>
              </thead>
              <tbody>
                {summary.econRows.map((row) => (
                  <tr key={row.tier}>
                    <td>{row.tier}</td>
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

        <footer className="prep-footer">
          <span>
            Note: Confidence tags warn when n &lt; 8 (LOW) or n = 8..14 (MOD). Confirm live HUD economy and team defaults before committing timeouts.
          </span>
          <span>BreakPoint · Local browser analytics</span>
        </footer>
      </article>
    </div>
  );
}
