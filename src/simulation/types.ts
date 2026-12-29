export type ControlMode = 'AUTO' | 'MAN';
export type OpMode = 'Auto' | 'Manuel' | 'Maintenance';
export type SeqState = 'Shutdown' | 'Lubrification' | 'Pompe & Eau' | 'Démarrage' | 'En Marche' | 'Arrêt';
export type AlarmSeverity = 'CRITIQUE' | 'ALERTE' | 'INFO';
export type ScenarioId = 'photo' | 'nominal' | 'hard_ore' | 'cyclone_plug' | 'ml102_maint';

export interface PIDController {
  tag: string;
  label: string;
  unit: string;
  mode: ControlMode;
  pv: number;
  sp: number;
  op: number;
  kp: number;
  ki: number;        // integral gain (1/s)
  kd: number;        // derivative gain (s)
  ti: number;        // integral time equivalent Kp / Ki (s)
  integral: number;
  prevError: number;
  derivative: number;
  minSp: number;
  maxSp: number;
  minOp: number;
  maxOp: number;
  alarm?: AlarmSeverity | null;
}

export interface MotorDriveState {
  tag: string;
  running: boolean;
  mode: ControlMode;
  speedPct: number;
  torquePct: number;
  powerKw: number;
  currentA: number;
  tempC: number;
  vibrationMmS: number;
}

export interface MillFaults {
  lowLubePressure: boolean;   // PSL22041 / PSL22141
  cyclonePlugged: boolean;    // 22-CS-101 / 22-CS-102 roping
  preWetterHighLevel: boolean;// LAH22031 / LAH22131
  pumpSealLoss: boolean;      // FSL22061 / FSL22062
  motorBTrip: boolean;        // 22-ML10xB-N trip
}

export interface MillPhysicsDerived {
  criticalSpeedRpm: number;     // Nc = 42.3 / sqrt(D - d)
  actualSpeedRpm: number;       // N
  fractionCriticalPct: number;  // phi_c (%)
  chargeRegime: 'Arrêt' | 'Glissement' | 'Cascade' | 'Cataracte' | 'Centrifugation';
  specificEnergyKwhT: number;   // E_sp (kWh/t fresh feed)
  bondTargetEnergyKwhT: number; // W_bond
  feedSolidsPct: number;        // % solids inside mill (pre-wetter + underflow)
  hopperSolidsPct: number;      // % solids in discharge hopper / cyclone feed
  slurryDensityTm3: number;     // rho_sl (t/m3)
  totalSlurryFlowM3h: number;   // Q_total to cyclone
  circulatingLoadPct: number;   // C (%) = underflow / fresh feed * 100
  underflowSolidsTh: number;    // m_uf (t/h)
  underflowWaterM3h: number;    // Q_uf_w (m3/h)
  overflowSolidsTh: number;     // m_of (t/h)
  overflowWaterM3h: number;     // Q_of_w (m3/h)
  overflowDensityTm3: number;   // rho_of (t/m3)
  cutSizeD50Um: number;         // Plitt d50c (um)
  waterBypassRf: number;        // Rf fraction
  productP80Um: number;         // P80 (um)
  millFillingPct: number;       // Jb + slurry
  motorImbalancePct: number;    // |IA - IB| / max(IA, IB)
  pumpHeadM: number;            // H (m slurry)
  pumpPowerKw: number;          // hydraulic shaft kW
  pumpNpshMarginM: number;      // NPSHa - NPSHr
}

export interface MillWearState {
  ballWearRateGt: number;       // g steel / t ore ground
  ballsConsumedKg: number;      // cumulative kg consumed this cycle
  linerWearPct: number;         // % wear of mill shell liners
  targetRechargeKg: number;     // kg threshold to alert recharge
}

export interface MillTrainState {
  id: 1 | 2;
  name: string;
  millTag: string;           // 22-ML-101 / 22-ML-102
  hopperFeedTag: string;     // 22-HP-101 / 22-HP-102
  feederTag: string;         // 22FE101 / 22FE102
  weigherTag: string;        // WI22011 / WI22111
  totalizerTag: string;      // WQI22011 / WQI22111
  pwValveTag: string;        // FV22050 / FV22150
  pwFlowTag: string;         // FI22050 / FI22150
  lahTag: string;            // LAH22031 / LAH22131
  pslTag: string;            // PSL22041 / PSL22141
  sfcTag: string;            // GrindingSFC1 / GrindingSFC2
  dilValveTag: string;       // FV22030 / FV22130
  dilFlowTag: string;        // FI22030 / FI22130
  hopperDischTag: string;    // 22-HP-103 / 22-HP-104
  levelTag: string;          // LI22050 / LI22150
  pumpTag: string;           // 22PP101 / 22PP104
  pitTag: string;            // PIT22101 / PIT22104
  fslTag: string;            // FSL22061 / FSL22062
  cycloneTag: string;        // 22-CS-101 / 22-CS-102

  opMode: OpMode;
  seqState: SeqState;
  seqTimer: number;
  targetRunning: boolean;

  // Belt feeder & ore feed
  feederRunning: boolean;
  feederMode: ControlMode;
  feederSpeedPct: number;
  feederVfdPct: number;
  wic: PIDController;
  todayTotalT: number;
  yesterdayTotalT: number;
  energyTotalKwh: number;
  pumpEnergyTotalKwh: number;
  runHoursToday: number;       // operating hours accumulated this shift
  downtimeHoursToday: number;  // stopped hours accumulated this shift
  rawWaterPwTotalM3: number;   // cumulative Raw Water to Pre-Wetter
  rawWaterDilTotalM3: number;  // cumulative Raw Water to discharge Hopper
  millBallsChargePct: number; // Jb (%)

