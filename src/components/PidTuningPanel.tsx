import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { simulatePidStepResponse } from '../simulation/physics';
import { PIDController, PlantState } from '../simulation/types';

interface PidTuningPanelProps {
  open: boolean;
  state: PlantState;
  onClose: () => void;
  onUpdate: (mutator: (draft: PlantState) => void, logTag?: string, logAction?: string) => void;
}

type LoopKind = 'fic_pw' | 'fic_dil' | 'pic_cyc';
type FilterMode = 'all' | 'fic' | 'pic' | 'ml101' | 'ml102';

interface Gains {
  kp: number;
  ki: number;
  kd: number;
}

interface LoopConfig {
  id: string;
  millIdx: 0 | 1;
  kind: LoopKind;
  field: 'ficPw' | 'ficDil' | 'picCyclone';
  actuatorLabel: string;
  circuitNote: string;
  kpMax: number;
  kpStep: number;
  kiMax: number;
  kiStep: number;
  kdMax: number;
  kdStep: number;
  processGain: number;
  tauSec: number;
  presets: Record<'doux' | 'equilibre' | 'rapide' | 'defaut', Gains>;
}

const LOOP_CONFIGS: LoopConfig[] = [
  {
    id: 'FIC22050',
    millIdx: 0,
    kind: 'fic_pw',
    field: 'ficPw',
    actuatorLabel: '→ Vanne FV22050',
    circuitNote: 'Raw Water · Pré-mouilleur 22-ML-101',
    kpMax: 20,
    kpStep: 0.1,
    kiMax: 3,
    kiStep: 0.02,
    kdMax: 2,
    kdStep: 0.02,
    processGain: 0.11,
    tauSec: 2.2,
    presets: {
      doux: { kp: 3.8, ki: 0.25, kd: 0.1 },
      equilibre: { kp: 6.5, ki: 0.54, kd: 0.25 },
      rapide: { kp: 10.5, ki: 1.15, kd: 0.45 },
      defaut: { kp: 6.5, ki: 0.54, kd: 0.25 },
    },
  },
  {
    id: 'FIC22030',
    millIdx: 0,
    kind: 'fic_dil',
    field: 'ficDil',
    actuatorLabel: '→ Vanne FV22030',
    circuitNote: 'Raw Water · Hopper 22-HP-103',
    kpMax: 15,
    kpStep: 0.1,
    kiMax: 2.5,
    kiStep: 0.02,
    kdMax: 2,
    kdStep: 0.02,
    processGain: 0.25,
    tauSec: 2.5,
    presets: {
      doux: { kp: 2.2, ki: 0.18, kd: 0.08 },
      equilibre: { kp: 3.8, ki: 0.38, kd: 0.18 },
      rapide: { kp: 6.8, ki: 0.85, kd: 0.35 },
      defaut: { kp: 3.8, ki: 0.38, kd: 0.18 },
    },
  },
  {
    id: 'PIC22101',
    millIdx: 0,
    kind: 'pic_cyc',
    field: 'picCyclone',
    actuatorLabel: '→ Pompe 22PP101',
    circuitNote: 'Pression cyclone 22-CS-101 (PIT22101)',
    kpMax: 4,
    kpStep: 0.05,
    kiMax: 0.8,
    kiStep: 0.01,
    kdMax: 1.5,
    kdStep: 0.02,
    processGain: 1.4,
    tauSec: 3.5,
    presets: {
      doux: { kp: 0.38, ki: 0.04, kd: 0.06 },
      equilibre: { kp: 0.65, ki: 0.09, kd: 0.12 },
      rapide: { kp: 1.25, ki: 0.24, kd: 0.28 },
      defaut: { kp: 0.65, ki: 0.09, kd: 0.12 },
    },
  },
  {
    id: 'FIC22150',
    millIdx: 1,
    kind: 'fic_pw',
    field: 'ficPw',
    actuatorLabel: '→ Vanne FV22150',
    circuitNote: 'Raw Water · Pré-mouilleur 22-ML-102',
    kpMax: 20,
    kpStep: 0.1,
    kiMax: 3,
    kiStep: 0.02,
    kdMax: 2,
    kdStep: 0.02,
    processGain: 0.11,
    tauSec: 2.2,
    presets: {
      doux: { kp: 3.8, ki: 0.25, kd: 0.1 },
      equilibre: { kp: 6.5, ki: 0.54, kd: 0.25 },
      rapide: { kp: 10.5, ki: 1.15, kd: 0.45 },
      defaut: { kp: 6.5, ki: 0.54, kd: 0.25 },
    },
  },
  {
    id: 'FIC22130',
    millIdx: 1,
    kind: 'fic_dil',
    field: 'ficDil',
    actuatorLabel: '→ Vanne FV22130',
    circuitNote: 'Raw Water · Hopper 22-HP-104',
    kpMax: 15,
    kpStep: 0.1,
    kiMax: 2.5,
    kiStep: 0.02,
    kdMax: 2,
    kdStep: 0.02,
    processGain: 0.25,
    tauSec: 2.5,
    presets: {
      doux: { kp: 2.2, ki: 0.18, kd: 0.08 },
      equilibre: { kp: 3.8, ki: 0.38, kd: 0.18 },
      rapide: { kp: 6.8, ki: 0.85, kd: 0.35 },
      defaut: { kp: 3.8, ki: 0.38, kd: 0.18 },
    },
  },
  {
    id: 'PIC22104',
    millIdx: 1,
    kind: 'pic_cyc',
    field: 'picCyclone',
    actuatorLabel: '→ Pompe 22PP104',
    circuitNote: 'Pression cyclone 22-CS-102 (PIT22104)',
    kpMax: 4,
    kpStep: 0.05,
    kiMax: 0.8,
    kiStep: 0.01,
    kdMax: 1.5,
    kdStep: 0.02,
    processGain: 1.4,
    tauSec: 3.5,
    presets: {
      doux: { kp: 0.38, ki: 0.04, kd: 0.06 },
      equilibre: { kp: 0.65, ki: 0.09, kd: 0.12 },
      rapide: { kp: 1.25, ki: 0.24, kd: 0.28 },
      defaut: { kp: 0.65, ki: 0.09, kd: 0.12 },
    },
  },
];

