import React, { useState } from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { PlantState } from '../simulation/types';

interface AlarmsViewProps {
  state: PlantState;
  onAck: (id: string) => void;
  onAckAll: () => void;
}

export const AlarmsView: React.FC<AlarmsViewProps> = ({ state, onAck, onAckAll }) => {
  const [areaFilter, setAreaFilter] = useState<'ALL' | '22-ML-101' | '22-ML-102' | '22-TK-101'>('ALL');

  const filtered = state.alarms.filter((a) => areaFilter === 'ALL' || a.area === areaFilter);
  const unackedCount = state.alarms.filter((a) => !a.acked).length;

  const interlocks = [
    { tag: 'PSL22041', area: '22-ML-101', desc: 'Pression lubrification paliers ML-101', ok: state.mills[0].pslOk },
    { tag: 'LAH22031', area: '22-ML-101', desc: 'Niveau haut pré-mouilleur ML-101', ok: !state.mills[0].lahActive },
    { tag: 'FSL22061', area: '22-ML-101', desc: 'Eau de barrage garniture 22PP101', ok: state.mills[0].fslOk },
    { tag: 'PSL22141', area: '22-ML-102', desc: 'Pression lubrification paliers ML-102', ok: state.mills[1].pslOk },
    { tag: 'LAH22131', area: '22-ML-102', desc: 'Niveau haut pré-mouilleur ML-102', ok: !state.mills[1].lahActive },
    { tag: 'FSL22062', area: '22-ML-102', desc: 'Eau de barrage garniture 22PP104', ok: state.mills[1].fslOk },
    { tag: 'LSH22901', area: '22-TK-101', desc: 'Seuil haut puisard (22-PP-103)', ok: !state.common.lsh22901 },
    { tag: 'LSL22901', area: '22-TK-101', desc: 'Seuil bas puisard (marche sèche)', ok: !state.common.lsl22901 },
    { tag: 'FSL22071', area: '22-TK-101', desc: 'Eau de barrage garniture 22PP102', ok: state.common.fsl22071Ok },
  ];

  return (
    <div className="space-y-5">
      {/* Active Alarms Panel */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--scada-ink)]">
              Alarmes actives ({filtered.length}) · Non acquittées ({unackedCount})
            </h2>
            <p className="text-xs text-[var(--scada-ink-muted)]">Gestion des alarmes ISA-18.2 sur les deux lignes de broyage et le stockage pulpe.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              {(['ALL', '22-ML-101', '22-ML-102', '22-TK-101'] as const).map((area) => (
                <button
                  key={area}
                  onClick={() => setAreaFilter(area)}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                    areaFilter === area
                      ? 'bg-blue-600 text-white'
                      : 'text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
                  }`}
                >
                  {area === 'ALL' ? 'Toutes' : area}
                </button>
              ))}
            </div>
            <button
              onClick={onAckAll}
              disabled={unackedCount === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Tout acquitter
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--scada-ink-muted)] border border-dashed border-[var(--scada-border)] rounded">
            Aucune alarme active pour le filtre sélectionné.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[var(--scada-border)] text-left text-[var(--scada-ink-muted)]">
                  <th className="py-2 pr-3 font-medium">Heure</th>
                  <th className="py-2 px-3 font-medium">Sévérité</th>
                  <th className="py-2 px-3 font-medium">Zone</th>
                  <th className="py-2 px-3 font-medium">Tag</th>
                  <th className="py-2 px-3 font-medium">Message</th>
                  <th className="py-2 px-3 font-medium text-right">Valeur</th>
                  <th className="py-2 pl-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--scada-border)]/60">
                {filtered.map((a) => (
                  <tr key={a.id} className={a.acked ? 'opacity-65' : ''}>
                    <td className="py-2 pr-3 font-mono tabular-nums text-[var(--scada-ink-muted)]">{a.timestamp}</td>
                    <td className={`py-2 px-3 font-mono font-bold ${a.severity === 'CRITIQUE' ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {a.severity === 'CRITIQUE' ? '✖ CRITIQUE' : '▲ ALERTE'}
                    </td>
                    <td className="py-2 px-3 font-mono">{a.area}</td>
                    <td className="py-2 px-3 font-mono font-semibold">{a.tag}</td>
                    <td className="py-2 px-3">{a.message}</td>
                    <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">{a.valueText}</td>
                    <td className="py-2 pl-3 text-right">
                      {a.acked ? (
                        <span className="text-[var(--scada-ink-muted)] font-mono">ACQ</span>
                      ) : (
                        <button
                          onClick={() => onAck(a.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Ack
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Interlocks Matrix & Event Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
          <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Matrice des verrouillages physiques (Interlocks)</h3>
          <div className="divide-y divide-[var(--scada-border)]/60 text-xs">
            {interlocks.map((it) => (
              <div key={it.tag} className="flex items-center justify-between py-2 gap-2">
                <div className="min-w-0">
                  <span className="font-mono font-bold mr-2">{it.tag}</span>
                  <span className="text-[var(--scada-ink-muted)]">{it.desc}</span>
                </div>
                <span className={`font-mono font-bold shrink-0 ${it.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                  {it.ok ? 'OK' : 'DÉFAUT'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
          <h3 className="text-sm font-semibold text-[var(--scada-ink)]">Journal d’événements opérateur</h3>
          <div className="max-h-[290px] overflow-y-auto divide-y divide-[var(--scada-border)]/60 text-xs">
            {state.events.map((ev) => (
              <div key={ev.id} className="py-2 flex items-start gap-2">
                <span className="font-mono tabular-nums text-[var(--scada-ink-muted)] shrink-0">{ev.timestamp}</span>
                <span className="font-mono font-semibold shrink-0">{ev.tag}</span>
                <span className="text-[var(--scada-ink)]">{ev.action}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
