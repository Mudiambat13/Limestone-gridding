import React, { useMemo, useState } from 'react';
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

type WindowOption = 30 | 60 | 'all';

interface SeriesMeta {
  key: keyof Omit<TrendPoint, 't' | 'label'>;
  label: string;
  color: string;
  sp?: number;
}

const DedicatedDualTrendCard: React.FC<{
  title: string;
  subtitle: string;
  unit: string;
  decimals: number;
  baseMax: number;
  data: TrendPoint[];
  series: [SeriesMeta, SeriesMeta];
  band?: { lo: number; hi: number; label: string };
  syncHoverIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
  darkMode: boolean;
}> = ({
  title,
  subtitle,
  unit,
  decimals,
  baseMax,
  data,
  series,
  band,
  syncHoverIdx,
  onHoverIdx,
  darkMode,
}) => {
  const [s1, s2] = series;

  const stats = useMemo(() => {
    const calc = (k: SeriesMeta['key']) => {
      if (data.length === 0) return { cur: 0, min: 0, avg: 0, max: 0 };
      let min = Infinity;
      let max = -Infinity;
      let sum = 0;
      for (const pt of data) {
        const v = pt[k];
        if (v < min) min = v;
        if (v > max) max = v;
        sum += v;
      }
      return {
        cur: data[data.length - 1][k],
        min,
        avg: sum / data.length,
        max,
      };
    };
    const st1 = calc(s1.key);
    const st2 = calc(s2.key);
    const spMax = Math.max(s1.sp ?? 0, s2.sp ?? 0);
    const yMax = Math.max(baseMax, Math.ceil(Math.max(st1.max, st2.max, spMax, band?.hi ?? 0) * 1.12 / 10) * 10);
    return { st1, st2, yMax };
  }, [data, s1.key, s2.key, s1.sp, s2.sp, baseMax, band?.hi]);

  const W = 440;
  const H = 196;
  const padL = 42;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (i: number) => padL + (data.length <= 1 ? 0 : (i / (data.length - 1)) * plotW);
  const toY = (v: number) => padT + plotH - Math.max(0, Math.min(1, v / Math.max(1, stats.yMax))) * plotH;

  const buildPath = (k: SeriesMeta['key']) =>
    data.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt[k]).toFixed(1)}`).join(' ');

  const gridColor = darkMode ? '#263345' : '#e2e8f0';
  const axisColor = darkMode ? '#94a3b8' : '#475569';
  const activeIdx = syncHoverIdx !== null && data[syncHoverIdx] ? syncHoverIdx : null;
  const activePt = activeIdx !== null ? data[activeIdx] : null;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => stats.yMax * f);

  return (
    <section className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[var(--scada-ink)] truncate">{title}</h3>
          <p className="text-[11px] text-[var(--scada-ink-muted)] truncate">{subtitle}</p>
        </div>
        {activePt && (
          <span className="font-mono text-[10px] font-semibold text-[var(--scada-ink-muted)] shrink-0">
            {activePt.label}
          </span>
        )}
      </div>

      {/* Live dual readouts */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {[
          { meta: s1, st: stats.st1 },
          { meta: s2, st: stats.st2 },
        ].map(({ meta, st }) => {
          const shownVal = activePt ? activePt[meta.key] : st.cur;
          return (
            <div key={meta.key} className="px-2.5 py-1.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="flex items-center gap-1.5 text-[10px] text-[var(--scada-ink-muted)] truncate">
                <span className="w-2.5 h-1 rounded-sm shrink-0" style={{ backgroundColor: meta.color }} />
                <span className="truncate">{meta.label}</span>
              </div>
              <div className="font-mono font-bold text-base tabular-nums text-[var(--scada-ink)] leading-tight mt-0.5">
                {shownVal.toFixed(decimals)}
                <span className="text-[10px] font-normal text-[var(--scada-ink-muted)] ml-1">{unit}</span>
              </div>
              <div className="font-mono text-[9.5px] text-[var(--scada-ink-muted)] tabular-nums mt-0.5">
                min {st.min.toFixed(decimals)} · moy {st.avg.toFixed(decimals)} · max {st.max.toFixed(decimals)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Real-unit SVG plot */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto cursor-crosshair select-none"
        onMouseMove={(e) => {
          if (data.length === 0) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * W;
          const frac = Math.max(0, Math.min(1, (x - padL) / plotW));
          onHoverIdx(Math.round(frac * Math.max(0, data.length - 1)));
        }}
        onMouseLeave={() => onHoverIdx(null)}
        role="img"
        aria-label={`Tendance temps réel : ${title}`}
      >
        {/* Optional optimal operating band */}
        {band && (
          <>
            <rect
              x={padL}
              y={toY(band.hi)}
              width={plotW}
              height={Math.max(0, toY(band.lo) - toY(band.hi))}
              fill={darkMode ? '#0ea5e9' : '#0284c7'}
              fillOpacity={darkMode ? 0.08 : 0.06}
            />
            <text
              x={W - padR - 4}
              y={toY(band.hi) + 10}
              textAnchor="end"
              fontSize={8}
              fontFamily="'JetBrains Mono', monospace"
              fill={darkMode ? '#7dd3fc' : '#0369a1'}
              opacity={0.75}
            >
              {band.label}
            </text>
          </>
        )}

        {/* Horizontal grid */}
        {yTicks.map((val, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              y1={toY(val)}
              x2={W - padR}
              y2={toY(val)}
              stroke={gridColor}
              strokeWidth={1}
            />
            <text
              x={padL - 6}
              y={toY(val) + 3}
              textAnchor="end"
              fontSize={9}
              fontFamily="'JetBrains Mono', monospace"
              fill={axisColor}
            >
              {val >= 100 ? val.toFixed(0) : val.toFixed(val % 1 === 0 ? 0 : 1)}
            </text>
          </g>
        ))}

        {/* Dashed setpoint reference lines */}
        {[s1, s2].map((meta) =>
          meta.sp !== undefined && meta.sp > 0.1 ? (
            <line
              key={`sp-${meta.key}`}
              x1={padL}
              y1={toY(meta.sp)}
              x2={W - padR}
              y2={toY(meta.sp)}
              stroke={meta.color}
              strokeWidth={1}
              strokeOpacity={0.45}
              strokeDasharray="4 3"
            />
          ) : null
        )}

        {/* Series curves */}
        {data.length > 1 && (
          <>
            <path d={buildPath(s1.key)} fill="none" stroke={s1.color} strokeWidth={2} strokeLinejoin="round" />
            <path d={buildPath(s2.key)} fill="none" stroke={s2.color} strokeWidth={2} strokeLinejoin="round" />
          </>
        )}

        {/* X axis labels */}
        {data.length > 0 &&
          [0, Math.floor(data.length / 2), data.length - 1].map((idx, pos) => (
            <text
              key={`${idx}-${pos}`}
              x={toX(idx)}
              y={H - 8}
              textAnchor={pos === 0 ? 'start' : pos === 2 ? 'end' : 'middle'}
              fontSize={8.5}
              fontFamily="'JetBrains Mono', monospace"
              fill={axisColor}
            >
              {data[idx].label}
            </text>
          ))}

        {/* Synchronized hover crosshair + dots */}
        {activeIdx !== null && activePt && (
          <g>
            <line
              x1={toX(activeIdx)}
              y1={padT}
              x2={toX(activeIdx)}
              y2={padT + plotH}
              stroke={axisColor}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <circle cx={toX(activeIdx)} cy={toY(activePt[s1.key])} r={3.5} fill={s1.color} stroke={darkMode ? '#0f172a' : '#fff'} strokeWidth={1.2} />
            <circle cx={toX(activeIdx)} cy={toY(activePt[s2.key])} r={3.5} fill={s2.color} stroke={darkMode ? '#0f172a' : '#fff'} strokeWidth={1.2} />
          </g>
        )}
      </svg>
    </section>
  );
};

export const TrendsView: React.FC<TrendsViewProps> = ({ state, onResetTotals, darkMode }) => {
  const [windowOpt, setWindowOpt] = useState<WindowOption>('all');
  const [syncHoverIdx, setSyncHoverIdx] = useState<number | null>(null);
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
  const windowedData = useMemo(() => {
    if (windowOpt === 'all') return data;
    return data.slice(-windowOpt);
  }, [data, windowOpt]);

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
  const m1 = state.mills[0];
  const m2 = state.mills[1];

  return (
    <div className="space-y-5">
      {/* Dedicated real-unit live trend charts header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--scada-ink)]">
            Tendances temps réel · Débit d’alimentation, Puissance &amp; Pression cyclones
          </h2>
          <p className="text-xs text-[var(--scada-ink-muted)]">
            Unités réelles en direct avec curseur synchronisé sur les 3 graphiques · pointillés = consignes (SP).
          </p>
        </div>
        <div className="flex items-center gap-1 p-0.5 rounded border border-[var(--scada-border)] bg-[var(--scada-panel)]" role="group" aria-label="Fenêtre temporelle">
          {([
            [30, '30 pts'],
            [60, '60 pts'],
            ['all', `Tout (${data.length})`],
          ] as Array<[WindowOption, string]>).map(([opt, label]) => (
            <button
              key={String(opt)}
              onClick={() => {
                setWindowOpt(opt);
                setSyncHoverIdx(null);
              }}
              className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded cursor-pointer transition-colors ${
                windowOpt === opt
                  ? 'bg-blue-600 text-white'
                  : 'text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Dedicated Live Trend Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <DedicatedDualTrendCard
          title="Débit d’alimentation calcaire"
          subtitle="Extracteurs pesés WI22011 & WI22111"
          unit="t/h"
          decimals={2}
          baseMax={18}
          data={windowedData}
          series={[
            { key: 'wi1Th', label: 'WI22011 · 22-ML-101', color: '#059669', sp: m1.wic.sp },
            { key: 'wi2Th', label: 'WI22111 · 22-ML-102', color: '#0d9488', sp: m2.wic.sp },
          ]}
          syncHoverIdx={syncHoverIdx}
          onHoverIdx={setSyncHoverIdx}
          darkMode={darkMode}
        />

        <DedicatedDualTrendCard
          title="Puissance broyeurs"
          subtitle={`Cumul actuel : ${(m1.totalPowerKw + m2.totalPowerKw).toFixed(1)} kW (A + B)`}
          unit="kW"
          decimals={1}
          baseMax={220}
          data={windowedData}
          series={[
            { key: 'p1Kw', label: '22-ML-101 (A+B)', color: '#2563eb' },
            { key: 'p2Kw', label: '22-ML-102 (A+B)', color: '#d97706' },
          ]}
          syncHoverIdx={syncHoverIdx}
          onHoverIdx={setSyncHoverIdx}
          darkMode={darkMode}
        />

        <DedicatedDualTrendCard
          title="Pression des hydrocyclones"
          subtitle="Transmetteurs PIT22101 & PIT22104"
          unit="kPa"
          decimals={1}
          baseMax={180}
          data={windowedData}
          series={[
            { key: 'pit1Kpa', label: 'PIT22101 · 22-CS-101', color: '#0284c7', sp: m1.picCyclone.sp },
            { key: 'pit2Kpa', label: 'PIT22104 · 22-CS-102', color: '#ea580c', sp: m2.picCyclone.sp },
          ]}
          band={{ lo: 80, hi: 120, label: 'Zone cible 80–120 kPa' }}
          syncHoverIdx={syncHoverIdx}
          onHoverIdx={setSyncHoverIdx}
          darkMode={darkMode}
        />
      </div>

      {/* Main Normalized Multi-Channel Recorder Card */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--scada-ink)]">Enregistreur multi-voies comparatif</h2>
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
