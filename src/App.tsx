import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, Banknote, BriefcaseBusiness, Building2, ChevronRight, CircleDollarSign, Cpu, Gauge, History, LayoutDashboard, RefreshCw, ShieldAlert, Sparkles, Users, WalletCards } from "lucide-react";
import { registerWebMCPTools } from "./webmcp/registerTools";
import { runLocalDirectorCycle } from "./director/localCycle";
import { formatMoney, formatRunway } from "./game/engine";
import { useGameStore } from "./store/gameStore";
import type { DirectorAction, GameEvent, GameState, PlayerAction } from "./game/types";
import "./styles.css";

const actionCopy: Record<PlayerAction, { label: string; note: string; icon: typeof BriefcaseBusiness }> = {
  hire_engineer: { label: "Hire engineer", note: "+18 engineering capacity · $15K", icon: Users },
  invest_product: { label: "Invest in product", note: "+quality · −technical debt · $50K", icon: Cpu },
  pursue_customer: { label: "Pursue enterprise", note: "+sales capacity · $10K", icon: ArrowUpRight },
  reduce_spending: { label: "Reduce spending", note: "Protect runway · morale −3", icon: WalletCards },
  raise_capital: { label: "Raise capital", note: "+$500K · −8% founder ownership", icon: CircleDollarSign },
  reject_financing: { label: "Reject financing", note: "+control · +risk tolerance", icon: ShieldAlert },
  increase_compensation: { label: "Increase compensation", note: "Protect engineering retention", icon: Banknote },
  layoff: { label: "Lay off one person", note: "Reduce burn · morale −12", icon: Users },
};

const formatQuarter = (time: { year: number; quarter: number }) => `Y${time.year} Q${time.quarter}`;

function Metric({ label, value, detail, tone = "" }: { label: string; value: string; detail?: string; tone?: string }) {
  return <div className={`metric ${tone}`}><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>;
}

