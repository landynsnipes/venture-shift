import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, Banknote, BriefcaseBusiness, Building2, ChevronRight, CircleDollarSign, Cpu, Gauge, History, LayoutDashboard, RefreshCw, ShieldAlert, Sparkles, Users, WalletCards } from "lucide-react";
import { registerWebMCPTools } from "./webmcp/registerTools";
import { runLocalDirectorCycle } from "./director/localCycle";
import { formatMoney, formatRunway } from "./game/engine";
import { useGameStore } from "./store/gameStore";
import type { AfterActionReview, DirectorAction, GameEvent, GameState, PlayerAction } from "./game/types";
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
  const [mcpStatus, setMcpStatus] = useState<"checking" | "connected" | "fallback" | "error">("checking");

  useEffect(() => {
    void registerWebMCPTools().then((result) => {
      setMcpStatus(result.supported ? "connected" : result.error ? "error" : "fallback");
    });
  }, []);

  const activeEmployees = game.employees.filter((employee) => employee.status === "employee");
  const activeCustomers = game.customers.filter((customer) => customer.status !== "churned");
  const openThreads = game.threads.filter((thread) => thread.status !== "resolved");
  const pendingEvent = game.pendingEvents.find((event) => event.status === "pending");
  const latestHistory = game.history.slice(0, 7);
  const toolActivity = game.toolActivity;
  const health = useMemo(() => Math.round((game.company.productQuality + game.company.morale + game.company.reputation) / 3), [game.company]);

  if (game.review) return <ReviewScreen review={game.review} onReset={game.reset} />;

  const advanceGame = () => {
    game.advance();
    if (mcpStatus === "fallback" || mcpStatus === "error") window.setTimeout(() => void runLocalDirectorCycle(), 40);
  };

  const doAction = (action: PlayerAction) => game.playerAction(action);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">↗</span><div><strong>VENTURE<span>//</span>SHIFT</strong><small>AI-DIRECTED BUSINESS SIMULATION</small></div></div>
        <div className="topbar-center"><span className="eyebrow">COMPANY / {game.company.industry.toUpperCase()}</span><strong>{game.company.name}</strong></div>
        <div className="topbar-right"><div className={`status-pill ${mcpStatus === "error" ? "status-error" : ""}`}><i /> {mcpStatus === "connected" ? "WEBMCP CONNECTED" : mcpStatus === "checking" ? "CHECKING WEBMCP" : mcpStatus === "error" ? "WEBMCP REGISTRATION FAILED" : "LOCAL DIRECTOR ADAPTER"}</div><span className="period">{formatQuarter(game.time)}</span><button className="icon-button" onClick={game.reset} title="Start a new company"><RefreshCw size={16} /></button></div>
      </header>

      <section className="subbar">
        <nav><button className="nav-active"><LayoutDashboard size={15} /> Company</button><button><Users size={15} /> Team <em>{activeEmployees.length}</em></button><button><BriefcaseBusiness size={15} /> Market</button><button><History size={15} /> History</button></nav>
        <div className="view-toggle"><button className={game.view === "ceo" ? "selected" : ""} onClick={() => game.setView("ceo")}>CEO VIEW</button><button className={game.view === "director" ? "selected" : ""} onClick={() => game.setView("director")}>DIRECTOR VIEW</button></div>
      </section>

      {game.status !== "active" && <div className="terminal-banner"><Sparkles size={18} /><div><strong>{game.status === "acquired" ? "MERIDIAN HAS BEEN ACQUIRED" : "RUNWAY EXHAUSTED"}</strong><span>{game.status === "acquired" ? "The company becomes part of a larger system. Start a new run to make a different future." : "The engine reached a terminal state. Start a new run and make a different set of calls."}</span></div><button onClick={game.reset}>START NEW RUN</button></div>}

      <section className="dashboard-grid">
        <div className="main-column">
          <div className="hero-row"><div><span className="eyebrow">THE COMPANY WORLD</span><h1>{game.company.name}</h1><p>{game.company.stage.replace("_", " ").toUpperCase()} · {game.company.industry}</p></div><div className="health-chip"><Gauge size={17} /><span>COMPANY HEALTH</span><strong>{health}</strong></div></div>
          <section className="simulation-brief"><div className="brief-icon"><Sparkles size={17} /></div><div><span className="eyebrow">ADAPTIVE SIMULATION / REFERENCE IMPLEMENTATION</span><h2>Run Meridian through an evolving business environment.</h2><p>Your objective is not simply to maximize valuation. The engine evaluates how you make strategic decisions while the AI Director adapts the surrounding environment to your choices.</p></div></section>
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

          {pendingEvent ? <EventCard event={pendingEvent} onResolve={game.resolve} game={game} /> : <button className="advance-button" onClick={advanceGame} disabled={game.status !== "active"}><span><Sparkles size={18} /> ADVANCE QUARTER</span><small>Let the world respond to your strategy <ChevronRight size={16} /></small></button>}
          <button className="end-button" onClick={game.end} disabled={game.status !== "active"}>END SIMULATION &amp; REVIEW <ArrowUpRight size={14} /></button>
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
  const event = game.pendingEvents.find((candidate) => candidate.status === "pending");
  return <><section className="director-panel"><div className="director-label"><span className="pulse" /> AI DIRECTOR</div><h2>Company interpretation</h2><p className="interpretation">{game.director.interpretation}</p><div className="budget-row"><span>DIRECTOR BUDGET</span><strong>{game.director.budget}<small> / 100</small></strong></div><div className="budget-track"><i style={{ width: `${game.director.budget}%` }} /></div><p className="rationale">Bounded agency keeps every intervention inside the simulation's rules.</p></section><section className="side-panel behavior-panel"><div className="panel-title"><span><Gauge size={16} /> CEO BEHAVIOR</span><small>DERIVED · NOT EDITABLE</small></div>{metrics.map(([label, value]) => <div className="behavior-row" key={label as string}><span>{label}</span><b>{value as number}</b><div><i style={{ width: `${value}%` }} /></div></div>)}</section>{event && <EventRationale event={event} game={game} />}<section className="side-panel activity-panel"><div className="panel-title"><span><Activity size={16} /> WEBMCP ACTIVITY</span><small>ACTUAL CALLS</small></div>{toolActivity.length ? toolActivity.slice(0, 6).map((activity) => <div className="tool-item" key={activity.id}><span className={activity.result === "success" ? "tool-ok" : "tool-rejected"}>{activity.result === "success" ? "✓" : "!"}</span><div><code>{activity.toolName}()</code><small>{activity.summary}</small></div></div>) : <div className="empty-activity">Advance a quarter to let the Director inspect the world.</div>}</section></>;
}

