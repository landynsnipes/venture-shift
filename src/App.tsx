import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, BriefcaseBusiness, Building2, Check, ChevronRight, Copy, Cpu, Gauge, Globe, Heart, History, Home, RefreshCw, Sparkles, Users, WalletCards } from "lucide-react";
import { registerWebMCPTools } from "./webmcp/registerTools";
import { directorPromptFor } from "./director/directorPrompt";
import { runLocalDirectorCycle } from "./director/localCycle";
import { cycleOutcome } from "./game/directorCycle";
import { availableActions, formatMoney } from "./game/engine";
import { actionSlot, actionsInSlot, DECISION_SECTIONS } from "./game/yearStart";
import { useGameStore } from "./store/gameStore";
import { displayCity, ENDING_AGE, LIFE_STAGE_MARKS, STARTING_AGE, stageForAge } from "./game/types";
import type { DirectorAction, GameEvent, GameState, PlayerAction } from "./game/types";
import { attentionBlurb, situationLines, trajectoryFor, worldHeldSteady } from "./game/yearNarrative";
import type { YearResolution } from "./game/yearNarrative";
import "./styles.css";

const IMPACT_LINE = "The same runtime can power strategy simulations, incident response exercises, cyber scenarios, crisis training, and other adaptive decision environments.";

const actionCopy: Record<PlayerAction, { label: string; outcome: string; cost: string; lock: string; tech: string; icon: typeof BriefcaseBusiness }> = {
  take_corporate: { label: "Take the corporate path", outcome: "Higher income and stability. Less freedom.", cost: "Stability up · freedom down", lock: "Corporate path · Income ↑ · Stability ↑ · Freedom ↓", tech: "Income floor rises · stability +10 · freedom −8 · career +8", icon: Building2 },
  join_startup: { label: "Join a startup", outcome: "Trade stability for ownership and upside.", cost: "Income may decrease", lock: "Startup · Income ↓ · Freedom ↑ · Stability ↓", tech: "Income −15% · stability −10 · freedom +8", icon: Sparkles },
  keep_job: { label: "Stay in your current job", outcome: "Keep pay and routine.", cost: "Slower career change", lock: "Current job · Stability ↑", tech: "Stability +4 · freedom +2", icon: BriefcaseBusiness },
  invest_skills: { label: "Invest in skills", outcome: "Open better jobs later.", cost: "Costs $1.5K", lock: "Skills · Skills ↑ · Cash ↓", tech: "Cash −$1,500 · skills +10 · career +3", icon: Cpu },
  build_side_project: { label: "Build a side project", outcome: "Build skills and opportunities outside work.", cost: "Costs free time", lock: "Side project · Skills ↑ · Free time ↓", tech: "Skills +6 · network +6 · freedom −8 · wellbeing −4", icon: Cpu },
  save_aggressively: { label: "Save aggressively", outcome: "Build a cash cushion.", cost: "Lifestyle tightens", lock: "Saving · Stability ↑ · Lifestyle ↓", tech: "Freedom −6 · stability +6 · extra savings this chapter", icon: WalletCards },
  move_city: { label: "Move to a new city", outcome: "Unlock new opportunities. Lose some stability.", cost: "Costs $2K", lock: "New city · Opportunity ↑ · Stability ↓", tech: "Cash −$2,000 · network +8 · stability −8", icon: Globe },
  prioritize_life: { label: "Prioritize life outside work", outcome: "Protect energy and time outside work.", cost: "Career slows", lock: "Life outside work · Wellbeing ↑ · Career ↓", tech: "Wellbeing +8 · freedom +6 · career −4", icon: Heart },
  start_business: { label: "Start a business", outcome: "More control. Less predictable pay.", cost: "Costs $4K", lock: "Own business · Freedom ↑ · Stability ↓", tech: "Cash −$4,000 · income −30% · freedom +10 · stability −12", icon: Sparkles },
  buy_home: { label: "Buy a home", outcome: "More stability. Less mobility.", cost: "Costs $15K down", lock: "Home · Stability ↑ · Mobility ↓", tech: "Cash −$15,000 · debt +$80,000 · equity $18,000", icon: Home },
  take_promotion: { label: "Take a promotion", outcome: "More pay and hours.", cost: "Freedom dips", lock: "Promotion · Income ↑ · Freedom ↓", tech: "Income +18% · career +8 · freedom −6", icon: ArrowUpRight },
};

