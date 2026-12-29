import React, { useMemo } from 'react';
import { computePumpCurves, computeTrompCurve } from '../simulation/physics';
import { MillTrainState, PlantState, ScenarioId } from '../simulation/types';
import { PsdChartCard } from './PsdChartCard';

interface PhysicsViewProps {
  state: PlantState;
  onUpdate: (mutator: (draft: PlantState) => void, logTag?: string, logAction?: string) => void;
  onApplyScenario: (scenario: ScenarioId) => void;
  darkMode: boolean;
}

/**
 * Interactive SVG cross-section showing steel balls + slurry motion regime
 * (Glissement / Cascade / Cataracte / Centrifugation) driven by live phi_c & Jb.
 */
const BallMillCrossSection: React.FC<{ mill: MillTrainState; darkMode: boolean }> = ({ mill, darkMode }) => {
  const phiC = mill.physics.fractionCriticalPct / 100;
  const jb = mill.millBallsChargePct / 100;
  const running = mill.motorA.running || mill.motorB.running;
  const r = 64;
  const cx = 90;
  const cy = 84;

  // Compute deterministic ball positions shaped by regime
  const balls = useMemo(() => {
    const count = Math.round(14 + jb * 48);
    const out: Array<{ x: number; y: number; rad: number }> = [];
    for (let i = 0; i < count; i++) {
      const t = i / count;
      if (!running || phiC < 0.08) {
        // Resting horizontal bed at bottom
        const row = Math.floor(i / 8);
        const col = i % 8;
        const y = cy + r - 10 - row * 10;
        const halfW = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))) - 8;
        const x = cx - halfW + (col / 7) * (2 * halfW);
        out.push({ x, y, rad: 4.1 });
      } else if (phiC >= 0.86) {
        // Centrifuging ring pinned to shell
        const ang = t * Math.PI * 2;
        const ring = r - 9 - (i % 2) * 8;
        out.push({ x: cx + Math.cos(ang) * ring, y: cy + Math.sin(ang) * ring, rad: 4.1 });
      } else {
        // Tilted cascading/cataracting crescent + parabolic throw
        const tilt = 0.35 + phiC * 0.95; // rad
        const baseAngle = Math.PI * 0.55 - tilt + t * Math.PI * (0.72 + phiC * 0.25);
        const layer = i % 3;
        let radDist = r - 10 - layer * 9.5;
        // Cataracting free-fall arc on upper edge
        if (phiC >= 0.66 && t > 0.72) {
          const fly = (t - 0.72) / 0.28;
          const x = cx + Math.cos(Math.PI * 0.2 - tilt) * (r - 12) - fly * 54;
          const y = cy + Math.sin(Math.PI * 0.2 - tilt) * (r - 12) + fly * fly * 66 - fly * 18;
          out.push({ x, y, rad: 3.9 });
          continue;
        }
        out.push({
          x: cx + Math.cos(baseAngle) * radDist,
          y: cy + Math.sin(baseAngle) * radDist,
          rad: 4.0,
        });
      }
    }
    return out;
  }, [phiC, jb, running]);

  const regimeColor =
    mill.physics.chargeRegime === 'Cataracte'
      ? 'text-emerald-700 dark:text-emerald-400'
      : mill.physics.chargeRegime === 'Centrifugation'
        ? 'text-red-700 dark:text-red-400'
        : 'text-amber-700 dark:text-amber-400';

  const spinDur = running && mill.physics.actualSpeedRpm > 1
    ? `${(60 / Math.max(4, mill.physics.actualSpeedRpm)).toFixed(2)}s`
    : '0s';

  return (
    <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--scada-ink)]">{mill.millTag} · Section transversale</h3>
          <p className="text-xs text-[var(--scada-ink-muted)]">
            Charge boulets Jb = {mill.millBallsChargePct}% · {mill.physics.actualSpeedRpm.toFixed(1)} rpm / Nc {mill.physics.criticalSpeedRpm.toFixed(1)} rpm
          </p>
        </div>
        <span className={`text-xs font-mono font-bold ${regimeColor}`}>
          {mill.physics.chargeRegime}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <svg viewBox="0 0 180 168" className="w-[180px] h-[168px] shrink-0" role="img" aria-label={`Coupe transversale ${mill.millTag}`}>
          {/* Shell */}
          <circle cx={cx} cy={cy} r={r + 5} fill={darkMode ? '#1e293b' : '#cbd5e1'} stroke={darkMode ? '#64748b' : '#334155'} strokeWidth={2} />
          <circle cx={cx} cy={cy} r={r} fill={darkMode ? '#0f172a' : '#f1f5f9'} stroke={darkMode ? '#475569' : '#64748b'} strokeWidth={1.2} />
          {/* Rotating lifter bars */}
          <g
            transform={`translate(${cx},${cy})`}
          >
            <g className={running ? 'anim-spin' : ''} style={{ animation: running ? `scada-spin ${spinDur} linear infinite` : 'none', transformOrigin: '0px 0px' }}>
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i / 12) * Math.PI * 2;
                return (
                  <rect
                    key={i}
                    x={r - 4}
                    y={-2}
                    width={4}
                    height={4}
                    fill={darkMode ? '#64748b' : '#475569'}
                    transform={`rotate(${(a * 180) / Math.PI})`}
                  />
                );
              })}
            </g>
          </g>
          {/* Slurry pool */}
          {mill.wic.pv > 0.1 && (
            <path
              d={`M ${cx - 56} ${cy + 28} A ${r} ${r} 0 0 0 ${cx + 56} ${cy + 28} Z`}
              fill={darkMode ? 'rgba(156,98,43,0.45)' : 'rgba(140,90,43,0.32)'}
            />
          )}
          {/* Steel balls */}
          {balls.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.rad} fill={darkMode ? '#94a3b8' : '#475569'} stroke={darkMode ? '#e2e8f0' : '#1e293b'} strokeWidth={0.7} />
          ))}
          {/* Speed fraction annotation */}
          <text x={cx} y={cy + 2} textAnchor="middle" fontSize={11} fontFamily="'JetBrains Mono', monospace" fontWeight={700} fill={darkMode ? '#e2e8f0' : '#0f172a'}>
            {mill.physics.fractionCriticalPct.toFixed(1)}% Nc
          </text>
          <text x={cx} y={16} textAnchor="middle" fontSize={8.5} fontFamily="'JetBrains Mono', monospace" fill={darkMode ? '#94a3b8' : '#475569'}>
            Sens rotation ↻
          </text>
        </svg>

        <div className="flex-1 w-full grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <div className="text-[var(--scada-ink-muted)]">Puissance totale</div>
            <div className="font-mono font-bold text-sm tabular-nums">{mill.totalPowerKw.toFixed(1)} kW</div>
          </div>
          <div>
            <div className="text-[var(--scada-ink-muted)]">Énergie spécifique</div>
            <div className="font-mono font-bold text-sm tabular-nums">{mill.physics.specificEnergyKwhT.toFixed(2)} kWh/t</div>
          </div>
          <div>
            <div className="text-[var(--scada-ink-muted)]">% Solides broyeur</div>
            <div className={`font-mono font-bold text-sm tabular-nums ${mill.physics.feedSolidsPct > 78 || (mill.physics.feedSolidsPct > 0 && mill.physics.feedSolidsPct < 58) ? 'text-amber-600' : ''}`}>
              {mill.physics.feedSolidsPct.toFixed(1)} %
            </div>
          </div>
          <div>
            <div className="text-[var(--scada-ink-muted)]">Produit P80 (Bond)</div>
            <div className="font-mono font-bold text-sm tabular-nums">{mill.physics.productP80Um.toFixed(0)} µm</div>
          </div>
          <div>
            <div className="text-[var(--scada-ink-muted)]">Charge circulante</div>
            <div className="font-mono font-bold text-sm tabular-nums">{mill.physics.circulatingLoadPct.toFixed(0)} %</div>
          </div>
          <div>
            <div className="text-[var(--scada-ink-muted)]">Déséquilibre A/B</div>
            <div className={`font-mono font-bold text-sm tabular-nums ${mill.physics.motorImbalancePct > 40 ? 'text-amber-600' : ''}`}>
              {mill.physics.motorImbalancePct.toFixed(1)} %
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PhysicsView: React.FC<PhysicsViewProps> = ({ state, onUpdate, onApplyScenario, darkMode }) => {
  const m1 = state.mills[0];
  const m2 = state.mills[1];
  const p = state.params;

  // Tromp curves
  const t1 = useMemo(() => computeTrompCurve(m1.physics.cutSizeD50Um, m1.physics.waterBypassRf), [m1.physics.cutSizeD50Um, m1.physics.waterBypassRf]);
  const t2 = useMemo(() => computeTrompCurve(m2.physics.cutSizeD50Um, m2.physics.waterBypassRf), [m2.physics.cutSizeD50Um, m2.physics.waterBypassRf]);

  // Pump H-Q curves
  const pq1 = useMemo(() => computePumpCurves(m1.pumpSpeedPct, m1.physics.slurryDensityTm3), [m1.pumpSpeedPct, m1.physics.slurryDensityTm3]);
  const pq2 = useMemo(() => computePumpCurves(m2.pumpSpeedPct, m2.physics.slurryDensityTm3), [m2.pumpSpeedPct, m2.physics.slurryDensityTm3]);

  const toTrompX = (d: number) => 48 + ((Math.log10(d) - Math.log10(5)) / (Math.log10(500) - Math.log10(5))) * 370;
  const toTrompY = (pct: number) => 195 - (pct / 100) * 165;

  const toPumpX = (q: number) => 48 + (q / 80) * 370;
  const toPumpY = (h: number) => 195 - (Math.min(28, h) / 28) * 165;

  const totalWaterM3h = m1.ficPw.pv + m1.ficDil.pv + m2.ficPw.pv + m2.ficDil.pv;
  const totalSolidsTh = m1.wic.pv + m2.wic.pv;
  const pureCaCO3Th = totalSolidsTh * (p.caco3PurityPct / 100);
  const waterPerTonCaCO3 = pureCaCO3Th > 0.1 ? totalWaterM3h / pureCaCO3Th : 0;

  const gridColor = darkMode ? '#263345' : '#e2e8f0';
  const axisColor = darkMode ? '#64748b' : '#475569';

  return (
    <div className="space-y-5">
      {/* Scenarios Quick Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)]">
        <div>
          <h2 className="text-sm font-semibold text-[var(--scada-ink)]">Modèle physique &amp; scénarios d’essai</h2>
          <p className="text-xs text-[var(--scada-ink-muted)]">
            Loi de Bond, vitesse critique Nc, équilibre solide/eau, courbe de Tromp (Plitt) et lois d’affinité des pompes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['photo', 'Relevé photo'],
            ['nominal', 'Nominal équilibré'],
            ['hard_ore', 'Minerai dur'],
            ['cyclone_plug', 'Colmatage CS-101'],
            ['ml102_maint', 'Arrêt ML-102'],
          ] as Array<[ScenarioId, string]>).map(([id, label]) => (
            <button
              key={id}
              onClick={() => onApplyScenario(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                state.scenario === id
                  ? 'bg-blue-600 text-white border-blue-700'
                  : 'border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] hover:border-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Dual Ball Mill Cross-Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BallMillCrossSection mill={m1} darkMode={darkMode} />
        <BallMillCrossSection mill={m2} darkMode={darkMode} />
      </div>

      {/* Real-Time Product Particle Size Distribution (PSD) */}
      <PsdChartCard m1={m1} m2={m2} feedF80Um={p.feedF80Um} darkMode={darkMode} />

      {/* Tromp Curve & Pump H-Q Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tromp Partition Curve */}
        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Courbe de partage (Tromp) · Hydrocyclones</h3>
              <p className="text-xs text-[var(--scada-ink-muted)]">Probabilité de report vers la sous-verse selon la taille des grains (µm)</p>
            </div>
            <div className="text-right font-mono text-[11px] tabular-nums">
              <div className="text-blue-600 dark:text-blue-400">22-CS-101: d50 = {m1.physics.cutSizeD50Um.toFixed(0)} µm</div>
              <div className="text-amber-700 dark:text-amber-400">22-CS-102: d50 = {m2.physics.cutSizeD50Um.toFixed(0)} µm</div>
            </div>
          </div>

          <svg viewBox="0 0 440 226" className="w-full h-auto" role="img" aria-label="Courbe de partage Tromp des hydrocyclones">
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line x1={48} y1={toTrompY(v)} x2={418} y2={toTrompY(v)} stroke={gridColor} strokeWidth={1} />
                <text x={42} y={toTrompY(v) + 3.5} textAnchor="end" fontSize={9.5} fontFamily="'JetBrains Mono', monospace" fill={axisColor}>
                  {v}%
                </text>
              </g>
            ))}
            {[10, 25, 50, 100, 200, 500].map((d) => (
              <g key={d}>
                <line x1={toTrompX(d)} y1={30} x2={toTrompX(d)} y2={195} stroke={gridColor} strokeWidth={1} />
                <text x={toTrompX(d)} y={210} textAnchor="middle" fontSize={9.5} fontFamily="'JetBrains Mono', monospace" fill={axisColor}>
                  {d}
                </text>
              </g>
            ))}
            <text x={233} y={224} textAnchor="middle" fontSize={9.5} fontFamily="'IBM Plex Sans', sans-serif" fill={axisColor}>
              Diamètre de particule (µm — échelle log)
            </text>
            {/* Bypass Rf marker */}
            <line x1={48} y1={toTrompY(50)} x2={418} y2={toTrompY(50)} stroke={axisColor} strokeWidth={0.8} strokeDasharray="3 3" />
            {/* 22-CS-101 curve */}
            <polyline
              fill="none"
              stroke="#2563eb"
              strokeWidth={2.2}
              points={t1.map((pt) => `${toTrompX(pt.dUm).toFixed(1)},${toTrompY(pt.euPct).toFixed(1)}`).join(' ')}
            />
            {/* 22-CS-102 curve */}
            <polyline
              fill="none"
              stroke="#d97706"
              strokeWidth={2.2}
              strokeDasharray="6 3"
              points={t2.map((pt) => `${toTrompX(pt.dUm).toFixed(1)},${toTrompY(pt.euPct).toFixed(1)}`).join(' ')}
            />
            {/* d50c vertical reference markers */}
            <circle cx={toTrompX(Math.min(500, Math.max(5, m1.physics.cutSizeD50Um)))} cy={toTrompY(50 + m1.physics.waterBypassRf * 50)} r={4} fill="#2563eb" />
            <circle cx={toTrompX(Math.min(500, Math.max(5, m2.physics.cutSizeD50Um)))} cy={toTrompY(50 + m2.physics.waterBypassRf * 50)} r={4} fill="#d97706" />
          </svg>
        </div>

        {/* Slurry Pump H-Q Curves */}
        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Courbes H-Q · Pompes centrifuges pulpe</h3>
              <p className="text-xs text-[var(--scada-ink-muted)]">Lois d’affinité (Q ∝ N, H ∝ N²) et courbe réseau cyclone</p>
            </div>
            <div className="text-right font-mono text-[11px] tabular-nums">
              <div className="text-blue-600 dark:text-blue-400">22PP101: {m1.pitKpa.toFixed(1)} kPa ({m1.physics.pumpHeadM.toFixed(1)} m)</div>
              <div className="text-amber-700 dark:text-amber-400">22PP104: {m2.pitKpa.toFixed(1)} kPa ({m2.physics.pumpHeadM.toFixed(1)} m)</div>
            </div>
          </div>

          <svg viewBox="0 0 440 226" className="w-full h-auto" role="img" aria-label="Courbes H-Q des pompes centrifuges 22PP101 et 22PP104">
            {[0, 7, 14, 21, 28].map((h) => (
              <g key={h}>
                <line x1={48} y1={toPumpY(h)} x2={418} y2={toPumpY(h)} stroke={gridColor} strokeWidth={1} />
                <text x={42} y={toPumpY(h) + 3.5} textAnchor="end" fontSize={9.5} fontFamily="'JetBrains Mono', monospace" fill={axisColor}>
                  {h} m
                </text>
              </g>
            ))}
            {[0, 20, 40, 60, 80].map((q) => (
              <g key={q}>
                <line x1={toPumpX(q)} y1={30} x2={toPumpX(q)} y2={195} stroke={gridColor} strokeWidth={1} />
                <text x={toPumpX(q)} y={210} textAnchor="middle" fontSize={9.5} fontFamily="'JetBrains Mono', monospace" fill={axisColor}>
                  {q}
                </text>
              </g>
            ))}
            <text x={233} y={224} textAnchor="middle" fontSize={9.5} fontFamily="'IBM Plex Sans', sans-serif" fill={axisColor}>
              Débit volumique pulpe (m³/h)
            </text>
            {/* System curve */}
            <polyline
              fill="none"
              stroke={axisColor}
              strokeWidth={1.6}
              strokeDasharray="4 3"
              points={pq1.map((pt) => `${toPumpX(pt.q).toFixed(1)},${toPumpY(pt.hSys).toFixed(1)}`).join(' ')}
            />
            {/* Pump 1 curve */}
            <polyline
              fill="none"
              stroke="#2563eb"
              strokeWidth={2.2}
              points={pq1.map((pt) => `${toPumpX(pt.q).toFixed(1)},${toPumpY(pt.hPump).toFixed(1)}`).join(' ')}
            />
            {/* Pump 2 curve */}
            <polyline
              fill="none"
              stroke="#d97706"
              strokeWidth={2.2}
              points={pq2.map((pt) => `${toPumpX(pt.q).toFixed(1)},${toPumpY(pt.hPump).toFixed(1)}`).join(' ')}
            />
            {/* Operating points */}
            <circle cx={toPumpX(Math.min(80, m1.physics.totalSlurryFlowM3h))} cy={toPumpY(m1.physics.pumpHeadM)} r={5} fill="#2563eb" stroke="#fff" strokeWidth={1.5} />
            <circle cx={toPumpX(Math.min(80, m2.physics.totalSlurryFlowM3h))} cy={toPumpY(m2.physics.pumpHeadM)} r={5} fill="#d97706" stroke="#fff" strokeWidth={1.5} />
          </svg>
        </div>
      </div>

      {/* Reagent CaCO3 Balance */}
      <div>
        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Bilan réactif CaCO₃ &amp; consommation d’eau</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              Quantité équivalente de carbonate de calcium pur disponible pour Neutralisation, Pre-Leach et Iron Removal.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="text-[var(--scada-ink-muted)]">Calcaire brut broyé</div>
              <div className="text-xl font-mono font-bold tabular-nums">{totalSolidsTh.toFixed(2)}</div>
              <div className="font-mono text-[10px] text-[var(--scada-ink-muted)]">t/h sec</div>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="text-[var(--scada-ink-muted)]">CaCO₃ pur équiv.</div>
              <div className="text-xl font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">{pureCaCO3Th.toFixed(2)}</div>
              <div className="font-mono text-[10px] text-[var(--scada-ink-muted)]">t/h pur ({p.caco3PurityPct}%)</div>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="text-[var(--scada-ink-muted)]">Raw Water totale</div>
              <div className="text-xl font-mono font-bold tabular-nums">{totalWaterM3h.toFixed(1)}</div>
              <div className="font-mono text-[10px] text-[var(--scada-ink-muted)]">m³/h</div>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="text-[var(--scada-ink-muted)]">Ratio eau / CaCO₃</div>
              <div className="text-lg font-mono font-bold tabular-nums">{waterPerTonCaCO3.toFixed(2)}</div>
              <div className="font-mono text-[10px] text-[var(--scada-ink-muted)]">m³/t CaCO₃</div>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="text-[var(--scada-ink-muted)]">Demande aval LIC20420</div>
              <div className="text-lg font-mono font-bold tabular-nums">{state.common.lic20420DemandM3h.toFixed(1)}</div>
              <div className="font-mono text-[10px] text-[var(--scada-ink-muted)]">m³/h pulpe</div>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="text-[var(--scada-ink-muted)]">Densité pulpe sortie</div>
              <div className="text-lg font-mono font-bold tabular-nums">{state.common.dit22175Tm3.toFixed(2)}</div>
              <div className="font-mono text-[10px] text-[var(--scada-ink-muted)]">t/m³ ({state.common.outflowSolidsPct.toFixed(1)}% sol.)</div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--scada-ink-muted)]">Pureté chimique du calcaire (CaCO₃)</span>
              <span className="font-mono font-semibold tabular-nums">{p.caco3PurityPct.toFixed(0)} %</span>
            </div>
            <input
              type="range"
              min={70}
              max={99}
              step={1}
              value={p.caco3PurityPct}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onUpdate((d) => { d.params.caco3PurityPct = v; });
              }}
              className="w-full h-1.5 rounded bg-slate-300 dark:bg-slate-700 accent-blue-600 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Physical Equations & Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Ore & Mill Parameters */}
        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
          <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Paramètres physiques du minerai</h3>
          {[
            { label: 'Work Index de Bond (Wi)', val: p.oreBondWi, unit: 'kWh/t', min: 7, max: 20, step: 0.2, key: 'oreBondWi' as const },
            { label: 'Granulométrie entrée (F80)', val: p.feedF80Um, unit: 'µm', min: 4000, max: 25000, step: 500, key: 'feedF80Um' as const },
            { label: 'Densité solide calcaire (ρs)', val: p.oreDensityTm3, unit: 't/m³', min: 2.3, max: 3.1, step: 0.05, key: 'oreDensityTm3' as const },
            { label: 'Diamètre broyeur (D)', val: p.millDiameterM, unit: 'm', min: 1.8, max: 3.6, step: 0.1, key: 'millDiameterM' as const },
            { label: 'Diamètre hydrocyclone (Dc)', val: p.cycloneDiameterM, unit: 'm', min: 0.15, max: 0.4, step: 0.01, key: 'cycloneDiameterM' as const },
          ].map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--scada-ink-muted)]">{item.label}</span>
                <span className="font-mono font-semibold tabular-nums">
                  {item.step < 1 ? item.val.toFixed(item.step < 0.1 ? 2 : 1) : item.val.toFixed(0)} {item.unit}
                </span>
              </div>
              <input
                type="range"
                min={item.min}
                max={item.max}
                step={item.step}
                value={item.val}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  onUpdate((d) => {
                    d.params[item.key] = v;
                  });
                }}
                className="w-full h-1.5 rounded bg-slate-300 dark:bg-slate-700 accent-blue-600 cursor-pointer"
              />
            </div>
          ))}
        </div>

        {/* Live Mass Balance Table */}
        <div className="lg:col-span-2 p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] overflow-x-auto">
          <h3 className="text-sm font-semibold text-[var(--scada-ink)] mb-3">Bilan massique, énergétique et hydraulique comparatif</h3>
          <table className="w-full text-xs border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-[var(--scada-border)] text-left text-[var(--scada-ink-muted)]">
                <th className="py-2 pr-3 font-medium">Grandeur physique</th>
                <th className="py-2 px-3 font-medium font-mono">Formule</th>
                <th className="py-2 px-3 font-medium text-right font-mono">22-ML-101</th>
                <th className="py-2 pl-3 font-medium text-right font-mono">22-ML-102</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--scada-border)]/60 font-mono tabular-nums">
              <tr>
                <td className="py-2 pr-3 font-sans">Alimentation calcaire sec</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">ṁf (WI)</td>
                <td className="py-2 px-3 text-right">{m1.wic.pv.toFixed(2)} t/h</td>
                <td className="py-2 pl-3 text-right">{m2.wic.pv.toFixed(2)} t/h</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">Raw Water (pré-mouilleur + hopper)</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">Qpw + Qdil</td>
                <td className="py-2 px-3 text-right">{(m1.ficPw.pv + m1.ficDil.pv).toFixed(2)} m³/h</td>
                <td className="py-2 pl-3 text-right">{(m2.ficPw.pv + m2.ficDil.pv).toFixed(2)} m³/h</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">Recyclage sous-verse cyclone</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">ṁuf = C · ṁf</td>
                <td className="py-2 px-3 text-right">{m1.physics.underflowSolidsTh.toFixed(2)} t/h</td>
                <td className="py-2 pl-3 text-right">{m2.physics.underflowSolidsTh.toFixed(2)} t/h</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">% Solides interne broyeur</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">ṁs / (ṁs + ṁw)</td>
                <td className="py-2 px-3 text-right">{m1.physics.feedSolidsPct.toFixed(1)} %</td>
                <td className="py-2 pl-3 text-right">{m2.physics.feedSolidsPct.toFixed(1)} %</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">Densité pulpe bâche / cyclone</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">ρsl</td>
                <td className="py-2 px-3 text-right">{m1.physics.slurryDensityTm3.toFixed(2)} t/m³</td>
                <td className="py-2 pl-3 text-right">{m2.physics.slurryDensityTm3.toFixed(2)} t/m³</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">Vitesse critique &amp; réelle</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">42.3 / √(D − d)</td>
                <td className="py-2 px-3 text-right">{m1.physics.actualSpeedRpm.toFixed(1)} / {m1.physics.criticalSpeedRpm.toFixed(1)} rpm</td>
                <td className="py-2 pl-3 text-right">{m2.physics.actualSpeedRpm.toFixed(1)} / {m2.physics.criticalSpeedRpm.toFixed(1)} rpm</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">Puissance électrique (U=600 V)</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">√3 · U · I · cosφ · η</td>
                <td className="py-2 px-3 text-right">{m1.totalPowerKw.toFixed(1)} kW</td>
                <td className="py-2 pl-3 text-right">{m2.totalPowerKw.toFixed(1)} kW</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">Énergie spécifique vs Bond (90 µm)</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">P / ṁf</td>
                <td className="py-2 px-3 text-right">{m1.physics.specificEnergyKwhT.toFixed(2)} / {m1.physics.bondTargetEnergyKwhT.toFixed(2)} kWh/t</td>
                <td className="py-2 pl-3 text-right">{m2.physics.specificEnergyKwhT.toFixed(2)} / {m2.physics.bondTargetEnergyKwhT.toFixed(2)} kWh/t</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans">Granulométrie sortie estimée</td>
                <td className="py-2 px-3 text-[var(--scada-ink-muted)]">P80 (Bond)</td>
                <td className="py-2 px-3 text-right">{m1.physics.productP80Um.toFixed(0)} µm</td>
                <td className="py-2 pl-3 text-right">{m2.physics.productP80Um.toFixed(0)} µm</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
