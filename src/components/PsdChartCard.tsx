import React, { useMemo, useState } from 'react';
import { computePsdProfile, rosinRammlerDx, rosinRammlerPassing } from '../simulation/physics';
import { MillTrainState } from '../simulation/types';

interface PsdChartCardProps {
  m1: MillTrainState;
  m2: MillTrainState;
  feedF80Um: number;
  darkMode: boolean;
}

type SeriesKey = 'ov1' | 'disch1' | 'ov2' | 'disch2' | 'feed';

export const PsdChartCard: React.FC<PsdChartCardProps> = ({ m1, m2, feedF80Um, darkMode }) => {
  const [zoomMode, setZoomMode] = useState<'product' | 'full'>('product');
  const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
    ov1: true,
    disch1: true,
    ov2: true,
    disch2: true,
    feed: false,
  });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const toggleSeries = (key: SeriesKey) => {
    setVisible((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  // Compute physical mill discharge P80 (coarser than cyclone overflow by circulating load ratio)
  const m1Active = m1.wic.pv > 0.1;
  const m2Active = m2.wic.pv > 0.1;
  const ov1P80 = m1Active ? Math.max(25, m1.physics.productP80Um) : Math.max(25, m1.physics.productP80Um || 90);
  const ov2P80 = m2Active ? Math.max(25, m2.physics.productP80Um) : Math.max(25, m2.physics.productP80Um || 90);
  const disch1P80 = Math.max(ov1P80 * (1.45 + m1.physics.circulatingLoadPct / 450), ov1P80 + 35);
  const disch2P80 = Math.max(ov2P80 * (1.45 + m2.physics.circulatingLoadPct / 450), ov2P80 + 35);

  const minUm = 10;
  const maxUm = zoomMode === 'product' ? 1000 : 25000;

  const points = useMemo(
    () => computePsdProfile(feedF80Um, disch1P80, ov1P80, disch2P80, ov2P80, minUm, maxUm, 90),
    [feedF80Um, disch1P80, ov1P80, disch2P80, ov2P80, minUm, maxUm]
  );

  // Chart geometry
  const W = 760;
  const H = 290;
  const padL = 52;
  const padR = 24;
  const padT = 22;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (d: number) =>
    padL + ((Math.log10(Math.max(minUm, Math.min(maxUm, d))) - Math.log10(minUm)) / (Math.log10(maxUm) - Math.log10(minUm))) * plotW;
  const toY = (pct: number) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

  const xTicks =
    zoomMode === 'product'
      ? [10, 20, 45, 75, 106, 150, 212, 300, 500, 1000]
      : [10, 45, 106, 300, 1000, 4000, 12000, 25000];

  const gridColor = darkMode ? '#263345' : '#e2e8f0';
  const axisColor = darkMode ? '#94a3b8' : '#475569';
  const targetFill = darkMode ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.11)';

  const seriesMeta: Array<{
    key: SeriesKey;
    label: string;
    color: string;
    dash?: string;
    p80: number;
    dataKey: 'ov1Pct' | 'disch1Pct' | 'ov2Pct' | 'disch2Pct' | 'feedPct';
    width: number;
  }> = [
    { key: 'ov1', label: '22-ML-101 · Surverse', color: '#2563eb', p80: ov1P80, dataKey: 'ov1Pct', width: 2.5 },
    { key: 'disch1', label: '22-ML-101 · Décharge', color: '#60a5fa', dash: '6 3', p80: disch1P80, dataKey: 'disch1Pct', width: 1.7 },
    { key: 'ov2', label: '22-ML-102 · Surverse', color: '#d97706', p80: ov2P80, dataKey: 'ov2Pct', width: 2.5 },
    { key: 'disch2', label: '22-ML-102 · Décharge', color: '#f59e0b', dash: '6 3', p80: disch2P80, dataKey: 'disch2Pct', width: 1.7 },
    { key: 'feed', label: 'Alimentation (F80)', color: axisColor, dash: '3 3', p80: feedF80Um, dataKey: 'feedPct', width: 1.5 },
  ];

  const hoverPt = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;

  const formatUm = (d: number) => (d >= 1000 ? `${(d / 1000).toFixed(d >= 10000 ? 0 : 1)} mm` : `${d.toFixed(d < 100 ? 0 : 0)} µm`);

  const statsRows = [
    {
      name: '22-ML-101 · Surverse (produit final)',
      color: 'text-blue-600 dark:text-blue-400',
      d80: ov1P80,
      n: 1.38,
      active: m1Active,
    },
    {
      name: '22-ML-101 · Décharge broyeur',
      color: 'text-blue-400',
      d80: disch1P80,
      n: 1.05,
      active: m1Active,
    },
    {
      name: '22-ML-102 · Surverse (produit final)',
      color: 'text-amber-600 dark:text-amber-400',
      d80: ov2P80,
      n: 1.38,
      active: m2Active,
    },
    {
      name: '22-ML-102 · Décharge broyeur',
      color: 'text-amber-500',
      d80: disch2P80,
      n: 1.05,
      active: m2Active,
    },
  ];

  return (
    <section className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
      {/* Header + Zoom Switch */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--scada-ink)]">
            Distribution granulométrique en temps réel · 22-ML-101 &amp; 22-ML-102
          </h3>
          <p className="text-xs text-[var(--scada-ink-muted)]">
            Passant cumulé (%) en fonction de la taille des particules (µm, échelle logarithmique) — modèle Rosin-Rammler couplé à la loi de Bond et aux hydrocyclones.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] shrink-0">
          <button
            onClick={() => {
              setZoomMode('product');
              setHoverIdx(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
              zoomMode === 'product'
                ? 'bg-blue-600 text-white'
                : 'text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
            }`}
          >
            Zoom produit (10–1 000 µm)
          </button>
          <button
            onClick={() => {
              setZoomMode('full');
              setVisible((v) => ({ ...v, feed: true }));
              setHoverIdx(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
              zoomMode === 'full'
                ? 'bg-blue-600 text-white'
                : 'text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
            }`}
          >
            Vue complète (10 µm–25 mm)
          </button>
        </div>
      </div>

      {/* Series Toggle Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {seriesMeta.map((s) => {
          const on = visible[s.key];
          return (
            <button
              key={s.key}
              onClick={() => toggleSeries(s.key)}
              className={`inline-flex items-center gap-2 px-2.5 py-1 text-xs rounded border cursor-pointer transition-colors whitespace-nowrap ${
                on
                  ? 'border-slate-500 bg-[var(--scada-surface)] text-[var(--scada-ink)] font-semibold'
                  : 'border-[var(--scada-border)] opacity-50 text-[var(--scada-ink-muted)]'
              }`}
            >
              <span
                className="inline-block w-3.5 h-0.5"
                style={{
                  backgroundColor: s.dash ? 'transparent' : s.color,
                  borderTop: s.dash ? `2px dashed ${s.color}` : undefined,
                }}
              />
              <span>{s.label}</span>
              <span className="font-mono text-[11px] tabular-nums text-[var(--scada-ink-muted)]">
                P80 {formatUm(s.p80)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive SVG Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[600px] h-auto cursor-crosshair"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const svgX = ((e.clientX - rect.left) / rect.width) * W;
            const frac = Math.max(0, Math.min(1, (svgX - padL) / plotW));
            setHoverIdx(Math.round(frac * (points.length - 1)));
          }}
          onMouseLeave={() => setHoverIdx(null)}
          role="img"
          aria-label="Graphique interactif de distribution granulométrique en temps réel pour 22-ML-101 et 22-ML-102"
        >
          {/* Target P80 optimal band (75–106 µm) */}
          <rect
            x={toX(75)}
            y={padT}
            width={Math.max(4, toX(106) - toX(75))}
            height={plotH}
            fill={targetFill}
          />
          <text
            x={(toX(75) + toX(106)) / 2}
            y={padT - 6}
            textAnchor="middle"
            fontSize={8.5}
            fontFamily="'JetBrains Mono', monospace"
            fill={darkMode ? '#34d399' : '#047857'}
          >
            Cible 75–106 µm
          </text>

          {/* Horizontal % passing grid */}
          {[0, 20, 40, 60, 80, 100].map((pct) => (
            <g key={pct}>
              <line
                x1={padL}
                y1={toY(pct)}
                x2={W - padR}
                y2={toY(pct)}
                stroke={pct === 80 ? (darkMode ? '#34d399' : '#059669') : gridColor}
                strokeWidth={pct === 80 ? 1.3 : 1}
                strokeDasharray={pct === 80 ? '5 3' : undefined}
              />
              <text
                x={padL - 8}
                y={toY(pct) + 3.5}
                textAnchor="end"
                fontSize={9.5}
                fontFamily="'JetBrains Mono', monospace"
                fontWeight={pct === 80 ? 700 : 400}
                fill={pct === 80 ? (darkMode ? '#34d399' : '#047857') : axisColor}
              >
                {pct}%
              </text>
            </g>
          ))}

          {/* P80 horizontal label */}
          <text
            x={W - padR - 4}
            y={toY(80) - 5}
            textAnchor="end"
            fontSize={8.5}
            fontFamily="'JetBrains Mono', monospace"
            fontWeight={700}
            fill={darkMode ? '#34d399' : '#047857'}
          >
            P80
          </text>

          {/* Vertical log-scale particle size grid */}
          {xTicks.map((d) => (
            <g key={d}>
              <line x1={toX(d)} y1={padT} x2={toX(d)} y2={padT + plotH} stroke={gridColor} strokeWidth={1} />
              <text
                x={toX(d)}
                y={padT + plotH + 16}
                textAnchor="middle"
                fontSize={9.5}
                fontFamily="'JetBrains Mono', monospace"
                fill={axisColor}
              >
                {d >= 1000 ? `${d / 1000} mm` : `${d}`}
              </text>
            </g>
          ))}

          {/* Axis labels */}
          <text
            x={padL + plotW / 2}
            y={H - 8}
            textAnchor="middle"
            fontSize={10}
            fontFamily="'IBM Plex Sans', sans-serif"
            fill={axisColor}
          >
            Taille de particule (µm — échelle logarithmique)
          </text>
          <text
            x={14}
            y={padT + plotH / 2}
            textAnchor="middle"
            fontSize={10}
            fontFamily="'IBM Plex Sans', sans-serif"
            fill={axisColor}
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
          >
            Passant cumulé (%)
          </text>

          {/* Curves */}
          {seriesMeta
            .filter((s) => visible[s.key])
            .map((s) => (
              <polyline
                key={s.key}
                fill="none"
                stroke={s.color}
                strokeWidth={s.width}
                strokeDasharray={s.dash}
                points={points.map((pt) => `${toX(pt.dUm).toFixed(1)},${toY(pt[s.dataKey]).toFixed(1)}`).join(' ')}
              />
            ))}

          {/* P80 intersection dots for visible product curves */}
          {visible.ov1 && ov1P80 >= minUm && ov1P80 <= maxUm && (
            <circle cx={toX(ov1P80)} cy={toY(80)} r={4.5} fill="#2563eb" stroke="#fff" strokeWidth={1.5} />
          )}
          {visible.ov2 && ov2P80 >= minUm && ov2P80 <= maxUm && (
            <circle cx={toX(ov2P80)} cy={toY(80)} r={4.5} fill="#d97706" stroke="#fff" strokeWidth={1.5} />
          )}

          {/* Hover crosshair & probe dots */}
          {hoverPt && (
            <g>
              <line
                x1={toX(hoverPt.dUm)}
                y1={padT}
                x2={toX(hoverPt.dUm)}
                y2={padT + plotH}
                stroke={axisColor}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {seriesMeta
                .filter((s) => visible[s.key])
                .map((s) => (
                  <circle
                    key={`h-${s.key}`}
                    cx={toX(hoverPt.dUm)}
                    cy={toY(hoverPt[s.dataKey])}
                    r={3.8}
                    fill={s.color}
                    stroke={darkMode ? '#0f172a' : '#ffffff'}
                    strokeWidth={1.2}
                  />
                ))}
            </g>
          )}
        </svg>

        {/* Crosshair live readout strip */}
        <div className="mt-2 px-3 py-2 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono tabular-nums min-h-[34px]">
          {hoverPt ? (
            <>
              <span className="font-bold text-[var(--scada-ink)]">d = {formatUm(hoverPt.dUm)}</span>
              {seriesMeta
                .filter((s) => visible[s.key])
                .map((s) => (
                  <span key={s.key} style={{ color: s.color }} className="font-semibold">
                    {s.label}: {hoverPt[s.dataKey].toFixed(1)} %
                  </span>
                ))}
            </>
          ) : (
            <span className="font-sans text-[var(--scada-ink-muted)]">
              Survolez le graphique pour inspecter le passant cumulé (%) à n’importe quelle taille de grain (µm).
            </span>
          )}
        </div>
      </div>

      {/* Percentiles & Key Sieve Cuts Table */}
      <div className="overflow-x-auto pt-1">
        <table className="w-full text-xs border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-[var(--scada-border)] text-left text-[var(--scada-ink-muted)]">
              <th className="py-2 pr-3 font-medium">Flux granulométrique</th>
              <th className="py-2 px-3 font-medium text-right font-mono">D10</th>
              <th className="py-2 px-3 font-medium text-right font-mono">D50</th>
              <th className="py-2 px-3 font-medium text-right font-mono">P80</th>
              <th className="py-2 px-3 font-medium text-right font-mono">&lt; 45 µm</th>
              <th className="py-2 px-3 font-medium text-right font-mono">&lt; 75 µm</th>
              <th className="py-2 pl-3 font-medium text-right font-mono">&lt; 106 µm</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--scada-border)]/60 font-mono tabular-nums">
            {statsRows.map((row) => (
              <tr key={row.name} className={row.active ? '' : 'opacity-55'}>
                <td className={`py-2 pr-3 font-sans font-medium ${row.color}`}>
                  {row.name} {!row.active ? '(arrêt)' : ''}
                </td>
                <td className="py-2 px-3 text-right">{rosinRammlerDx(10, row.d80, row.n).toFixed(0)} µm</td>
                <td className="py-2 px-3 text-right">{rosinRammlerDx(50, row.d80, row.n).toFixed(0)} µm</td>
                <td className="py-2 px-3 text-right font-bold">{row.d80.toFixed(0)} µm</td>
                <td className="py-2 px-3 text-right">{rosinRammlerPassing(45, row.d80, row.n).toFixed(1)} %</td>
                <td className="py-2 px-3 text-right">{rosinRammlerPassing(75, row.d80, row.n).toFixed(1)} %</td>
                <td className="py-2 pl-3 text-right">{rosinRammlerPassing(106, row.d80, row.n).toFixed(1)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