const STAGE_MARKS = [...LIFE_STAGE_MARKS];

function formatAge(age: number) {
  return `AGE ${age}`;
}

function webmcpLabel(status: string) {
  if (status === "connected") return "WEBMCP CONNECTED";
  if (status === "checking") return "WEBMCP CHECKING";
  if (status === "error") return "WEBMCP ERROR";
  return "WEBMCP UNAVAILABLE";
}

function webmcpTone(status: string) {
  if (status === "connected") return "status-on";
  if (status === "checking") return "status-checking";
  return "status-off";
}

function WebMcpPill({ status }: { status: string }) {
  return (
    <div className={`status-pill ${webmcpTone(status)}`} title={status === "connected" ? "WebMCP host registered LIFE//SHIFT tools." : "No WebMCP host detected. Local resolve still works."}>
      <i /> {webmcpLabel(status)}
    </div>
  );
}

function copyFor(action: PlayerAction, game: GameState) {
  const item = actionCopy[action];
  const priorSkills = game.yearBaseline?.context.skillInvestCount ?? 0;
  const priorSaves = game.yearBaseline?.context.saveYearCount ?? 0;
  if (action === "invest_skills" && priorSkills > 0) {
    return { ...item, label: "Deepen your skills", outcome: "Specialize and qualify for better opportunities.", lock: "Specialization · Skills ↑ · Career ↑", tech: "Cash −$1,500 · skills +6 · career +6" };
  }
  if (action === "save_aggressively" && priorSaves > 0) {
    return { ...item, outcome: "Keep the habit. Extra savings get smaller as the cushion grows.", lock: "Saving · Smaller gains", tech: "Freedom −3 · stability +3 · smaller extra savings at year resolve" };
  }
  return item;
}

function ageBeat(game: GameState, year: number): string {
  if (year === game.time.age) return "You";
  if (year > game.time.age) return "";
  const marked = game.yearMarks?.find((mark) => mark.age === year);
  if (marked) return marked.beat;
  const top = game.history
    .filter((entry) => entry.age === year && entry.category !== "life")
    .sort((a, b) => b.importance - a.importance)[0];
  if (!top) return year === STARTING_AGE ? "Start" : "Lived";
  if (top.category === "director" || top.category === "world") return "World";
  if (top.category === "career") return "Work";
  if (top.category === "money") return "Money";
  if (top.category === "housing") return "Home";
  if (top.category === "network") return "People";
  if (/corporate|startup|job|promotion|business/i.test(top.summary)) return "Work";
  if (/skill/i.test(top.summary)) return "Skills";
  if (/move|city|Ridgeport|Harbor|Vesper|Kestrel/i.test(top.summary)) return "Move";
  if (/save|home|cash|debt/i.test(top.summary)) return "Money";
  if (/life outside|wellbeing/i.test(top.summary)) return "Life";
  return "Chose";
}

function reviewTitle(descriptor?: string) {
  const name = (descriptor ?? "life you built").replace(/^The /i, "");
  return `THE ${name.toUpperCase()}`;
}

function pressureRank(importance: number, type: string): string {
  if (importance >= 70) return "HIGH";
  if (importance >= 50) return "MODERATE";
  return type === "skills" || type === "entrepreneurial" ? "OPPORTUNITY" : "WATCH";
}

const attentionTitle: Record<string, string> = {
  "financial-independence": "Money",
  "career-momentum": "Work",
  "skill-opportunity": "Skills",
  "entrepreneurial-path": "Building something of your own",
  "geographic-mobility": "Where you live",
  "burnout-risk": "Energy and burnout",
  "housing-stability": "Home",
};

