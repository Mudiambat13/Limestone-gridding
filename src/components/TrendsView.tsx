import React, { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { PlantState, TrendPoint } from '../simulation/types';

interface TrendsViewProps {
  state: PlantState;
  onResetTotals: () => void;
  darkMode: boolean;
}

interface ChannelDef {
  key: keyof Omit<TrendPoint, 't' | 'label'>;
  label: string;
  unit: string;
  color: string;
  maxVal: number;
  minVal?: number;
}

const CHANNELS: ChannelDef[] = [
  { key: 'p1Kw', label: 'P 22-ML-101', unit: 'kW', color: '#2563eb', maxVal: 220 },
  { key: 'p2Kw', label: 'P 22-ML-102', unit: 'kW', color: '#d97706', maxVal: 220 },
  { key: 'wi1Th', label: 'WI22011', unit: 't/h', color: '#059669', maxVal: 20 },
  { key: 'wi2Th', label: 'WI22111', unit: 't/h', color: '#0d9488', maxVal: 20 },
  { key: 'liTankPct', label: 'LI22170 Cuve', unit: '%', color: '#7c3aed', maxVal: 100 },
  { key: 'pit1Kpa', label: 'PIT22101', unit: 'kPa', color: '#0284c7', maxVal: 200 },
  { key: 'pit2Kpa', label: 'PIT22104', unit: 'kPa', color: '#ea580c', maxVal: 200 },
  { key: 'ditTm3', label: 'DIT22175', unit: 't/m³', color: '#dc2626', minVal: 1.0, maxVal: 1.6 },
];

export const TrendsView: React.FC<TrendsViewProps> = ({ state, onResetTotals, darkMode }) => {
  const [active, setActive] = useState<Set<ChannelDef['key']>>(
    new Set(['p1Kw', 'p2Kw', 'wi1Th', 'wi2Th', 'liTankPct', 'ditTm3'])
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const toggle = (k: ChannelDef['key']) => {
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(k)) {
        if (next.size > 1) next.delete(k);
      } else {
        next.add(k);
      }
      return next;
    });
  };

  const data = state.trends;
  const W = 900;
  const H = 290;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (i: number) => padL + (data.length <= 1 ? 0 : (i / (data.length - 1)) * plotW);
  const toY = (val: number, min: number, max: number) => {
    const ratio = (val - min) / Math.max(0.001, max - min);
    return padT + plotH - Math.max(0, Math.min(1, ratio)) * plotH;
  };

  const exportCsv = () => {
    const headers = ['Temps', 'Heure', 'P_ML101_kW', 'P_ML102_kW', 'WI22011_th', 'WI22111_th', 'LI22050_pct', 'LI22150_pct', 'LI22170_pct', 'PIT22101_kPa', 'PIT22104_kPa', 'DIT22175_tm3', 'P80_101_um', 'P80_102_um'];
    const rows = data.map((d) => [
      d.t.toFixed(1),
      d.label,
      d.p1Kw,
      d.p2Kw,
      d.wi1Th,
      d.wi2Th,
      d.li1Pct,
      d.li2Pct,
      d.liTankPct,
      d.pit1Kpa,
      d.pit2Kpa,
      d.ditTm3,
      d.p80_1Um,
      d.p80_2Um,
    ].join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `broyage_calcaire_tendances_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hoverPt = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const gridColor = darkMode ? '#263345' : '#e2e8f0';
  const axisColor = darkMode ? '#94a3b8' : '#475569';

  return (
    <div className="space-y-5">
      {/* Main Recorder Card */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--scada-ink)]">Enregistreur de tendances temps réel</h2>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              Échelle normalisée 0–100 % sur {data.length} points enregistrés · Survolez le graphe pour lire les valeurs exactes.
            </p>
          </div>
          <button
            onClick={exportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Exporter CSV
          </button>
        </div>

        {/* Channel toggles */}
        <div className="flex flex-wrap gap-1.5">
          {CHANNELS.map((ch) => {
            const on = active.has(ch.key);
            const last = data.length > 0 ? data[data.length - 1][ch.key] : 0;
            return (
              <button
                key={ch.key}
                onClick={() => toggle(ch.key)}
                className={`flex items-center gap-2 px-2.5 py-1 text-xs rounded border cursor-pointer transition-colors whitespace-nowrap ${
                  on
                    ? 'border-slate-500 bg-[var(--scada-surface)] text-[var(--scada-ink)] font-semibold'
                    : 'border-[var(--scada-border)] opacity-55 text-[var(--scada-ink-muted)]'
                }`}
              >
                <span className="w-2.5 h-1 rounded-sm" style={{ backgroundColor: ch.color }} />
                <span>{ch.label}</span>
                <span className="font-mono tabular-nums text-[11px]">{last.toFixed(ch.unit === 't/m³' ? 2 : 1)} {ch.unit}</span>
              </button>
            );
          })}
        </div>

        {/* SVG Chart */}
        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full min-w-[640px] h-auto cursor-crosshair"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * W;
              const frac = Math.max(0, Math.min(1, (x - padL) / plotW));
              setHoverIdx(Math.round(frac * Math.max(0, data.length - 1)));
            }}
            onMouseLeave={() => setHoverIdx(null)}
            role="img"
            aria-label="Graphique de tendances multi-voies"
          >
            {[0, 25, 50, 75, 100].map((pct) => (
              <g key={pct}>
                <line x1={padL} y1={toY(pct, 0, 100)} x2={W - padR} y2={toY(pct, 0, 100)} stroke={gridColor} strokeWidth={1} />
                <text x={padL - 8} y={toY(pct, 0, 100) + 3.5} textAnchor="end" fontSize={9.5} fontFamily="'JetBrains Mono', monospace" fill={axisColor}>
                  {pct}%
                </text>
              </g>
            ))}

            {CHANNELS.filter((ch) => active.has(ch.key)).map((ch) => (
              <polyline
                key={ch.key}
                fill="none"
                stroke={ch.color}
                strokeWidth={2}
                points={data.map((pt, i) => `${toX(i).toFixed(1)},${toY(pt[ch.key], ch.minVal ?? 0, ch.maxVal).toFixed(1)}`).join(' ')}
              />
            ))}

            {/* X axis labels */}
            {data.length > 0 &&
              [0, Math.floor(data.length / 2), data.length - 1].map((idx) => (
                <text
                  key={idx}
                  x={toX(idx)}
                  y={H - 12}
                  textAnchor={idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle'}
                  fontSize={9.5}
                  fontFamily="'JetBrains Mono', monospace"
                  fill={axisColor}
                >
                  {data[idx].label}
                </text>
              ))}

            {/* Hover crosshair */}
            {hoverIdx !== null && data[hoverIdx] && (
              <line
                x1={toX(hoverIdx)}
                y1={padT}
                x2={toX(hoverIdx)}
                y2={padT + plotH}
                stroke={axisColor}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            )}
          </svg>

          {hoverPt && (
            <div className="mt-2 p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
              <span className="font-bold text-[var(--scada-ink)]">{hoverPt.label}</span>
              {CHANNELS.filter((c) => active.has(c.key)).map((ch) => (
                <span key={ch.key} style={{ color: ch.color }}>
                  {ch.label}: {hoverPt[ch.key].toFixed(ch.unit === 't/m³' ? 3 : 1)} {ch.unit}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Shift Totalizers Summary */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Cumuls de production &amp; énergie (WQI)</h3>
          <button
            onClick={onResetTotals}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clôturer poste
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.mills.map((m) => (
            <div key={m.millTag} className="p-3.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[var(--scada-ink-muted)]">{m.totalizerTag} · Aujourd'hui</div>
                <div className="text-xl font-mono font-bold tabular-nums">{m.todayTotalT.toFixed(1)} <span className="text-xs font-normal text-[var(--scada-ink-muted)]">t</span></div>
              </div>
              <div>
                <div className="text-[var(--scada-ink-muted)]">0{m.id} Hier (YEST TOTAL)</div>
                <div className="text-xl font-mono font-bold tabular-nums">{m.yesterdayTotalT.toFixed(1)} <span className="text-xs font-normal text-[var(--scada-ink-muted)]">t</span></div>
              </div>
              <div>
                <div className="text-[var(--scada-ink-muted)]">Énergie cumulée</div>
                <div className="text-base font-mono font-semibold tabular-nums">{m.energyTotalKwh.toFixed(0)} kWh</div>
              </div>
              <div>
                <div className="text-[var(--scada-ink-muted)]">Spécifique moyen</div>
                <div className="text-base font-mono font-semibold tabular-nums">
                  {m.todayTotalT > 0.1 ? (m.energyTotalKwh / m.todayTotalT).toFixed(2) : '0.00'} kWh/t
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
