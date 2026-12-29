import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Printer, Save, Trash2 } from 'lucide-react';
import { PlantState } from '../simulation/types';

interface ShiftReportCardProps {
  state: PlantState;
  onUpdate: (mutator: (draft: PlantState) => void, logTag?: string, logAction?: string) => void;
  onResetTotals?: () => void;
}

interface MillShiftLine {
  millTag: string;
  opMode: string;
  seqState: string;
  oreDryT: number;
  pureCaCO3T: number;
  rawWaterPwM3: number;
  rawWaterDilM3: number;
  totalWaterM3: number;
  totalMassInT: number;
  overflowSolidsT: number;
  overflowWaterT: number;
  overflowVolM3: number;
  totalMassOutT: number;
  avgSlurrySolidsPct: number;
  avgSlurryDensityTm3: number;
  millEnergyKwh: number;
  pumpEnergyKwh: number;
  totalEnergyKwh: number;
  specificEnergyKwhT: number;
  runHours: number;
  downtimeHours: number;
  availabilityPct: number;
  avgThroughputTh: number;
  p80Um: number;
  d50Um: number;
  circulatingLoadPct: number;
  ballsConsumedKg: number;
  linerWearPct: number;
  yesterdayT: number;
}

interface ShiftReportSnapshot {
  id: string;
  generatedAtIso: string;
  generatedAtLabel: string;
  team: string;
  operatorName: string;
  shiftDurationH: number;
  tariffPerKwh: number;
  oreBondWi: number;
  caco3PurityPct: number;
  dvPositionPct: number;
  toTankFraction: number;
  divertedMassT: number;
  toTankMassT: number;
  balanceDeltaT: number;
  balanceDeltaPct: number;
  agitatorEnergyEstKwh: number;
  totalEnergyKwh: number;
  totalEnergyCost: number;
  weightedSpecEnergyKwhT: number;
  tankLevelPct: number;
  dit22175Tm3: number;
  activeAlarmsCount: number;
  criticalAlarmsCount: number;
  activeAlarmsSummary: string[];
  notes: string;
  mills: [MillShiftLine, MillShiftLine];
}

const ARCHIVE_KEY = 'lg-shift-reports-archive';

function formatHm(hours: number): string {
  const safe = Math.max(0, hours);
  const h = Math.floor(safe);
  const m = Math.round((safe - h) * 60);
  return `${h}h${String(m === 60 ? 59 : m).padStart(2, '0')}`;
}

