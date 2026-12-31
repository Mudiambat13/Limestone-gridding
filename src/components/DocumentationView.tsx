import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { PlantState } from '../simulation/types';

interface DocumentationViewProps {
  state: PlantState;
  darkMode: boolean;
}

type DocSectionId = 'all' | 'pfd' | 'mill' | 'cyclone' | 'pid' | 'symbols';

interface TagEntry {
  tag: string;
  area: '22-ML-101' | '22-ML-102' | '22-TK-101';
  category: string;
  description: string;
  unit: string;
}

const TAG_GLOSSARY: TagEntry[] = [
  { tag: '22-HP-101 / 102', area: '22-ML-101', category: 'Alimentation', description: 'Trémie de réception calcaire concassé chargée par engin FEL.', unit: '—' },
  { tag: '22FE101 / 102', area: '22-ML-101', category: 'Alimentation', description: 'Extracteur à bande doseur à vitesse variable (VFD).', unit: '%' },
  { tag: 'WI22011 / WI22111', area: '22-ML-101', category: 'Mesure', description: 'Bascules intégratrices de débit massique de calcaire sec.', unit: 't/h' },
  { tag: 'WIC22011 / WIC22111', area: '22-ML-101', category: 'Boucle PID', description: 'Régulateur de débit calcaire pilotant le variateur de 22FE101 / 22FE102.', unit: 't/h' },
  { tag: 'WQI22011 / WQI22111', area: '22-ML-101', category: 'Totalisateur', description: 'Cumuls tonnage jour (Today) et veille (Yest Total).', unit: 't' },
  { tag: 'FV22050 / FV22150', area: '22-ML-101', category: 'Vanne', description: 'Vanne Raw Water vers le pré-mouilleur, asservie à FIC22050 / FIC22150.', unit: '%' },
  { tag: 'FIC22050 / FIC22150', area: '22-ML-101', category: 'Boucle PID', description: 'Régulateur débit Raw Water pré-mouilleur (préparation de la pulpe interne).', unit: 'm³/h' },
  { tag: 'LAH22031 / LAH22131', area: '22-ML-101', category: 'Sécurité', description: 'Alarme niveau haut dans le pré-mouilleur.', unit: 'Tout/Rien' },
  { tag: '22-ML101A-N / B-N', area: '22-ML-101', category: 'Entraînement', description: 'Moteurs bi-entraînement 600 V triphasé du broyeur 22-ML-101.', unit: 'kW / A' },
  { tag: '22-ML102A-N / B-N', area: '22-ML-102', category: 'Entraînement', description: 'Moteurs bi-entraînement 600 V triphasé du broyeur 22-ML-102.', unit: 'kW / A' },
  { tag: 'PSL22041 / PSL22141', area: '22-ML-101', category: 'Interlock', description: 'Pressostat lubrification paliers : verrouille le démarrage des moteurs.', unit: 'OK/BAS' },
  { tag: 'FV22030 / FV22130', area: '22-ML-101', category: 'Vanne', description: 'Vanne Raw Water vers hopper de décharge, commandée directement par FIC22030 / FIC22130.', unit: '%' },
  { tag: 'FIC22030 / FIC22130', area: '22-ML-101', category: 'Boucle PID', description: 'Régulateur débit Raw Water de dilution au hopper 22-HP-103 / 22-HP-104.', unit: 'm³/h' },
  { tag: '22-HP-103 / 104', area: '22-ML-101', category: 'Bâche', description: 'Hopper / bâche de décharge broyeur (8 m³) alimentant la pompe cyclone.', unit: '%' },
  { tag: 'LIC22050 / LIC22150', area: '22-ML-101', category: 'Boucle PID', description: 'Régulateur niveau hopper (exclusion mutuelle avec PIC cyclone sur la pompe).', unit: '%' },
  { tag: '22PP101 / 22PP104', area: '22-ML-101', category: 'Pompe', description: 'Pompes centrifuges à pulpe alimentant les hydrocyclones 22-CS-101 / 22-CS-102.', unit: '%' },
  { tag: 'FSL22061 / FSL22062', area: '22-ML-101', category: 'Interlock', description: 'Débitmètre eau de barrage garniture mécanique pompe cyclone.', unit: 'OK/BAS' },
  { tag: 'PIT22101 / PIT22104', area: '22-ML-101', category: 'Mesure', description: 'Transmetteur de pression d’alimentation des hydrocyclones 22-CS-101 / 22-CS-102.', unit: 'kPa' },
  { tag: 'PIC22101 / PIC22104', area: '22-ML-101', category: 'Boucle PID', description: 'Régulateur pression hydrocyclone agissant sur le variateur de 22PP101 / 22PP104.', unit: 'kPa' },
  { tag: '22-CS-101 / 102', area: '22-ML-101', category: 'Classification', description: 'Hydrocyclones séparant fines (surverse) et gros grains recirculés (sous-verse).', unit: 'µm' },
  { tag: 'DV22170', area: '22-TK-101', category: 'Vanne', description: 'Vanne de dérivation de la surverse cyclones vers 22-TK-101 ou bypass.', unit: '%' },
  { tag: '22-TK-101', area: '22-TK-101', category: 'Stockage', description: 'Cuve agitée de stockage de pulpe de calcaire (120 m³).', unit: '%' },
  { tag: '22-AG-101', area: '22-TK-101', category: 'Agitation', description: 'Agitateur maintenant la pulpe en suspension pour éviter la décantation.', unit: '%' },
  { tag: 'LI22170', area: '22-TK-101', category: 'Mesure', description: 'Transmetteur de niveau de la cuve de stockage 22-TK-101.', unit: '%' },
  { tag: 'DIT22175 / DIC22175', area: '22-TK-101', category: 'Boucle PID', description: 'Mesure et régulation de densité pulpe calcaire en sortie de cuve.', unit: 't/m³' },
  { tag: '22PP102', area: '22-TK-101', category: 'Pompe', description: 'Pompe de transfert pulpe vers Neutralisation, Pre-Leach et Iron Removal (LIC20420).', unit: '%' },
  { tag: '22-PP-103', area: '22-TK-101', category: 'Pompe', description: 'Pompe de puisard retournant les débordements vers 22-TK-101 (LSH/LSL22901).', unit: '%' },
];