function Metric({ label, value, detail, tone = "" }: { label: string; value: string; detail?: string; tone?: string }) {
  return <div className={`metric ${tone}`}><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>;
}

function OpeningScreen({ onBegin }: { onBegin: () => void }) {
  return (
    <main className="opening-shell">
      <div className="opening-card">
        <div className="brand opening-brand"><strong>LIFE<span>//</span>SHIFT</strong><small>ADAPTIVE LIFE SIMULATION</small></div>
        <h1 className="opening-hero-title">PLAY YOUR DECISIONS<br />BEFORE YOU LIVE THEM.</h1>
        <p className="opening-hook">Make your choices. Live a chapter.<br />See a different life unfold.</p>
        <p className="opening-meta">AGE 18 → 60 · FOUR CHAPTERS</p>
        <button className="begin-button" onClick={onBegin}>BEGIN LIFE <ChevronRight size={16} /></button>
        <p className="opening-powered">POWERED BY WEBMCP / ADAPTIVE SIMULATION RUNTIME</p>
        <p className="opening-impact">{IMPACT_LINE}</p>
      </div>
    </main>
  );
}

function App() {
  const game = useGameStore();
  const [mcpStatus, setMcpStatus] = useState<"checking" | "connected" | "fallback" | "error">("checking");

  useEffect(() => {
    let cancelled = false;
    const tryRegister = async () => {
      for (let attempt = 0; attempt < 25 && !cancelled; attempt += 1) {
        const result = await registerWebMCPTools();
        if (cancelled) return;
        if (result.supported) {
          setMcpStatus("connected");
          return;
        }
        if (attempt >= 10) setMcpStatus(result.error ? "error" : "fallback");
        await new Promise((resolve) => window.setTimeout(resolve, 400));
      }
    };
    void tryRegister();
    return () => { cancelled = true; };
  }, []);

  const yearActions = game.yearActions ?? [];
  const openThreads = game.threads.filter((thread) => thread.status !== "resolved");
  const attention = [...openThreads].sort((a, b) => b.importance - a.importance).slice(0, 3);
  const pendingEvent = game.pendingEvents.find((event) => event.status === "pending");
  const latestHistory = game.history.slice(0, 7);
  const actions = availableActions(game);
  const cycle = game.director.currentCycle;
  const cycleOpen = cycle?.status === "pending" || cycle?.status === "evaluating";
  const atHorizon = game.time.age >= ENDING_AGE;
  const trajectory = trajectoryFor(game);
  const situation = situationLines(game);

  if (!game.hasBegun && !game.review) return <OpeningScreen onBegin={game.beginScenario} />;
  if (game.review) return <ReviewScreen review={game.review} onReset={game.reset} />;
  if (game.yearResolution) {
    return (
      <YearResolutionScreen
        game={game}
        resolution={game.yearResolution}
        mcpStatus={mcpStatus}
        onEnter={() => {
          if (game.time.age >= ENDING_AGE) game.end();
          else game.dismissResolution();
        }}
        onReset={game.reset}
      />
    );
  }

  const doAction = (action: PlayerAction) => {
    if (game.status !== "active" || pendingEvent || !actions.includes(action)) return;
    game.playerAction(action);
  };

  const selectedActions = new Set(yearActions);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><strong>LIFE<span>//</span>SHIFT</strong><small>ADAPTIVE LIFE SIMULATION</small></div>
        <div className="topbar-center"><span className="eyebrow">FICTIONAL LIFE · {displayCity(game.context.location).toUpperCase()}</span><strong>Same beginning. Different decisions. Different life.</strong></div>
        <div className="topbar-right">
          <WebMcpPill status={mcpStatus} />
          <span className="period">{formatAge(game.time.age)}</span>
          <button className="icon-button" onClick={game.reset} title="Start another life"><RefreshCw size={16} /></button>
        </div>
      </header>

      <section className="subbar">
        <div className="scenario-chip"><span className="eyebrow">HOW TO PLAY</span><strong>One work, growth, and life choice. They last this whole chapter.</strong></div>
        <div className="view-toggle">
          <button className={game.view === "life" ? "selected" : ""} onClick={() => game.setView("life")}>YOUR LIFE</button>
          <button className={game.view === "director" ? "selected" : ""} onClick={() => game.setView("director")}>DIRECTOR VIEW</button>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="main-column">
          <div className="hero-row">
            <div>
              <span className="eyebrow">YOUR LIFE</span>
              <h1>Age {game.time.age}</h1>
              {situation.map((line) => <p key={line}>{line}</p>)}
            </div>
            <div className={`trajectory-chip traj-${trajectory.toLowerCase()}`}>
              <span>TRAJECTORY</span>
              <strong>{trajectory}</strong>
            </div>
          </div>

          {game.view === "director" && (
            <section className="simulation-brief"><div className="brief-icon"><Sparkles size={17} /></div><div><span className="eyebrow">ADAPTIVE SIMULATION / WEBMCP</span><h2>Every chapter opens a bounded Director turn.</h2><p>You make life decisions that last a decade. The engine resolves money, career, and wellbeing. WebMCP then opens a Director Cycle so the agent can observe or intervene once.</p></div></section>
          )}

          <div className="company-status life-status">
            <Metric label="CASH" value={formatMoney(game.life.cash)} tone={game.life.cash < 1500 ? "warning" : ""} />
            <Metric label="INCOME" value={formatMoney(game.life.annualIncome)} />
            <Metric label="NET WORTH" value={formatMoney(game.life.netWorth)} />
            <Metric label="FREEDOM" value={`${game.life.freedom}`} />
            <Metric label="STABILITY" value={`${game.life.stability}`} />
            <Metric label="WELLBEING" value={`${game.life.wellbeing}`} />
          </div>

          {pendingEvent && <EventCard event={pendingEvent} onResolve={game.resolve} game={game} playerFacing={game.view === "life"} />}

          <div className="section-heading year-heading"><div><span className="eyebrow">THIS CHAPTER · {stageForAge(game.time.age)?.label ?? formatAge(game.time.age)}</span><h2>What are you going to do?</h2></div><small>One from each section. These choices stick until the next chapter.</small></div>
          {DECISION_SECTIONS.map((section) => {
            const sectionActions = actionsInSlot(actions, section.slot);
            if (sectionActions.length === 0) return null;
            const picked = yearActions.find((action) => actionSlot[action] === section.slot);
            return (
              <div className="decision-section" key={section.slot}>
                <div className="decision-section-head">
                  <div>
                    <span className="eyebrow">{section.title.toUpperCase()}</span>
                    <h3>{section.hint}</h3>
                  </div>
                  <small>{picked ? copyFor(picked, game).label : "PICK ONE"}</small>
                </div>
                <div className={`actions-grid${game.view === "life" ? " player-actions" : ""}`}>
                  {sectionActions.map((action) => {
                    const item = copyFor(action, game);
                    const Icon = item.icon;
                    const selected = selectedActions.has(action);
                    return (
                      <button key={action} className={`action-card${selected ? " selected" : ""}`} title={item.tech} onClick={() => doAction(action)} disabled={game.status !== "active" || Boolean(pendingEvent)}>
                        <span className="action-icon">{selected ? <Check size={17} /> : <Icon size={17} />}</span>
                        <span>
                          {selected && <em className="selected-flag">SELECTED</em>}
                          <strong>{item.label}</strong>
                          <small>{item.outcome}</small>
                          <b>{item.cost}</b>
                          <em className="action-tech">{item.tech}</em>
                        </span>
                        <ChevronRight size={15} />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="year-commit"><span>{DECISION_SECTIONS.map((section) => `${section.title.toUpperCase()} ${yearActions.some((action) => actionSlot[action] === section.slot) ? "✓" : "—"}`).join("   ")}</span></div>
          {atHorizon ? (
            <button className="advance-button" onClick={game.end}><span><Sparkles size={18} /> LIFE REVIEW</span><small>What life did you build? <ChevronRight size={16} /></small></button>
          ) : (
            <button className="advance-button" onClick={game.advance} disabled={game.status !== "active" || cycleOpen || Boolean(pendingEvent) || yearActions.length === 0}><span><Sparkles size={18} /> LIVE {stageForAge(game.time.age)?.label ?? "THIS CHAPTER"}</span><small>{yearActions.length === 0 ? "Choose at least one decision" : "These choices last this chapter"} <ChevronRight size={16} /></small></button>
          )}
          <button className="end-button" onClick={game.end} disabled={game.status !== "active"}>{atHorizon ? "OPEN LIFE REVIEW" : "END EARLY & REVIEW"} <ArrowUpRight size={14} /></button>

          <div className="section-heading compact"><div><h2>What needs your attention?</h2></div></div>
          <div className="attention-cards">
            {attention.map((thread) => (
              <div className={`attention-card rank-${pressureRank(thread.importance, thread.type).toLowerCase()}`} key={thread.id}>
                <strong>{game.view === "life" ? (attentionTitle[thread.id] ?? thread.title) : thread.title}</strong>
                <b>{pressureRank(thread.importance, thread.type)}</b>
                <span>{game.view === "life" ? attentionBlurb(thread) : thread.summary}</span>
              </div>
            ))}
          </div>

          <div className="section-heading compact"><div><span className="eyebrow">AGE {STARTING_AGE} → {ENDING_AGE}</span><h2>Your age map</h2></div></div>
          <div className="age-map">
            <div className="age-track">
              <i className="age-fill" style={{ width: `${((game.time.age - STARTING_AGE) / (ENDING_AGE - STARTING_AGE)) * 100}%` }} />
              {STAGE_MARKS.map((year) => {
                const now = year === game.time.age;
                const lived = year < game.time.age;
                return (
                  <div className={`age-year${now ? " now" : lived ? " lived" : " ahead"}`} key={year}>
                    <span className="age-dot" />
                    <strong>{year}</strong>
                    <small>{ageBeat(game, year)}</small>
                  </div>
                );
              })}
            </div>
            <div className="age-now-line">{game.context.jobLabel} · {displayCity(game.context.location)}</div>
            <div className="age-domains">
              <span><Cpu size={12} /> Skills {game.life.skills}</span>
              <span><Users size={12} /> Network {game.life.network}</span>
              <span><BriefcaseBusiness size={12} /> Career {game.life.career}</span>
              <span><WalletCards size={12} /> Money {formatMoney(game.life.netWorth)}</span>
              <span><Home size={12} /> {game.context.ownsHome ? "Home owned" : "No home yet"}</span>
              <span><Globe size={12} /> World {game.world.economy}</span>
            </div>
          </div>
        </div>

        <aside className="side-column">
          {game.view === "director" ? <DirectorView game={game} toolActivity={game.toolActivity} executionMode={mcpStatus === "connected" ? "WebMCP Host" : "Local Adapter"} /> : null}
          <section className="side-panel history-panel">
            <div className="panel-title"><span><History size={16} /> WHAT'S HAPPENED</span><small>{game.history.length}</small></div>
            {latestHistory.map((entry) => <div className="history-item" key={entry.id}><span>AGE {entry.age}</span><p>{entry.summary}</p></div>)}
            <div className="history-rule" />
          </section>
        </aside>
      </section>
      <footer className="footer"><span>LIFE//SHIFT</span><span className="footer-motto">RULES STAY DETERMINISTIC · CHOICES STAY HUMAN · THE WORLD STAYS ALIVE</span></footer>
    </main>
  );
}

function YearResolutionScreen({ game, resolution, mcpStatus, onEnter, onReset }: { game: GameState; resolution: YearResolution; mcpStatus: string; onEnter: () => void; onReset: () => void }) {
  const [copied, setCopied] = useState(false);
  const cycle = game.director.currentCycle;
  const outcome = cycleOutcome(cycle);
  const pending = game.pendingEvents.find((event) => event.status === "pending");
  const worldReady = cycle?.status === "complete" || Boolean(pending);
  const waitingOnDirector = !worldReady;
  const directorPrompt = directorPromptFor(resolution.fromAge, resolution.toAge, resolution.choices, cycle?.id);
  const worldEyebrow = pending || outcome === "intervened" ? "WORLD EVENT" : "WORLD STATE";
  const worldTitle = pending ? pending.title : outcome === "observe_only" ? "The world held steady" : cycle?.summary ? "The world responded" : "The world is responding";
  const worldBody = pending ? pending.description : worldReady ? worldHeldSteady(game) : "Paste the prompt below into ChatGPT so the Director can read this chapter and act once.";
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(directorPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><strong>LIFE<span>//</span>SHIFT</strong><small>ADAPTIVE LIFE SIMULATION</small></div>
        <div className="topbar-center"><span className="eyebrow">CHAPTER RESOLVED</span><strong>Age {resolution.fromAge} → {resolution.toAge}</strong></div>
        <div className="topbar-right">
          <WebMcpPill status={mcpStatus} />
          <button className="icon-button" onClick={onReset} title="Start another life"><RefreshCw size={16} /></button>
        </div>
      </header>
      <section className="resolution-shell">
        <span className="eyebrow">AGE {resolution.fromAge} → {resolution.toAge}</span>
        <h1>This chapter unfolded</h1>
        <div className="resolution-block">
          {(resolution.beats ?? []).length ? resolution.beats.map((beat) => (
            <div className="resolution-choice" key={beat.title}>
              <strong>{beat.title}</strong>
              <p>{beat.line}</p>
            </div>
          )) : <p>You let the chapter pass without a hard turn.</p>}
        </div>
        <div className={`resolution-world ${worldReady ? "ready" : "waiting"}`}>
          <span className="eyebrow">{worldEyebrow}</span>
          <h2>{worldTitle}</h2>
          <p>{worldBody}</p>
        </div>
        {waitingOnDirector && (
          <div className="resolution-block director-prompt">
            <span className="eyebrow">WHAT TO TELL CHATGPT</span>
            <h2>Copy this prompt</h2>
            <p>Paste it into ChatGPT so the Director can read this chapter and change the world at most once.</p>
            <pre>{directorPrompt}</pre>
            <div className="prompt-actions">
              <button className="prompt-copy" type="button" onClick={() => void copyPrompt()}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                <span>{copied ? "COPIED" : "COPY PROMPT"}</span>
              </button>
              {(mcpStatus === "fallback" || mcpStatus === "error") && (
                <button className="prompt-local" type="button" onClick={() => void runLocalDirectorCycle()}>
                  RESOLVE LOCALLY
                </button>
              )}
            </div>
          </div>
        )}
        {(resolution.changes ?? []).length > 0 && (
        <div className="resolution-block">
          <span className="eyebrow">WHAT CHANGED</span>
          <div className="resolution-changes">
            {resolution.changes.map((change) => (
              <div key={change.label}>
                <span>{change.label}</span>
                <strong>{change.from} → {change.to}{change.delta ? <em>({change.delta})</em> : null}</strong>
              </div>
            ))}
          </div>
        </div>
        )}
        <button className="advance-button" onClick={onEnter} disabled={!worldReady}>
          <span><Sparkles size={18} /> {resolution.toAge >= ENDING_AGE ? "OPEN LIFE REVIEW" : `ENTER AGE ${resolution.toAge}`}</span>
          <small>{worldReady ? "Continue this life" : "Waiting on the Director"} <ChevronRight size={16} /></small>
        </button>
      </section>
      <footer className="footer"><span>LIFE//SHIFT</span><span className="footer-motto">RULES STAY DETERMINISTIC · CHOICES STAY HUMAN · THE WORLD STAYS ALIVE</span></footer>
    </main>
  );
}

function DirectorView({ game, toolActivity, executionMode }: { game: GameState; toolActivity: DirectorAction[]; executionMode: string }) {
  const metrics = [["RISK TOLERANCE", game.profile.riskTolerance], ["CAREER AMBITION", game.profile.careerAmbition], ["FINANCIAL DISCIPLINE", game.profile.financialDiscipline], ["AUTONOMY", game.profile.autonomyPreference], ["STABILITY", game.profile.stabilityPreference], ["LEARNING", game.profile.learningOrientation], ["ENTREPRENEURIAL", game.profile.entrepreneurialDrive], ["MOBILITY", game.profile.mobility]];
  const event = game.pendingEvents.find((candidate) => candidate.status === "pending");
  const cycle = game.director.currentCycle;
  const outcome = cycleOutcome(cycle);
  return <>
    <section className="director-panel">
      <div className="director-label"><span className="pulse" /> AI DIRECTOR</div>
      <h2>Why the world is shifting</h2>
      <p className="interpretation">{game.director.interpretation}</p>
      <div className="budget-row"><span>DIRECTOR BUDGET</span><strong>{game.director.budget}<small> / 100</small></strong></div>
      <div className="budget-track"><i style={{ width: `${game.director.budget}%` }} /></div>
      <p className="rationale">The Director does not scrape the interface or rewrite arbitrary life state. WebMCP exposes structured simulation context and bounded world capabilities. The deterministic engine remains authoritative.</p>
      <p className="execution-mode">Execution mode: {executionMode}</p>
    </section>
    {cycle && <section className="side-panel cycle-panel"><div className="panel-title"><span><Sparkles size={16} /> DIRECTOR CYCLE</span><small>{cycle.id}</small></div><div className="cycle-facts"><span>State <b>{cycle.status === "complete" ? "COMPLETE" : cycle.status.toUpperCase()}</b></span><span>Outcome <b>{outcome === "intervened" ? "INTERVENED" : outcome === "observe_only" ? "OBSERVE ONLY" : outcome === "open" ? "AWAITING DIRECTOR" : "IDLE"}</b></span>{cycle.interventionTool && <span>Action <b>{cycle.interventionTool}</b></span>}{cycle.summary && <span className="cycle-summary">{cycle.summary}</span>}</div></section>}
    <section className="side-panel behavior-panel"><div className="panel-title"><span><Gauge size={16} /> DECISION PROFILE</span><small>DERIVED · NOT A DIAGNOSIS</small></div>{metrics.map(([label, value]) => <div className="behavior-row" key={label as string}><span>{label}</span><b>{value as number}</b><div><i style={{ width: `${value}%` }} /></div></div>)}</section>
    <section className="side-panel pressure-panel"><div className="panel-title"><span><Activity size={16} /> OPEN THREADS</span><small>{game.threads.filter((thread) => thread.status !== "resolved").length}</small></div>{game.threads.filter((thread) => thread.status !== "resolved").map((thread) => <div className="pressure" key={thread.id}><div><strong>{thread.title}</strong><span>{thread.summary}</span></div><b>{thread.importance}</b></div>)}</section>
    {event && <EventRationale event={event} game={game} />}
    <section className="side-panel activity-panel"><div className="panel-title"><span><Activity size={16} /> WEBMCP ACTIVITY</span><small>ACTUAL CALLS</small></div>{toolActivity.length ? toolActivity.slice(0, 6).map((activity) => <div className="tool-item" key={activity.id}><span className={activity.result === "success" ? "tool-ok" : "tool-rejected"}>{activity.result === "success" ? "✓" : "!"}</span><div><code>{activity.toolName}()</code><small>{activity.summary}</small></div></div>) : <div className="empty-activity">Advance a year. The Director Cycle, tool calls, and bounded intervention appear here.</div>}</section>
  </>;
}

function EventRationale({ event, game }: { event: GameEvent; game: GameState }) {
  return <section className="side-panel rationale-panel"><div className="panel-title"><span><Sparkles size={16} /> WHY THIS HAPPENED</span><small>WHAT THE AI SAW</small></div><h3>{event.title}</h3><div className="signal-list"><span>Autonomy <b>{game.profile.autonomyPreference}</b></span><span>Learning <b>{game.profile.learningOrientation}</b></span><span>Career <b>{game.life.career}</b></span><span>Net worth <b>{formatMoney(game.life.netWorth)}</b></span></div><p>{String(event.metadata.rationale ?? "This event continues an existing life thread and responds to the current state.")}</p></section>;
}

function EventCard({ event, onResolve, game, playerFacing }: { event: GameEvent; onResolve: (id: string, choice: string) => void; game: GameState; playerFacing: boolean }) {
  return (
    <section className={`event-card ${event.severity}`}>
      <div className="event-kicker"><Sparkles size={14} /> {playerFacing ? "NEW DEVELOPMENT" : "WORLD UPDATED / DIRECTOR INTERVENED"} {!playerFacing && <span>{event.kind.replace("_", " ")}</span>}</div>
      <h2>{event.title}</h2>
      <p>{event.description}</p>
      <div className="event-choices">{event.choices?.map((choice) => <button key={choice.id} onClick={() => onResolve(event.id, choice.id)}><strong>{choice.label}</strong><small>{choice.description}</small><ChevronRight size={15} /></button>)}</div>
      {!playerFacing && <div className="event-signal-line"><span>WHY THIS EXISTS</span> age {game.time.age} · {game.context.careerTrack.replace("_", " ")} · {formatMoney(game.life.netWorth)} net worth</div>}
    </section>
  );
}

function ReviewScreen({ review, onReset }: { review: NonNullable<GameState["review"]>; onReset: () => void }) {
  const metrics: Array<[string, string]> = [["NET WORTH", formatMoney(review.finalState.netWorth)], ["INCOME", formatMoney(review.finalState.annualIncome)], ["FREEDOM", String(review.finalState.freedom)], ["STABILITY", String(review.finalState.stability)], ["WELLBEING", String(review.finalState.wellbeing)]];
  return (
    <main className="review-shell">
      <header className="review-topbar">
        <div className="brand"><strong>LIFE<span>//</span>SHIFT</strong><small>ADAPTIVE LIFE SIMULATION</small></div>
        <button className="new-run-button" onClick={onReset}>START ANOTHER LIFE <RefreshCw size={14} /></button>
      </header>
      <div className="review-content">
        <div className="review-heading">
          <span className="eyebrow">THE LIFE YOU BUILT · AGE 18 → {review.finalState.age}</span>
          <h1>{reviewTitle(review.descriptor)}</h1>
          <p>{review.tagline ?? "Same beginning. These choices made this life."}</p>
        </div>
        <section className="review-metrics">{metrics.map(([label, value]) => <Metric key={label} label={label} value={value} />)}</section>
        <div className="review-columns">
          <section className="review-panel">
            <div className="review-panel-title">YOUR DEFINING DECISIONS</div>
            {review.definingDecisions.length ? review.definingDecisions.map((decision) => <div className="decision-item" key={decision.historyId}><span>AGE {decision.age}</span><p>{decision.summary}</p></div>) : <p className="empty-review">No major player decisions were recorded.</p>}
          </section>
          <section className="review-panel">
            <div className="review-panel-title">WHAT DEFINED THIS LIFE</div>
            <p className="review-summary">{review.worldAdaptation.summary}</p>
            {review.worldAdaptation.causes.map((cause) => <div className="cause-card" key={cause.trigger}><strong>{cause.trigger}</strong><span>{cause.consequence}</span></div>)}
            {review.majorLifeEvents.length ? review.majorLifeEvents.slice(0, 4).map((event) => <div className="decision-item" key={event.id}><span>AGE {event.age}</span><p>{event.summary}</p></div>) : null}
          </section>
        </div>
        <div className="review-replay">
          <button className="begin-button" onClick={onReset}>START ANOTHER LIFE <ChevronRight size={16} /></button>
          <p>Same beginning. Different decisions. Different life.</p>
        </div>
      </div>
    </main>
  );
}

export default App;