function EventRationale({ event, game }: { event: GameEvent; game: GameState }) {
  const atlas = game.competitors[0];
  const runway = formatRunway(game.company);
  return <section className="side-panel rationale-panel"><div className="panel-title"><span><Sparkles size={16} /> WHY THIS EVENT EXISTS</span><small>VISIBLE SIGNALS</small></div><h3>{event.title}</h3><div className="signal-list"><span>Product focus <b>{game.behavior.productFocus}</b></span><span>CEO control <b>{game.behavior.controlPreference}</b></span><span>{atlas?.name ?? "Market"} capital <b>{atlas?.capitalStrength ?? game.market.sentiment}</b></span><span>Runway <b>{runway}</b></span></div><p>{String(event.metadata.rationale ?? "This event continues an existing simulation thread and responds to the current state.")}</p></section>;
}

function EventCard({ event, onResolve, game }: { event: GameEvent; onResolve: (id: string, choice: string) => void; game: GameState }) {
  return <section className={`event-card ${event.severity}`}><div className="event-kicker"><Sparkles size={14} /> AI DIRECTOR / WORLD UPDATED <span>{event.kind.replace("_", " ")}</span></div><h2>{event.title}</h2><p>{event.description}</p><div className="event-choices">{event.choices?.map((choice) => <button key={choice.id} onClick={() => onResolve(event.id, choice.id)}><strong>{choice.label}</strong><small>{choice.description}</small><ChevronRight size={15} /></button>)}</div><div className="event-signal-line"><span>WHY THIS EXISTS</span> {game.behavior.productFocus} product focus · {formatRunway(game.company)} runway · {game.threads.find((thread) => thread.status === "escalating")?.title ?? "existing thread"}</div></section>;
}

function scoreBand(score: number): string {
  if (score >= 80) return "Strong";
  if (score >= 60) return "Moderate";
  return "At risk";
}

