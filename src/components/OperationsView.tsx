import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Play, Printer, RotateCcw, Wrench, AlertTriangle } from 'lucide-react';
import { PlantState, ScenarioId } from '../simulation/types';

interface OperationsViewProps {
  state: PlantState;
  onUpdate: (mutator: (draft: PlantState) => void, logTag?: string, logAction?: string) => void;
  onApplyScenario: (scenario: ScenarioId) => void;
}

interface TrainingExercise {
  id: string;
  title: string;
  objective: string;
  hint: string;
  check: (s: PlantState) => boolean;
  setup: (d: PlantState) => void;
}

const EXERCISES: TrainingExercise[] = [
  {
    id: 'ex-imbal',
    title: '1. Équilibrer les moteurs A / B (22-ML-101)',
    objective: 'Ramener le déséquilibre de courant entre 22-ML101A-N et 22-ML101B-N sous 10 %.',
    hint: 'Ouvrez le faceplate de 22-ML-101 ou utilisez le réglage optimal ci-dessous.',
    check: (s) => s.mills[0].motorA.running && s.mills[0].motorB.running && s.mills[0].physics.motorImbalancePct < 10,
    setup: (d) => {
      d.scenario = 'nominal';
      d.mills[0].opMode = 'Manuel';
      d.mills[0].motorA.running = true;
      d.mills[0].motorB.running = true;
      d.mills[0].motorA.speedPct = 90;
      d.mills[0].motorB.speedPct = 38;
    },
  },
  {
    id: 'ex-density',
    title: '2. Corriger la dérive de densité (DIC22175)',
    objective: 'Stabiliser la densité pulpe DIT22175 entre 1,21 et 1,27 t/m³ en mode AUTO.',
    hint: 'Cliquez sur DIC22175 dans le Synoptique, passez en Automatique et réglez SP à 1,24 t/m³.',
    check: (s) => s.common.dic22175.mode === 'AUTO' && s.common.dit22175Tm3 >= 1.21 && s.common.dit22175Tm3 <= 1.27,
    setup: (d) => {
      d.scenario = 'nominal';
      d.common.dic22175.mode = 'MAN';
      d.common.dic22175.sp = 1.42;
      d.common.dit22175Tm3 = 1.42;
    },
  },
  {
    id: 'ex-cyclone',
    title: '3. Traiter le colmatage du cyclone 22-CS-101',
    objective: 'Supprimer le défaut de cordage sur 22-CS-101 et ramener d50c sous 130 µm.',
    hint: 'Ouvrez le faceplate de 22-CS-101 ou 22-ML-101 pour déboucher l’apex.',
    check: (s) => !s.mills[0].faults.cyclonePlugged && s.mills[0].physics.cutSizeD50Um < 130,
    setup: (d) => {
      d.scenario = 'cyclone_plug';
      d.mills[0].faults.cyclonePlugged = true;
    },
  },
  {
    id: 'ex-lube',
    title: '4. Rétablir la lubrification (PSL22041) & redémarrer',
    objective: 'Réarmer PSL22041 et relancer les deux moteurs de 22-ML-101.',
    hint: 'Ouvrez le faceplate de 22-ML-101, retirez le défaut PSL22041 et redémarrez la séquence SFC.',
    check: (s) => s.mills[0].pslOk && s.mills[0].motorA.running && s.mills[0].motorB.running,
    setup: (d) => {
      d.scenario = 'nominal';
      d.mills[0].faults.lowLubePressure = true;
      d.mills[0].motorA.running = false;
      d.mills[0].motorB.running = false;
    },
  },
];