function csvCell(val: string | number): string {
  const s = String(val).replace(/"/g, '""');
  return /[;"\n\r]/.test(s) ? `"${s}"` : s;
}

function buildSnapshot(
  state: PlantState,
  meta: {
    team: string;
    operatorName: string;
    shiftDurationH: number;
    tariffPerKwh: number;
    notes: string;
  }
): ShiftReportSnapshot {
  const now = new Date();
  const rhoW = state.params.waterDensityTm3;
  const rhoOre = state.params.oreDensityTm3;
  const purity = state.params.caco3PurityPct / 100;
  const toTankFraction = Math.max(0, Math.min(1, 1 - Math.max(0, state.common.dvPositionPct) / 100));

  const buildMill = (idx: 0 | 1): MillShiftLine => {
    const m = state.mills[idx];
    const oreDryT = m.todayTotalT;
    const rawWaterPwM3 = m.rawWaterPwTotalM3;
    const rawWaterDilM3 = m.rawWaterDilTotalM3;
    const totalWaterM3 = rawWaterPwM3 + rawWaterDilM3;
    const waterMassT = totalWaterM3 * rhoW;
    const totalMassInT = oreDryT + waterMassT;
    const overflowSolidsT = oreDryT;
    const overflowWaterT = waterMassT;
    const overflowVolM3 = oreDryT / rhoOre + totalWaterM3;
    const totalMassOutT = overflowSolidsT + overflowWaterT;
    const avgSlurrySolidsPct = totalMassOutT > 0.01 ? (overflowSolidsT / totalMassOutT) * 100 : 0;
    const avgSlurryDensityTm3 = overflowVolM3 > 0.01 ? totalMassOutT / overflowVolM3 : 1.0;

    const totalEnergyKwh = m.energyTotalKwh + m.pumpEnergyTotalKwh;
    const specificEnergyKwhT = oreDryT > 0.1 ? m.energyTotalKwh / oreDryT : 0;
    const runHours = m.runHoursToday;
    const downtimeHours = m.downtimeHoursToday;
    const trackedTotal = runHours + downtimeHours;
    const availabilityPct = trackedTotal > 0.001 ? (runHours / trackedTotal) * 100 : 0;
    const avgThroughputTh = runHours > 0.01 ? oreDryT / runHours : 0;

    return {
      millTag: m.millTag,
      opMode: m.opMode,
      seqState: m.seqState,
      oreDryT,
      pureCaCO3T: oreDryT * purity,
      rawWaterPwM3,
      rawWaterDilM3,
      totalWaterM3,
      totalMassInT,
      overflowSolidsT,
      overflowWaterT,
      overflowVolM3,
      totalMassOutT,
      avgSlurrySolidsPct,
      avgSlurryDensityTm3,
      millEnergyKwh: m.energyTotalKwh,
      pumpEnergyKwh: m.pumpEnergyTotalKwh,
      totalEnergyKwh,
      specificEnergyKwhT,
      runHours,
      downtimeHours,
      availabilityPct,
      avgThroughputTh,
      p80Um: m.physics.productP80Um,
      d50Um: m.physics.cutSizeD50Um,
      circulatingLoadPct: m.physics.circulatingLoadPct,
      ballsConsumedKg: m.wear.ballsConsumedKg,
      linerWearPct: m.wear.linerWearPct,
      yesterdayT: m.yesterdayTotalT,
    };
  };

  const m1 = buildMill(0);
  const m2 = buildMill(1);

  const totalMassIn = m1.totalMassInT + m2.totalMassInT;
  const totalMassOut = m1.totalMassOutT + m2.totalMassOutT;
  const balanceDeltaT = totalMassIn - totalMassOut;
  const balanceDeltaPct = totalMassIn > 0.01 ? (balanceDeltaT / totalMassIn) * 100 : 0;
  const toTankMassT = totalMassOut * toTankFraction;
  const divertedMassT = totalMassOut * (1 - toTankFraction);

  const maxRunH = Math.max(m1.runHours + m1.downtimeHours, m2.runHours + m2.downtimeHours);
  const agFactor = state.common.agitatorRunning ? Math.max(0.15, state.common.agitatorSpeedPct / 100) : 0;
  const agitatorEnergyEstKwh = 15 * agFactor * maxRunH;

  const totalEnergyKwh = m1.totalEnergyKwh + m2.totalEnergyKwh + agitatorEnergyEstKwh;
  const totalOreT = m1.oreDryT + m2.oreDryT;
  const weightedSpecEnergyKwhT = totalOreT > 0.1 ? (m1.millEnergyKwh + m2.millEnergyKwh) / totalOreT : 0;
  const totalEnergyCost = totalEnergyKwh * meta.tariffPerKwh;

  const criticalAlarmsCount = state.alarms.filter((a) => a.severity === 'CRITIQUE').length;

  return {
    id: `rpt-${Date.now()}`,
    generatedAtIso: now.toISOString(),
    generatedAtLabel: now.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    team: meta.team,
    operatorName: meta.operatorName.trim() || 'Opérateur salle de contrôle',
    shiftDurationH: meta.shiftDurationH,
    tariffPerKwh: meta.tariffPerKwh,
    oreBondWi: state.params.oreBondWi,
    caco3PurityPct: state.params.caco3PurityPct,
    dvPositionPct: state.common.dvPositionPct,
    toTankFraction,
    divertedMassT,
    toTankMassT,
    balanceDeltaT,
    balanceDeltaPct,
    agitatorEnergyEstKwh,
    totalEnergyKwh,
    totalEnergyCost,
    weightedSpecEnergyKwhT,
    tankLevelPct: state.common.tankLevelPct,
    dit22175Tm3: state.common.dit22175Tm3,
    activeAlarmsCount: state.alarms.length,
    criticalAlarmsCount,
    activeAlarmsSummary: state.alarms.map((a) => `[${a.severity}] ${a.tag} : ${a.message} (${a.valueText})`),
    notes: meta.notes,
    mills: [m1, m2],
  };
}

function downloadSnapshotCsv(snap: ShiftReportSnapshot): void {
  const [m1, m2] = snap.mills;
  const sum = (fn: (m: MillShiftLine) => number) => fn(m1) + fn(m2);
  const trackedTotal = m1.runHours + m1.downtimeHours + m2.runHours + m2.downtimeHours;
  const avgAvail = trackedTotal > 0.01 ? ((m1.runHours + m2.runHours) / trackedTotal) * 100 : 0;

  const lines: Array<Array<string | number>> = [
    ['RAPPORT DE SHIFT AUTOMATISÉ — SECTION 22 BROYAGE CALCAIRE (LIME PLANT)'],
    [],
    ['1. IDENTIFICATION DU QUART'],
    ['Champ', 'Valeur', 'Complément'],
    ['Date et heure génération', snap.generatedAtLabel, snap.generatedAtIso],
    ['Équipe / Quart', snap.team, `Durée de référence : ${snap.shiftDurationH} h`],
    ['Opérateur', snap.operatorName, ''],
    ['Indice de Bond Wi (kWh/t)', snap.oreBondWi.toFixed(1), `Pureté CaCO3 : ${snap.caco3PurityPct.toFixed(1)} %`],
    [],
    ['2. BILAN MASSIQUE TOTAL (ENTRÉES / SORTIES)'],
    ['Poste', 'Unité', '22-ML-101', '22-ML-102', 'Total Usine', 'Remarque'],
    ['Entrée — Calcaire sec (WI)', 't', m1.oreDryT.toFixed(2), m2.oreDryT.toFixed(2), sum((m) => m.oreDryT).toFixed(2), 'Totalisateurs WQI22011 / WQI22111'],
    ['Entrée — CaCO3 pur équivalent', 't', m1.pureCaCO3T.toFixed(2), m2.pureCaCO3T.toFixed(2), sum((m) => m.pureCaCO3T).toFixed(2), `${snap.caco3PurityPct.toFixed(1)} % pureté`],
    ['Entrée — Raw Water pré-mouilleur', 'm³', m1.rawWaterPwM3.toFixed(2), m2.rawWaterPwM3.toFixed(2), sum((m) => m.rawWaterPwM3).toFixed(2), 'FI22050 / FI22150'],
    ['Entrée — Raw Water hopper', 'm³', m1.rawWaterDilM3.toFixed(2), m2.rawWaterDilM3.toFixed(2), sum((m) => m.rawWaterDilM3).toFixed(2), 'FI22030 / FI22130'],
    ['Entrée — Raw Water total', 'm³', m1.totalWaterM3.toFixed(2), m2.totalWaterM3.toFixed(2), sum((m) => m.totalWaterM3).toFixed(2), 'Pré-mouilleur + Hopper'],
    ['TOTAL MASSE ENTRANTE', 't', m1.totalMassInT.toFixed(2), m2.totalMassInT.toFixed(2), sum((m) => m.totalMassInT).toFixed(2), 'Calcaire + Raw Water'],
    ['Sortie — Solides surverse cyclones', 't', m1.overflowSolidsT.toFixed(2), m2.overflowSolidsT.toFixed(2), sum((m) => m.overflowSolidsT).toFixed(2), '22-CS-101 / 22-CS-102'],
    ['Sortie — Eau surverse cyclones', 't', m1.overflowWaterT.toFixed(2), m2.overflowWaterT.toFixed(2), sum((m) => m.overflowWaterT).toFixed(2), ''],
    ['Sortie — Volume pulpe totale', 'm³', m1.overflowVolM3.toFixed(2), m2.overflowVolM3.toFixed(2), sum((m) => m.overflowVolM3).toFixed(2), ''],
    ['TOTAL MASSE SORTANTE', 't', m1.totalMassOutT.toFixed(2), m2.totalMassOutT.toFixed(2), sum((m) => m.totalMassOutT).toFixed(2), 'Pulpe surverse'],
    ['Orientation — Vers cuve 22-TK-101', 't', '', '', snap.toTankMassT.toFixed(2), `DV22170 = ${snap.dvPositionPct.toFixed(1)} %`],
    ['Orientation — Dérivation bypass', 't', '', '', snap.divertedMassT.toFixed(2), ''],
    ['Écart fermeture bilan massique', 't / %', '', '', `${snap.balanceDeltaT.toFixed(2)} t (${snap.balanceDeltaPct.toFixed(2)} %)`, 'Entrées - Sorties'],
    ['Concentration solides moyenne', '%', m1.avgSlurrySolidsPct.toFixed(1), m2.avgSlurrySolidsPct.toFixed(1), ((sum((m) => m.overflowSolidsT) / Math.max(0.01, sum((m) => m.totalMassOutT))) * 100).toFixed(1), ''],
    ['Densité pulpe moyenne calculée', 't/m³', m1.avgSlurryDensityTm3.toFixed(2), m2.avgSlurryDensityTm3.toFixed(2), (sum((m) => m.totalMassOutT) / Math.max(0.01, sum((m) => m.overflowVolM3))).toFixed(2), ''],
    [],
    ['3. CONSOMMATION D’ÉNERGIE'],
    ['Poste', 'Unité', '22-ML-101', '22-ML-102', 'Total Usine', 'Remarque'],
    ['Broyeurs bi-moteurs (A + B)', 'kWh', m1.millEnergyKwh.toFixed(1), m2.millEnergyKwh.toFixed(1), sum((m) => m.millEnergyKwh).toFixed(1), ''],
    ['Pompes alimentation cyclones', 'kWh', m1.pumpEnergyKwh.toFixed(1), m2.pumpEnergyKwh.toFixed(1), sum((m) => m.pumpEnergyKwh).toFixed(1), '22PP101 / 22PP104 (rend. mot. 90 %)'],
    ['Agitateur cuve 22-AG-101 (est.)', 'kWh', '', '', snap.agitatorEnergyEstKwh.toFixed(1), 'Estimation 15 kW nominal'],
    ['TOTAL ÉNERGIE SECTION', 'kWh', m1.totalEnergyKwh.toFixed(1), m2.totalEnergyKwh.toFixed(1), snap.totalEnergyKwh.toFixed(1), ''],
    ['Énergie spécifique broyage', 'kWh/t', m1.specificEnergyKwhT.toFixed(2), m2.specificEnergyKwhT.toFixed(2), snap.weightedSpecEnergyKwhT.toFixed(2), 'Par tonne de calcaire sec'],
    ['Coût électrique estimé', '$', (m1.totalEnergyKwh * snap.tariffPerKwh).toFixed(2), (m2.totalEnergyKwh * snap.tariffPerKwh).toFixed(2), snap.totalEnergyCost.toFixed(2), `Tarif ${snap.tariffPerKwh.toFixed(3)} $/kWh`],
    [],
    ['4. HEURES DE FONCTIONNEMENT & DISPONIBILITÉ'],
    ['Poste', 'Unité', '22-ML-101', '22-ML-102', 'Total / Moy.', 'Remarque'],
    ['Heures de fonctionnement', 'h', m1.runHours.toFixed(2), m2.runHours.toFixed(2), sum((m) => m.runHours).toFixed(2), `${formatHm(m1.runHours)} / ${formatHm(m2.runHours)}`],
    ['Heures d’arrêt', 'h', m1.downtimeHours.toFixed(2), m2.downtimeHours.toFixed(2), sum((m) => m.downtimeHours).toFixed(2), `${formatHm(m1.downtimeHours)} / ${formatHm(m2.downtimeHours)}`],
    ['Disponibilité opérationnelle', '%', m1.availabilityPct.toFixed(1), m2.availabilityPct.toFixed(1), avgAvail.toFixed(1), 'Marche / (Marche + Arrêt)'],
    ['Utilisation vs quart de réf.', '%', ((m1.runHours / snap.shiftDurationH) * 100).toFixed(1), ((m2.runHours / snap.shiftDurationH) * 100).toFixed(1), (((m1.runHours + m2.runHours) / (2 * snap.shiftDurationH)) * 100).toFixed(1), `Base ${snap.shiftDurationH} h`],
    ['Débit moyen effectif', 't/h', m1.avgThroughputTh.toFixed(2), m2.avgThroughputTh.toFixed(2), (m1.avgThroughputTh + m2.avgThroughputTh).toFixed(2), 'Cumul lignes en marche'],
    ['Tonnage quart précédent (hier)', 't', m1.yesterdayT.toFixed(1), m2.yesterdayT.toFixed(1), sum((m) => m.yesterdayT).toFixed(1), ''],
    [],
    ['5. QUALITÉ, USURE & STOCKAGE 22-TK-101'],
    ['Paramètre', 'Unité', '22-ML-101', '22-ML-102', 'Cuve 22-TK-101', 'Remarque'],
    ['Granulométrie produit P80', 'µm', m1.p80Um.toFixed(0), m2.p80Um.toFixed(0), '', 'Instantané fin de période'],
    ['Coupure cyclone d50c', 'µm', m1.d50Um.toFixed(0), m2.d50Um.toFixed(0), '', ''],
    ['Charge circulante', '%', m1.circulatingLoadPct.toFixed(0), m2.circulatingLoadPct.toFixed(0), '', ''],
    ['Boulets acier consommés', 'kg', m1.ballsConsumedKg.toFixed(1), m2.ballsConsumedKg.toFixed(1), '', ''],
    ['Usure blindage', '%', m1.linerWearPct.toFixed(1), m2.linerWearPct.toFixed(1), '', ''],
    ['Niveau stockage LI22170', '%', '', '', snap.tankLevelPct.toFixed(1), ''],
    ['Densité sortie DIT22175', 't/m³', '', '', snap.dit22175Tm3.toFixed(2), ''],
    [],
    ['6. ALARMES ACTIVES AU MOMENT DU RAPPORT'],
    ['Nombre total', snap.activeAlarmsCount, `Critiques : ${snap.criticalAlarmsCount}`],
    ...(snap.activeAlarmsSummary.length > 0
      ? snap.activeAlarmsSummary.map((txt, idx) => [`Alarme ${idx + 1}`, txt])
      : [['Statut', 'Aucune alarme active']]),
    [],
    ['7. NOTES DE PASSATION'],
    ['Consignes opérateur', snap.notes || 'RAS'],
  ];

  const csvBody = '\uFEFF' + lines.map((r) => r.map(csvCell).join(';')).join('\r\n');
  const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeDate = snap.generatedAtIso.slice(0, 16).replace(/[:T]/g, '-');
  a.href = url;
  a.download = `rapport_shift_broyage_${safeDate}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export const ShiftReportCard: React.FC<ShiftReportCardProps> = ({ state, onUpdate, onResetTotals }) => {
  const [shiftTeam, setShiftTeam] = useState(() => {
    try {
      return localStorage.getItem('lg-shift-team') || 'Quart A · Jour';
    } catch {
      return 'Quart A · Jour';
    }
  });
  const [operatorName, setOperatorName] = useState(() => {
    try {
      return localStorage.getItem('lg-shift-operator') || 'Opérateur Lime Plant';
    } catch {
      return 'Opérateur Lime Plant';
    }
  });
  const [shiftDurationH, setShiftDurationH] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem('lg-shift-duration'));
      return n === 12 ? 12 : 8;
    } catch {
      return 8;
    }
  });
  const [tariffPerKwh, setTariffPerKwh] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem('lg-energy-tariff'));
      return Number.isFinite(n) && n > 0 ? n : 0.11;
    } catch {
      return 0.11;
    }
  });
  const [shiftNotes, setShiftNotes] = useState(() => {
    try {
      return localStorage.getItem('lg-shift-notes') || 'RAS au démarrage. Vérifier appoint boulets sur 22-ML-102 en fin de poste.';
    } catch {
      return '';
    }
  });
  const [archive, setArchive] = useState<ShiftReportSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(ARCHIVE_KEY);
      return raw ? (JSON.parse(raw) as ShiftReportSnapshot[]) : [];
    } catch {
      return [];
    }
  });
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('lg-shift-team', shiftTeam);
      localStorage.setItem('lg-shift-operator', operatorName);
      localStorage.setItem('lg-shift-duration', String(shiftDurationH));
      localStorage.setItem('lg-energy-tariff', String(tariffPerKwh));
      localStorage.setItem('lg-shift-notes', shiftNotes);
    } catch {
      // ignore storage errors
    }
  }, [shiftTeam, operatorName, shiftDurationH, tariffPerKwh, shiftNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
    } catch {
      // ignore storage errors
    }
  }, [archive]);

  const liveReport = useMemo(
    () =>
      buildSnapshot(state, {
        team: shiftTeam,
        operatorName,
        shiftDurationH,
        tariffPerKwh,
        notes: shiftNotes,
      }),
    [state, shiftTeam, operatorName, shiftDurationH, tariffPerKwh, shiftNotes]
  );

  const flash = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 3200);
  };

  const handleSaveSnapshot = () => {
    setArchive((prev) => [liveReport, ...prev].slice(0, 12));
    onUpdate(() => {}, 'RAPPORT', `Rapport de shift archivé (${shiftTeam}, ${(liveReport.mills[0].oreDryT + liveReport.mills[1].oreDryT).toFixed(1)} t)`);
    flash(`Instantané enregistré (${liveReport.generatedAtLabel})`);
  };

  const handleExportCsv = () => {
    downloadSnapshotCsv(liveReport);
    onUpdate(() => {}, 'RAPPORT', `Export CSV rapport de shift (${shiftTeam})`);
    flash('Rapport CSV exporté (UTF-8, séparateur point-virgule)');
  };

  const handleCloseShift = () => {
    setArchive((prev) => [liveReport, ...prev].slice(0, 12));
    downloadSnapshotCsv(liveReport);
    onResetTotals?.();
    flash('Quart clôturé, archivé et exporté en CSV');
  };

  const [m1, m2] = liveReport.mills;
  const totalOreT = m1.oreDryT + m2.oreDryT;
  const totalWaterM3 = m1.totalWaterM3 + m2.totalWaterM3;
  const totalMassInT = m1.totalMassInT + m2.totalMassInT;
  const totalMassOutT = m1.totalMassOutT + m2.totalMassOutT;
  const totalRunH = m1.runHours + m2.runHours;
  const totalDownH = m1.downtimeHours + m2.downtimeHours;
  const globalAvailPct = totalRunH + totalDownH > 0.01 ? (totalRunH / (totalRunH + totalDownH)) * 100 : 0;

  return (
    <section className="p-4 sm:p-5 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
      {/* Header & actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">
              Générateur de rapport de shift automatisé
            </h3>
          </div>
          <p className="text-xs text-[var(--scada-ink-muted)] mt-0.5">
            Consolidation temps réel : bilan massique complet (Entrées/Sorties), énergie consommée et heures de fonctionnement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSaveSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] hover:border-slate-400 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" /> Archiver
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Exporter CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] hover:border-slate-400 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimer
          </button>
          {onResetTotals && (
            <button
              onClick={handleCloseShift}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-amber-600/50 bg-amber-600/10 text-amber-800 dark:text-amber-300 hover:bg-amber-600/20 cursor-pointer whitespace-nowrap"
            >
              Clôturer le quart
            </button>
          )}
        </div>
      </div>

      {feedbackMsg && (
        <div className="flex items-center gap-2 px-3 py-2 rounded border border-emerald-600/40 bg-emerald-600/10 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Report metadata form */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-[var(--scada-ink-muted)]">Équipe / Quart</span>
          <select
            value={shiftTeam}
            onChange={(e) => setShiftTeam(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)]"
          >
            <option>Quart A · Jour</option>
            <option>Quart B · Après-midi</option>
            <option>Quart C · Nuit</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[var(--scada-ink-muted)]">Opérateur</span>
          <input
            type="text"
            value={operatorName}
            onChange={(e) => setOperatorName(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)]"
            placeholder="Nom de l'opérateur"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[var(--scada-ink-muted)]">Durée de référence</span>
          <select
            value={shiftDurationH}
            onChange={(e) => setShiftDurationH(Number(e.target.value))}
            className="w-full px-2.5 py-1.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] font-mono"
          >
            <option value={8}>8 h (3×8)</option>
            <option value={12}>12 h (2×12)</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[var(--scada-ink-muted)]">Tarif énergie ($/kWh)</span>
          <input
            type="number"
            min={0.01}
            max={1}
            step={0.01}
            value={tariffPerKwh}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (Number.isFinite(v) && v > 0) setTariffPerKwh(v);
            }}
            className="w-full px-2.5 py-1.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] font-mono tabular-nums"
          />
        </label>
      </div>

      {/* 3 KPI Summary Blocks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="p-3.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-2">
          <div className="font-semibold text-[var(--scada-ink)]">Bilan massique total</div>
          <div className="flex items-baseline justify-between font-mono tabular-nums">
            <span className="text-xl font-bold text-[var(--scada-ink)]">{totalOreT.toFixed(1)} t</span>
            <span className="text-[11px] text-[var(--scada-ink-muted)]">calcaire sec</span>
          </div>
          <div className="space-y-1 pt-1 border-t border-[var(--scada-border)]/70 font-mono tabular-nums text-[11px]">
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Raw Water total</span>
              <span>{totalWaterM3.toFixed(1)} m³</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Entrées / Sorties pulpe</span>
              <span>{totalMassInT.toFixed(1)} / {totalMassOutT.toFixed(1)} t</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Écart de fermeture</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{liveReport.balanceDeltaPct.toFixed(2)} %</span>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-2">
          <div className="font-semibold text-[var(--scada-ink)]">Consommation d’énergie</div>
          <div className="flex items-baseline justify-between font-mono tabular-nums">
            <span className="text-xl font-bold text-[var(--scada-ink)]">{liveReport.totalEnergyKwh.toFixed(0)} kWh</span>
            <span className="text-[11px] text-[var(--scada-ink-muted)]">section totale</span>
          </div>
          <div className="space-y-1 pt-1 border-t border-[var(--scada-border)]/70 font-mono tabular-nums text-[11px]">
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Énergie spécifique moy.</span>
              <span>{liveReport.weightedSpecEnergyKwhT.toFixed(2)} kWh/t</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Pompes + agitateur</span>
              <span>{(m1.pumpEnergyKwh + m2.pumpEnergyKwh + liveReport.agitatorEnergyEstKwh).toFixed(1)} kWh</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Coût estimé</span>
              <span className="font-semibold">{liveReport.totalEnergyCost.toFixed(2)} $</span>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-2">
          <div className="font-semibold text-[var(--scada-ink)]">Heures de fonctionnement</div>
          <div className="flex items-baseline justify-between font-mono tabular-nums">
            <span className="text-xl font-bold text-[var(--scada-ink)]">{formatHm(totalRunH)}</span>
            <span className="text-[11px] text-[var(--scada-ink-muted)]">cumul 2 lignes</span>
          </div>
          <div className="space-y-1 pt-1 border-t border-[var(--scada-border)]/70 font-mono tabular-nums text-[11px]">
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Heures d’arrêt cumulées</span>
              <span>{formatHm(totalDownH)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Disponibilité globale</span>
              <span className="font-semibold">{globalAvailPct.toFixed(1)} %</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[var(--scada-ink-muted)]">Alarmes actives</span>
              <span className={liveReport.criticalAlarmsCount > 0 ? 'text-red-600 dark:text-red-400 font-semibold' : ''}>
                {liveReport.activeAlarmsCount} ({liveReport.criticalAlarmsCount} crit.)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed comparative table */}
      <div className="overflow-x-auto rounded border border-[var(--scada-border)]">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-[var(--scada-surface)] border-b border-[var(--scada-border)] text-[var(--scada-ink-muted)]">
            <tr>
              <th className="text-left py-2 px-3 font-medium">Indicateur du quart</th>
              <th className="text-right py-2 px-3 font-medium">22-ML-101</th>
              <th className="text-right py-2 px-3 font-medium">22-ML-102</th>
              <th className="text-right py-2 px-3 font-medium">Total / Moy.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--scada-border)]/60 font-mono tabular-nums">
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink)]">Entrée · Calcaire sec (WQI)</td>
              <td className="py-1.5 px-3 text-right">{m1.oreDryT.toFixed(2)} t</td>
              <td className="py-1.5 px-3 text-right">{m2.oreDryT.toFixed(2)} t</td>
              <td className="py-1.5 px-3 text-right font-semibold">{totalOreT.toFixed(2)} t</td>
            </tr>
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink-muted)]">Entrée · Raw Water pré-mouilleur</td>
              <td className="py-1.5 px-3 text-right">{m1.rawWaterPwM3.toFixed(1)} m³</td>
              <td className="py-1.5 px-3 text-right">{m2.rawWaterPwM3.toFixed(1)} m³</td>
              <td className="py-1.5 px-3 text-right">{(m1.rawWaterPwM3 + m2.rawWaterPwM3).toFixed(1)} m³</td>
            </tr>
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink-muted)]">Entrée · Raw Water hopper</td>
              <td className="py-1.5 px-3 text-right">{m1.rawWaterDilM3.toFixed(1)} m³</td>
              <td className="py-1.5 px-3 text-right">{m2.rawWaterDilM3.toFixed(1)} m³</td>
              <td className="py-1.5 px-3 text-right">{(m1.rawWaterDilM3 + m2.rawWaterDilM3).toFixed(1)} m³</td>
            </tr>
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink)]">Sortie · Pulpe surverse cyclones</td>
              <td className="py-1.5 px-3 text-right">{m1.totalMassOutT.toFixed(1)} t</td>
              <td className="py-1.5 px-3 text-right">{m2.totalMassOutT.toFixed(1)} t</td>
              <td className="py-1.5 px-3 text-right font-semibold">{totalMassOutT.toFixed(1)} t</td>
            </tr>
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink)]">Énergie broyeur + pompe cyclone</td>
              <td className="py-1.5 px-3 text-right">{m1.totalEnergyKwh.toFixed(1)} kWh</td>
              <td className="py-1.5 px-3 text-right">{m2.totalEnergyKwh.toFixed(1)} kWh</td>
              <td className="py-1.5 px-3 text-right font-semibold">{liveReport.totalEnergyKwh.toFixed(1)} kWh</td>
            </tr>
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink-muted)]">Énergie spécifique broyage</td>
              <td className="py-1.5 px-3 text-right">{m1.specificEnergyKwhT.toFixed(2)} kWh/t</td>
              <td className="py-1.5 px-3 text-right">{m2.specificEnergyKwhT.toFixed(2)} kWh/t</td>
              <td className="py-1.5 px-3 text-right">{liveReport.weightedSpecEnergyKwhT.toFixed(2)} kWh/t</td>
            </tr>
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink)]">Heures marche / arrêt</td>
              <td className="py-1.5 px-3 text-right">{formatHm(m1.runHours)} / {formatHm(m1.downtimeHours)}</td>
              <td className="py-1.5 px-3 text-right">{formatHm(m2.runHours)} / {formatHm(m2.downtimeHours)}</td>
              <td className="py-1.5 px-3 text-right font-semibold">{globalAvailPct.toFixed(1)} % disp.</td>
            </tr>
            <tr>
              <td className="font-sans py-1.5 px-3 text-[var(--scada-ink-muted)]">Débit moyen / P80 produit</td>
              <td className="py-1.5 px-3 text-right">{m1.avgThroughputTh.toFixed(2)} t/h · {m1.p80Um.toFixed(0)} µm</td>
              <td className="py-1.5 px-3 text-right">{m2.avgThroughputTh.toFixed(2)} t/h · {m2.p80Um.toFixed(0)} µm</td>
              <td className="py-1.5 px-3 text-right">DIT {liveReport.dit22175Tm3.toFixed(2)} t/m³</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Shift handover notes */}
      <label className="block space-y-1 text-xs">
        <span className="text-[var(--scada-ink-muted)]">Notes de passation &amp; observations d’arrêt (incluses dans le CSV)</span>
        <textarea
          rows={2}
          value={shiftNotes}
          onChange={(e) => setShiftNotes(e.target.value)}
          className="w-full px-2.5 py-2 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)] resize-y"
          placeholder="Consignes pour le quart suivant, maintenance prévue, anomalies observées..."
        />
      </label>

      {/* Archived snapshots */}
      {archive.length > 0 && (
        <div className="pt-3 border-t border-[var(--scada-border)] space-y-2">
          <div className="text-xs font-semibold text-[var(--scada-ink)]">Rapports archivés ({archive.length})</div>
          <div className="divide-y divide-[var(--scada-border)]/60 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-xs">
            {archive.map((snap) => (
              <div key={snap.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-[var(--scada-ink)]">
                    {snap.team} · <span className="font-mono text-[11px] text-[var(--scada-ink-muted)]">{snap.generatedAtLabel}</span>
                  </div>
                  <div className="font-mono text-[11px] text-[var(--scada-ink-muted)] tabular-nums">
                    {(snap.mills[0].oreDryT + snap.mills[1].oreDryT).toFixed(1)} t · {snap.totalEnergyKwh.toFixed(0)} kWh · {formatHm(snap.mills[0].runHours + snap.mills[1].runHours)} marche
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => downloadSnapshotCsv(snap)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[var(--scada-border)] bg-[var(--scada-panel)] hover:border-blue-500 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() => setArchive((prev) => prev.filter((item) => item.id !== snap.id))}
                    className="p-1 rounded text-[var(--scada-ink-muted)] hover:text-red-600 cursor-pointer"
                    aria-label="Supprimer le rapport archivé"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