function ReviewScreen({ review, onReset }: { review: AfterActionReview; onReset: () => void }) {
  const performance = [["Company survival", review.performance.survival], ["Growth", review.performance.growth], ["Financial discipline", review.performance.financialDiscipline], ["Employee outcomes", review.performance.employeeOutcomes], ["Customer outcomes", review.performance.customerOutcomes], ["Product execution", review.performance.productExecution]];
  const leadership = [["Risk tolerance", review.leadershipProfile.riskTolerance], ["Product focus", review.leadershipProfile.productFocus], ["Growth aggression", review.leadershipProfile.growthAggression], ["Employee loyalty", review.leadershipProfile.employeeLoyalty], ["Financial discipline", review.leadershipProfile.financialDiscipline], ["Customer focus", review.leadershipProfile.customerFocus], ["Innovation", review.leadershipProfile.innovation], ["Control preference", review.leadershipProfile.controlPreference]];
  return <main className="review-shell"><header className="review-topbar"><div className="brand"><span className="brand-mark">↗</span><div><strong>VENTURE<span>//</span>SHIFT</strong><small>ADAPTIVE SIMULATION REFERENCE IMPLEMENTATION</small></div></div><span className="review-outcome">{review.outcome.replace("_", " ").toUpperCase()}</span><button className="new-run-button" onClick={onReset}>START NEW RUN <RefreshCw size={14} /></button></header><div className="review-content"><div className="review-heading"><span className="eyebrow">AFTER ACTION REVIEW / {`Y${review.finalState.year} Q${review.finalState.quarter}`}</span><h1>What did your decisions create?</h1><p>The rules stayed deterministic. The scenario adapted around how you led Meridian Systems.</p></div><section className="review-metrics">{[["FINAL VALUATION", formatMoney(review.finalState.valuation)], ["ARR", formatMoney(review.finalState.annualRecurringRevenue)], ["EMPLOYEES", String(review.finalState.employees)], ["CUSTOMERS", String(review.finalState.customers)], ["FOUNDER OWNERSHIP", `${review.finalState.founderOwnership}%`], ["TEAM MORALE", String(review.finalState.morale)]].map(([label, value]) => <Metric key={label} label={label} value={value} />)}</section><div className="review-columns"><div><section className="review-panel"><div className="review-panel-title">PERFORMANCE <span>DETERMINISTIC OUTCOMES</span></div>{performance.map(([label, score]) => <div className="review-score" key={label}><div><span>{label}</span><b>{scoreBand(score as number)} <small>{score as number}</small></b></div><div className="score-track"><i style={{ width: `${score}%` }} /></div></div>)}</section><section className="review-panel"><div className="review-panel-title">HOW THE SCENARIO ADAPTED <span>CAUSE / EFFECT</span></div><p className="review-summary">{review.scenarioEvolution.summary}</p>{review.scenarioEvolution.causes.map((cause) => <div className="cause-card" key={cause.trigger}><strong>{cause.trigger}</strong><ChevronRight size={15} /><span>{cause.consequence}</span><small>{cause.evidence}</small></div>)}</section></div><div><section className="review-panel"><div className="review-panel-title">LEADERSHIP PROFILE <span>TRACKED FROM ACTIONS</span></div><div className="leadership-grid">{leadership.map(([label, score]) => <div className="leadership-score" key={label}><span>{label}</span><strong>{score}</strong><div><i style={{ width: `${score}%` }} /></div></div>)}</div></section><section className="review-panel"><div className="review-panel-title">CRITICAL DECISIONS <span>{review.criticalDecisions.length} SELECTED</span></div>{review.criticalDecisions.map((decision) => <div className="decision-item" key={decision.historyId}><span>{`Y${decision.year} Q${decision.quarter}`}</span><p>{decision.summary}</p></div>)}</section><section className="review-panel"><div className="review-panel-title">MAJOR SCENARIO EVENTS <span>{review.majorScenarioEvents.length}</span></div>{review.majorScenarioEvents.length ? review.majorScenarioEvents.map((event) => <div className="decision-item" key={event.id}><span>{`Y${event.year} Q${event.quarter}`}</span><p>{event.summary}</p></div>) : <p className="empty-review">No major Director event was needed for this run.</p>}</section></div></div><div className="review-footer"><Sparkles size={15} /><span><strong>ADAPTIVE SIMULATION</strong> VENTURE//SHIFT demonstrates how trusted rules and measurable outcomes can coexist with scenarios that respond to the participant.</span><button onClick={onReset}>RUN ANOTHER SCENARIO <ArrowUpRight size={14} /></button></div></div></main>;
}

export default App;