export const DocumentationView: React.FC<DocumentationViewProps> = ({ state, darkMode }) => {
  const [section, setSection] = useState<DocSectionId>('all');
  const [query, setQuery] = useState('');

  const c = useMemo(
    () => ({
      panel: darkMode ? '#111827' : '#ffffff',
      surface: darkMode ? '#0f172a' : '#f8fafc',
      stroke: darkMode ? '#64748b' : '#334155',
      muted: darkMode ? '#94a3b8' : '#475569',
      grid: darkMode ? '#1e293b' : '#e2e8f0',
      text: darkMode ? '#f1f5f9' : '#0f172a',
      ore: darkMode ? '#a8a29e' : '#78716c',
      oreFill: darkMode ? '#44403c' : '#d6d3d1',
      water: '#0284c7',
      slurry: '#b45309',
      slurryFill: darkMode ? '#78350f' : '#fef3c7',
      ctrl: '#d97706',
      ok: '#059669',
      danger: '#dc2626',
    }),
    [darkMode]
  );

  const filteredTags = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TAG_GLOSSARY;
    return TAG_GLOSSARY.filter(
      (t) =>
        t.tag.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q)
    );
  }, [query]);

  const show = (id: DocSectionId) => section === 'all' || section === id;
  const m1 = state.mills[0];
  const m2 = state.mills[1];

  return (
    <div className="space-y-5">
      {/* Shared SVG arrow markers so every filtered section renders arrows cleanly */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <marker id="doc-arr-ore" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 z" fill={c.ore} />
          </marker>
          <marker id="doc-arr-water" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 z" fill={c.water} />
          </marker>
          <marker id="doc-arr-slurry" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 z" fill={c.slurry} />
          </marker>
          <marker id="doc-arr-ctrl" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 z" fill={c.ctrl} />
          </marker>
        </defs>
      </svg>

      {/* Header + Quick Section Filter */}
      <div className="p-4 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--scada-ink)] truncate">
              Documentation technique illustrée (SVG) · Section 22 Broyage Calcaire
            </h2>
            <p className="text-xs text-[var(--scada-ink-muted)] truncate">
              Schémas de procédé, physique du broyage, hydrocyclone, boucles PID et dictionnaire des tags P&amp;ID.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Sections de documentation">
          {([
            ['all', 'Tout'],
            ['pfd', 'Flux PFD'],
            ['mill', 'Broyeur'],
            ['cyclone', 'Hydrocyclone'],
            ['pid', 'Boucles PID'],
            ['symbols', 'Symboles & Tags'],
          ] as Array<[DocSectionId, string]>).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={section === id}
              onClick={() => setSection(id)}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
                section === id
                  ? 'bg-blue-600 text-white'
                  : 'text-[var(--scada-ink-muted)] hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-[var(--scada-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. PFD Process Flow Overview SVG */}
      {show('pfd') && (
        <section className="p-4 sm:p-5 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">1. Schéma de procédé simplifié (PFD) &amp; circuits Raw Water</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              L’eau de préparation (<strong>Raw Water</strong>) est injectée en deux points : au <strong>Pre-Wetter</strong> pour l’intérieur du broyeur et dans le <strong>Hopper</strong> de décharge pour ajuster la dilution vers l’hydrocyclone.
            </p>
          </div>

          <div className="overflow-x-auto rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] p-2">
            <svg viewBox="0 0 980 285" className="w-full min-w-[740px] h-auto" role="img" aria-label="Schéma PFD du circuit de broyage calcaire">
              {/* Raw Water Header */}
              <line x1="160" y1="30" x2="535" y2="30" stroke={c.water} strokeWidth="3" />
              <text x="150" y="34" textAnchor="end" fontSize="11" fontWeight="700" fill={c.water} fontFamily="'IBM Plex Sans', sans-serif">
                Raw Water
              </text>

              {/* Branch 1: Pre-Wetter */}
              <line x1="230" y1="30" x2="230" y2="108" stroke={c.water} strokeWidth="2.2" markerEnd="url(#doc-arr-water)" />
              <rect x="196" y="54" width="68" height="22" rx="3" fill={c.panel} stroke={c.water} strokeWidth="1.2" />
              <text x="230" y="69" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">FV22050</text>
              <text x="272" y="63" fontSize="8.5" fill={c.ctrl} fontFamily="'JetBrains Mono', monospace">← FIC22050</text>

              {/* Branch 2: Discharge Hopper */}
              <line x1="535" y1="30" x2="535" y2="112" stroke={c.water} strokeWidth="2.2" markerEnd="url(#doc-arr-water)" />
              <rect x="501" y="54" width="68" height="22" rx="3" fill={c.panel} stroke={c.water} strokeWidth="1.2" />
              <text x="535" y="69" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">FV22030</text>
              <text x="577" y="63" fontSize="8.5" fill={c.ctrl} fontFamily="'JetBrains Mono', monospace">← FIC22030</text>

              {/* Limestone feed FEL + Hopper + Feeder */}
              <rect x="24" y="114" width="96" height="48" rx="4" fill={c.oreFill} stroke={c.stroke} strokeWidth="1.5" />
              <text x="72" y="135" textAnchor="middle" fontSize="10" fontWeight="700" fill={c.text}>Calcaire sec</text>
              <text x="72" y="149" textAnchor="middle" fontSize="9" fill={c.muted} fontFamily="'JetBrains Mono', monospace">22-HP-101/102</text>

              <line x1="120" y1="138" x2="180" y2="138" stroke={c.ore} strokeWidth="2.6" markerEnd="url(#doc-arr-ore)" />
              <text x="150" y="128" textAnchor="middle" fontSize="8.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">WI/22FE</text>

              {/* Pre-Wetter */}
              <polygon points="184,114 276,114 258,162 202,162" fill={c.panel} stroke={c.stroke} strokeWidth="1.5" />
              <text x="230" y="136" textAnchor="middle" fontSize="10" fontWeight="700" fill={c.text}>Pre-Wetter</text>
              <text x="230" y="150" textAnchor="middle" fontSize="8.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">LAH22031/131</text>

              <line x1="268" y1="138" x2="310" y2="138" stroke={c.slurry} strokeWidth="2.8" markerEnd="url(#doc-arr-slurry)" />

              {/* Ball Mill */}
              <rect x="314" y="102" width="142" height="72" rx="6" fill={c.panel} stroke={c.stroke} strokeWidth="2" />
              <text x="385" y="127" textAnchor="middle" fontSize="11" fontWeight="700" fill={c.text}>Broyeur à boulets</text>
              <text x="385" y="143" textAnchor="middle" fontSize="9.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">22-ML-101 / 102</text>
              <text x="385" y="159" textAnchor="middle" fontSize="8.5" fill={c.ok} fontFamily="'JetBrains Mono', monospace">Bi-moteur A+B · 600 V</text>

              {/* Mill -> Hopper */}
              <line x1="456" y1="138" x2="492" y2="138" stroke={c.slurry} strokeWidth="2.8" markerEnd="url(#doc-arr-slurry)" />

              {/* Discharge Hopper */}
              <polygon points="496,114 574,114 562,166 508,166" fill={c.slurryFill} stroke={c.stroke} strokeWidth="1.5" />
              <text x="535" y="136" textAnchor="middle" fontSize="10" fontWeight="700" fill={c.text}>Hopper</text>
              <text x="535" y="150" textAnchor="middle" fontSize="8.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">22-HP-103/104</text>

              {/* Hopper -> Pump -> Cyclone */}
              <line x1="570" y1="146" x2="612" y2="146" stroke={c.slurry} strokeWidth="2.8" markerEnd="url(#doc-arr-slurry)" />
              <circle cx="632" cy="146" r="18" fill={c.panel} stroke={c.stroke} strokeWidth="1.8" />
              <text x="632" y="150" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">PP</text>
              <text x="632" y="178" textAnchor="middle" fontSize="8.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">22PP101/104</text>

              {/* Pump -> Cyclone riser with PIT */}
              <path d="M 650 146 L 690 146 L 690 96 L 716 96" fill="none" stroke={c.slurry} strokeWidth="2.8" markerEnd="url(#doc-arr-slurry)" />
              <rect x="652" y="102" width="52" height="20" rx="3" fill={c.panel} stroke={c.water} strokeWidth="1.2" />
              <text x="678" y="115" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">PIT</text>
              <path d="M 678 122 L 678 134 L 632 134" fill="none" stroke={c.ctrl} strokeWidth="1.2" strokeDasharray="3 2" markerEnd="url(#doc-arr-ctrl)" />

              {/* Hydrocyclone */}
              <polygon points="720,82 778,82 758,158 740,158" fill={c.panel} stroke={c.stroke} strokeWidth="1.8" />
              <text x="749" y="109" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={c.text}>Cyclone</text>
              <text x="749" y="122" textAnchor="middle" fontSize="8" fill={c.muted} fontFamily="'JetBrains Mono', monospace">22-CS</text>

              {/* Underflow recirculation back to Ball Mill */}
              <path d="M 749 158 L 749 218 L 385 218 L 385 178" fill="none" stroke={c.slurry} strokeWidth="2.4" strokeDasharray="6 3" markerEnd="url(#doc-arr-slurry)" />
              <rect x="488" y="206" width="150" height="22" rx="3" fill={c.surface} stroke={c.slurry} strokeWidth="1" />
              <text x="563" y="220" textAnchor="middle" fontSize="9" fontWeight="600" fill={c.slurry}>Sous-verse (gros → recyclé)</text>

              {/* Overflow -> DV22170 -> Tank 22-TK-101 */}
              <path d="M 749 82 L 749 52 L 826 52 L 826 112" fill="none" stroke={c.slurry} strokeWidth="2.8" markerEnd="url(#doc-arr-slurry)" />
              <text x="786" y="44" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={c.slurry}>Surverse (fines)</text>

              {/* Storage Tank 22-TK-101 */}
              <rect x="812" y="114" width="90" height="72" rx="4" fill={c.slurryFill} stroke={c.stroke} strokeWidth="1.8" />
              <text x="857" y="142" textAnchor="middle" fontSize="10" fontWeight="700" fill={c.text}>22-TK-101</text>
              <text x="857" y="156" textAnchor="middle" fontSize="8.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">22-AG-101</text>
              <text x="857" y="170" textAnchor="middle" fontSize="8.5" fill={c.danger} fontFamily="'JetBrains Mono', monospace">DIT22175</text>

              {/* Outflow to Hydromet */}
              <line x1="902" y1="150" x2="962" y2="150" stroke={c.slurry} strokeWidth="2.8" markerEnd="url(#doc-arr-slurry)" />
              <text x="932" y="138" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">22PP102</text>
              <text x="932" y="168" textAnchor="middle" fontSize="8" fill={c.muted} fontFamily="'JetBrains Mono', monospace">LIC20420</text>

              {/* Legend */}
              <g transform="translate(24, 248)">
                <line x1="0" y1="6" x2="26" y2="6" stroke={c.ore} strokeWidth="2.6" />
                <text x="34" y="10" fontSize="9.5" fill={c.muted}>Calcaire solide</text>

                <line x1="138" y1="6" x2="164" y2="6" stroke={c.water} strokeWidth="2.6" />
                <text x="172" y="10" fontSize="9.5" fill={c.muted}>Raw Water</text>

                <line x1="258" y1="6" x2="284" y2="6" stroke={c.slurry} strokeWidth="2.6" />
                <text x="292" y="10" fontSize="9.5" fill={c.muted}>Pulpe de calcaire</text>

                <line x1="410" y1="6" x2="436" y2="6" stroke={c.slurry} strokeWidth="2.2" strokeDasharray="5 3" />
                <text x="444" y="10" fontSize="9.5" fill={c.muted}>Recirculation (charge circulante)</text>

                <line x1="636" y1="6" x2="662" y2="6" stroke={c.ctrl} strokeWidth="1.6" strokeDasharray="3 2" />
                <text x="670" y="10" fontSize="9.5" fill={c.muted}>Boucle de régulation PID</text>
              </g>
            </svg>
          </div>
        </section>
      )}

      {/* 2. Ball Mill Physics & Charge Regimes SVG */}
      {show('mill') && (
        <section className="p-4 sm:p-5 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--scada-ink)]">2. Principe physique du broyeur à boulets &amp; régimes de charge</h3>
              <p className="text-xs text-[var(--scada-ink-muted)]">
                La fraction de vitesse critique <span className="font-mono font-semibold">φc = N / Nc</span> détermine la trajectoire des boulets acier et l’efficacité du broyage.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-xs font-mono tabular-nums">
              Nc = 42,3 / √(D − d) = <strong>{m1.physics.criticalSpeedRpm.toFixed(2)} tr/min</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Regime 1: Slipping */}
            <div className="p-3.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-2 text-center">
              <div className="text-xs font-semibold text-[var(--scada-ink)]">Glissement (&lt; 65 % Nc)</div>
              <svg viewBox="0 0 180 140" className="w-40 mx-auto h-auto" role="img" aria-label="Régime de glissement">
                <circle cx="90" cy="70" r="52" fill={c.panel} stroke={c.stroke} strokeWidth="2.5" />
                <path d="M 46 98 Q 90 118 134 98 A 52 52 0 0 1 46 98 Z" fill={c.oreFill} stroke={c.ore} strokeWidth="1" />
                {[58, 70, 82, 94, 106, 118, 66, 78, 90, 102, 114].map((x, i) => (
                  <circle key={i} cx={x} cy={i < 6 ? 105 : 96} r="4.5" fill={c.muted} />
                ))}
                <path d="M 102 30 A 42 42 0 0 1 128 60" fill="none" stroke={c.water} strokeWidth="1.6" markerEnd="url(#doc-arr-water)" />
                <text x="90" y="135" textAnchor="middle" fontSize="9.5" fill={c.muted}>Usure par abrasion, faible broyage</text>
              </svg>
            </div>

            {/* Regime 2: Optimal Cascade / Cataract */}
            <div className="p-3.5 rounded border border-emerald-600/50 bg-emerald-600/5 space-y-2 text-center">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Cascade / Cataracte optimale (70–78 % Nc)</div>
              <svg viewBox="0 0 180 140" className="w-40 mx-auto h-auto" role="img" aria-label="Régime optimal cascade et cataracte">
                <circle cx="90" cy="70" r="52" fill={c.panel} stroke={c.ok} strokeWidth="2.5" />
                {/* Kidney charge */}
                <path d="M 52 96 C 48 64, 70 36, 98 34 C 76 58, 96 76, 128 96 A 52 52 0 0 1 52 96 Z" fill={c.slurryFill} stroke={c.slurry} strokeWidth="1.2" />
                {/* Falling impact balls */}
                <path d="M 94 35 Q 112 52 120 84" fill="none" stroke={c.ok} strokeWidth="1.4" strokeDasharray="3 2" />
                {[[64, 88], [62, 74], [68, 60], [78, 48], [94, 42], [108, 56], [116, 72], [122, 86], [82, 92], [94, 96], [106, 92]].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="4.2" fill={i >= 4 && i <= 7 ? c.ok : c.muted} />
                ))}
                {/* Impact label */}
                <text x="122" y="102" fontSize="8" fontWeight="700" fill={c.ok}>Impact</text>
                <text x="90" y="135" textAnchor="middle" fontSize="9.5" fill={c.muted}>Rendement énergétique optimal</text>
              </svg>
            </div>

            {/* Regime 3: Centrifuging */}
            <div className="p-3.5 rounded border border-red-600/40 bg-red-600/5 space-y-2 text-center">
              <div className="text-xs font-semibold text-red-700 dark:text-red-400">Centrifugation (&gt; 92 % Nc)</div>
              <svg viewBox="0 0 180 140" className="w-40 mx-auto h-auto" role="img" aria-label="Régime de centrifugation">
                <circle cx="90" cy="70" r="52" fill={c.panel} stroke={c.danger} strokeWidth="2.5" />
                <circle cx="90" cy="70" r="41" fill="none" stroke={c.muted} strokeWidth="10" strokeDasharray="6 4" opacity="0.55" />
                {Array.from({ length: 12 }).map((_, i) => {
                  const a = (i / 12) * Math.PI * 2;
                  return <circle key={i} cx={90 + Math.cos(a) * 41} cy={70 + Math.sin(a) * 41} r="4.2" fill={c.danger} />;
                })}
                <text x="90" y="73" textAnchor="middle" fontSize="9" fontWeight="700" fill={c.danger}>Aucun impact</text>
                <text x="90" y="135" textAnchor="middle" fontSize="9.5" fill={c.muted}>Risque d’échauffement &amp; casse</text>
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-1">
              <div className="font-semibold text-[var(--scada-ink)]">Loi de Bond (énergie de fragmentation)</div>
              <div className="font-mono text-[12px] text-blue-700 dark:text-blue-400">
                W = 10 × Wi × (1/√P80 − 1/√F80)
              </div>
              <p className="text-[11px] text-[var(--scada-ink-muted)] font-mono tabular-nums">
                Actuel : Wi = {state.params.oreBondWi.toFixed(1)} kWh/t · F80 = {(state.params.feedF80Um / 1000).toFixed(1)} mm · P80 = {m1.physics.productP80Um.toFixed(0)} / {m2.physics.productP80Um.toFixed(0)} µm
              </p>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] space-y-1">
              <div className="font-semibold text-[var(--scada-ink)]">Calibration électrique bi-moteur</div>
              <div className="font-mono text-[12px] text-emerald-700 dark:text-emerald-400">
                P (kW) = 0,8635 × I (A)
              </div>
              <p className="text-[11px] text-[var(--scada-ink-muted)]">
                Calibrée sur le réseau 600 V triphasé (cos φ = 0,90, rendement moteur η = 0,923) conformément aux mesures du DCS.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 3. Hydrocyclone Cutaway SVG */}
      {show('cyclone') && (
        <section className="p-4 sm:p-5 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">3. Principe de classification · Hydrocyclone 22-CS-101 / 22-CS-102</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              La pression mesurée par <strong>PIT22101 / PIT22104</strong> génère le champ centrifuge qui sépare les particules fines (surverse) des gros grains (sous-verse).
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-4 items-center">
            <div className="rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] p-3">
              <svg viewBox="0 0 380 260" className="w-full h-auto" role="img" aria-label="Coupe interne hydrocyclone">
                {/* Overflow pipe (Vortex Finder) */}
                <rect x="172" y="16" width="36" height="58" fill={c.panel} stroke={c.stroke} strokeWidth="2" />
                <line x1="190" y1="10" x2="190" y2="54" stroke={c.water} strokeWidth="2.4" markerEnd="url(#doc-arr-water)" />
                <text x="218" y="28" fontSize="9.5" fontWeight="700" fill={c.water}>Surverse (Overflow)</text>
                <text x="218" y="40" fontSize="8.5" fill={c.muted}>Fines &lt; d50c → 22-TK-101</text>

                {/* Cyclone body */}
                <path d="M 122 50 L 258 50 L 258 96 L 204 214 L 176 214 L 122 96 Z" fill={c.panel} stroke={c.stroke} strokeWidth="2.2" />

                {/* Tangential feed inlet + PIT tap */}
                <rect x="52" y="56" width="70" height="24" fill={c.slurryFill} stroke={c.stroke} strokeWidth="1.8" />
                <line x1="20" y1="68" x2="112" y2="68" stroke={c.slurry} strokeWidth="2.4" markerEnd="url(#doc-arr-slurry)" />
                <text x="16" y="46" fontSize="9" fontWeight="700" fill={c.text}>Alimentation</text>
                <text x="16" y="57" fontSize="8" fill={c.muted} fontFamily="'JetBrains Mono', monospace">22PP101 / 104</text>

                {/* PIT tap */}
                <line x1="84" y1="80" x2="84" y2="104" stroke={c.muted} strokeWidth="1.3" strokeDasharray="3 2" />
                <rect x="40" y="104" width="88" height="24" rx="3" fill={c.panel} stroke={c.water} strokeWidth="1.4" />
                <text x="84" y="119" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">PIT22101 / 104</text>

                {/* Outer descending spiral (coarse) */}
                <path
                  d="M 128 74 C 228 78, 248 92, 190 104 C 132 114, 152 132, 224 140 C 204 162, 168 176, 190 202"
                  fill="none"
                  stroke={c.slurry}
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                />

                {/* Inner ascending spiral (fines) */}
                <path
                  d="M 190 176 C 176 154, 206 136, 190 116 C 176 98, 200 84, 190 62"
                  fill="none"
                  stroke={c.water}
                  strokeWidth="2.2"
                />

                {/* Apex / Underflow discharge */}
                <line x1="190" y1="214" x2="190" y2="244" stroke={c.slurry} strokeWidth="3" markerEnd="url(#doc-arr-slurry)" />
                <text x="218" y="226" fontSize="9.5" fontWeight="700" fill={c.slurry}>Sous-verse (Apex)</text>
                <text x="218" y="238" fontSize="8.5" fill={c.muted}>Gros &gt; d50c → broyeur</text>

                {/* Air core label */}
                <text x="190" y="196" textAnchor="middle" fontSize="7.5" fill={c.muted}>Cœur d’air</text>
              </svg>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
                <div className="font-semibold text-[var(--scada-ink)]">Effet de la pression (PIT22101 / PIT22104)</div>
                <p className="text-[var(--scada-ink-muted)] mt-1">
                  Plus la pression augmente (zone cible <strong>80–120 kPa</strong>), plus la force centrifuge est élevée : la maille de coupure <strong>d50c</strong> diminue et la surverse devient plus fine.
                </p>
              </div>
              <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
                <div className="font-semibold text-[var(--scada-ink)]">Effet de la dilution (Raw Water · FV22030 / FV22130)</div>
                <p className="text-[var(--scada-ink-muted)] mt-1">
                  Ajouter du <strong>Raw Water</strong> au hopper réduit la viscosité de la pulpe : la classification devient plus nette (d50c plus bas, moins de fines entraînées par erreur vers la sous-verse).
                </p>
              </div>
              <div className="p-3 rounded border border-amber-500/40 bg-amber-500/10">
                <div className="font-semibold text-amber-800 dark:text-amber-300">Colmatage d’apex (cordage)</div>
                <p className="text-[var(--scada-ink-muted)] mt-1">
                  Un apex bouché fait grimper la pression PIT, augmente le bypass d’eau Rf (vers 34 %) et dégrade le P80 produit (+48 % de grossiers).
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. PID Control Loop Diagram SVG */}
      {show('pid') && (
        <section className="p-4 sm:p-5 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">4. Architecture des boucles PID parallèles (Kp, Ki, Kd)</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              Toutes les boucles utilisent un correcteur parallèle avec anti-saturation (anti-windup) et dérivée filtrée pour protéger les vannes <strong>FV</strong> et variateurs de pompe.
            </p>
          </div>

          <div className="overflow-x-auto rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] p-2">
            <svg viewBox="0 0 900 190" className="w-full min-w-[680px] h-auto" role="img" aria-label="Schéma bloc boucle PID parallèle">
              {/* SP Input */}
              <line x1="20" y1="84" x2="88" y2="84" stroke={c.water} strokeWidth="2.2" markerEnd="url(#doc-arr-water)" />
              <text x="20" y="74" fontSize="10" fontWeight="700" fill={c.water} fontFamily="'JetBrains Mono', monospace">SP</text>

              {/* Summer circle */}
              <circle cx="108" cy="84" r="18" fill={c.panel} stroke={c.stroke} strokeWidth="1.8" />
              <text x="108" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fill={c.text}>Σ</text>
              <text x="95" y="73" fontSize="10" fill={c.ok} fontWeight="700">+</text>
              <text x="115" y="108" fontSize="11" fill={c.danger} fontWeight="700">−</text>

              {/* Error e(t) */}
              <line x1="126" y1="84" x2="176" y2="84" stroke={c.stroke} strokeWidth="1.8" />
              <text x="150" y="75" textAnchor="middle" fontSize="9.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">e(t)</text>

              {/* Split to P, I, D branches */}
              <line x1="176" y1="36" x2="176" y2="132" stroke={c.stroke} strokeWidth="1.5" />
              <line x1="176" y1="36" x2="210" y2="36" stroke={c.stroke} strokeWidth="1.5" markerEnd="url(#doc-arr-ctrl)" />
              <line x1="176" y1="84" x2="210" y2="84" stroke={c.stroke} strokeWidth="1.5" markerEnd="url(#doc-arr-ctrl)" />
              <line x1="176" y1="132" x2="210" y2="132" stroke={c.stroke} strokeWidth="1.5" markerEnd="url(#doc-arr-ctrl)" />

              {/* P, I, D blocks */}
              <rect x="214" y="20" width="110" height="32" rx="4" fill={c.panel} stroke={c.ok} strokeWidth="1.6" />
              <text x="269" y="40" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">Kp · e(t)</text>

              <rect x="214" y="68" width="110" height="32" rx="4" fill={c.panel} stroke={c.water} strokeWidth="1.6" />
              <text x="269" y="88" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">Ki · ∫ e dt</text>

              <rect x="214" y="116" width="110" height="32" rx="4" fill={c.panel} stroke={c.ctrl} strokeWidth="1.6" />
              <text x="269" y="136" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">Kd · de/dt (filtré)</text>

              {/* Merge to output summer */}
              <line x1="324" y1="36" x2="356" y2="36" stroke={c.stroke} strokeWidth="1.5" />
              <line x1="324" y1="84" x2="356" y2="84" stroke={c.stroke} strokeWidth="1.5" />
              <line x1="324" y1="132" x2="356" y2="132" stroke={c.stroke} strokeWidth="1.5" />
              <line x1="356" y1="36" x2="356" y2="132" stroke={c.stroke} strokeWidth="1.5" />
              <line x1="356" y1="84" x2="394" y2="84" stroke={c.ctrl} strokeWidth="2" markerEnd="url(#doc-arr-ctrl)" />

              {/* Saturation / Anti-windup */}
              <rect x="398" y="60" width="96" height="48" rx="4" fill={c.panel} stroke={c.ctrl} strokeWidth="1.6" />
              <text x="446" y="81" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={c.text}>Anti-windup</text>
              <text x="446" y="96" textAnchor="middle" fontSize="8.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">OP [0..100 %]</text>

              <line x1="494" y1="84" x2="534" y2="84" stroke={c.ctrl} strokeWidth="2" markerEnd="url(#doc-arr-ctrl)" />
              <text x="514" y="75" textAnchor="middle" fontSize="9" fontWeight="700" fill={c.ctrl} fontFamily="'JetBrains Mono', monospace">OP</text>

              {/* Actuator */}
              <rect x="538" y="60" width="122" height="48" rx="4" fill={c.panel} stroke={c.stroke} strokeWidth="1.6" />
              <text x="599" y="81" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={c.text}>Actionneur</text>
              <text x="599" y="96" textAnchor="middle" fontSize="8.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">FV / VFD pompe</text>

              <line x1="660" y1="84" x2="696" y2="84" stroke={c.slurry} strokeWidth="2.2" markerEnd="url(#doc-arr-slurry)" />

              {/* Process */}
              <rect x="700" y="60" width="124" height="48" rx="4" fill={c.slurryFill} stroke={c.stroke} strokeWidth="1.8" />
              <text x="762" y="81" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={c.text}>Procédé</text>
              <text x="762" y="96" textAnchor="middle" fontSize="8.5" fill={c.muted}>Débit / Pression</text>

              {/* PV output & feedback */}
              <line x1="824" y1="84" x2="880" y2="84" stroke={c.water} strokeWidth="2.2" markerEnd="url(#doc-arr-water)" />
              <text x="866" y="74" fontSize="10" fontWeight="700" fill={c.water} fontFamily="'JetBrains Mono', monospace">PV</text>
              <path d="M 848 84 L 848 168 L 108 168 L 108 104" fill="none" stroke={c.water} strokeWidth="1.8" markerEnd="url(#doc-arr-water)" />
              <text x="478" y="162" textAnchor="middle" fontSize="8.5" fill={c.water} fontFamily="'JetBrains Mono', monospace">Mesure transmise (FI / PIT / LI / WI / DIT)</text>
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="font-mono font-bold text-[var(--scada-ink)]">FIC22050 / FIC22150</div>
              <div className="text-[var(--scada-ink-muted)] mt-1">Régulent directement <strong>FV22050 / FV22150</strong> (Raw Water vers le pré-mouilleur).</div>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="font-mono font-bold text-[var(--scada-ink)]">FIC22030 / FIC22130</div>
              <div className="text-[var(--scada-ink-muted)] mt-1">Régulent directement <strong>FV22030 / FV22130</strong> (Raw Water vers les hoppers 22-HP-103/104).</div>
            </div>
            <div className="p-3 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)]">
              <div className="font-mono font-bold text-[var(--scada-ink)]">PIC22101 / PIC22104</div>
              <div className="text-[var(--scada-ink-muted)] mt-1">Pilotent <strong>22PP101 / 22PP104</strong> sur <strong>PIT22101 / PIT22104</strong> (exclusion mutuelle avec LIC).</div>
            </div>
          </div>
        </section>
      )}

      {/* 5. P&ID Symbols Legend SVG + Searchable Tag Glossary */}
      {show('symbols') && (
        <section className="p-4 sm:p-5 rounded-lg border border-[var(--scada-border)] bg-[var(--scada-panel)] space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[var(--scada-ink)]">5. Légende des symboles P&amp;ID &amp; dictionnaire des tags</h3>
            <p className="text-xs text-[var(--scada-ink-muted)]">
              Référence des symboles graphiques utilisés sur le Synoptique et recherche rapide parmi les 27 groupes de tags.
            </p>
          </div>

          {/* SVG Symbol Key */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center text-[11px]">
            {/* Control valve */}
            <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-col items-center gap-1">
              <svg viewBox="0 0 64 42" className="w-14 h-9">
                <line x1="32" y1="8" x2="32" y2="26" stroke={c.stroke} strokeWidth="1.6" />
                <path d="M 22 10 A 10 10 0 0 1 42 10 Z" fill={c.panel} stroke={c.stroke} strokeWidth="1.4" />
                <polygon points="14,18 32,26 14,34" fill={c.panel} stroke={c.stroke} strokeWidth="1.6" />
                <polygon points="50,18 32,26 50,34" fill={c.panel} stroke={c.stroke} strokeWidth="1.6" />
              </svg>
              <span className="font-medium text-[var(--scada-ink)]">Vanne régulation (FV)</span>
            </div>

            {/* Slurry Pump */}
            <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-col items-center gap-1">
              <svg viewBox="0 0 64 42" className="w-14 h-9">
                <circle cx="30" cy="22" r="13" fill={c.ok} stroke={c.stroke} strokeWidth="1.5" />
                <line x1="30" y1="9" x2="52" y2="9" stroke={c.stroke} strokeWidth="2.4" />
                <text x="30" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">M</text>
              </svg>
              <span className="font-medium text-[var(--scada-ink)]">Pompe pulpe (PP)</span>
            </div>

            {/* Hydrocyclone */}
            <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-col items-center gap-1">
              <svg viewBox="0 0 64 42" className="w-14 h-9">
                <polygon points="18,8 46,8 35,36 29,36" fill={c.panel} stroke={c.stroke} strokeWidth="1.6" />
                <line x1="32" y1="2" x2="32" y2="8" stroke={c.water} strokeWidth="2" />
                <line x1="8" y1="14" x2="21" y2="14" stroke={c.slurry} strokeWidth="2" />
              </svg>
              <span className="font-medium text-[var(--scada-ink)]">Hydrocyclone (CS)</span>
            </div>

            {/* PID Controller */}
            <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-col items-center gap-1">
              <svg viewBox="0 0 64 42" className="w-14 h-9">
                <rect x="8" y="6" width="48" height="30" rx="2" fill={c.panel} stroke={c.stroke} strokeWidth="1.4" />
                <rect x="8" y="6" width="48" height="10" fill={c.grid} />
                <text x="32" y="13.5" textAnchor="middle" fontSize="7" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">FIC / PIC</text>
                <text x="32" y="25" textAnchor="middle" fontSize="7.5" fill={c.water} fontFamily="'JetBrains Mono', monospace">SP / PV</text>
                <text x="32" y="33" textAnchor="middle" fontSize="7" fill={c.ctrl} fontFamily="'JetBrains Mono', monospace">OP %</text>
              </svg>
              <span className="font-medium text-[var(--scada-ink)]">Régulateur PID</span>
            </div>

            {/* Sensor box */}
            <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-col items-center gap-1">
              <svg viewBox="0 0 64 42" className="w-14 h-9">
                <rect x="8" y="10" width="48" height="22" rx="2" fill={c.panel} stroke={c.water} strokeWidth="1.4" />
                <text x="32" y="19" textAnchor="middle" fontSize="6.5" fill={c.muted} fontFamily="'JetBrains Mono', monospace">PIT / FI</text>
                <text x="32" y="28" textAnchor="middle" fontSize="8" fontWeight="700" fill={c.text} fontFamily="'JetBrains Mono', monospace">80.4</text>
              </svg>
              <span className="font-medium text-[var(--scada-ink)]">Transmetteur</span>
            </div>

            {/* Interlock */}
            <div className="p-2.5 rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] flex flex-col items-center gap-1">
              <svg viewBox="0 0 64 42" className="w-14 h-9">
                <rect x="12" y="11" width="40" height="20" rx="2" fill={c.ok} stroke={c.stroke} strokeWidth="1.4" />
                <text x="32" y="24" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" fontFamily="'JetBrains Mono', monospace">OK</text>
              </svg>
              <span className="font-medium text-[var(--scada-ink)]">Interlock (PSL/FSL)</span>
            </div>
          </div>

          {/* Search input */}
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--scada-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un tag (ex. FV22030, PIT, cyclone...)"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-[var(--scada-border)] bg-[var(--scada-surface)] text-[var(--scada-ink)]"
            />
          </div>

          {/* Tag Glossary Table */}
          <div className="overflow-x-auto rounded border border-[var(--scada-border)]">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-[var(--scada-surface)] border-b border-[var(--scada-border)] text-[var(--scada-ink-muted)]">
                <tr>
                  <th className="text-left py-2 px-3 font-medium">Tag</th>
                  <th className="text-left py-2 px-3 font-medium">Type</th>
                  <th className="text-left py-2 px-3 font-medium">Fonction dans le procédé</th>
                  <th className="text-right py-2 px-3 font-medium">Unité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--scada-border)]/60">
                {filteredTags.map((t) => (
                  <tr key={t.tag} className="hover:bg-[var(--scada-surface)]/70">
                    <td className="py-1.5 px-3 font-mono font-semibold text-[var(--scada-ink)] whitespace-nowrap">{t.tag}</td>
                    <td className="py-1.5 px-3 text-[var(--scada-ink-muted)] whitespace-nowrap">{t.category}</td>
                    <td className="py-1.5 px-3 text-[var(--scada-ink)]">{t.description}</td>
                    <td className="py-1.5 px-3 text-right font-mono text-[var(--scada-ink-muted)] whitespace-nowrap">{t.unit}</td>
                  </tr>
                ))}
                {filteredTags.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-4 px-3 text-center text-[var(--scada-ink-muted)]">
                      Aucun tag ne correspond à « {query} ».
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