function clampNum(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

const StepResponseChart: React.FC<{
  kp: number;
  ki: number;
  kd: number;
  processGain: number;
  tauSec: number;
  accentStroke: string;
}> = ({ kp, ki, kd, processGain, tauSec, accentStroke }) => {
  const sim = useMemo(
    () => simulatePidStepResponse(kp, ki, kd, processGain, tauSec, 30),
    [kp, ki, kd, processGain, tauSec]
  );

  const W = 280;
  const H = 92;
  const padL = 28;
  const padR = 8;
  const padT = 8;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yMax = Math.max(135, Math.min(185, ...sim.points.map((p) => p.pvPct)) + 10);

  const toX = (t: number) => padL + (t / 30) * plotW;
  const toY = (pct: number) => padT + plotH - (Math.min(yMax, Math.max(0, pct)) / yMax) * plotH;

  const pvPath = sim.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.t).toFixed(1)} ${toY(p.pvPct).toFixed(1)}`)
    .join(' ');
  const opPath = sim.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.t).toFixed(1)} ${toY(p.opPct).toFixed(1)}`)
    .join(' ');

  const spY = toY(100);
  const overshootAlert = sim.overshootPct > 18;

  return (
    <div className="rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] p-2 space-y-1.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="font-semibold text-[var(--scada-ink-muted)]">Réponse à un échelon (30 s)</span>
        <div className="flex items-center gap-2.5 font-mono tabular-nums">
          <span className={overshootAlert ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-[var(--scada-ink-muted)]'}>
            Dép. {sim.overshootPct.toFixed(1)}%
          </span>
          <span className="text-[var(--scada-ink-muted)]">
            Stab. {sim.settlingSec.toFixed(1)}s
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24 overflow-visible" aria-label="Aperçu réponse indicielle PID">
        {/* Horizontal reference lines */}
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line
              x1={padL}
              y1={toY(v)}
              x2={W - padR}
              y2={toY(v)}
              stroke="currentColor"
              className={v === 100 ? 'text-blue-500/70' : 'text-[var(--scada-border)]'}
              strokeWidth={v === 100 ? 1 : 0.7}
              strokeDasharray={v === 100 ? '4 3' : undefined}
            />
            <text
              x={padL - 4}
              y={toY(v) + 3}
              textAnchor="end"
              fontSize={8}
              className="fill-[var(--scada-ink-muted)] font-mono"
            >
              {v}
            </text>
          </g>
        ))}

        {/* X axis ticks */}
        {[0, 10, 20, 30].map((t) => (
          <text
            key={t}
            x={toX(t)}
            y={H - 4}
            textAnchor={t === 0 ? 'start' : t === 30 ? 'end' : 'middle'}
            fontSize={8}
            className="fill-[var(--scada-ink-muted)] font-mono"
          >
            {t}s
          </text>
        ))}

        {/* Subtle OP trace */}
        <path d={opPath} fill="none" stroke="#d97706" strokeWidth={1} strokeOpacity={0.35} />

        {/* Closed-loop PV curve */}
        <path d={pvPath} fill="none" stroke={accentStroke} strokeWidth={2} strokeLinejoin="round" />

        {/* SP marker */}
        <text
          x={W - padR - 2}
          y={spY - 3}
          textAnchor="end"
          fontSize={7.5}
          className="fill-blue-600 dark:fill-blue-400 font-mono font-semibold"
        >
          SP 100%
        </text>
      </svg>
    </div>
  );
};