function App() {
  const game = useGameStore();
  const [mcpSupported, setMcpSupported] = useState(false);

  useEffect(() => {
    const result = registerWebMCPTools();
    setMcpSupported(result.supported);
  }, []);

  const activeEmployees = game.employees.filter((employee) => employee.status === "employee");
  const activeCustomers = game.customers.filter((customer) => customer.status !== "churned");
  const openThreads = game.threads.filter((thread) => thread.status !== "resolved");
  const pendingEvent = game.pendingEvents.find((event) => event.status === "pending");
  const latestHistory = game.history.slice(0, 7);
  const runwayDetail = formatRunway(game.company);
  const toolActivity = game.toolActivity;
  const health = useMemo(() => Math.round((game.company.productQuality + game.company.morale + game.company.reputation) / 3), [game.company]);

  const advanceGame = () => {
    game.advance();
    window.setTimeout(() => void runLocalDirectorCycle(), 40);
  };

  const doAction = (action: PlayerAction) => game.playerAction(action);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">↗</span><div><strong>VENTURE<span>//</span>SHIFT</strong><small>AI-DIRECTED BUSINESS SIMULATION</small></div></div>
        <div className="topbar-center"><span className="eyebrow">COMPANY / {game.company.industry.toUpperCase()}</span><strong>{game.company.name}</strong></div>
        <div className="topbar-right"><div className="status-pill"><i /> {mcpSupported ? "WEBMCP CONNECTED" : "LOCAL DIRECTOR ADAPTER"}</div><span className="period">{formatQuarter(game.time)}</span><button className="icon-button" onClick={game.reset} title="Start a new company"><RefreshCw size={16} /></button></div>
      </header>

      <section className="subbar">
        <nav><button className="nav-active"><LayoutDashboard size={15} /> Company</button><button><Users size={15} /> Team <em>{activeEmployees.length}</em></button><button><BriefcaseBusiness size={15} /> Market</button><button><History size={15} /> History</button></nav>
        <div className="view-toggle"><button className={game.view === "ceo" ? "selected" : ""} onClick={() => game.setView("ceo")}>CEO VIEW</button><button className={game.view === "director" ? "selected" : ""} onClick={() => game.setView("director")}>DIRECTOR VIEW</button></div>
      </section>

      {game.status !== "active" && <div className="terminal-banner"><Sparkles size={18} /><div><strong>{game.status === "acquired" ? "MERIDIAN HAS BEEN ACQUIRED" : "RUNWAY EXHAUSTED"}</strong><span>{game.status === "acquired" ? "The company becomes part of a larger system. Start a new run to make a different future." : "The engine reached a terminal state. Start a new run and make a different set of calls."}</span></div><button onClick={game.reset}>START NEW RUN</button></div>}

      <section className="dashboard-grid">
        <div className="main-column">
          <div className="hero-row"><div><span className="eyebrow">THE COMPANY WORLD</span><h1>{game.company.name}</h1><p>{game.company.stage.replace("_", " ").toUpperCase()} · {game.company.industry}</p></div><div className="health-chip"><Gauge size={17} /><span>COMPANY HEALTH</span><strong>{health}</strong></div></div>
          <div className="world-card">
            <div className="world-grid">
              <div className="world-node central"><span className="node-icon"><Building2 size={19} /></span><strong>MERIDIAN</strong><small>YOUR COMPANY</small><b>{formatMoney(game.company.valuation)} valuation</b></div>
              <div className="world-node node-top"><span className="node-icon purple"><Cpu size={17} /></span><strong>PRODUCT</strong><small>HELIX PLATFORM</small><b>{game.company.productQuality} quality</b></div>
              <div className="world-node node-left"><span className="node-icon blue"><Users size={17} /></span><strong>TEAM</strong><small>{activeEmployees.length} PEOPLE</small><b>{game.company.morale} morale</b></div>
              <div className="world-node node-right"><span className="node-icon orange"><BriefcaseBusiness size={17} /></span><strong>MARKET</strong><small>{activeCustomers.length} CUSTOMERS</small><b>{game.market.sentiment} sentiment</b></div>
              <div className="world-node node-bottom"><span className="node-icon red"><ShieldAlert size={17} /></span><strong>ATLAS AI</strong><small>COMPETITOR</small><b>{game.competitors[0]?.threatLevel ?? 0} threat</b></div>
              <span className="connector line-a" /><span className="connector line-b" /><span className="connector line-c" /><span className="connector line-d" />
            </div>
            <div className="world-footer"><span><i className="legend-dot blue-dot" /> Internal actors</span><span><i className="legend-dot orange-dot" /> External actors</span><span><i className="legend-dot red-dot" /> Pressure</span></div>
          </div>

          <div className="section-heading"><div><span className="eyebrow">CEO DECISIONS</span><h2>What will you change?</h2></div><span className="muted">The engine calculates the consequences.</span></div>
          <div className="actions-grid">{(Object.keys(actionCopy) as PlayerAction[]).map((action) => { const item = actionCopy[action]; const Icon = item.icon; return <button key={action} className="action-card" onClick={() => doAction(action)} disabled={game.status !== "active" || Boolean(pendingEvent)}><span className="action-icon"><Icon size={17} /></span><span><strong>{item.label}</strong><small>{item.note}</small></span><ChevronRight size={15} /></button>; })}</div>

          {pendingEvent ? <EventCard event={pendingEvent} onResolve={game.resolve} /> : <button className="advance-button" onClick={advanceGame} disabled={game.status !== "active"}><span><Sparkles size={18} /> ADVANCE QUARTER</span><small>Let the world respond to your strategy <ChevronRight size={16} /></small></button>}
        </div>

        <aside className="side-column">
          {game.view === "ceo" ? <CEOView game={game} activeEmployees={activeEmployees.length} activeCustomers={activeCustomers.length} openThreads={openThreads.length} /> : <DirectorView game={game} toolActivity={toolActivity} />}
          <section className="side-panel history-panel"><div className="panel-title"><span><History size={16} /> COMPANY HISTORY</span><small>{game.history.length} entries</small></div>{latestHistory.map((entry) => <div className="history-item" key={entry.id}><span>{`Y${entry.year} Q${entry.quarter}`}</span><p>{entry.summary}</p></div>)}<div className="history-rule" /></section>
        </aside>
      </section>
      <footer className="footer"><span>VENTURE//SHIFT <i>v0.1</i></span><span>SIMULATION SUPPLIES REALITY · CEO SUPPLIES STRATEGY · AGENT SUPPLIES EMERGENCE</span><span>{game.metadata.gameId.slice(0, 8)} / LOCAL SAVE</span></footer>
    </main>
  );
}

