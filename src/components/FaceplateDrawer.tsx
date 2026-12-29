import React from 'react';
import { X, Play, Square, RotateCcw, AlertTriangle, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { MillTrainState, PIDController, PlantState, SelectedTagId } from '../simulation/types';

interface FaceplateDrawerProps {
  state: PlantState;
  selectedTag: SelectedTagId;
  onClose: () => void;
  onUpdate: (mutator: (draft: PlantState) => void, logTag?: string, logAction?: string) => void;
  onOpenPidPanel?: () => void;
  onSelectTag?: (tag: SelectedTagId) => void;
}

const RangeRow: React.FC<{
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  disabled?: boolean;
}> = ({ label, value, unit, min, max, step = 0.1, onChange, disabled }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="text-[var(--scada-ink-muted)]">{label}</span>
      <span className="font-mono font-semibold tabular-nums text-[var(--scada-ink)]">
        {value.toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0)} {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1.5 rounded bg-slate-300 dark:bg-slate-700 accent-blue-600 cursor-pointer disabled:opacity-40"
    />
  </div>
);

const MetricRow: React.FC<{ label: string; value: string; accent?: string }> = ({ label, value, accent }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-[var(--scada-border)]/60 text-xs">
    <span className="text-[var(--scada-ink-muted)]">{label}</span>
    <span className={`font-mono font-semibold tabular-nums ${accent ?? 'text-[var(--scada-ink)]'}`}>{value}</span>
  </div>
);

export const FaceplateDrawer: React.FC<FaceplateDrawerProps> = ({
  state,
  selectedTag,
  onClose,
  onUpdate,
  onOpenPidPanel,
  onSelectTag,
}) => {
  if (!selectedTag) return null;

  const isTrain1 =
    selectedTag.endsWith('101') ||
    selectedTag.endsWith('101A') ||
    selectedTag.endsWith('101B') ||
    selectedTag === 'WIC22011' ||
    selectedTag === 'FIC22050' ||
    selectedTag === 'FIC22030' ||
    selectedTag === 'LIC22050' ||
    selectedTag === 'SFC1';

  const isTrain2 =
    (selectedTag.endsWith('102') && selectedTag !== 'PP102') ||
    selectedTag.endsWith('102A') ||
    selectedTag.endsWith('102B') ||
    selectedTag === 'WIC22111' ||
    selectedTag === 'FIC22150' ||
    selectedTag === 'FIC22130' ||
    selectedTag === 'LIC22150' ||
    selectedTag === 'PIC22104' ||
    selectedTag === 'PP104' ||
    selectedTag === 'SFC2';

  const millIdx: 0 | 1 = isTrain1 ? 0 : isTrain2 ? 1 : 0;
  const mill = state.mills[millIdx];
  const c = state.common;

  const renderPidPanel = (
    pid: PIDController,
    getRef: (d: PlantState) => PIDController,
    onManualOp: (d: PlantState, val: number) => void,
    onModeChange?: (d: PlantState, mode: 'AUTO' | 'MAN') => void
  ) => {
    const isDensity = pid.unit === 't/m³';
    const isPressure = pid.unit === 'kPa';
    const kpMax = isDensity ? 80 : isPressure ? 4 : 20;
    const kpStep = isPressure ? 0.05 : isDensity ? 0.5 : 0.1;
    const kiMax = isDensity ? 5 : isPressure ? 0.8 : 3;
    const kiStep = isPressure ? 0.01 : isDensity ? 0.05 : 0.02;
    const kdMax = isDensity ? 6 : isPressure ? 1.5 : 2;
    const kdStep = isPressure ? 0.02 : isDensity ? 0.05 : 0.02;
    const tiEq = pid.ki > 0.001 ? `${(pid.kp / pid.ki).toFixed(1)} s` : '∞';

    return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
          <div className="text-[10px] text-[var(--scada-ink-muted)]">PV Mesure</div>
          <div className="text-base font-mono font-bold tabular-nums">{pid.pv.toFixed(2)}</div>
          <div className="text-[10px] font-mono text-[var(--scada-ink-muted)]">{pid.unit}</div>
        </div>
        <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
          <div className="text-[10px] text-blue-600 dark:text-blue-400">SP Consigne</div>
          <div className="text-base font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">{pid.sp.toFixed(2)}</div>
          <div className="text-[10px] font-mono text-[var(--scada-ink-muted)]">{pid.unit}</div>
        </div>
        <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
          <div className="text-[10px] text-amber-700 dark:text-amber-400">OP Sortie</div>
          <div className="text-base font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">{pid.op.toFixed(1)}</div>
          <div className="text-[10px] font-mono text-[var(--scada-ink-muted)]">%</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
        {(['AUTO', 'MAN'] as const).map((m) => (
          <button
            key={m}
            onClick={() =>
              onUpdate(
                (d) => {
                  getRef(d).mode = m;
                  onModeChange?.(d, m);
                },
                pid.tag,
                `Mode basculé en ${m}`
              )
            }
            className={`flex-1 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              pid.mode === m
                ? m === 'AUTO'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-700 text-white'
                : 'text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
            }`}
          >
            {m === 'AUTO' ? 'Automatique' : 'Manuel'}
          </button>
        ))}
      </div>

      <RangeRow
        label="Consigne (SP)"
        value={pid.sp}
        unit={pid.unit}
        min={pid.minSp}
        max={pid.maxSp}
        step={pid.unit === 't/m³' ? 0.01 : isPressure ? 1 : 0.1}
        onChange={(v) =>
          onUpdate((d) => {
            getRef(d).sp = v;
          }, pid.tag, `SP réglé à ${v.toFixed(2)} ${pid.unit}`)
        }
      />

      <RangeRow
        label="Sortie directe (OP)"
        value={pid.op}
        unit="%"
        min={pid.minOp}
        max={pid.maxOp}
        step={0.5}
        disabled={pid.mode === 'AUTO'}
        onChange={(v) =>
          onUpdate((d) => {
            const ref = getRef(d);
            ref.op = v;
            onManualOp(d, v);
          }, pid.tag, `OP manuel à ${v.toFixed(1)} %`)
        }
      />

      <div className="pt-2 border-t border-[var(--scada-border)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[var(--scada-ink)]">Réglage PID (Kp, Ki, Kd)</div>
          <span className="text-[10px] font-mono text-[var(--scada-ink-muted)]">Ti éq. {tiEq}</span>
        </div>
        <RangeRow
          label="Gain proportionnel (Kp)"
          value={pid.kp}
          unit=""
          min={0}
          max={kpMax}
          step={kpStep}
          onChange={(v) =>
            onUpdate((d) => {
              const ref = getRef(d);
              ref.kp = v;
              ref.ti = ref.ki > 0.001 ? v / ref.ki : 999;
            })
          }
        />
        <RangeRow
          label="Gain intégral (Ki)"
          value={pid.ki}
          unit="1/s"
          min={0}
          max={kiMax}
          step={kiStep}
          onChange={(v) =>
            onUpdate((d) => {
              const ref = getRef(d);
              ref.ki = v;
              ref.ti = v > 0.001 ? ref.kp / v : 999;
            })
          }
        />
        <RangeRow
          label="Gain dérivé (Kd)"
          value={pid.kd}
          unit="s"
          min={0}
          max={kdMax}
          step={kdStep}
          onChange={(v) =>
            onUpdate((d) => {
              getRef(d).kd = v;
            })
          }
        />
        {onOpenPidPanel && (pid.tag.startsWith('FIC') || pid.tag.startsWith('PIC')) && (
          <button
            onClick={onOpenPidPanel}
            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Ouvrir le panneau PID complet
          </button>
        )}
      </div>
    </div>
    );
  };

  let title = '';
  let subtitle = '';
  let content: React.ReactNode = null;

  if (selectedTag === 'WIC22011' || selectedTag === 'WIC22111') {
    title = mill.wic.tag;
    subtitle = mill.wic.label;
    content = (
      <div className="space-y-4">
        {renderPidPanel(
          mill.wic,
          (d) => d.mills[millIdx].wic,
          (d, val) => {
            d.mills[millIdx].feederVfdPct = val;
          }
        )}
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Vitesse bande" value={`${mill.feederSpeedPct.toFixed(0)} %`} />
          <MetricRow label="Total jour" value={`${mill.todayTotalT.toFixed(1)} t`} />
          <MetricRow label="Total hier" value={`${mill.yesterdayTotalT.toFixed(1)} t`} />
        </div>
      </div>
    );
  } else if (selectedTag === 'FIC22050' || selectedTag === 'FIC22150') {
    title = mill.ficPw.tag;
    subtitle = `Raw Water · Pré-mouilleur · Commande vanne ${mill.pwValveTag}`;
    content = (
      <div className="space-y-4">
        {renderPidPanel(
          mill.ficPw,
          (d) => d.mills[millIdx].ficPw,
          () => {}
        )}
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label={`Position vanne ${mill.pwValveTag}`} value={`${mill.pwValvePct.toFixed(1)} %`} />
          <p className="text-[11px] text-[var(--scada-ink-muted)] pt-1.5">
            La vanne <span className="font-mono font-semibold">{mill.pwValveTag}</span> est commandée directement par la sortie OP de <span className="font-mono font-semibold">{mill.ficPw.tag}</span>.
          </p>
        </div>
      </div>
    );
  } else if (selectedTag === 'FIC22030' || selectedTag === 'FIC22130') {
    title = mill.ficDil.tag;
    subtitle = `Raw Water · Hopper ${mill.hopperDischTag} · Commande vanne ${mill.dilValveTag}`;
    content = (
      <div className="space-y-4">
        {renderPidPanel(
          mill.ficDil,
          (d) => d.mills[millIdx].ficDil,
          () => {}
        )}
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label={`Position vanne ${mill.dilValveTag}`} value={`${mill.dilValvePct.toFixed(1)} %`} />
          <p className="text-[11px] text-[var(--scada-ink-muted)] pt-1.5">
            La vanne <span className="font-mono font-semibold">{mill.dilValveTag}</span> dépend directement de la sortie OP de <span className="font-mono font-semibold">{mill.ficDil.tag}</span> (en Auto comme en Manuel).
          </p>
        </div>
      </div>
    );
  } else if (selectedTag === 'LIC22050' || selectedTag === 'LIC22150') {
    title = mill.licHopper.tag;
    subtitle = `Niveau bâche ${mill.hopperDischTag} → ${mill.pumpTag}`;
    content = (
      <div className="space-y-4">
        {renderPidPanel(
          mill.licHopper,
          (d) => d.mills[millIdx].licHopper,
          (d, val) => {
            d.mills[millIdx].pumpVfdPct = val;
            d.mills[millIdx].pumpSpeedPct = val;
          },
          (d, mode) => {
            if (mode === 'AUTO') d.mills[millIdx].picCyclone.mode = 'MAN';
          }
        )}
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Marge NPSH pompe" value={`${mill.physics.pumpNpshMarginM.toFixed(2)} m`} />
          <MetricRow label={`Pression cyclone ${mill.cycloneTag} (${mill.pitTag})`} value={`${mill.pitKpa.toFixed(1)} kPa`} />
          <MetricRow label="Concentration pulpe" value={`${mill.physics.hopperSolidsPct.toFixed(1)} %`} />
        </div>
      </div>
    );
  } else if (selectedTag === 'PIC22101' || selectedTag === 'PIC22104') {
    title = mill.picCyclone.tag;
    subtitle = `Pression cyclone ${mill.cycloneTag} (${mill.pitTag}) → ${mill.pumpTag}`;
    content = (
      <div className="space-y-4">
        {renderPidPanel(
          mill.picCyclone,
          (d) => d.mills[millIdx].picCyclone,
          (d, val) => {
            d.mills[millIdx].pumpVfdPct = val;
            d.mills[millIdx].pumpSpeedPct = val;
          },
          (d, mode) => {
            if (mode === 'AUTO') d.mills[millIdx].licHopper.mode = 'MAN';
          }
        )}
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label={`Vitesse pompe ${mill.pumpTag}`} value={`${mill.pumpSpeedPct.toFixed(0)} %`} />
          <MetricRow label="Maille de coupure d50c" value={`${mill.physics.cutSizeD50Um.toFixed(0)} µm`} />
          <MetricRow label="Charge circulante" value={`${mill.physics.circulatingLoadPct.toFixed(0)} %`} />
          <p className="text-[11px] text-[var(--scada-ink-muted)] pt-1.5">
            Passer <span className="font-mono font-semibold">{mill.picCyclone.tag}</span> en AUTO bascule automatiquement{' '}
            <span className="font-mono font-semibold">{mill.licHopper.tag}</span> en MAN pour éviter tout conflit sur la pompe{' '}
            <span className="font-mono font-semibold">{mill.pumpTag}</span>.
          </p>
        </div>
      </div>
    );
  } else if (selectedTag === 'FE101' || selectedTag === 'FE102') {
    title = mill.feederTag;
    subtitle = `Extracteur à bande · ${mill.hopperFeedTag}`;
    content = (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            onClick={() => onUpdate((d) => { d.mills[millIdx].feederRunning = true; }, mill.feederTag, 'Démarrage extracteur')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Démarrer
          </button>
          <button
            onClick={() => onUpdate((d) => { d.mills[millIdx].feederRunning = false; }, mill.feederTag, 'Arrêt extracteur')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Arrêter
          </button>
        </div>
        <RangeRow
          label="Sortie variateur VFD"
          value={mill.feederVfdPct}
          unit="%"
          min={0}
          max={100}
          step={0.5}
          onChange={(v) =>
            onUpdate((d) => {
              d.mills[millIdx].wic.mode = 'MAN';
              d.mills[millIdx].feederVfdPct = v;
              d.mills[millIdx].feederSpeedPct = Math.min(100, v * 1.32);
            }, mill.feederTag, `VFD réglé à ${v.toFixed(1)} %`)
          }
        />
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Débit mesuré" value={`${mill.wic.pv.toFixed(2)} t/h`} />
          <MetricRow label="Vitesse bande" value={`${mill.feederSpeedPct.toFixed(0)} %`} />
          <MetricRow label="Total jour" value={`${mill.todayTotalT.toFixed(1)} t`} />
        </div>
      </div>
    );
  } else if (selectedTag === 'ML101A' || selectedTag === 'ML101B' || selectedTag === 'ML102A' || selectedTag === 'ML102B') {
    const isA = selectedTag.endsWith('A');
    const mot = isA ? mill.motorA : mill.motorB;
    const key = isA ? 'motorA' : 'motorB';
    title = mot.tag;
    subtitle = `Moteur d'entraînement ${isA ? 'principal A' : 'secondaire B'} · ${mill.millTag}`;
    content = (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            onClick={() =>
              onUpdate((d) => {
                if (!d.mills[millIdx].pslOk) return;
                d.mills[millIdx][key].running = true;
                if (!isA) d.mills[millIdx].faults.motorBTrip = false;
              }, mot.tag, 'Démarrage moteur')
            }
            disabled={!mill.pslOk}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Démarrer
          </button>
          <button
            onClick={() => onUpdate((d) => { d.mills[millIdx][key].running = false; }, mot.tag, 'Arrêt moteur')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Arrêter
          </button>
        </div>

        <RangeRow
          label="Vitesse variateur"
          value={mot.speedPct}
          unit="%"
          min={0}
          max={100}
          step={1}
          onChange={(v) =>
            onUpdate((d) => {
              d.mills[millIdx][key].speedPct = v;
              d.mills[millIdx][key].mode = 'MAN';
            }, mot.tag, `Vitesse moteur à ${v.toFixed(0)} %`)
          }
        />

        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Puissance absorbée" value={`${mot.powerKw.toFixed(1)} kW`} />
          <MetricRow label="Courant (600 V tri.)" value={`${mot.currentA.toFixed(1)} A`} />
          <MetricRow label="Couple" value={`${mot.torquePct.toFixed(1)} %`} />
          <MetricRow label="Température bobinage" value={`${mot.tempC.toFixed(1)} °C`} />
          <MetricRow label="Vibration palier" value={`${mot.vibrationMmS.toFixed(2)} mm/s`} />
          <MetricRow label="Déséquilibre A / B" value={`${mill.physics.motorImbalancePct.toFixed(1)} %`} accent={mill.physics.motorImbalancePct > 40 ? 'text-amber-600' : undefined} />
        </div>
      </div>
    );
  } else if (selectedTag === 'ML101' || selectedTag === 'ML102' || selectedTag === 'SFC1' || selectedTag === 'SFC2') {
    title = selectedTag.startsWith('SFC') ? mill.sfcTag : mill.millTag;
    subtitle = `${mill.name} · Broyeur à boulets bi-moteur`;
    const toggleFault = (k: keyof MillTrainState['faults'], label: string) =>
      onUpdate(
        (d) => {
          d.mills[millIdx].faults[k] = !d.mills[millIdx].faults[k];
        },
        mill.millTag,
        `Défaut ${label} : ${mill.faults[k] ? 'supprimé' : 'simulé'}`
      );

    content = (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="text-xs text-[var(--scada-ink-muted)]">Mode d'exploitation (GrindingOPMode)</div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
            {(['Auto', 'Manuel', 'Maintenance'] as const).map((om) => (
              <button
                key={om}
                onClick={() => onUpdate((d) => { d.mills[millIdx].opMode = om; }, mill.millTag, `Mode passé en ${om}`)}
                className={`py-1.5 text-xs font-semibold rounded cursor-pointer ${
                  mill.opMode === om ? 'bg-blue-600 text-white' : 'text-[var(--scada-ink-muted)] hover:text-[var(--scada-ink)]'
                }`}
              >
                {om}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Séquence SFC</span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{mill.seqState}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() =>
                onUpdate((d) => {
                  d.mills[millIdx].opMode = 'Auto';
                  d.mills[millIdx].targetRunning = true;
                }, mill.sfcTag, 'Lancement séquence démarrage')
              }
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" /> Séq. Démarrer
            </button>
            <button
              onClick={() =>
                onUpdate((d) => {
                  d.mills[millIdx].opMode = 'Auto';
                  d.mills[millIdx].targetRunning = false;
                }, mill.sfcTag, 'Lancement séquence arrêt')
              }
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" /> Séq. Arrêter
            </button>
          </div>
          <button
            onClick={() =>
              onUpdate((d) => {
                const mm = d.mills[millIdx];
                const avg = Math.max(60, Math.round((mm.motorA.speedPct + mm.motorB.speedPct) / 2));
                mm.faults.motorBTrip = false;
                mm.motorA.running = true;
                mm.motorB.running = true;
                mm.motorA.speedPct = avg;
                mm.motorB.speedPct = avg;
              }, mill.millTag, 'Équilibrage charge moteurs A / B')
            }
            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Équilibrer moteurs A / B (50/50)
          </button>
        </div>

        <RangeRow
          label="Charge en boulets d'acier (Jb)"
          value={mill.millBallsChargePct}
          unit="%"
          min={20}
          max={45}
          step={1}
          onChange={(v) => onUpdate((d) => { d.mills[millIdx].millBallsChargePct = v; }, mill.millTag, `Charge boulets à ${v} %`)}
        />

        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Puissance totale" value={`${mill.totalPowerKw.toFixed(1)} kW`} />
          <MetricRow label="Vitesse / Nc" value={`${mill.physics.actualSpeedRpm.toFixed(1)} rpm (${mill.physics.fractionCriticalPct.toFixed(1)} %)`} />
          <MetricRow label="Régime de charge" value={mill.physics.chargeRegime} />
          <MetricRow label="% Solides interne" value={`${mill.physics.feedSolidsPct.toFixed(1)} %`} />
          <MetricRow label="Énergie spécifique" value={`${mill.physics.specificEnergyKwhT.toFixed(2)} kWh/t`} />
          <MetricRow label="Granulométrie P80" value={`${mill.physics.productP80Um.toFixed(0)} µm`} />
          <MetricRow label="Charge circulante" value={`${mill.physics.circulatingLoadPct.toFixed(0)} %`} />
        </div>

        <div className="pt-2 border-t border-[var(--scada-border)] space-y-2">
          <div className="text-xs font-semibold text-[var(--scada-ink)]">Simulation de pannes physiques</div>
          {[
            { k: 'lowLubePressure' as const, label: `${mill.pslTag} Pression lubrification basse` },
            { k: 'cyclonePlugged' as const, label: `${mill.cycloneTag} Colmatage / cordage cyclone` },
            { k: 'preWetterHighLevel' as const, label: `${mill.lahTag} Niveau haut pré-mouilleur` },
            { k: 'pumpSealLoss' as const, label: `${mill.fslTag} Perte eau barrage pompe` },
            { k: 'motorBTrip' as const, label: `${mill.motorB.tag} Déclenchement moteur B` },
          ].map(({ k, label }) => {
            const active = mill.faults[k];
            return (
              <button
                key={k}
                onClick={() => toggleFault(k, label)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded border text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'border-red-600 bg-red-600/10 text-red-700 dark:text-red-300'
                    : 'border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] hover:border-slate-400'
                }`}
              >
                <span className="truncate">{label}</span>
                {active ? <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> : <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  } else if (selectedTag === 'PP101' || selectedTag === 'PP104') {
    title = mill.pumpTag;
    subtitle = `Pompe alimentation hydrocyclone ${mill.cycloneTag}`;
    content = (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            onClick={() => onUpdate((d) => { d.mills[millIdx].pumpRunning = true; d.mills[millIdx].faults.pumpSealLoss = false; }, mill.pumpTag, 'Démarrage pompe')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Démarrer
          </button>
          <button
            onClick={() => onUpdate((d) => { d.mills[millIdx].pumpRunning = false; }, mill.pumpTag, 'Arrêt pompe')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Arrêter
          </button>
        </div>
        <RangeRow
          label="Vitesse pompe VFD"
          value={mill.pumpSpeedPct}
          unit="%"
          min={0}
          max={100}
          step={1}
          onChange={(v) =>
            onUpdate((d) => {
              d.mills[millIdx].licHopper.mode = 'MAN';
              d.mills[millIdx].picCyclone.mode = 'MAN';
              d.mills[millIdx].pumpSpeedPct = v;
              d.mills[millIdx].pumpVfdPct = v;
            }, mill.pumpTag, `Vitesse pompe à ${v} %`)
          }
        />
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label={`Pression cyclone ${mill.cycloneTag} (${mill.pitTag})`} value={`${mill.pitKpa.toFixed(1)} kPa`} />
          <MetricRow label="Hauteur manométrique" value={`${mill.physics.pumpHeadM.toFixed(1)} m`} />
          <MetricRow label="Débit volumique pulpe" value={`${mill.physics.totalSlurryFlowM3h.toFixed(1)} m³/h`} />
          <MetricRow label="Puissance hydraulique" value={`${mill.physics.pumpPowerKw.toFixed(1)} kW`} />
          <MetricRow label="Marge NPSH" value={`${mill.physics.pumpNpshMarginM.toFixed(2)} m`} />
          <MetricRow label="Densité pulpe" value={`${mill.physics.slurryDensityTm3.toFixed(2)} t/m³`} />
        </div>
      </div>
    );
  } else if (selectedTag === 'CS101' || selectedTag === 'CS102') {
    title = mill.cycloneTag;
    subtitle = `Hydrocyclone de classification · ${mill.millTag}`;
    content = (
      <div className="space-y-4">
        <MetricRow label="Maille de coupure d50c" value={`${mill.physics.cutSizeD50Um.toFixed(0)} µm`} />
        <MetricRow label={`Pression cyclone (${mill.pitTag})`} value={`${mill.pitKpa.toFixed(1)} kPa`} />
        <MetricRow label="Charge circulante" value={`${mill.physics.circulatingLoadPct.toFixed(0)} %`} />
        <MetricRow label="Sous-verse (solides)" value={`${mill.physics.underflowSolidsTh.toFixed(2)} t/h`} />
        <MetricRow label="Surverse (solides)" value={`${mill.physics.overflowSolidsTh.toFixed(2)} t/h`} />
        <MetricRow label="Densité surverse" value={`${mill.physics.overflowDensityTm3.toFixed(2)} t/m³`} />
        <MetricRow label="Bypass d'eau Rf" value={`${(mill.physics.waterBypassRf * 100).toFixed(0)} %`} />
        {onSelectTag && (
          <button
            onClick={() => onSelectTag(mill.id === 1 ? 'PIC22101' : 'PIC22104')}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Régler la pression ({mill.picCyclone.tag})
          </button>
        )}
        <button
          onClick={() =>
            onUpdate(
              (d) => {
                d.mills[millIdx].faults.cyclonePlugged = !d.mills[millIdx].faults.cyclonePlugged;
              },
              mill.cycloneTag,
              mill.faults.cyclonePlugged ? 'Débouchage apex cyclone' : 'Simulation colmatage cyclone'
            )
          }
          className={`w-full py-2 text-xs font-semibold rounded border cursor-pointer ${
            mill.faults.cyclonePlugged
              ? 'bg-red-600 text-white border-red-700'
              : 'border-[var(--scada-border)] bg-[var(--scada-surface)] hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          {mill.faults.cyclonePlugged ? 'Déboucher l’apex (retirer défaut)' : 'Simuler un colmatage (cordage)'}
        </button>
      </div>
    );
  } else if (selectedTag === 'DIC22175') {
    title = c.dic22175.tag;
    subtitle = c.dic22175.label;
    content = (
      <div className="space-y-4">
        {renderPidPanel(c.dic22175, (d) => d.common.dic22175, () => {})}
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Solides sortie cuve" value={`${c.outflowSolidsPct.toFixed(1)} %`} />
          <MetricRow label="Densité réelle fond" value={`${c.outflowDensityTm3.toFixed(2)} t/m³`} />
        </div>
      </div>
    );
  } else if (selectedTag === 'DV22170') {
    title = c.dvTag;
    subtitle = 'Vanne de dérivation surverse cyclones';
    content = (
      <div className="space-y-4">
        <RangeRow
          label="Position (0 % = cuve · 100 % = dérivation)"
          value={c.dvPositionPct}
          unit="%"
          min={-0.5}
          max={100}
          step={0.5}
          onChange={(v) => onUpdate((d) => { d.common.dvPositionPct = v; }, c.dvTag, `Position vanne à ${v.toFixed(1)} %`)}
        />
        <MetricRow label="Débit dirigé vers 22-TK-101" value={`${c.totalOverflowInM3h.toFixed(1)} m³/h`} />
      </div>
    );
  } else if (selectedTag === 'TK101' || selectedTag === 'AG101') {
    title = selectedTag === 'AG101' ? c.agitatorTag : c.tankTag;
    subtitle = selectedTag === 'AG101' ? 'Agitateur cuve stockage calcaire' : 'Cuve de stockage pulpe de calcaire (120 m³)';
    content = (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            onClick={() => onUpdate((d) => { d.common.agitatorRunning = true; }, c.agitatorTag, 'Démarrage agitateur')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Agitateur ON
          </button>
          <button
            onClick={() => onUpdate((d) => { d.common.agitatorRunning = false; }, c.agitatorTag, 'Arrêt agitateur')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Arrêter
          </button>
        </div>
        <RangeRow
          label="Vitesse agitateur"
          value={c.agitatorSpeedPct}
          unit="%"
          min={0}
          max={100}
          step={1}
          onChange={(v) => onUpdate((d) => { d.common.agitatorSpeedPct = v; }, c.agitatorTag, `Vitesse agitateur à ${v} %`)}
        />
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Niveau cuve (LI22170)" value={`${c.tankLevelPct.toFixed(1)} %`} />
          <MetricRow label="Apport surverse total" value={`${c.totalOverflowInM3h.toFixed(1)} m³/h`} />
          <MetricRow label="Apport solides" value={`${c.totalOverflowSolidsTh.toFixed(2)} t/h`} />
          <MetricRow label="Densité pulpe (DIT22175)" value={`${c.dit22175Tm3.toFixed(2)} t/m³`} />
          <MetricRow label="Indice décantation" value={`${(c.settlementFactor * 100).toFixed(0)} %`} accent={c.settlementFactor > 0.35 ? 'text-amber-600' : undefined} />
        </div>
      </div>
    );
  } else if (selectedTag === 'PP102') {
    title = c.transferPumpTag;
    subtitle = 'Pompe transfert pulpe de calcaire → LIC20420';
    content = (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            onClick={() => onUpdate((d) => { d.common.transferPumpRunning = true; d.common.faultSealLoss22PP102 = false; }, c.transferPumpTag, 'Démarrage pompe transfert')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Démarrer
          </button>
          <button
            onClick={() => onUpdate((d) => { d.common.transferPumpRunning = false; }, c.transferPumpTag, 'Arrêt pompe transfert')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Arrêter
          </button>
        </div>
        <RangeRow
          label="Vitesse pompe transfert"
          value={c.transferPumpSpeedPct}
          unit="%"
          min={0}
          max={100}
          step={1}
          onChange={(v) =>
            onUpdate((d) => {
              d.common.transferPumpMode = 'MAN';
              d.common.transferPumpSpeedPct = v;
              d.common.transferPumpVfdPct = v;
            }, c.transferPumpTag, `Vitesse réglée à ${v} %`)
          }
        />
        <RangeRow
          label="Demande aval (LIC20420)"
          value={c.lic20420DemandM3h}
          unit="m³/h"
          min={0}
          max={55}
          step={1}
          onChange={(v) =>
            onUpdate((d) => {
              d.common.lic20420DemandM3h = v;
            })
          }
        />
        <div className="pt-2 border-t border-[var(--scada-border)]">
          <MetricRow label="Pression PIT22175" value={`${c.pit22175Kpa.toFixed(1)} kPa`} />
          <MetricRow label="Densité DIT22175" value={`${c.dit22175Tm3.toFixed(2)} t/m³`} />
          <MetricRow label="Débit refoulé" value={`${((c.transferPumpSpeedPct / 100) * 55).toFixed(1)} m³/h`} />
        </div>
      </div>
    );
  } else if (selectedTag === 'PP103') {
    title = c.sumpPumpTag;
    subtitle = 'Pompe puisard · Retour vers 22-TK-101';
    content = (
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            onClick={() => onUpdate((d) => { d.common.sumpPumpRunning = true; d.common.sumpPumpSpeedPct = 65; }, c.sumpPumpTag, 'Démarrage pompe puisard')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Démarrer
          </button>
          <button
            onClick={() => onUpdate((d) => { d.common.sumpPumpRunning = false; d.common.sumpPumpSpeedPct = 0; }, c.sumpPumpTag, 'Arrêt pompe puisard')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" /> Arrêter
          </button>
        </div>
        <MetricRow label="Niveau puisard" value={`${c.sumpLevelPct.toFixed(0)} %`} />
        <MetricRow label="Seuil haut LSH22901" value={c.lsh22901 ? 'ACTIF' : 'OK'} accent={c.lsh22901 ? 'text-amber-600' : 'text-emerald-600'} />
        <MetricRow label="Seuil bas LSL22901" value={c.lsl22901 ? 'BAS' : 'OK'} />
      </div>
    );
  }

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 w-full max-w-[360px] border-l border-[var(--scada-border)] bg-[var(--scada-panel)] shadow-2xl flex flex-col"
      aria-label={`Faceplate de commande ${title}`}
    >
      <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-[var(--scada-border)] bg-[var(--scada-surface)]">
        <div className="min-w-0">
          <div className="text-sm font-mono font-bold text-[var(--scada-ink)] truncate">{title}</div>
          <div className="text-xs text-[var(--scada-ink-muted)] truncate">{subtitle}</div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-[var(--scada-ink-muted)] cursor-pointer shrink-0"
          aria-label="Fermer le faceplate"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">{content}</div>
    </aside>
  );
};