const GainControlRow: React.FC<{
  label: string;
  symbol: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, symbol, unit, value, min, max, step, onChange }) => {
  const decimals = step < 0.05 ? 2 : step < 0.2 ? 2 : 1;
  return (
    <div className="grid grid-cols-[118px_1fr_72px] items-center gap-2 text-xs">
      <div className="truncate">
        <span className="font-mono font-bold text-[var(--scada-ink)]">{symbol}</span>
        <span className="text-[11px] text-[var(--scada-ink-muted)] ml-1.5">{label}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={clampNum(value, min, max)}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded bg-slate-300 dark:bg-slate-700 accent-blue-600 cursor-pointer"
      />
      <div className="flex items-center justify-end gap-1">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number(value.toFixed(decimals))}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(clampNum(parsed, min, max));
            }
          }}
          aria-label={`${symbol} ${label}`}
          className="w-full px-1.5 py-0.5 text-right text-[11px] font-mono tabular-nums rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)]"
        />
        {unit && <span className="text-[10px] font-mono text-[var(--scada-ink-muted)] shrink-0">{unit}</span>}
      </div>
    </div>
  );
};

export const PidTuningPanel: React.FC<PidTuningPanelProps> = ({ open, state, onClose, onUpdate }) => {
  const [filter, setFilter] = useState<FilterMode>('all');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const visibleLoops = LOOP_CONFIGS.filter((cfg) => {
    if (filter === 'fic') return cfg.kind !== 'pic_cyc';
    if (filter === 'pic') return cfg.kind === 'pic_cyc';
    if (filter === 'ml101') return cfg.millIdx === 0;
    if (filter === 'ml102') return cfg.millIdx === 1;
    return true;
  });

  const handleResetAllDefaults = () => {
    onUpdate(
      (d) => {
        for (const cfg of LOOP_CONFIGS) {
          const ref = d.mills[cfg.millIdx][cfg.field];
          const g = cfg.presets.defaut;
          ref.kp = g.kp;
          ref.ki = g.ki;
          ref.kd = g.kd;
          ref.ti = g.ki > 0.001 ? g.kp / g.ki : 999;
        }
      },
      'PID',
      'Réinitialisation des 6 boucles PID aux gains par défaut'
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Panneau de réglage des boucles PID">
      <div className="absolute inset-0 bg-slate-950/45" onClick={onClose} />

      <aside className="relative z-10 w-full max-w-4xl h-full border-l border-[var(--scada-border)] bg-[var(--scada-canvas)] shadow-2xl flex flex-col">
        {/* Header */}
        <header className="px-5 py-3.5 border-b border-[var(--scada-border)] bg-[var(--scada-panel)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--scada-ink)] truncate">
                Réglage PID · Vannes FIC et Pressions Hydrocyclones
              </h2>
              <p className="text-[11px] text-[var(--scada-ink-muted)] truncate">
                Correcteur parallèle u(t) = Kp·e + Ki·∫e·dt + Kd·de/dt avec anti-saturation et dérivée filtrée
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-[var(--scada-ink-muted)] cursor-pointer shrink-0"
            aria-label="Fermer le panneau PID"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Filter Bar */}
        <div className="px-5 py-2.5 border-b border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filtrer les boucles PID">
            {([
              ['all', 'Toutes (6)'],
              ['fic', 'Débits FIC (4)'],
              ['pic', 'Pressions cycl. (2)'],
              ['ml101', 'Ligne 101'],
              ['ml102', 'Ligne 102'],
            ] as Array<[FilterMode, string]>).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={filter === id}
                onClick={() => setFilter(id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filter === id
                    ? 'bg-blue-600 text-white'
                    : 'text-[var(--scada-ink-muted)] hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-[var(--scada-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={handleResetAllDefaults}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] text-[var(--scada-ink)] hover:border-slate-400 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser défaut
          </button>
        </div>

        {/* Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleLoops.map((cfg) => {
              const mill = state.mills[cfg.millIdx];
              const pid: PIDController = mill[cfg.field];
              const isPic = cfg.kind === 'pic_cyc';
              const licConflict = isPic && pid.mode === 'MAN' && mill.licHopper.mode === 'AUTO';
              const tiEq = pid.ki > 0.001 ? `${(pid.kp / pid.ki).toFixed(1)} s` : '∞';
              const accentStroke = isPic ? '#0284c7' : '#059669';

              return (
                <section
                  key={cfg.id}
                  className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3"
                >
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[var(--scada-ink)]">{pid.tag}</span>
                        <span className="font-mono text-[11px] text-[var(--scada-ink-muted)]">{cfg.actuatorLabel}</span>
                      </div>
                      <div className="text-[11px] text-[var(--scada-ink-muted)] truncate">{cfg.circuitNote}</div>
                    </div>

                    <div className="flex items-center p-0.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] shrink-0">
                      {(['AUTO', 'MAN'] as const).map((mode) => (
                        <button
                          key={mode}
                          onClick={() =>
                            onUpdate(
                              (d) => {
                                const targetMill = d.mills[cfg.millIdx];
                                targetMill[cfg.field].mode = mode;
                                // Mutual exclusion: PIC and LIC share the same slurry pump VFD
                                if (isPic && mode === 'AUTO') {
                                  targetMill.licHopper.mode = 'MAN';
                                }
                              },
                              pid.tag,
                              isPic && mode === 'AUTO'
                                ? `Mode AUTO (${mill.licHopper.tag} basculé MAN)`
                                : `Mode basculé en ${mode}`
                            )
                          }
                          className={`px-2 py-0.5 text-[11px] font-mono font-semibold rounded cursor-pointer transition-colors ${
                            pid.mode === mode
                              ? mode === 'AUTO'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-700 text-white'
                              : 'text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* PV / SP / OP / Ti eq */}
                  <div className="grid grid-cols-4 gap-2 px-2.5 py-2 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-xs">
                    <div>
                      <div className="text-[10px] text-[var(--scada-ink-muted)]">PV</div>
                      <div className="font-mono font-bold tabular-nums text-[var(--scada-ink)]">
                        {pid.pv.toFixed(1)}
                        <span className="text-[9px] font-normal text-[var(--scada-ink-muted)] ml-0.5">{pid.unit}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-blue-600 dark:text-blue-400">SP</div>
                      <div className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
                        {pid.sp.toFixed(1)}
                        <span className="text-[9px] font-normal text-[var(--scada-ink-muted)] ml-0.5">{pid.unit}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-amber-700 dark:text-amber-400">OP</div>
                      <div className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
                        {pid.op.toFixed(1)}
                        <span className="text-[9px] font-normal text-[var(--scada-ink-muted)] ml-0.5">%</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--scada-ink-muted)]">Ti éq.</div>
                      <div className="font-mono font-semibold tabular-nums text-[var(--scada-ink)]">{tiEq}</div>
                    </div>
                  </div>

                  {licConflict && (
                    <div className="px-2.5 py-1.5 rounded border border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-800 dark:text-amber-300">
                      La pompe <span className="font-mono font-semibold">{mill.pumpTag}</span> est actuellement pilotée par{' '}
                      <span className="font-mono font-semibold">{mill.licHopper.tag}</span>. Passer en <span className="font-mono font-semibold">AUTO</span> transfère la priorité à{' '}
                      <span className="font-mono font-semibold">{pid.tag}</span>.
                    </div>
                  )}

                  {/* SP and OP controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[var(--scada-ink-muted)]">Consigne (SP)</span>
                        <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-300">
                          {pid.sp.toFixed(1)} {pid.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={pid.minSp}
                        max={pid.maxSp}
                        step={isPic ? 1 : 0.1}
                        value={pid.sp}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          onUpdate((d) => {
                            d.mills[cfg.millIdx][cfg.field].sp = v;
                          });
                        }}
                        className="w-full h-1.5 rounded bg-slate-300 dark:bg-slate-700 accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[var(--scada-ink-muted)]">Sortie (OP)</span>
                        <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                          {pid.op.toFixed(1)} %
                        </span>
                      </div>
                      <input
                        type="range"
                        min={pid.minOp}
                        max={pid.maxOp}
                        step={0.5}
                        disabled={pid.mode === 'AUTO'}
                        value={pid.op}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          onUpdate((d) => {
                            const targetMill = d.mills[cfg.millIdx];
                            targetMill[cfg.field].op = v;
                            if (isPic) {
                              targetMill.pumpVfdPct = v;
                              targetMill.pumpSpeedPct = v;
                            }
                          });
                        }}
                        className="w-full h-1.5 rounded bg-slate-300 dark:bg-slate-700 accent-amber-600 cursor-pointer disabled:opacity-40"
                      />
                    </div>
                  </div>

                  {/* Kp, Ki, Kd */}
                  <div className="pt-2 border-t border-[var(--scada-border)] space-y-2">
                    <GainControlRow
                      symbol="Kp"
                      label="Prop."
                      value={pid.kp}
                      min={0}
                      max={cfg.kpMax}
                      step={cfg.kpStep}
                      onChange={(v) =>
                        onUpdate((d) => {
                          const ref = d.mills[cfg.millIdx][cfg.field];
                          ref.kp = v;
                          ref.ti = ref.ki > 0.001 ? v / ref.ki : 999;
                        })
                      }
                    />
                    <GainControlRow
                      symbol="Ki"
                      label="Intégral"
                      unit="1/s"
                      value={pid.ki}
                      min={0}
                      max={cfg.kiMax}
                      step={cfg.kiStep}
                      onChange={(v) =>
                        onUpdate((d) => {
                          const ref = d.mills[cfg.millIdx][cfg.field];
                          ref.ki = v;
                          ref.ti = v > 0.001 ? ref.kp / v : 999;
                        })
                      }
                    />
                    <GainControlRow
                      symbol="Kd"
                      label="Dérivé"
                      unit="s"
                      value={pid.kd}
                      min={0}
                      max={cfg.kdMax}
                      step={cfg.kdStep}
                      onChange={(v) =>
                        onUpdate((d) => {
                          d.mills[cfg.millIdx][cfg.field].kd = v;
                        })
                      }
                    />
                  </div>

                  {/* Live step response preview */}
                  <StepResponseChart
                    kp={pid.kp}
                    ki={pid.ki}
                    kd={pid.kd}
                    processGain={cfg.processGain}
                    tauSec={cfg.tauSec}
                    accentStroke={accentStroke}
                  />

                  {/* Presets */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10px] text-[var(--scada-ink-muted)]">Profils rapides</span>
                    <div className="flex items-center gap-1">
                      {([
                        ['doux', 'Doux'],
                        ['equilibre', 'Équilibré'],
                        ['rapide', 'Rapide'],
                        ['defaut', 'Défaut'],
                      ] as const).map(([key, label]) => {
                        const g = cfg.presets[key];
                        const isMatch =
                          Math.abs(pid.kp - g.kp) < 0.015 &&
                          Math.abs(pid.ki - g.ki) < 0.008 &&
                          Math.abs(pid.kd - g.kd) < 0.008;
                        return (
                          <button
                            key={key}
                            onClick={() =>
                              onUpdate(
                                (d) => {
                                  const ref = d.mills[cfg.millIdx][cfg.field];
                                  ref.kp = g.kp;
                                  ref.ki = g.ki;
                                  ref.kd = g.kd;
                                  ref.ti = g.ki > 0.001 ? g.kp / g.ki : 999;
                                },
                                pid.tag,
                                `Préréglage PID ${label} (Kp=${g.kp}, Ki=${g.ki}, Kd=${g.kd})`
                              )
                            }
                            className={`px-2 py-0.5 text-[10px] font-medium rounded border cursor-pointer transition-colors ${
                              isMatch
                                ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-300'
                                : 'border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
};