function CEOView({ game, activeEmployees, activeCustomers, openThreads }: { game: GameState; activeEmployees: number; activeCustomers: number; openThreads: number }) {
  return <><section className="metric-panel"><div className="panel-title"><span><WalletCards size={16} /> COMPANY SNAPSHOT</span><small>LIVE ENGINE STATE</small></div><div className="metric-grid"><Metric label="CASH" value={formatMoney(game.company.cash)} tone={game.company.cash < 500000 ? "warning" : ""} /><Metric label="MONTHLY REVENUE" value={formatMoney(game.company.monthlyRevenue)} /><Metric label="RUNWAY" value={formatRunway(game.company)} tone={game.company.cash < 500000 ? "warning" : ""} /><Metric label="HEADCOUNT" value={String(activeEmployees)} detail={`${activeCustomers} active customers`} /></div></section><section className="side-panel pressure-panel"><div className="panel-title"><span><Activity size={16} /> LIVE PRESSURES</span><small>{openThreads} OPEN</small></div>{game.threads.slice(0, 4).map((thread) => <div className="pressure" key={thread.id}><div><strong>{thread.title}</strong><span>{thread.summary}</span></div><b>{thread.importance}</b></div>)}</section></>;
}

function DirectorView({ game, toolActivity }: { game: GameState; toolActivity: DirectorAction[] }) {
  const metrics = [["PRODUCT FOCUS", game.behavior.productFocus], ["RISK TOLERANCE", game.behavior.riskTolerance], ["EMPLOYEE LOYALTY", game.behavior.employeeLoyalty], ["GROWTH AGGRESSION", game.behavior.growthAggression], ["CONTROL PREFERENCE", game.behavior.controlPreference]];
  return <><section className="director-panel"><div className="director-label"><span className="pulse" /> AI DIRECTOR</div><h2>Company interpretation</h2><p className="interpretation">{game.director.interpretation}</p><div className="budget-row"><span>DIRECTOR BUDGET</span><strong>{game.director.budget}<small> / 100</small></strong></div><div className="budget-track"><i style={{ width: `${game.director.budget}%` }} /></div><p className="rationale">Bounded agency keeps every intervention inside the simulation's rules.</p></section><section className="side-panel behavior-panel"><div className="panel-title"><span><Gauge size={16} /> CEO BEHAVIOR</span><small>DERIVED · NOT EDITABLE</small></div>{metrics.map(([label, value]) => <div className="behavior-row" key={label as string}><span>{label}</span><b>{value as number}</b><div><i style={{ width: `${value}%` }} /></div></div>)}</section><section className="side-panel activity-panel"><div className="panel-title"><span><Activity size={16} /> WEBMCP ACTIVITY</span><small>ACTUAL CALLS</small></div>{toolActivity.length ? toolActivity.slice(0, 6).map((activity) => <div className="tool-item" key={activity.id}><span className={activity.result === "success" ? "tool-ok" : "tool-rejected"}>{activity.result === "success" ? "✓" : "!"}</span><div><code>{activity.toolName}()</code><small>{activity.summary}</small></div></div>) : <div className="empty-activity">Advance a quarter to let the Director inspect the world.</div>}</section></>;
}

function EventCard({ event, onResolve }: { event: GameEvent; onResolve: (id: string, choice: string) => void }) {
  return <section className={`event-card ${event.severity}`}><div className="event-kicker"><Sparkles size={14} /> AI DIRECTOR / WORLD UPDATED <span>{event.kind.replace("_", " ")}</span></div><h2>{event.title}</h2><p>{event.description}</p><div className="event-choices">{event.choices?.map((choice) => <button key={choice.id} onClick={() => onResolve(event.id, choice.id)}><strong>{choice.label}</strong><small>{choice.description}</small><ChevronRight size={15} /></button>)}</div></section>;
}

export default App;