export const OperationsView: React.FC<OperationsViewProps> = ({ state, onUpdate }) => {
  const [activeExId, setActiveExId] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [completedTimes, setCompletedTimes] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem('lg-training-scores') || '{}');
    } catch {
      return {};
    }
  });
  const [shiftTeam, setShiftTeam] = useState(() => {
    try {
      return localStorage.getItem('lg-shift-team') || 'Quart A · Jour';
    } catch {
      return 'Quart A · Jour';
    }
  });
  const [shiftNotes, setShiftNotes] = useState(() => {
    try {
      return localStorage.getItem('lg-shift-notes') || 'RAS au démarrage. Vérifier appoint boulets sur 22-ML-102 en fin de poste.';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('lg-shift-team', shiftTeam);
      localStorage.setItem('lg-shift-notes', shiftNotes);
    } catch {
      // ignore storage quota
    }
  }, [shiftTeam, shiftNotes]);

  const activeEx = EXERCISES.find((e) => e.id === activeExId) ?? null;
  const exSolved = activeEx ? activeEx.check(state) : false;

  useEffect(() => {
    if (!activeEx || exSolved) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [activeEx, exSolved]);

  useEffect(() => {
    if (activeEx && exSolved) {
      setCompletedTimes((prev) => {
        const best = prev[activeEx.id] ? Math.min(prev[activeEx.id], elapsedSec) : elapsedSec;
        const next = { ...prev, [activeEx.id]: best };
        try {
          localStorage.setItem('lg-training-scores', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [activeEx, exSolved, elapsedSec]);

  const recommendations = useMemo(() => {
    const list: Array<{ tag: string; severity: 'ok' | 'warn'; text: string }> = [];
    for (const m of state.mills) {
      if (m.motorA.running && m.motorB.running && m.physics.motorImbalancePct > 25) {
        list.push({
          tag: m.millTag,
          severity: 'warn',
          text: `Déséquilibre moteurs A/B de ${m.physics.motorImbalancePct.toFixed(0)} % : égaliser les vitesses variateur réduit l’usure des réducteurs.`,
        });
      }
      if (m.physics.feedSolidsPct > 0 && m.physics.feedSolidsPct < 65) {
        list.push({
          tag: m.ficPw.tag,
          severity: 'warn',
          text: `Pulpe interne trop diluée (${m.physics.feedSolidsPct.toFixed(1)} %) : réduire l’eau pré-mouilleur vers 68–74 % solides pour limiter l’usure acier.`,
        });
      } else if (m.physics.feedSolidsPct > 77) {
        list.push({
          tag: m.ficPw.tag,
          severity: 'warn',
          text: `Pulpe interne trop épaisse (${m.physics.feedSolidsPct.toFixed(1)} %) : augmenter légèrement l’eau pré-mouilleur pour éviter l’amortissement.`,
        });
      }
      if (m.physics.productP80Um > 115 && m.wic.pv > 0.5) {
        list.push({
          tag: m.wic.tag,
          severity: 'warn',
          text: `Produit trop grossier (P80 = ${m.physics.productP80Um.toFixed(0)} µm) : réduire le débit calcaire ou augmenter la pression cyclone.`,
        });
      }
      if (m.wear.ballsConsumedKg >= m.wear.targetRechargeKg * 0.85) {
        list.push({
          tag: m.millTag,
          severity: 'warn',
          text: `Usure boulets à ${((m.wear.ballsConsumedKg / m.wear.targetRechargeKg) * 100).toFixed(0)} % du seuil : programmer un appoint Mill Balls.`,
        });
      }
    }
    if (state.common.dit22175Tm3 < 1.18 || state.common.dit22175Tm3 > 1.32) {
      list.push({
        tag: 'DIC22175',
        severity: 'warn',
        text: `Densité pulpe à ${state.common.dit22175Tm3.toFixed(2)} t/m³ hors plage cible (1,20–1,28 t/m³) : activer le mode AUTO.`,
      });
    }
    if (list.length === 0) {
      list.push({
        tag: 'Lime Plant',
        severity: 'ok',
        text: 'Les deux broyeurs fonctionnent dans la plage optimale de % solides, d’équilibre moteurs et de granulométrie.',
      });
    }
    return list;
  }, [state]);

  const applyOptimalSettings = () => {
    onUpdate(
      (d) => {
        for (const m of d.mills) {
          if (m.opMode === 'Maintenance' && !m.motorA.running && !m.motorB.running) continue;
          m.opMode = 'Auto';
          m.seqState = 'En Marche';
          m.faults.cyclonePlugged = false;
          m.faults.motorBTrip = false;
          m.motorA.running = true;
          m.motorB.running = true;
          m.motorA.speedPct = 75;
          m.motorB.speedPct = 75;
          m.wic.mode = 'AUTO';
          m.wic.sp = 9.5;
          m.ficPw.mode = 'AUTO';
          m.ficPw.sp = 3.9;
          m.ficDil.mode = 'AUTO';
          m.ficDil.sp = 13.5;
          m.licHopper.mode = 'AUTO';
          m.licHopper.sp = 45;
          m.pumpRunning = true;
        }
        d.common.dic22175.mode = 'AUTO';
        d.common.dic22175.sp = 1.24;
        d.common.agitatorRunning = true;
        d.common.agitatorSpeedPct = 78;
        d.common.transferPumpRunning = true;
        d.common.transferPumpMode = 'AUTO';
        d.common.downstream.autoDemandLink = true;
      },
      'OPTIM',
      'Application du réglage énergétique optimal sur les deux broyeurs'
    );
  };

  const exportShiftReportCsv = () => {
    const m1 = state.mills[0];
    const m2 = state.mills[1];
    const c = state.common;
    const rows = [
      ['Paramètre', '22-ML-101', '22-ML-102'],
      ['Quart', shiftTeam, ''],
      ['Tonnage jour (t)', m1.todayTotalT.toFixed(1), m2.todayTotalT.toFixed(1)],
      ['Tonnage hier (t)', m1.yesterdayTotalT.toFixed(1), m2.yesterdayTotalT.toFixed(1)],
      ['Énergie cumulée (kWh)', m1.energyTotalKwh.toFixed(0), m2.energyTotalKwh.toFixed(0)],
      ['Énergie spécifique (kWh/t)', m1.physics.specificEnergyKwhT.toFixed(2), m2.physics.specificEnergyKwhT.toFixed(2)],
      ['Granulométrie P80 (µm)', m1.physics.productP80Um.toFixed(0), m2.physics.productP80Um.toFixed(0)],
      ['Taux usure boulets (g/t)', m1.wear.ballWearRateGt.toFixed(0), m2.wear.ballWearRateGt.toFixed(0)],
      ['Acier consommé (kg)', m1.wear.ballsConsumedKg.toFixed(1), m2.wear.ballsConsumedKg.toFixed(1)],
      ['Usure blindage (%)', m1.wear.linerWearPct.toFixed(1), m2.wear.linerWearPct.toFixed(1)],
      ['Densité sortie 22-TK-101 (t/m3)', c.dit22175Tm3.toFixed(2), ''],
      ['Niveau cuve LI22170 (%)', c.tankLevelPct.toFixed(1), ''],
      ['Notes de passation', `"${shiftNotes.replace(/"/g, '""')}"`, ''],
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport_quart_broyage_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const ds = state.common.downstream;
  const totalDemand =
    (ds.neutralisationOn ? ds.neutralisationM3h : 0) +
    (ds.preLeachOn ? ds.preLeachM3h : 0) +
    (ds.ironRemovalOn ? ds.ironRemovalM3h : 0);

  return (
    <div className="space-y-5">
      {/* 1. Diagnostic & Optimisation énergétique */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--scada-ink)]">Diagnostic &amp; optimisation énergétique</h2>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              Analyse continue des deux lignes pour minimiser les kWh/t tout en respectant P80 ≈ 90 µm.
            </p>
          </div>
          <button
            onClick={applyOptimalSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-3.5 h-3.5" /> Appliquer réglage optimal
          </button>
        </div>

        <div className="divide-y divide-[var(--scada-border)]/60 text-xs">
          {recommendations.map((rec, i) => (
            <div key={i} className="py-2 flex items-start gap-2.5">
              {rec.severity === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-mono font-bold mr-2">{rec.tag}</span>
                <span>{rec.text}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Usure boulets & blindages + 3. Consommateurs aval */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Ball & Liner Wear */}
        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Suivi d’usure · Boulets acier &amp; blindages</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              Calculé selon la dureté Wi ({state.params.oreBondWi.toFixed(1)} kWh/t), la dilution interne et le régime de vitesse.
            </p>
          </div>

          <div className="space-y-3">
            {state.mills.map((m, idx) => {
              const pct = Math.min(100, (m.wear.ballsConsumedKg / m.wear.targetRechargeKg) * 100);
              const alert = pct >= 85;
              return (
                <div key={m.millTag} className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold">{m.millTag}</span>
                    <button
                      onClick={() =>
                        onUpdate(
                          (d) => {
                            d.mills[idx].wear.ballsConsumedKg = 0;
                            d.mills[idx].millBallsChargePct = 35;
                          },
                          m.millTag,
                          'Rechargement boulets effectué (Mill Balls -> 35 %)'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Recharger boulets
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                    <div>
                      <div className="font-sans text-[10px] text-[var(--scada-ink-muted)]">Taux usure</div>
                      <div className="font-bold">{m.wear.ballWearRateGt.toFixed(0)} g/t</div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-[var(--scada-ink-muted)]">Acier consommé</div>
                      <div className={`font-bold ${alert ? 'text-amber-600' : ''}`}>
                        {m.wear.ballsConsumedKg.toFixed(0)} / {m.wear.targetRechargeKg} kg
                      </div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-[var(--scada-ink-muted)]">Usure blindage</div>
                      <div className="font-bold">{m.wear.linerWearPct.toFixed(1)} %</div>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded bg-slate-300 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full transition-all ${alert ? 'bg-amber-500' : 'bg-blue-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Downstream Hydromet Consumers */}
        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Circuits consommateurs aval (LIC20420)</h3>
              <p className="text-xs text-[var(--scada-ink-muted)]">Sections reliées à la pompe de transfert 22PP102</p>
            </div>
            <label className="flex items-center gap-1.5 text-xs cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={ds.autoDemandLink}
                onChange={(e) => onUpdate((d) => { d.common.downstream.autoDemandLink = e.target.checked; }, 'LIC20420', e.target.checked ? 'Asservissement sections aval activé' : 'Asservissement sections aval désactivé')}
                className="accent-blue-600"
              />
              <span>Asservir</span>
            </label>
          </div>

          <div className="space-y-3 text-xs">
            {[
              { name: 'Neutralisation', onKey: 'neutralisationOn' as const, valKey: 'neutralisationM3h' as const, max: 30 },
              { name: 'Pre-Leach', onKey: 'preLeachOn' as const, valKey: 'preLeachM3h' as const, max: 20 },
              { name: 'Iron Removal', onKey: 'ironRemovalOn' as const, valKey: 'ironRemovalM3h' as const, max: 15 },
            ].map((sec) => {
              const on = ds[sec.onKey];
              const val = ds[sec.valKey];
              return (
                <div key={sec.name} className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={(e) => onUpdate((d) => { d.common.downstream[sec.onKey] = e.target.checked; }, 'LIC20420', `${sec.name} : ${e.target.checked ? 'En service' : 'Isolé'}`)}
                        className="accent-emerald-600"
                      />
                      <span>{sec.name}</span>
                    </label>
                    <span className="font-mono font-bold tabular-nums">{on ? `${val.toFixed(0)} m³/h` : '0 m³/h'}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={sec.max}
                    step={1}
                    value={val}
                    disabled={!on}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      onUpdate((d) => { d.common.downstream[sec.valKey] = v; });
                    }}
                    className="w-full h-1.5 rounded bg-slate-300 dark:bg-slate-700 accent-blue-600 cursor-pointer disabled:opacity-40"
                  />
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[var(--scada-border)] flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="font-sans text-[var(--scada-ink-muted)]">Demande totale calculée</span>
            <span className="text-sm font-bold">{totalDemand.toFixed(1)} m³/h pulpe</span>
          </div>
        </div>
      </div>

      {/* 4. Mode Formation Opérateur */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Formation opérateur · Exercices chronométrés</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              Lancez une panne guidée puis résolvez-la depuis le Synoptique ou le faceplate correspondant.
            </p>
          </div>
          {activeEx && (
            <div className="font-mono text-xs font-bold tabular-nums">
              {exSolved ? `✔ Réussi en ${elapsedSec} s` : `Chrono : ${elapsedSec} s`}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {EXERCISES.map((ex) => {
            const isCurrent = activeExId === ex.id;
            const best = completedTimes[ex.id];
            return (
              <div
                key={ex.id}
                className={`p-3 rounded border text-xs space-y-2 ${
                  isCurrent
                    ? 'border-blue-600 bg-blue-600/5'
                    : 'border-[var(--scada-border)] bg-[var(--scada-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-[var(--scada-ink)]">{ex.title}</div>
                  {best !== undefined && (
                    <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 shrink-0">
                      Record {best}s
                    </span>
                  )}
                </div>
                <p className="text-[var(--scada-ink-muted)]">{ex.objective}</p>
                {isCurrent && <p className="text-[11px] italic text-blue-700 dark:text-blue-400">{ex.hint}</p>}
                <button
                  onClick={() => {
                    setActiveExId(ex.id);
                    setElapsedSec(0);
                    onUpdate(ex.setup, 'FORMATION', `Début exercice : ${ex.title}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Play className="w-3 h-3" /> {isCurrent ? 'Relancer l’exercice' : 'Lancer'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Passation de quart & Rapport exportable */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Passation de quart &amp; rapport</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">Consignes d’équipe enregistrées localement et export synthétique CSV / impression.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportShiftReportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Rapport CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" /> Imprimer
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <label className="text-[var(--scada-ink-muted)]">Équipe / Quart</label>
            <select
              value={shiftTeam}
              onChange={(e) => setShiftTeam(e.target.value)}
              className="w-full px-2.5 py-2 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)]"
            >
              <option>Quart A · Jour</option>
              <option>Quart B · Après-midi</option>
              <option>Quart C · Nuit</option>
            </select>
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[var(--scada-ink-muted)]">Notes de passation &amp; arrêts</label>
            <textarea
              rows={2}
              value={shiftNotes}
              onChange={(e) => setShiftNotes(e.target.value)}
              className="w-full px-2.5 py-2 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] resize-y"
              placeholder="Consignes pour le quart suivant, maintenance prévue, anomalies observées..."
            />
          </div>
        </div>
      </div>
    </div>
  );
};
