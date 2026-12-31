import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Moon, Pause, Play, SlidersHorizontal, Sun } from 'lucide-react';
import { AlarmsView } from './components/AlarmsView';
import { DocumentationView } from './components/DocumentationView';
import { FaceplateDrawer } from './components/FaceplateDrawer';
import { OperationsView } from './components/OperationsView';
import { PhysicsView } from './components/PhysicsView';
import { PidTuningPanel } from './components/PidTuningPanel';
import { ScadaPidCanvas } from './components/ScadaPidCanvas';
import { TrendsView } from './components/TrendsView';
import { createScenarioState, formatClock } from './simulation/initialState';
import { seedInitialTrends, stepPlant } from './simulation/physics';
import { PlantState, ScenarioId, SelectedTagId } from './simulation/types';

type TabId = 'synoptique' | 'physique' | 'tendances' | 'alarmes' | 'exploitation' | 'documentation';

export default function App() {
  const [tab, setTab] = useState<TabId>('synoptique');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState<1 | 4 | 10>(1);
  const [showTags, setShowTags] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('lg-show-tags');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lg-dark') === 'true';
    } catch {
      return false;
    }
  });
  const [selectedTag, setSelectedTag] = useState<SelectedTagId>(null);
  const [pidPanelOpen, setPidPanelOpen] = useState(false);
  const [state, setState] = useState<PlantState>(() => seedInitialTrends(createScenarioState('photo')));

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('lg-dark', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('lg-show-tags', String(showTags));
    } catch {
      // ignore storage errors
    }
  }, [showTags]);

  // Fixed-timestep simulation loop
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setState((prev) => stepPlant(prev, 0.5 * speed));
    }, 500);
    return () => window.clearInterval(id);
  }, [running, speed]);

  const handleUpdate = useCallback(
    (mutator: (draft: PlantState) => void, logTag?: string, logAction?: string) => {
      setState((prev) => {
        const clone: PlantState = {
          ...prev,
          // Exiting 'photo' anchor lets the user's changes evolve live under physics
          scenario: prev.scenario === 'photo' ? 'nominal' : prev.scenario,
          mills: [
            {
              ...prev.mills[0],
              wic: { ...prev.mills[0].wic },
              ficPw: { ...prev.mills[0].ficPw },
              ficDil: { ...prev.mills[0].ficDil },
              licHopper: { ...prev.mills[0].licHopper },
              picCyclone: { ...prev.mills[0].picCyclone },
              motorA: { ...prev.mills[0].motorA },
              motorB: { ...prev.mills[0].motorB },
              faults: { ...prev.mills[0].faults },
              wear: { ...prev.mills[0].wear },
              physics: { ...prev.mills[0].physics },
            },
            {
              ...prev.mills[1],
              wic: { ...prev.mills[1].wic },
              ficPw: { ...prev.mills[1].ficPw },
              ficDil: { ...prev.mills[1].ficDil },
              licHopper: { ...prev.mills[1].licHopper },
              picCyclone: { ...prev.mills[1].picCyclone },
              motorA: { ...prev.mills[1].motorA },
              motorB: { ...prev.mills[1].motorB },
              faults: { ...prev.mills[1].faults },
              wear: { ...prev.mills[1].wear },
              physics: { ...prev.mills[1].physics },
            },
          ],
          common: {
            ...prev.common,
            dic22175: { ...prev.common.dic22175 },
            downstream: { ...prev.common.downstream },
          },
          params: { ...prev.params },
          events: prev.events,
        };
        mutator(clone);
        if (logTag && logAction) {
          clone.events = [
            {
              id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              timestamp: formatClock(),
              area: logTag.includes('101') || logTag.includes('220') ? '22-ML-101' : logTag.includes('102') || logTag.includes('221') ? '22-ML-102' : '22-TK-101',
              tag: logTag,
              action: logAction,
            },
            ...prev.events,
          ].slice(0, 60);
        }
        return stepPlant(clone, 0.25);
      });
    },
    []
  );

  const handleApplyScenario = useCallback((scenario: ScenarioId) => {
    setState(seedInitialTrends(createScenarioState(scenario)));
    setSelectedTag(null);
  }, []);

  const handleAck = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) => (a.id === id ? { ...a, acked: true } : a)),
    }));
  }, []);

  const handleAckAll = useCallback(() => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) => ({ ...a, acked: true })),
    }));
  }, []);

  const handleResetTotals = useCallback(() => {
    setState((prev) => ({
      ...prev,
      mills: [
        {
          ...prev.mills[0],
          yesterdayTotalT: prev.mills[0].todayTotalT,
          todayTotalT: 0,
          energyTotalKwh: 0,
          pumpEnergyTotalKwh: 0,
          runHoursToday: 0,
          downtimeHoursToday: 0,
          rawWaterPwTotalM3: 0,
          rawWaterDilTotalM3: 0,
        },
        {
          ...prev.mills[1],
          yesterdayTotalT: prev.mills[1].todayTotalT,
          todayTotalT: 0,
          energyTotalKwh: 0,
          pumpEnergyTotalKwh: 0,
          runHoursToday: 0,
          downtimeHoursToday: 0,
          rawWaterPwTotalM3: 0,
          rawWaterDilTotalM3: 0,
        },
      ],
      events: [
        { id: `ev-shift-${Date.now()}`, timestamp: formatClock(), area: 'Lime Plant', tag: 'WQI', action: 'Clôture de poste : totaux transférés vers Hier et remis à zéro' },
        ...prev.events,
      ].slice(0, 60),
    }));
  }, []);

  const m1 = state.mills[0];
  const m2 = state.mills[1];
  const c = state.common;
  const unackedCount = state.alarms.filter((a) => !a.acked).length;
  const critCount = state.alarms.filter((a) => a.severity === 'CRITIQUE').length;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--scada-canvas)] text-[var(--scada-ink)]">
      {/* Top Bar Contract: exactly 3 zones (Brand · Nav · Primary Action) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-5 h-14 border-b border-[var(--scada-border)] bg-[var(--scada-panel)]">
        <button
          onClick={() => setTab('synoptique')}
          className="text-base font-bold tracking-tight text-[var(--scada-ink)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Limestone Grinding
        </button>

        <nav className="flex items-center gap-5 overflow-x-auto" aria-label="Navigation principale">
          {([
            ['synoptique', 'Synoptique'],
            ['physique', 'Physique'],
            ['tendances', 'Tendances'],
            ['alarmes', 'Alarmes'],
            ['exploitation', 'Exploitation'],
            ['documentation', 'Documentation'],
          ] as Array<[TabId, string]>).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                tab === id
                  ? 'border-blue-600 text-[var(--scada-ink)]'
                  : 'border-transparent text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
              }`}
            >
              {label}
              {id === 'alarmes' && unackedCount > 0 ? ` (${unackedCount})` : ''}
            </button>
          ))}
        </nav>

        <div className="shrink-0">
          <button
            onClick={() => setRunning((r) => !r)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              running
                ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 hover:bg-slate-700'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Démarrer'}
          </button>
        </div>
      </header>

      {/* Compact Workspace Toolbar */}
      <div className="px-5 py-2 border-b border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[var(--scada-ink-muted)]">
            <span>Scénario</span>
            <select
              value={state.scenario}
              onChange={(e) => handleApplyScenario(e.target.value as ScenarioId)}
              className="px-2 py-1 rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] text-[var(--scada-ink)] font-medium cursor-pointer"
            >
              <option value="photo">État relevé photo</option>
              <option value="nominal">Marche nominale équilibrée</option>
              <option value="hard_ore">Minerai calcaire dur (Wi 15.8)</option>
              <option value="cyclone_plug">Colmatage cyclone 22-CS-101</option>
              <option value="ml102_maint">Arrêt maintenance 22-ML-102</option>
            </select>
          </label>

          <span className="text-[var(--scada-border-strong)]" aria-hidden="true">|</span>

          <div className="flex items-center gap-1" role="group" aria-label="Vitesse simulation">
            {([1, 4, 10] as const).map((sp) => (
              <button
                key={sp}
                onClick={() => setSpeed(sp)}
                className={`px-2 py-1 rounded font-mono text-[11px] font-semibold cursor-pointer ${
                  speed === sp
                    ? 'bg-blue-600 text-white'
                    : 'text-[var(--scada-ink-muted)] hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>

          <span className="text-[var(--scada-border-strong)] hidden sm:inline" aria-hidden="true">|</span>

          <span className="hidden sm:inline font-mono tabular-nums text-[var(--scada-ink-muted)]">
            Section 22 · Lime Plant · {(m1.wic.pv + m2.wic.pv).toFixed(2)} t/h · {(m1.totalPowerKw + m2.totalPowerKw).toFixed(1)} kW
          </span>
        </div>

        <div className="flex items-center gap-2">
          {state.alarms.length > 0 && (
            <button
              onClick={() => setTab('alarmes')}
              className={`font-mono font-semibold text-xs cursor-pointer whitespace-nowrap mr-1 ${
                critCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {critCount > 0 ? `✖ ${critCount} crit.` : `▲ ${state.alarms.length} alerte`}
            </button>
          )}

          <button
            onClick={() => setPidPanelOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-blue-600/50 bg-blue-600/10 text-blue-700 dark:text-blue-300 hover:bg-blue-600/20 font-medium cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Réglage PID
          </button>

          <button
            onClick={() => setShowTags((s) => !s)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] text-[var(--scada-ink)] hover:border-slate-400 cursor-pointer whitespace-nowrap"
          >
            {showTags ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {showTags ? 'Masquer tags' : 'Afficher tags'}
          </button>

          <button
            onClick={() => setDarkMode((d) => !d)}
            className="inline-flex items-center justify-center p-1.5 rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] text-[var(--scada-ink)] hover:border-slate-400 cursor-pointer"
            aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 p-4 space-y-4 max-w-[1640px] w-full mx-auto">
        {tab === 'synoptique' && (
          <>
            <ScadaPidCanvas
              state={state}
              selectedTag={selectedTag}
              onSelectTag={setSelectedTag}
              showTags={showTags}
              darkMode={darkMode}
            />

            {/* Compact Dual-Mill + Storage Telemetry Strip (zero-pill tabular layout) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {[m1, m2].map((m) => (
                <section
                  key={m.millTag}
                  className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedTag(m.id === 1 ? 'ML101' : 'ML102')}
                      className="text-sm font-semibold text-[var(--scada-ink)] hover:underline cursor-pointer"
                    >
                      {m.millTag} · {m.opMode}
                    </button>
                    <span className="text-xs font-mono text-[var(--scada-ink-muted)]">{m.seqState}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
                    <div>
                      <div className="text-[var(--scada-ink-muted)]">Alimentation</div>
                      <div className="font-mono font-bold text-base tabular-nums">{m.wic.pv.toFixed(2)} <span className="text-[11px] font-normal text-[var(--scada-ink-muted)]">t/h</span></div>
                    </div>
                    <div>
                      <div className="text-[var(--scada-ink-muted)]">Puissance</div>
                      <div className="font-mono font-bold text-base tabular-nums">{m.totalPowerKw.toFixed(1)} <span className="text-[11px] font-normal text-[var(--scada-ink-muted)]">kW</span></div>
                    </div>
                    <div>
                      <div className="text-[var(--scada-ink-muted)]">Énergie spéc.</div>
                      <div className="font-mono font-bold text-base tabular-nums">{m.physics.specificEnergyKwhT.toFixed(1)} <span className="text-[11px] font-normal text-[var(--scada-ink-muted)]">kWh/t</span></div>
                    </div>
                    <div>
                      <div className="text-[var(--scada-ink-muted)]">% Solides</div>
                      <div className="font-mono font-semibold tabular-nums">{m.physics.feedSolidsPct.toFixed(1)} %</div>
                    </div>
                    <div>
                      <div className="text-[var(--scada-ink-muted)]">P80 / d50</div>
                      <div className="font-mono font-semibold tabular-nums">{m.physics.productP80Um.toFixed(0)} / {m.physics.cutSizeD50Um.toFixed(0)} µm</div>
                    </div>
                    <div>
                      <div className="text-[var(--scada-ink-muted)]">Pression {m.cycloneTag}</div>
                      <div className="font-mono font-semibold tabular-nums">{m.pitKpa.toFixed(1)} kPa</div>
                    </div>
                  </div>
                </section>
              ))}

              <section className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedTag('TK101')}
                    className="text-sm font-semibold text-[var(--scada-ink)] hover:underline cursor-pointer"
                  >
                    22-TK-101 · Stockage Pulpe
                  </button>
                  <span className="text-xs font-mono text-[var(--scada-ink-muted)]">
                    AG-101 {c.agitatorRunning ? `${Math.round(c.agitatorSpeedPct)}%` : 'Arrêt'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
                  <div>
                    <div className="text-[var(--scada-ink-muted)]">Niveau cuve</div>
                    <div className="font-mono font-bold text-base tabular-nums">{c.tankLevelPct.toFixed(1)} <span className="text-[11px] font-normal text-[var(--scada-ink-muted)]">%</span></div>
                  </div>
                  <div>
                    <div className="text-[var(--scada-ink-muted)]">Densité DIT</div>
                    <div className={`font-mono font-bold text-base tabular-nums ${c.dic22175.alarm ? 'text-red-600 dark:text-red-400' : ''}`}>
                      {c.dit22175Tm3.toFixed(2)} <span className="text-[11px] font-normal text-[var(--scada-ink-muted)]">t/m³</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--scada-ink-muted)]">Solides</div>
                    <div className="font-mono font-bold text-base tabular-nums">{c.outflowSolidsPct.toFixed(1)} <span className="text-[11px] font-normal text-[var(--scada-ink-muted)]">%</span></div>
                  </div>
                  <div>
                    <div className="text-[var(--scada-ink-muted)]">Entrée surverse</div>
                    <div className="font-mono font-semibold tabular-nums">{c.totalOverflowInM3h.toFixed(1)} m³/h</div>
                  </div>
                  <div>
                    <div className="text-[var(--scada-ink-muted)]">Sortie 22PP102</div>
                    <div className="font-mono font-semibold tabular-nums">{((c.transferPumpSpeedPct / 100) * 55).toFixed(1)} m³/h</div>
                  </div>
                  <div>
                    <div className="text-[var(--scada-ink-muted)]">PIT22175</div>
                    <div className="font-mono font-semibold tabular-nums">{c.pit22175Kpa.toFixed(1)} kPa</div>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {tab === 'physique' && (
          <PhysicsView
            state={state}
            onUpdate={handleUpdate}
            onApplyScenario={handleApplyScenario}
            darkMode={darkMode}
          />
        )}

        {tab === 'tendances' && (
          <TrendsView state={state} onResetTotals={handleResetTotals} darkMode={darkMode} />
        )}

        {tab === 'alarmes' && (
          <AlarmsView state={state} onAck={handleAck} onAckAll={handleAckAll} />
        )}

        {tab === 'exploitation' && (
          <OperationsView
            state={state}
            onUpdate={handleUpdate}
            onApplyScenario={handleApplyScenario}
            onResetTotals={handleResetTotals}
          />
        )}

        {tab === 'documentation' && (
          <DocumentationView state={state} darkMode={darkMode} />
        )}
      </main>

      {/* Slide-out Equipment / Controller Faceplate */}
      <FaceplateDrawer
        state={state}
        selectedTag={selectedTag}
        onClose={() => setSelectedTag(null)}
        onUpdate={handleUpdate}
        onOpenPidPanel={() => {
          setSelectedTag(null);
          setPidPanelOpen(true);
        }}
        onSelectTag={setSelectedTag}
      />

      {/* Slide-out PID Tuning Panel (FIC valves & Hydrocyclone PIC loops) */}
      <PidTuningPanel
        open={pidPanelOpen}
        state={state}
        onClose={() => setPidPanelOpen(false)}
        onUpdate={handleUpdate}
      />
    </div>
  );
}