  // Pre-wetter
  pwValvePct: number;
  ficPw: PIDController;

  // Dual motors
  motorA: MotorDriveState;
  motorB: MotorDriveState;
  totalPowerKw: number;

  // Dilution water to discharge hopper
  dilValvePct: number;
  ficDil: PIDController;

  // Discharge hopper & cyclone feed pump
  licHopper: PIDController;
  picCyclone: PIDController; // PIC22101 / PIC22104 regulating cyclone inlet pressure via pump VFD
  pumpRunning: boolean;
  pumpMode: ControlMode;
  pumpSpeedPct: number;
  pumpVfdPct: number;
  pitKpa: number;

  // Interlocks & discrete sensors
  pslOk: boolean;
  lahActive: boolean;
  fslOk: boolean;

  // Active simulated faults
  faults: MillFaults;

  // Steel balls & liner wear tracking
  wear: MillWearState;

  // Physics-derived real-time outputs
  physics: MillPhysicsDerived;
}

export interface DownstreamConsumers {
  neutralisationM3h: number;
  neutralisationOn: boolean;
  preLeachM3h: number;
  preLeachOn: boolean;
  ironRemovalM3h: number;
  ironRemovalOn: boolean;
  autoDemandLink: boolean;
}

export interface CommonSectionState {
  dvTag: string;          // DV22170
  dvPositionPct: number;  // -0.5% to 100% (0 = full to 22-TK-101, 100 = bypass/recirc)
  dvMode: ControlMode;

  tankTag: string;        // 22-TK-101
  tankLevelPct: number;   // LI22170
  tankCapacityM3: number; // e.g. 120 m3

  agitatorTag: string;    // 22-AG-101
  agitatorRunning: boolean;
  agitatorMode: ControlMode;
  agitatorSpeedPct: number;

  sumpPumpTag: string;    // 22-PP-103
  sumpPumpRunning: boolean;
  sumpPumpMode: 'L' | 'R';
  sumpPumpSpeedPct: number;
  sumpLevelPct: number;
  lsh22901: boolean;      // High switch
  lsl22901: boolean;      // Low switch

  transferPumpTag: string; // 22PP102
  transferPumpRunning: boolean;
  transferPumpMode: ControlMode;
  transferPumpSpeedPct: number;
  transferPumpVfdPct: number;
  pit22175Kpa: number;
  dit22175Tm3: number;
  dic22175: PIDController;
  fsl22071Ok: boolean;
  lic20420DemandM3h: number; // downstream lime slurry demand

  settlementFactor: number; // 0 = perfectly suspended, 1 = settled solids
  outflowDensityTm3: number;
  outflowSolidsPct: number;
  totalOverflowInM3h: number;
  totalOverflowSolidsTh: number;
  faultSealLoss22PP102: boolean;
  downstream: DownstreamConsumers;
}

export interface PlantParams {
  oreBondWi: number;       // kWh/t (CaCO3 typical 10-13)
  feedF80Um: number;       // um (crushed limestone 8000-18000)
  oreDensityTm3: number;   // t/m3 (CaCO3 = 2.70)
  caco3PurityPct: number;  // % CaCO3 purity of limestone (e.g. 92%)
  millDiameterM: number;   // m (internal diameter, ~2.4 m)
  millLengthM: number;     // m (~3.6 m)
  ballSizeM: number;       // m (top ball size ~0.08 m)
  cycloneDiameterM: number;// m (~0.25 m)
  waterDensityTm3: number; // t/m3 (1.00)
  ambientTempC: number;
}

export interface AlarmItem {
  id: string;
  tag: string;
  area: '22-ML-101' | '22-ML-102' | '22-TK-101';
  severity: AlarmSeverity;
  message: string;
  valueText: string;
  active: boolean;
  acked: boolean;
  timestamp: string;
}

export interface EventLogEntry {
  id: string;
  timestamp: string;
  area: string;
  tag: string;
  action: string;
}

export interface TrendPoint {
  t: number;        // elapsed sim seconds
  label: string;    // HH:MM:SS
  p1Kw: number;
  p2Kw: number;
  wi1Th: number;
  wi2Th: number;
  li1Pct: number;
  li2Pct: number;
  liTankPct: number;
  pit1Kpa: number;
  pit2Kpa: number;
  ditTm3: number;
  p80_1Um: number;
  p80_2Um: number;
  solids1Pct: number;
  solids2Pct: number;
}

export type SelectedTagId =
  | 'ML101' | 'ML101A' | 'ML101B' | 'FE101' | 'WIC22011' | 'FIC22050' | 'FIC22030' | 'LIC22050' | 'PIC22101' | 'PP101' | 'CS101' | 'SFC1'
  | 'ML102' | 'ML102A' | 'ML102B' | 'FE102' | 'WIC22111' | 'FIC22150' | 'FIC22130' | 'LIC22150' | 'PIC22104' | 'PP104' | 'CS102' | 'SFC2'
  | 'DV22170' | 'TK101' | 'AG101' | 'PP103' | 'PP102' | 'DIC22175'
  | null;

export interface PlantState {
  simTimeSec: number;
  scenario: ScenarioId;
  mills: [MillTrainState, MillTrainState];
  common: CommonSectionState;
  params: PlantParams;
  alarms: AlarmItem[];
  events: EventLogEntry[];
  trends: TrendPoint[];
}
