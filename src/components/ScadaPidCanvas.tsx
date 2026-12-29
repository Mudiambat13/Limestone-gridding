import React from 'react';
import { AlarmSeverity, MillTrainState, PlantState, SelectedTagId } from '../simulation/types';

interface ScadaPidCanvasProps {
  state: PlantState;
  selectedTag: SelectedTagId;
  onSelectTag: (tag: SelectedTagId) => void;
  showTags: boolean;
  darkMode: boolean;
}

const F = "'JetBrains Mono', monospace";
const FS = "'IBM Plex Sans', sans-serif";

function flowDuration(flow: number, base = 1.6): string {
  if (flow <= 0.1) return '0s';
  const clamped = Math.max(0.4, Math.min(40, flow));
  return `${(base * (10 / clamped)).toFixed(2)}s`;
}

export const ScadaPidCanvas: React.FC<ScadaPidCanvasProps> = ({
  state,
  selectedTag,
  onSelectTag,
  showTags,
  darkMode,
}) => {
  const colors = darkMode
    ? {
        bg: '#101620',
        frame: '#263345',
        equip: '#1d2838',
        equipStroke: '#6b7e96',
        panelBg: '#16202e',
        panelBorder: '#3b4e66',
        text: '#e7edf5',
        muted: '#93a5bc',
        spBlue: '#60a5fa',
        opAmber: '#fb923c',
        runGreen: '#22c55e',
        runGreenText: '#052e16',
        stopGray: '#475569',
        stopText: '#e2e8f0',
        warnAmber: '#f59e0b',
        critRed: '#dc2626',
        slurryPipe: '#c2854d',
        waterPipe: '#38bdf8',
        orePipe: '#94a3b8',
        overflowPipe: '#60a5fa',
        slurryFill: '#7c4a1d',
        slurryTop: '#9c622b',
        steelTank: '#253347',
        selectedStroke: '#38bdf8',
        maintBg: '#65a30d',
        shutBg: '#84cc16',
      }
    : {
        bg: '#e6e9ed',
        frame: '#b7c1cd',
        equip: '#cfd5dc',
        equipStroke: '#4c5866',
        panelBg: '#f6f8fa',
        panelBorder: '#8b98a8',
        text: '#141a21',
        muted: '#4d5b6a',
        spBlue: '#1d4ed8',
        opAmber: '#c2410c',
        runGreen: '#3ea326',
        runGreenText: '#072202',
        stopGray: '#c4ccd4',
        stopText: '#1f2933',
        warnAmber: '#eab308',
        critRed: '#dc2626',
        slurryPipe: '#8f5d2a',
        waterPipe: '#1c77ac',
        orePipe: '#535b63',
        overflowPipe: '#4b6b84',
        slurryFill: '#7e4e20',
        slurryTop: '#9e6630',
        steelTank: '#c8cfd6',
        selectedStroke: '#1d4ed8',
        maintBg: '#7fd13b',
        shutBg: '#9be04f',
      };

  const renderPidBox = (
    x: number,
    y: number,
    tag: string,
    mode: 'AUTO' | 'MAN',
    pv: string,
    sp: string,
    op: string,
    targetId: SelectedTagId,
    alarm?: AlarmSeverity | null
  ) => {
    const isSel = selectedTag === targetId;
    const isCrit = alarm === 'CRITIQUE';
    const isWarn = alarm === 'ALERTE';
    return (
      <g
        transform={`translate(${x},${y})`}
        onClick={() => onSelectTag(targetId)}
        className="cursor-pointer"
        role="button"
        aria-label={`Contrôleur ${tag}`}
      >
        {showTags && (
          <text
            x={33}
            y={-4}
            textAnchor="middle"
            fontSize={9.5}
            fontFamily={F}
            fontWeight={600}
            fill={colors.muted}
          >
            {tag}
          </text>
        )}
        <rect
          x={0}
          y={0}
          width={66}
          height={48}
          rx={2}
          fill={isCrit ? colors.critRed : colors.panelBg}
          stroke={isSel ? colors.selectedStroke : isCrit ? '#991b1b' : colors.panelBorder}
          strokeWidth={isSel ? 2.2 : 1}
        />
        {/* Mode strip */}
        <rect
          x={1}
          y={1}
          width={64}
          height={11}
          fill={isCrit ? '#991b1b' : darkMode ? '#1e293b' : '#dfe4ea'}
        />
        <text
          x={4}
          y={9.5}
          fontSize={8}
          fontFamily={F}
          fontWeight={700}
          fill={isCrit ? '#fff' : mode === 'AUTO' ? colors.runGreen : colors.muted}
        >
          {mode === 'AUTO' ? 'A' : 'M'}
        </text>
        {isWarn && !isCrit && (
          <rect x={51} y={2} width={12} height={9} rx={1} fill={colors.warnAmber} />
        )}
        {isCrit && (
          <text x={61} y={9.5} textAnchor="end" fontSize={7.5} fontFamily={F} fontWeight={700} fill="#fff">
            ALM
          </text>
        )}
        <text
          x={61}
          y={22}
          textAnchor="end"
          fontSize={10}
          fontFamily={F}
          fontWeight={700}
          fill={isCrit ? '#fff' : colors.text}
        >
          {pv}
        </text>
        <text
          x={61}
          y={33}
          textAnchor="end"
          fontSize={9.5}
          fontFamily={F}
          fontWeight={600}
          fill={isCrit ? '#ffe4e6' : colors.spBlue}
        >
          {sp}
        </text>
        <text
          x={61}
          y={44}
          textAnchor="end"
          fontSize={9.5}
          fontFamily={F}
          fontWeight={600}
          fill={isCrit ? '#fef08a' : colors.opAmber}
        >
          {op}
        </text>
      </g>
    );
  };

  const renderSensorBox = (
    x: number,
    y: number,
    tag: string,
    value: string,
    unit: string,
    w = 66,
    subLabel?: string
  ) => (
    <g transform={`translate(${x},${y})`}>
      {showTags && (
        <text
          x={w / 2}
          y={-3}
          textAnchor="middle"
          fontSize={9}
          fontFamily={F}
          fontWeight={600}
          fill={colors.muted}
        >
          {tag}
        </text>
      )}
      <rect
        x={0}
        y={0}
        width={w}
        height={18}
        rx={1.5}
        fill={colors.panelBg}
        stroke={colors.panelBorder}
        strokeWidth={1}
      />
      <text
        x={w - 4}
        y={12.5}
        textAnchor="end"
        fontSize={10}
        fontFamily={F}
        fontWeight={700}
        fill={colors.text}
      >
        {value}{' '}
        <tspan fontSize={8.5} fontWeight={500} fill={colors.muted}>
          {unit}
        </tspan>
      </text>
      {subLabel && (
        <text x={w / 2} y={29} textAnchor="middle" fontSize={8.5} fontFamily={FS} fill={colors.muted}>
          {subLabel}
        </text>
      )}
    </g>
  );

  const renderSwitch = (x: number, y: number, tag: string, ok: boolean, labelSide: 'right' | 'left' = 'right') => (
    <g transform={`translate(${x},${y})`}>
      <rect
        x={0}
        y={0}
        width={13}
        height={13}
        rx={1.5}
        fill={ok ? colors.runGreen : colors.critRed}
        stroke={ok ? '#14532d' : '#7f1d1d'}
        strokeWidth={1}
      />
      <text
        x={6.5}
        y={9.5}
        textAnchor="middle"
        fontSize={7}
        fontFamily={F}
        fontWeight={700}
        fill="#fff"
      >
        {ok ? 'OK' : '!'}
      </text>
      {showTags && (
        <text
          x={labelSide === 'right' ? 17 : -4}
          y={10}
          textAnchor={labelSide === 'right' ? 'start' : 'end'}
          fontSize={8.5}
          fontFamily={F}
          fontWeight={600}
          fill={ok ? colors.muted : colors.critRed}
        >
          {tag}
        </text>
      )}
    </g>
  );

  const renderValve = (x: number, y: number, tag: string, pct: number, mode: 'AUTO' | 'MAN', targetId: SelectedTagId) => {
    const isSel = selectedTag === targetId;
    const isOpen = pct > 2;
    return (
      <g
        transform={`translate(${x},${y})`}
        onClick={() => onSelectTag(targetId)}
        className="cursor-pointer"
        role="button"
        aria-label={`Vanne ${tag}`}
      >
        {showTags && (
          <text x={0} y={-22} textAnchor="middle" fontSize={9} fontFamily={F} fontWeight={600} fill={colors.muted}>
            {tag}
          </text>
        )}
        {/* Actuator dome */}
        <path d="M -10 -12 A 10 8 0 0 1 10 -12 Z" fill={colors.panelBg} stroke={isSel ? colors.selectedStroke : colors.equipStroke} strokeWidth={isSel ? 2 : 1.1} />
        <line x1={0} y1={-12} x2={0} y2={0} stroke={colors.equipStroke} strokeWidth={1.2} />
        {/* Bowtie body */}
        <polygon
          points="-11,-7 0,0 -11,7"
          fill={isOpen ? colors.runGreen : colors.critRed}
          stroke={colors.equipStroke}
          strokeWidth={1}
        />
        <polygon
          points="11,-7 0,0 11,7"
          fill={isOpen ? colors.runGreen : colors.critRed}
          stroke={colors.equipStroke}
          strokeWidth={1}
        />
        {/* Mode mini tag */}
        <rect x={-23} y={-14} width={11} height={11} rx={1} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.8} />
        <text x={-17.5} y={-5.5} textAnchor="middle" fontSize={7.5} fontFamily={F} fontWeight={700} fill={mode === 'AUTO' ? colors.runGreen : colors.text}>
          {mode === 'AUTO' ? 'A' : 'M'}
        </text>
        {/* % box */}
        <rect
          x={-22}
          y={11}
          width={44}
          height={14}
          rx={1.5}
          fill={darkMode ? '#1e293b' : '#111827'}
          stroke={isSel ? colors.selectedStroke : colors.panelBorder}
          strokeWidth={isSel ? 1.5 : 0.8}
        />
        <text x={0} y={21} textAnchor="middle" fontSize={9} fontFamily={F} fontWeight={700} fill={isOpen ? '#fde047' : '#f8fafc'}>
          {pct.toFixed(1)} %
        </text>
      </g>
    );
  };

  const renderPump = (
    x: number,
    y: number,
    tag: string,
    running: boolean,
    speedPct: number,
    vfdPct: number,
    mode: 'AUTO' | 'MAN' | 'L' | 'R',
    targetId: SelectedTagId
  ) => {
    const isSel = selectedTag === targetId;
    return (
      <g
        transform={`translate(${x},${y})`}
        onClick={() => onSelectTag(targetId)}
        className="cursor-pointer"
        role="button"
        aria-label={`Pompe ${tag}`}
      >
        {showTags && (
          <text x={0} y={-22} textAnchor="middle" fontSize={9} fontFamily={F} fontWeight={700} fill={colors.muted}>
            {tag}
          </text>
        )}
        {/* Base */}
        <polygon points="-12,18 12,18 16,24 -16,24" fill={colors.equip} stroke={colors.equipStroke} strokeWidth={1} />
        {/* Casing */}
        <circle
          cx={0}
          cy={0}
          r={16}
          fill={running ? colors.runGreen : colors.stopGray}
          stroke={isSel ? colors.selectedStroke : colors.equipStroke}
          strokeWidth={isSel ? 2.4 : 1.3}
        />
        {/* Discharge tangent */}
        <rect x={0} y={-16} width={17} height={7} fill={running ? colors.runGreen : colors.stopGray} stroke={colors.equipStroke} strokeWidth={1} />
        {/* Impeller letter */}
        <text
          x={0}
          y={4}
          textAnchor="middle"
          fontSize={11}
          fontFamily={F}
          fontWeight={700}
          fill={running ? colors.runGreenText : colors.stopText}
        >
          {mode === 'L' || mode === 'R' ? mode : mode === 'AUTO' ? 'A' : 'M'}
        </text>
        {/* Speed label */}
        <text x={-21} y={4} textAnchor="end" fontSize={10} fontFamily={F} fontWeight={700} fill={colors.text}>
          {Math.round(speedPct)} %
        </text>
        {/* VFD output */}
        <rect x={-24} y={27} width={48} height={15} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
        <text x={0} y={38} textAnchor="middle" fontSize={9.5} fontFamily={F} fontWeight={700} fill={colors.text}>
          {vfdPct.toFixed(2)} %
        </text>
      </g>
    );
  };

  const renderMillTrain = (m: MillTrainState, yOff: number) => {
    const is1 = m.id === 1;
    const feId: SelectedTagId = is1 ? 'FE101' : 'FE102';
    const wicId: SelectedTagId = is1 ? 'WIC22011' : 'WIC22111';
    const ficPwId: SelectedTagId = is1 ? 'FIC22050' : 'FIC22150';
    const ficDilId: SelectedTagId = is1 ? 'FIC22030' : 'FIC22130';
    const licId: SelectedTagId = is1 ? 'LIC22050' : 'LIC22150';
    const millId: SelectedTagId = is1 ? 'ML101' : 'ML102';
    const motAId: SelectedTagId = is1 ? 'ML101A' : 'ML102A';
    const motBId: SelectedTagId = is1 ? 'ML101B' : 'ML102B';
    const ppId: SelectedTagId = is1 ? 'PP101' : 'PP104';
    const csId: SelectedTagId = is1 ? 'CS101' : 'CS102';
    const sfcId: SelectedTagId = is1 ? 'SFC1' : 'SFC2';

    const millRunning = m.motorA.running || m.motorB.running;
    const oreFlow = m.wic.pv;
    const pwFlow = m.ficPw.pv;
    const dilFlow = m.ficDil.pv;
    const slurryFlow = m.physics.totalSlurryFlowM3h;
    const ufFlow = m.physics.underflowSolidsTh;
    const ovFlow = m.physics.overflowSolidsTh;

    const animOreDur = flowDuration(oreFlow, 1.4);
    const animPwDur = flowDuration(pwFlow, 1.4);
    const animDilDur = flowDuration(dilFlow, 1.1);
    const animSlDur = flowDuration(slurryFlow, 1.5);
    const animUfDur = flowDuration(ufFlow, 1.6);
    const animOvDur = flowDuration(ovFlow, 1.6);
    const millSpinDur = millRunning && m.physics.actualSpeedRpm > 1
      ? `${(60 / Math.max(4, m.physics.actualSpeedRpm)).toFixed(2)}s`
      : '0s';

    const hopperFillH = (Math.max(0, Math.min(100, m.licHopper.pv)) / 100) * 58;

    return (
      <g transform={`translate(0,${yOff})`}>
        {/* Subtle train separator label */}
        <line x1={18} y1={18} x2={1065} y2={18} stroke={colors.frame} strokeWidth={1} strokeDasharray="3 3" opacity={0.7} />
        <text x={24} y={13} fontSize={10.5} fontFamily={FS} fontWeight={700} fill={colors.muted}>
          {is1 ? 'Ligne 1 · Broyeur 22-ML-101' : 'Ligne 2 · Broyeur 22-ML-102'}
        </text>

        {/* Raw Water inflow -> Pre-Wetter */}
        <polygon points="24,30 148,30 158,39 148,48 24,48" fill={colors.panelBg} stroke={colors.waterPipe} strokeWidth={1.1} />
        <text x={32} y={42} fontSize={9.5} fontFamily={FS} fontWeight={700} fill={colors.waterPipe}>
          Raw Water
        </text>
        <path d="M 158 39 L 285 39 L 285 162" fill="none" stroke={colors.waterPipe} strokeWidth={2.5} />
        {pwFlow > 0.1 && (
          <path
            d="M 158 39 L 285 39 L 285 162"
            fill="none"
            stroke="#bae6fd"
            strokeWidth={1.6}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animPwDur} linear infinite` }}
          />
        )}

        {/* Mill Balls chute */}
        <polygon points="24,58 108,58 118,67 108,76 24,76" fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={1} />
        <text x={32} y={70} fontSize={9.5} fontFamily={FS} fontWeight={600} fill={colors.text}>
          Mill Balls ({m.millBallsChargePct}%)
        </text>

        {/* Articulated Mining Front-End Loader (Chargeuse calcaire) facing FEL Hopper */}
        <g
          transform="translate(18,82)"
          onClick={() => onSelectTag(feId)}
          className="cursor-pointer"
          role="button"
          aria-label={`Chargeuse calcaire ${m.hopperFeedTag}`}
        >
          {/* Subtle ground line & tire contact shadow */}
          <ellipse cx={42} cy={57} rx={38} ry={2.4} fill={darkMode ? '#020617' : '#64748b'} opacity={0.32} />

          {/* Rear dark steel counterweight & bumper */}
          <path d="M 4 36 L 10 30 L 14 30 L 14 45 L 5 45 L 2 41 Z" fill="#334155" stroke="#1e293b" strokeWidth={0.9} />
          {/* Rear tail light */}
          <rect x={3.2} y={35.5} width={2.2} height={3.5} rx={0.5} fill="#ef4444" />

          {/* Exhaust stack pipe */}
          <path d="M 24 27 L 24 17 Q 24 14 21 13" fill="none" stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round" />

          {/* Engine hood body (industrial Caterpillar/Komatsu yellow) */}
          <path
            d="M 11 26 L 34 26 L 38 30 L 38 42 L 11 42 Z"
            fill="#f5b82e"
            stroke="#5c3d05"
            strokeWidth={1.0}
          />
          {/* Hood top highlight & dark stripe */}
          <rect x={12} y={27} width={22} height={3} fill="#fde047" opacity={0.65} />
          <rect x={13} y={32} width={19} height={2.5} rx={0.4} fill="#1f2937" />
          {/* Radiator side grille louvers */}
          <line x1={14} y1={37} x2={21} y2={37} stroke="#473308" strokeWidth={0.9} />
          <line x1={14} y1={39.5} x2={21} y2={39.5} stroke="#473308" strokeWidth={0.9} />
          {/* Engine air intake pre-cleaner */}
          <rect x={28.5} y={22.5} width={4} height={3.5} rx={0.6} fill="#334155" stroke="#1e293b" strokeWidth={0.7} />

          {/* Lower articulated chassis & front frame */}
          <path
            d="M 22 41 L 68 41 L 72 32 L 58 29 L 47 36 L 22 36 Z"
            fill="#d99416"
            stroke="#5c3d05"
            strokeWidth={1.0}
          />
          {/* Articulation hinge pin */}
          <circle cx={42} cy={41.5} r={2.3} fill="#334155" stroke="#0f172a" strokeWidth={0.8} />
          {/* Wheel fenders */}
          <path d="M 11 41 A 13 13 0 0 1 32 39" fill="none" stroke="#1f2937" strokeWidth={1.8} strokeLinecap="round" />
          <path d="M 48 39 A 13 13 0 0 1 70 40" fill="none" stroke="#1f2937" strokeWidth={1.8} strokeLinecap="round" />

          {/* ROPS Operator Cab */}
          <path
            d="M 35 28 L 38 11 L 56 11 L 59 28 Z"
            fill="#f5b82e"
            stroke="#5c3d05"
            strokeWidth={1.0}
          />
          {/* Cab roof visor */}
          <rect x={36} y={9.5} width={22} height={2.5} rx={0.8} fill="#1f2937" />
          {/* Amber warning beacon on cab roof */}
          <rect x={41} y={7} width={3.6} height={2.6} rx={0.8} fill="#f59e0b" stroke="#78350f" strokeWidth={0.6} />
          {/* Tinted cab windows */}
          <polygon points="39.5,13 46.5,13 46.5,24 38,24" fill="#bae6fd" stroke="#1e293b" strokeWidth={0.8} opacity={0.92} />
          <polygon points="48.5,13 54.5,13 56.5,24 48.5,24" fill="#93c5fd" stroke="#1e293b" strokeWidth={0.8} opacity={0.92} />
          {/* Subtle glass reflection */}
          <line x1={40.5} y1={14.5} x2={44.5} y2={22.5} stroke="#ffffff" strokeWidth={0.9} opacity={0.65} />
          {/* Access ladder & handrail */}
          <rect x={39.5} y={29} width={7} height={9} rx={0.6} fill="none" stroke="#1f2937" strokeWidth={0.8} />
          <line x1={39.5} y1={32} x2={46.5} y2={32} stroke="#1f2937" strokeWidth={0.8} />
          <line x1={39.5} y1={35} x2={46.5} y2={35} stroke="#1f2937" strokeWidth={0.8} />

          {/* Hydraulic Lift Cylinder (chrome rod + barrel) */}
          <line x1={60} y1={36} x2={75} y2={22} stroke="#334155" strokeWidth={2.6} strokeLinecap="round" />
          <line x1={70} y1={26.5} x2={81} y2={16.5} stroke="#cbd5e1" strokeWidth={1.5} strokeLinecap="round" />

          {/* Main Loader Boom Lift Arm (raised toward FEL hopper mouth) */}
          <path
            d="M 55 28 L 87 10 L 90 13.5 L 58 32.5 Z"
            fill="#eab308"
            stroke="#5c3d05"
            strokeWidth={0.95}
          />
          {/* Z-bar tilt linkage & upper chrome cylinder */}
          <line x1={60} y1={24} x2={76} y2={11} stroke="#334155" strokeWidth={2.0} strokeLinecap="round" />
          <line x1={73} y1={13.5} x2={85} y2={4.5} stroke="#e2e8f0" strokeWidth={1.3} strokeLinecap="round" />
          <path d="M 79 14 L 84 4 L 91 12" fill="none" stroke="#1f2937" strokeWidth={1.5} strokeLinejoin="round" />
          {/* Boom pivot pins */}
          <circle cx={56.5} cy={30} r={1.6} fill="#1f2937" />
          <circle cx={88} cy={12} r={1.6} fill="#1f2937" />

          {/* Crushed Limestone Load inside raised bucket */}
          <polygon
            points="89,7 92,0 97,2 101,-1 105,3 108,8"
            fill="#d6d3d1"
            stroke="#57534e"
            strokeWidth={0.8}
          />
          <polygon points="94,5 97,1 100,5" fill="#a8a29e" opacity={0.75} />
          <polygon points="99,6 102,2 105,6" fill="#e7e5e4" opacity={0.8} />

          {/* Heavy Steel Front Bucket tilted right over FEL Hopper */}
          <path
            d="M 88 7 L 91 19 L 107 15 L 109 10 L 97 10 L 93 6 Z"
            fill="#475569"
            stroke="#1e293b"
            strokeWidth={1.0}
            strokeLinejoin="round"
          />
          <line x1={91} y1={19} x2={108} y2={14.5} stroke="#94a3b8" strokeWidth={1.1} />

          {/* Subtle falling crushed limestone granules when feeder runs */}
          {oreFlow > 0.1 && (
            <g fill="#d6d3d1" stroke="#57534e" strokeWidth={0.5} opacity={0.9}>
              <circle cx={108} cy={19} r={1.5} />
              <circle cx={111} cy={23} r={1.3} />
              <circle cx={109} cy={28} r={1.4} />
            </g>
          )}

          {/* Rear Mining Tire (heavy lugged tread + rim + planetary hub) */}
          <g transform="translate(22,46)">
            <circle cx={0} cy={0} r={10.8} fill="#1e293b" stroke="#0f172a" strokeWidth={0.9} />
            <circle
              cx={0}
              cy={0}
              r={10.8}
              fill="none"
              stroke="#475569"
              strokeWidth={1.6}
              strokeDasharray="2.4 2.4"
            />
            <circle cx={0} cy={0} r={6.1} fill="#eab308" stroke="#5c3d05" strokeWidth={0.9} />
            <circle cx={0} cy={0} r={2.8} fill="#334155" stroke="#0f172a" strokeWidth={0.7} />
            <circle cx={0} cy={-4.4} r={0.65} fill="#1e293b" />
            <circle cx={4.4} cy={0} r={0.65} fill="#1e293b" />
            <circle cx={0} cy={4.4} r={0.65} fill="#1e293b" />
            <circle cx={-4.4} cy={0} r={0.65} fill="#1e293b" />
          </g>

          {/* Front Mining Tire (larger drive wheel) */}
          <g transform="translate(59,45.5)">
            <circle cx={0} cy={0} r={11.4} fill="#1e293b" stroke="#0f172a" strokeWidth={0.9} />
            <circle
              cx={0}
              cy={0}
              r={11.4}
              fill="none"
              stroke="#475569"
              strokeWidth={1.7}
              strokeDasharray="2.5 2.5"
            />
            <circle cx={0} cy={0} r={6.5} fill="#eab308" stroke="#5c3d05" strokeWidth={0.9} />
            <circle cx={0} cy={0} r={3.0} fill="#334155" stroke="#0f172a" strokeWidth={0.7} />
            <circle cx={0} cy={-4.7} r={0.7} fill="#1e293b" />
            <circle cx={4.7} cy={0} r={0.7} fill="#1e293b" />
            <circle cx={0} cy={4.7} r={0.7} fill="#1e293b" />
            <circle cx={-4.7} cy={0} r={0.7} fill="#1e293b" />
          </g>
        </g>

        {/* FEL Hopper 22-HP-101 / 102 */}
        <g transform="translate(122,74)">
          <path
            d="M 0 0 L 126 0 L 126 42 L 106 58 L 20 58 L 0 42 Z"
            fill={colors.equip}
            stroke={colors.equipStroke}
            strokeWidth={1.3}
          />
          <text x={63} y={20} textAnchor="middle" fontSize={10.5} fontFamily={FS} fontWeight={600} fill={colors.text}>
            FEL Hopper
          </text>
          {showTags && (
            <text x={63} y={35} textAnchor="middle" fontSize={10} fontFamily={F} fontWeight={700} fill={colors.muted}>
              {m.hopperFeedTag}
            </text>
          )}
          {/* Belt conveyor arrow */}
          <line x1={6} y1={72} x2={120} y2={72} stroke={colors.orePipe} strokeWidth={4} />
          {oreFlow > 0.1 && (
            <line
              x1={6}
              y1={72}
              x2={120}
              y2={72}
              stroke="#e5e7eb"
              strokeWidth={2}
              strokeDasharray="6 6"
              className="anim-flow"
              style={{ animation: `scada-flow ${animOreDur} linear infinite` }}
            />
          )}
          <polygon points="118,68 128,72 118,76" fill={colors.orePipe} />
        </g>

        {/* Feed pipe from FEL hopper to Pre-Wetter */}
        <path d="M 248 146 L 268 146 L 268 172" fill="none" stroke={colors.orePipe} strokeWidth={3} />
        {oreFlow > 0.1 && (
          <path
            d="M 248 146 L 268 146 L 268 172"
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={1.5}
            strokeDasharray="5 5"
            className="anim-flow"
            style={{ animation: `scada-flow ${animOreDur} linear infinite` }}
          />
        )}

        {/* WI22011 / WI22111 Weighbridge readout */}
        {renderSensorBox(200, 125, m.weigherTag, m.wic.pv.toFixed(1), 't/h', 58)}

        {/* Belt Feeder motor 22FE101 / 22FE102 */}
        <g
          transform="translate(136,204)"
          onClick={() => onSelectTag(feId)}
          className="cursor-pointer"
          role="button"
          aria-label={`Extracteur ${m.feederTag}`}
        >
          {showTags && (
            <text x={0} y={-20} textAnchor="middle" fontSize={9.5} fontFamily={F} fontWeight={700} fill={colors.muted}>
              {m.feederTag}
            </text>
          )}
          <circle
            cx={0}
            cy={0}
            r={15}
            fill={m.feederRunning ? colors.runGreen : colors.stopGray}
            stroke={selectedTag === feId ? colors.selectedStroke : colors.equipStroke}
            strokeWidth={selectedTag === feId ? 2.4 : 1.3}
          />
          <text x={0} y={4} textAnchor="middle" fontSize={10.5} fontFamily={F} fontWeight={700} fill={m.feederRunning ? colors.runGreenText : colors.stopText}>
            {m.feederMode === 'AUTO' ? 'A' : 'M'}
          </text>
          <text x={-20} y={4} textAnchor="end" fontSize={10} fontFamily={F} fontWeight={700} fill={colors.text}>
            {Math.round(m.feederSpeedPct)} %
          </text>
          <rect x={-24} y={20} width={48} height={15} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
          <text x={0} y={31} textAnchor="middle" fontSize={9.5} fontFamily={F} fontWeight={700} fill={colors.text}>
            {m.feederVfdPct.toFixed(2)} %
          </text>
        </g>

        {/* WIC22011 / WIC22111 PID block */}
        {renderPidBox(
          168,
          178,
          m.wic.tag,
          m.wic.mode,
          m.wic.pv.toFixed(2),
          m.wic.sp.toFixed(2),
          m.wic.op.toFixed(2),
          wicId,
          m.wic.alarm
        )}

        {/* Totalizer bar (WQI / TODAY TOTAL / YEST TOTAL) */}
        <g transform="translate(26,256)">
          <rect x={0} y={0} width={66} height={32} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
          <text x={33} y={10} textAnchor="middle" fontSize={8} fontFamily={F} fill={colors.muted}>{m.totalizerTag}</text>
          <text x={60} y={25} textAnchor="end" fontSize={11} fontFamily={F} fontWeight={700} fill={colors.text}>
            {m.todayTotalT.toFixed(1)} <tspan fontSize={8.5} fill={colors.muted}>t</tspan>
          </text>

          <rect x={72} y={0} width={66} height={32} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
          <text x={105} y={10} textAnchor="middle" fontSize={7.8} fontFamily={F} fill={colors.muted}>{m.id} TODAY TOTAL</text>
          <text x={132} y={25} textAnchor="end" fontSize={11} fontFamily={F} fontWeight={700} fill={colors.text}>
            {m.todayTotalT.toFixed(1)} <tspan fontSize={8.5} fill={colors.muted}>t</tspan>
          </text>

          <rect x={144} y={0} width={66} height={32} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
          <text x={177} y={10} textAnchor="middle" fontSize={7.8} fontFamily={F} fill={colors.muted}>0{m.id} YEST TOTAL</text>
          <text x={204} y={25} textAnchor="end" fontSize={11} fontFamily={F} fontWeight={700} fill={colors.text}>
            {m.yesterdayTotalT.toFixed(1)} <tspan fontSize={8.5} fill={colors.muted}>t</tspan>
          </text>
        </g>

        {/* Pre-Wetter Tank */}
        <g transform="translate(250,162)">
          <path d="M 0 0 L 66 0 L 66 36 L 44 58 L 22 58 L 0 36 Z" fill={colors.equip} stroke={colors.equipStroke} strokeWidth={1.3} />
          <text x={33} y={22} textAnchor="middle" fontSize={9.5} fontFamily={FS} fontWeight={600} fill={colors.text}>
            Pre-Wetter
          </text>
        </g>
        {renderSwitch(328, 172, m.lahTag, !m.lahActive)}

        {/* Pre-wetter water valve & FIC */}
        <path d="M 285 95 L 395 95 L 395 148 L 316 148 L 316 162" fill="none" stroke={colors.waterPipe} strokeWidth={2.2} />
        {pwFlow > 0.1 && (
          <path
            d="M 285 95 L 395 95 L 395 148 L 316 148 L 316 162"
            fill="none"
            stroke="#bae6fd"
            strokeWidth={1.3}
            strokeDasharray="5 5"
            className="anim-flow"
            style={{ animation: `scada-flow ${animPwDur} linear infinite` }}
          />
        )}
        {/* Control signal line: FIC22050 / FIC22150 -> FV22050 / FV22150 */}
        <path d="M 380 95 L 356 95" fill="none" stroke={colors.opAmber} strokeWidth={1.3} strokeDasharray="3 2" />
        <polygon points="353,95 359,92 359,98" fill={colors.opAmber} />
        {renderValve(342, 95, m.pwValveTag, m.pwValvePct, m.ficPw.mode, ficPwId)}
        {renderPidBox(
          380,
          72,
          m.ficPw.tag,
          m.ficPw.mode,
          m.ficPw.pv.toFixed(2),
          m.ficPw.sp.toFixed(2),
          m.ficPw.op.toFixed(2),
          ficPwId
        )}
        {renderSensorBox(380, 134, m.pwFlowTag, m.ficPw.pv.toFixed(1), 'm³/h', 66)}

        {/* Feed slurry pipe from Pre-Wetter into Ball Mill */}
        <path d="M 283 220 L 283 242 L 456 242" fill="none" stroke={colors.slurryPipe} strokeWidth={3.5} />
        {(oreFlow > 0.1 || ufFlow > 0.1) && (
          <path
            d="M 283 220 L 283 242 L 456 242"
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.6}
            strokeDasharray="7 7"
            className="anim-flow"
            style={{ animation: `scada-flow ${animSlDur} linear infinite` }}
          />
        )}

        {/* GrindingOPMode, GrindingSEQ & Total Power */}
        <g transform="translate(476,68)" onClick={() => onSelectTag(sfcId)} className="cursor-pointer" role="button" aria-label={`Mode et séquence ${m.millTag}`}>
          <text x={38} y={-4} textAnchor="middle" fontSize={8.5} fontFamily={F} fontWeight={600} fill={colors.muted}>GrindingOPMode</text>
          <rect x={0} y={0} width={76} height={20} rx={2} fill={m.opMode === 'Auto' ? colors.runGreen : colors.maintBg} stroke={colors.equipStroke} strokeWidth={1} />
          <text x={38} y={13.5} textAnchor="middle" fontSize={9.5} fontFamily={FS} fontWeight={700} fill="#0b1f06">{m.opMode}</text>

          <text x={126} y={-4} textAnchor="middle" fontSize={8.5} fontFamily={F} fontWeight={600} fill={colors.muted}>GrindingSEQ</text>
          <rect x={88} y={0} width={76} height={20} rx={2} fill={m.seqState === 'En Marche' ? colors.runGreen : colors.shutBg} stroke={colors.equipStroke} strokeWidth={1} />
          <text x={126} y={13.5} textAnchor="middle" fontSize={9.5} fontFamily={FS} fontWeight={700} fill="#0b1f06">{m.seqState}</text>
        </g>

        {/* Total power bar */}
        <g transform="translate(522,96)">
          <rect x={0} y={0} width={72} height={18} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={1} />
          <text x={66} y={12.5} textAnchor="end" fontSize={10.5} fontFamily={F} fontWeight={700} fill={colors.text}>
            {m.totalPowerKw.toFixed(1)} <tspan fontSize={8.5} fill={colors.muted}>kW</tspan>
          </text>
        </g>

        {/* Twin Drive Motors A & B */}
        {[
          { mot: m.motorA, x: 500, id: motAId, align: 'left' as const },
          { mot: m.motorB, x: 612, id: motBId, align: 'right' as const },
        ].map(({ mot, x, id }) => {
          const isSel = selectedTag === id;
          return (
            <g
              key={mot.tag}
              transform={`translate(${x},154)`}
              onClick={() => onSelectTag(id)}
              className="cursor-pointer"
              role="button"
              aria-label={`Moteur ${mot.tag}`}
            >
              {renderSensorBox(-34, -44, '', mot.powerKw.toFixed(1), 'kW', 66)}
              {showTags && (
                <text x={0} y={-18} textAnchor="middle" fontSize={8.5} fontFamily={F} fontWeight={700} fill={colors.muted}>
                  {mot.tag}
                </text>
              )}
              <circle
                cx={0}
                cy={0}
                r={14}
                fill={mot.running ? colors.runGreen : colors.stopGray}
                stroke={isSel ? colors.selectedStroke : colors.equipStroke}
                strokeWidth={isSel ? 2.4 : 1.2}
              />
              <text x={0} y={4} textAnchor="middle" fontSize={10} fontFamily={F} fontWeight={700} fill={mot.running ? colors.runGreenText : colors.stopText}>
                {mot.mode === 'AUTO' ? 'A' : 'M'}
              </text>
              <text x={-18} y={4} textAnchor="end" fontSize={9.5} fontFamily={F} fontWeight={700} fill={colors.text}>
                {Math.round(mot.speedPct)} %
              </text>
              {/* Torque box */}
              <rect x={-30} y={18} width={60} height={15} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
              <text x={24} y={29} textAnchor="end" fontSize={9} fontFamily={F} fontWeight={700} fill={colors.text}>
                {mot.torquePct.toFixed(2)} %
              </text>
              {/* Current box */}
              <rect x={-30} y={56} width={60} height={16} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
              <text x={24} y={67.5} textAnchor="end" fontSize={9.5} fontFamily={F} fontWeight={700} fill={colors.text}>
                {mot.currentA.toFixed(1)} <tspan fontSize={8} fill={colors.muted}>A</tspan>
              </text>
              {/* Shaft line to mill */}
              <line x1={0} y1={33} x2={0} y2={56} stroke={colors.equipStroke} strokeWidth={1.6} />
            </g>
          );
        })}

        {/* Ball Mill 22-ML-101 / 22-ML-102 Drum */}
        <g
          transform="translate(466,196)"
          onClick={() => onSelectTag(millId)}
          className="cursor-pointer"
          role="button"
          aria-label={`Broyeur à boulets ${m.millTag}`}
        >
          {/* Trunnion supports */}
          <rect x={-14} y={32} width={14} height={24} fill={colors.equip} stroke={colors.equipStroke} strokeWidth={1.2} />
          <rect x={164} y={32} width={14} height={24} fill={colors.equip} stroke={colors.equipStroke} strokeWidth={1.2} />
          {/* Tapered ends */}
          <polygon points="0,20 20,0 20,88 0,68" fill={colors.equip} stroke={selectedTag === millId ? colors.selectedStroke : colors.equipStroke} strokeWidth={selectedTag === millId ? 2.4 : 1.4} />
          <polygon points="164,20 144,0 144,88 164,68" fill={colors.equip} stroke={selectedTag === millId ? colors.selectedStroke : colors.equipStroke} strokeWidth={selectedTag === millId ? 2.4 : 1.4} />
          {/* Main drum shell */}
          <rect
            x={20}
            y={0}
            width={124}
            height={88}
            fill={colors.equip}
            stroke={selectedTag === millId ? colors.selectedStroke : colors.equipStroke}
            strokeWidth={selectedTag === millId ? 2.4 : 1.4}
          />
          {/* Subtle rotating drum bands */}
          {millRunning && m.physics.actualSpeedRpm > 1 && (
            <g opacity={0.35}>
              <line x1={38} y1={4} x2={38} y2={84} stroke={colors.equipStroke} strokeWidth={2} strokeDasharray="6 6" className="anim-flow" style={{ animation: `scada-flow ${millSpinDur} linear infinite` }} />
              <line x1={126} y1={4} x2={126} y2={84} stroke={colors.equipStroke} strokeWidth={2} strokeDasharray="6 6" className="anim-flow" style={{ animation: `scada-flow ${millSpinDur} linear infinite` }} />
            </g>
          )}
          <text x={82} y={28} textAnchor="middle" fontSize={10.5} fontFamily={FS} fontWeight={600} fill={colors.text}>
            Lime Stone
          </text>
          <text x={82} y={48} textAnchor="middle" fontSize={10} fontFamily={FS} fill={colors.muted}>
            Ball Mill · {m.physics.actualSpeedRpm.toFixed(1)} rpm
          </text>
          <text x={82} y={66} textAnchor="middle" fontSize={11} fontFamily={F} fontWeight={700} fill={colors.text}>
            {m.millTag}
          </text>
          <text x={82} y={80} textAnchor="middle" fontSize={8.5} fontFamily={F} fontWeight={600} fill={m.physics.feedSolidsPct > 78 || (m.physics.feedSolidsPct > 0 && m.physics.feedSolidsPct < 58) ? colors.warnAmber : colors.muted}>
            {m.physics.feedSolidsPct.toFixed(1)}% sol. · P80 {m.physics.productP80Um > 0 ? `${Math.round(m.physics.productP80Um)} µm` : '—'}
          </text>
        </g>

        {/* PSL Low Lube Pressure switch */}
        {renderSwitch(414, 304, m.pslTag, m.pslOk)}

        {/* GrindingSFC button */}
        <g
          transform="translate(510,298)"
          onClick={() => onSelectTag(sfcId)}
          className="cursor-pointer"
          role="button"
          aria-label={`Ouvrir séquence ${m.sfcTag}`}
        >
          <rect
            x={0}
            y={0}
            width={88}
            height={22}
            rx={3}
            fill={darkMode ? '#2b394d' : '#cfd6de'}
            stroke={selectedTag === sfcId ? colors.selectedStroke : colors.equipStroke}
            strokeWidth={selectedTag === sfcId ? 2 : 1.2}
          />
          <text x={44} y={14.5} textAnchor="middle" fontSize={9.5} fontFamily={F} fontWeight={700} fill={colors.text}>
            {m.sfcTag}
          </text>
        </g>

        {/* Discharge pipe from Ball Mill into Hopper */}
        <path d="M 644 240 L 680 240 L 680 264" fill="none" stroke={colors.slurryPipe} strokeWidth={3.5} />
        {slurryFlow > 0.2 && (
          <path
            d="M 644 240 L 680 240 L 680 264"
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.6}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animSlDur} linear infinite` }}
          />
        )}

        {/* Fume Hood */}
        <g transform="translate(684,186)">
          <rect x={0} y={0} width={66} height={24} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={1} />
          <text x={33} y={15.5} textAnchor="middle" fontSize={9.5} fontFamily={FS} fontWeight={600} fill={colors.text}>
            Fume Hood
          </text>
          <path d="M 4 24 L 62 24 L 62 56 L 4 56 Z" fill="none" stroke={colors.equipStroke} strokeWidth={1} strokeDasharray="3 2" />
          <path d="M 10 42 L 18 34 L 26 42 M 26 42 L 34 34 L 42 42 M 42 42 L 50 34 L 58 42" fill="none" stroke={colors.muted} strokeWidth={1} />
        </g>

        {/* Raw Water supply banner entering Hopper via FV22030 / FV22130 */}
        <g transform="translate(708,38)">
          <rect x={0} y={0} width={72} height={17} rx={2} fill={colors.panelBg} stroke={colors.waterPipe} strokeWidth={1.1} />
          <text x={36} y={11.5} textAnchor="middle" fontSize={8.5} fontFamily={FS} fontWeight={700} fill={colors.waterPipe}>
            Raw Water
          </text>
        </g>
        <path d="M 744 55 L 744 172 L 722 172 L 722 252" fill="none" stroke={colors.waterPipe} strokeWidth={2.2} />
        {dilFlow > 0.1 && (
          <path
            d="M 744 55 L 744 172 L 722 172 L 722 252"
            fill="none"
            stroke="#bae6fd"
            strokeWidth={1.3}
            strokeDasharray="5 5"
            className="anim-flow"
            style={{ animation: `scada-flow ${animDilDur} linear infinite` }}
          />
        )}
        {/* Control signal line: FIC22030 / FIC22130 -> FV22030 / FV22130 */}
        <path d="M 786 92 L 758 92" fill="none" stroke={colors.opAmber} strokeWidth={1.3} strokeDasharray="3 2" />
        <polygon points="755,92 761,89 761,95" fill={colors.opAmber} />
        {renderValve(744, 92, m.dilValveTag, m.dilValvePct, m.ficDil.mode, ficDilId)}
        {renderPidBox(
          786,
          72,
          m.ficDil.tag,
          m.ficDil.mode,
          m.ficDil.pv.toFixed(2),
          m.ficDil.sp.toFixed(2),
          m.ficDil.op.toFixed(2),
          ficDilId
        )}
        {renderSensorBox(786, 134, m.dilFlowTag, m.ficDil.pv.toFixed(1), 'm³/h', 66)}

        {/* Discharge Hopper 22-HP-103 / 22-HP-104 with live animated slurry level */}
        <g transform="translate(684,252)">
          <defs>
            <clipPath id={`hopper-clip-${m.id}`}>
              <path d="M 0 0 L 66 0 L 66 36 L 44 60 L 22 60 L 0 36 Z" />
            </clipPath>
          </defs>
          <path d="M 0 0 L 66 0 L 66 36 L 44 60 L 22 60 L 0 36 Z" fill={colors.steelTank} stroke={colors.equipStroke} strokeWidth={1.3} />
          <g clipPath={`url(#hopper-clip-${m.id})`}>
            <rect x={0} y={60 - hopperFillH} width={66} height={hopperFillH} fill={colors.slurryFill} />
            <line x1={0} y1={60 - hopperFillH} x2={66} y2={60 - hopperFillH} stroke={colors.slurryTop} strokeWidth={2} />
          </g>
          <text x={33} y={18} textAnchor="middle" fontSize={9.5} fontFamily={FS} fontWeight={700} fill={m.licHopper.pv > 70 ? '#fff' : colors.text}>
            HOPPER
          </text>
          {showTags && (
            <text x={33} y={32} textAnchor="middle" fontSize={9} fontFamily={F} fontWeight={700} fill={m.licHopper.pv > 50 ? '#fef3c7' : colors.muted}>
              {m.hopperDischTag}
            </text>
          )}
        </g>

        {/* PIT22101 / PIT22104 hydrocyclone inlet pressure (tapped directly on cyclone feed riser pipe) */}
        <g
          onClick={() => onSelectTag(is1 ? 'PIC22101' : 'PIC22104')}
          className="cursor-pointer"
          role="button"
          aria-label={`Pression hydrocyclone ${m.cycloneTag} (${m.pitTag}) — ouvrir régulateur PID ${m.picCyclone.tag}`}
        >
          <path d="M 886 205 L 906 205" fill="none" stroke={colors.muted} strokeWidth={1.3} strokeDasharray="3 2" />
          <circle cx={906} cy={205} r={3} fill={colors.panelBg} stroke={colors.equipStroke} strokeWidth={1.2} />
          {renderSensorBox(
            820,
            196,
            m.pitTag,
            m.pitKpa.toFixed(1),
            'kPa',
            66,
            `Pression ${m.cycloneTag}`
          )}
        </g>

        {/* LI & LIC Hopper level */}
        {renderSensorBox(764, 258, m.levelTag, m.licHopper.pv.toFixed(1), '%', 56)}
        {renderPidBox(
          828,
          252,
          m.licHopper.tag,
          m.licHopper.mode,
          m.licHopper.pv.toFixed(2),
          m.licHopper.sp.toFixed(2),
          m.licHopper.op.toFixed(2),
          licId
        )}

        {/* Pipe from Hopper to Pump */}
        <path d="M 717 312 L 717 336 L 842 336" fill="none" stroke={colors.slurryPipe} strokeWidth={3.5} />
        {m.pumpRunning && slurryFlow > 0.2 && (
          <path
            d="M 717 312 L 717 336 L 842 336"
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.6}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animSlDur} linear infinite` }}
          />
        )}

        {/* Cyclone Feed Pump 22PP101 / 22PP104 */}
        {renderPump(860, 326, m.pumpTag, m.pumpRunning, m.pumpSpeedPct, m.pumpVfdPct, m.pumpMode, ppId)}
        {renderSwitch(774, 344, m.fslTag, m.fslOk)}

        {/* Pipe from Pump upward into Cyclone 22-CS-101 / 22-CS-102 */}
        <path d="M 877 316 L 906 316 L 906 102 L 946 102" fill="none" stroke={colors.slurryPipe} strokeWidth={3.5} />
        {m.pumpRunning && slurryFlow > 0.2 && (
          <path
            d="M 877 316 L 906 316 L 906 102 L 946 102"
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.6}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animSlDur} linear infinite` }}
          />
        )}

        {/* Classification Cyclone 22-CS-101 / 22-CS-102 */}
        <g
          transform="translate(946,68)"
          onClick={() => onSelectTag(csId)}
          className="cursor-pointer"
          role="button"
          aria-label={`Hydrocyclone ${m.cycloneTag}`}
        >
          <path
            d="M 0 0 L 66 0 L 66 56 L 44 136 L 22 136 L 0 56 Z"
            fill={m.faults.cyclonePlugged ? (darkMode ? '#451a03' : '#fde68a') : colors.equip}
            stroke={selectedTag === csId ? colors.selectedStroke : m.faults.cyclonePlugged ? colors.critRed : colors.equipStroke}
            strokeWidth={selectedTag === csId || m.faults.cyclonePlugged ? 2.2 : 1.3}
          />
          <text x={33} y={24} textAnchor="middle" fontSize={8.5} fontFamily={FS} fontWeight={600} fill={colors.text}>Lime Stone</text>
          <text x={33} y={36} textAnchor="middle" fontSize={8.5} fontFamily={FS} fill={colors.muted}>Classification</text>
          <text x={33} y={48} textAnchor="middle" fontSize={8.5} fontFamily={FS} fill={colors.muted}>Cyclone</text>
          <text x={33} y={62} textAnchor="middle" fontSize={9.5} fontFamily={F} fontWeight={700} fill={m.faults.cyclonePlugged ? colors.critRed : colors.text}>
            {m.cycloneTag}
          </text>
          <text x={33} y={84} textAnchor="middle" fontSize={8} fontFamily={F} fontWeight={600} fill={colors.muted}>
            d50: {m.physics.cutSizeD50Um.toFixed(0)} µm
          </text>
          <text x={33} y={108} textAnchor="middle" fontSize={8} fontFamily={FS} fill={colors.text}>Underflow</text>
          <text x={33} y={118} textAnchor="middle" fontSize={8} fontFamily={FS} fill={colors.muted}>Chute</text>
        </g>

        {/* Underflow Chute recycle pipe back to mill feed */}
        <path
          d="M 979 204 L 979 224 L 896 224 L 896 34 L 466 34 L 466 218"
          fill="none"
          stroke={colors.slurryPipe}
          strokeWidth={2.4}
          opacity={0.85}
        />
        {ufFlow > 0.2 && (
          <path
            d="M 979 204 L 979 224 L 896 224 L 896 34 L 466 34 L 466 218"
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.3}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animUfDur} linear infinite` }}
          />
        )}

        {/* Overflow pipe exiting cyclone top to common header */}
        <path
          d={is1 ? 'M 979 68 L 979 44 L 1146 44 L 1146 370' : 'M 979 68 L 979 44 L 1126 44'}
          fill="none"
          stroke={colors.overflowPipe}
          strokeWidth={2.8}
        />
        {ovFlow > 0.2 && (
          <path
            d={is1 ? 'M 979 68 L 979 44 L 1146 44 L 1146 370' : 'M 979 68 L 979 44 L 1126 44'}
            fill="none"
            stroke="#bae6fd"
            strokeWidth={1.3}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animOvDur} linear infinite` }}
          />
        )}
      </g>
    );
  };

  const c = state.common;
  const tankFillH = (Math.max(0, Math.min(100, c.tankLevelPct)) / 100) * 108;
  const animOvHeaderDur = flowDuration(c.totalOverflowInM3h, 1.5);
  const animOutDur = flowDuration(c.transferPumpRunning ? c.transferPumpSpeedPct * 0.5 : 0, 1.5);

  return (
    <div
      className="w-full overflow-x-auto rounded-lg border"
      style={{
        backgroundColor: colors.bg,
        borderColor: colors.frame,
      }}
    >
      <svg
        viewBox="0 0 1550 756"
        className="w-full min-w-[1100px] h-auto block select-none"
        role="img"
        aria-label="Synoptique P&ID Broyage Calcaire 22-ML-101 et 22-ML-102"
      >
        {/* Subtle drafting border */}
        <rect x={6} y={6} width={1538} height={744} rx={4} fill="none" stroke={colors.frame} strokeWidth={1} />

        {/* Train 1: 22-ML-101 */}
        {renderMillTrain(state.mills[0], 10)}

        {/* Train 2: 22-ML-102 */}
        {renderMillTrain(state.mills[1], 376)}

        {/* Common Overflow header joining both cyclones into Diverter Valve DV22170 & Tank 22-TK-101 */}
        <path d="M 1126 420 L 1146 420 L 1146 380 L 1220 380 L 1220 462" fill="none" stroke={colors.overflowPipe} strokeWidth={3} />
        <path d="M 1146 380 L 1146 346 L 1298 346" fill="none" stroke={colors.overflowPipe} strokeWidth={2.2} strokeDasharray="4 3" />
        {c.totalOverflowInM3h > 0.2 && (
          <path
            d="M 1126 420 L 1146 420 L 1146 380 L 1220 380 L 1220 462"
            fill="none"
            stroke="#bae6fd"
            strokeWidth={1.5}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animOvHeaderDur} linear infinite` }}
          />
        )}

        {/* DV22170 Diverter Valve */}
        {renderValve(1220, 380, c.dvTag, c.dvPositionPct, c.dvMode, 'DV22170')}

        {/* Overhead sloped discharge chute into storage tank */}
        <polygon points="1165,454 1234,432 1238,443 1169,465" fill={colors.equip} stroke={colors.equipStroke} strokeWidth={1.1} />

        {/* Small lime pile icon next to tank */}
        <polygon points="1102,584 1122,554 1142,584" fill={colors.slurryFill} stroke={colors.equipStroke} strokeWidth={1} />

        {/* Limestone Storage Tank 22-TK-101 */}
        <g
          transform="translate(1152,476)"
          onClick={() => onSelectTag('TK101')}
          className="cursor-pointer"
          role="button"
          aria-label={`Cuve de stockage ${c.tankTag}`}
        >
          <defs>
            <clipPath id="tk101-clip">
              <rect x={0} y={0} width={118} height={114} />
            </clipPath>
          </defs>
          <rect
            x={0}
            y={0}
            width={118}
            height={114}
            fill={colors.steelTank}
            stroke={selectedTag === 'TK101' ? colors.selectedStroke : colors.equipStroke}
            strokeWidth={selectedTag === 'TK101' ? 2.5 : 1.5}
          />
          <g clipPath="url(#tk101-clip)">
            <rect x={0} y={114 - tankFillH} width={118} height={tankFillH} fill={colors.slurryFill} />
            <line x1={0} y1={114 - tankFillH} x2={118} y2={114 - tankFillH} stroke={colors.slurryTop} strokeWidth={2.5} />
          </g>
          {/* Agitator shaft & impeller blades */}
          <line x1={59} y1={-6} x2={59} y2={92} stroke={colors.text} strokeWidth={3} />
          <g transform="translate(59,86)">
            <g className={c.agitatorRunning ? 'anim-spin' : ''} style={{ animation: c.agitatorRunning ? `scada-spin ${Math.max(0.6, 2.2 - c.agitatorSpeedPct / 65).toFixed(2)}s linear infinite` : 'none', transformOrigin: '0px 0px' }}>
              <line x1={-24} y1={-4} x2={24} y2={4} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
              <line x1={-24} y1={4} x2={24} y2={-4} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
            </g>
          </g>
          <text x={59} y={128} textAnchor="middle" fontSize={9.5} fontFamily={FS} fontWeight={700} fill={colors.text}>
            CUVE STOCKAGE CALCAIRE
          </text>
          <text x={59} y={142} textAnchor="middle" fontSize={10} fontFamily={F} fontWeight={700} fill={colors.muted}>
            {c.tankTag}
          </text>
        </g>

        {/* Agitator 22-AG-101 control block */}
        <g
          transform="translate(1204,458)"
          onClick={() => onSelectTag('AG101')}
          className="cursor-pointer"
          role="button"
          aria-label={`Agitateur ${c.agitatorTag}`}
        >
          <rect
            x={-28}
            y={-18}
            width={56}
            height={16}
            rx={1.5}
            fill={c.agitatorRunning ? colors.runGreen : colors.stopGray}
            stroke={selectedTag === 'AG101' ? colors.selectedStroke : colors.equipStroke}
            strokeWidth={selectedTag === 'AG101' ? 2 : 1}
          />
          <text x={0} y={-6.5} textAnchor="middle" fontSize={9} fontFamily={F} fontWeight={700} fill={c.agitatorRunning ? colors.runGreenText : colors.stopText}>
            {Math.round(c.agitatorSpeedPct)} % {c.agitatorMode === 'AUTO' ? 'A' : 'M'}
          </text>
          {showTags && (
            <text x={0} y={-23} textAnchor="middle" fontSize={8.5} fontFamily={F} fontWeight={700} fill={colors.muted}>
              {c.agitatorTag}
            </text>
          )}
        </g>

        {/* LI22170 Tank level readout */}
        {renderSensorBox(1284, 488, 'LI22170', c.tankLevelPct.toFixed(1), '%', 62)}

        {/* Sump Pump 22-PP-103 */}
        <path d="M 1110 644 L 1140 644 L 1140 500 L 1152 500" fill="none" stroke={colors.slurryPipe} strokeWidth={2} />
        {renderPump(1092, 646, c.sumpPumpTag, c.sumpPumpRunning, c.sumpPumpSpeedPct, c.sumpPumpSpeedPct, c.sumpPumpMode, 'PP103')}
        {renderSwitch(1140, 624, 'LSH22901', !c.lsh22901)}
        {renderSwitch(1140, 650, 'LSL22901', !c.lsl22901)}
        <text x={1092} y={702} textAnchor="middle" fontSize={9} fontFamily={FS} fill={colors.muted}>
          Pompe Puisard
        </text>

        {/* Discharge from 22-TK-101 to Transfer Pump 22PP102 */}
        <path d="M 1270 572 L 1316 572" fill="none" stroke={colors.slurryPipe} strokeWidth={3.5} />
        {c.transferPumpRunning && (
          <path
            d="M 1270 572 L 1316 572"
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.6}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animOutDur} linear infinite` }}
          />
        )}

        {/* Transfer Pump 22PP102 */}
        {renderPump(1332, 572, c.transferPumpTag, c.transferPumpRunning, c.transferPumpSpeedPct, c.transferPumpVfdPct, c.transferPumpMode, 'PP102')}
        {renderSwitch(1284, 626, 'FSL22071', c.fsl22071Ok)}

        {/* Outlet slurry pipeline to Neutralisation / LIC20420 */}
        <path d="M 1349 560 L 1435 560 L 1528 560" fill="none" stroke={colors.slurryPipe} strokeWidth={3.5} />
        <polygon points="1526,554 1538,560 1526,566" fill={colors.slurryPipe} />
        {c.transferPumpRunning && (
          <path
            d="M 1349 560 L 1528 560"
            fill="none"
            stroke="#fde68a"
            strokeWidth={1.6}
            strokeDasharray="6 6"
            className="anim-flow"
            style={{ animation: `scada-flow ${animOutDur} linear infinite` }}
          />
        )}
        <text x={1485} y={548} textAnchor="middle" fontSize={9.5} fontFamily={FS} fontWeight={700} fill={colors.text}>
          Limestone Slurry
        </text>
        <text x={1485} y={576} textAnchor="middle" fontSize={9} fontFamily={F} fill={colors.muted}>
          {c.outflowSolidsPct.toFixed(1)}% sol. · {((c.transferPumpSpeedPct / 100) * 55).toFixed(1)} m³/h
        </text>

        {/* PIT22175, DIT22175, DIC22175 */}
        {renderSensorBox(1366, 514, 'PIT22175', c.pit22175Kpa.toFixed(1), 'kPa', 62)}
        {renderSensorBox(1442, 514, 'DIT22175', c.dit22175Tm3.toFixed(2), 't/m³', 66)}
        {renderPidBox(
          1442,
          444,
          c.dic22175.tag,
          c.dic22175.mode,
          c.dic22175.pv.toFixed(2),
          c.dic22175.sp.toFixed(2),
          c.dic22175.op.toFixed(2),
          'DIC22175',
          c.dic22175.alarm
        )}
        {/* Link line from DIC22175 to DV22170 */}
        <path d="M 1442 468 L 1380 468 L 1380 380 L 1236 380" fill="none" stroke={colors.muted} strokeWidth={1.1} strokeDasharray="4 4" />

        {/* LIC20420 downstream link */}
        <path d="M 1349 628 L 1468 628" fill="none" stroke={colors.muted} strokeWidth={1.1} strokeDasharray="4 3" />
        <g transform="translate(1468,619)">
          <rect x={0} y={0} width={64} height={18} rx={1.5} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
          <text x={32} y={12} textAnchor="middle" fontSize={9} fontFamily={F} fontWeight={600} fill={colors.muted}>
            LIC20420
          </text>
        </g>

        {/* Subtle Process Legend (inside SVG bottom-right) */}
        <g transform="translate(1152,692)">
          <rect x={0} y={0} width={378} height={42} rx={3} fill={colors.panelBg} stroke={colors.panelBorder} strokeWidth={0.9} />
          <line x1={12} y1={14} x2={34} y2={14} stroke={colors.orePipe} strokeWidth={3} />
          <text x={40} y={17.5} fontSize={9} fontFamily={FS} fill={colors.muted}>Calcaire sec</text>

          <line x1={124} y1={14} x2={146} y2={14} stroke={colors.waterPipe} strokeWidth={3} />
          <text x={152} y={17.5} fontSize={9} fontFamily={FS} fill={colors.muted}>Raw Water</text>

          <line x1={244} y1={14} x2={266} y2={14} stroke={colors.slurryPipe} strokeWidth={3} />
          <text x={272} y={17.5} fontSize={9} fontFamily={FS} fill={colors.muted}>Pulpe / Sous-verse</text>

          <line x1={12} y1={30} x2={34} y2={30} stroke={colors.overflowPipe} strokeWidth={3} />
          <text x={40} y={33.5} fontSize={9} fontFamily={FS} fill={colors.muted}>Surverse cyclone</text>

          <text x={152} y={33.5} fontSize={8.5} fontFamily={FS} fill={colors.muted}>
            Cliquez sur un équipement ou bloc PID pour le commander
          </text>
        </g>
      </svg>
    </div>
  );
};
