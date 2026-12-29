import {
  CommonSectionState,
  MillPhysicsDerived,
  MillTrainState,
  PlantParams,
  PlantState,
  ScenarioId,
} from './types';

export const DEFAULT_PARAMS: PlantParams = {
  oreBondWi: 11.6,
  feedF80Um: 12000,
  oreDensityTm3: 2.7,
  caco3PurityPct: 92,
  millDiameterM: 2.4,
  millLengthM: 3.6,
  ballSizeM: 0.08,
  cycloneDiameterM: 0.25,
  waterDensityTm3: 1.0,
  ambientTempC: 26,
};

function blankPhysics(): MillPhysicsDerived {
  return {
    criticalSpeedRpm: 27.78,
    actualSpeedRpm: 0,
    fractionCriticalPct: 0,
    chargeRegime: 'Arrêt',
    specificEnergyKwhT: 0,
    bondTargetEnergyKwhT: 0,
    feedSolidsPct: 0,
    hopperSolidsPct: 0,
    slurryDensityTm3: 1.0,
    totalSlurryFlowM3h: 0,
    circulatingLoadPct: 0,
    underflowSolidsTh: 0,
    underflowWaterM3h: 0,
    overflowSolidsTh: 0,
    overflowWaterM3h: 0,
    overflowDensityTm3: 1.0,
    cutSizeD50Um: 0,
    waterBypassRf: 0.18,
    productP80Um: 0,
    millFillingPct: 33,
    motorImbalancePct: 0,
    pumpHeadM: 0,
    pumpPowerKw: 0,
    pumpNpshMarginM: 5,
  };
}

export function formatClock(date = new Date()): string {
  return date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function makePhotoMill1(): MillTrainState {
  return {
    id: 1,
    name: 'Broyeur Calcaire 1',
    millTag: '22-ML-101',
    hopperFeedTag: '22-HP-101',
    feederTag: '22FE101',
    weigherTag: 'WI22011',
    totalizerTag: 'WQI22011',
    pwValveTag: 'FV22050',
    pwFlowTag: 'FI22050',
    lahTag: 'LAH22031',
    pslTag: 'PSL22041',
    sfcTag: 'GrindingSFC1',
    dilValveTag: 'FV22030',
    dilFlowTag: 'FI22030',
    hopperDischTag: '22-HP-103',
    levelTag: 'LI22050',
    pumpTag: '22PP101',
    pitTag: 'PIT22101',
    fslTag: 'FSL22061',
    cycloneTag: '22-CS-101',

    opMode: 'Maintenance',
    seqState: 'Shutdown',
    seqTimer: 0,
    targetRunning: true,

    feederRunning: true,
    feederMode: 'MAN',
    feederSpeedPct: 68,
    feederVfdPct: 46.0,
    wic: {
      tag: 'WIC22011',
      label: 'Débit calcaire 22-ML-101',
      unit: 't/h',
      mode: 'MAN',
      pv: 9.41,
      sp: 0.0,
      op: 0.0,
      kp: 2.2,
      ki: 0.12,
      kd: 0.15,
      ti: 18,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 0,
      maxSp: 18,
      minOp: 0,
      maxOp: 100,
      alarm: 'ALERTE',
    },
    todayTotalT: 56.8,
    yesterdayTotalT: 146.4,
    energyTotalKwh: 887.4,
    pumpEnergyTotalKwh: 24.8,
    runHoursToday: 6.04,
    downtimeHoursToday: 0.36,
    rawWaterPwTotalM3: 18.1,
    rawWaterDilTotalM3: 76.7,
    millBallsChargePct: 33,

    pwValvePct: 26.8,
    ficPw: {
      tag: 'FIC22050',
      label: 'Raw Water pré-mouilleur 22-ML-101',
      unit: 'm³/h',
      mode: 'MAN',
      pv: 3.0,
      sp: 3.0,
      op: 99.97,
      kp: 6.5,
      ki: 0.54,
      kd: 0.25,
      ti: 12,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 0,
      maxSp: 12,
      minOp: 0,
      maxOp: 100,
    },

    motorA: {
      tag: '22-ML101A-N',
      running: true,
      mode: 'MAN',
      speedPct: 90,
      torquePct: 90.0,
      powerKw: 130.3,
      currentA: 150.9,
      tempC: 68.4,
      vibrationMmS: 2.1,
    },
    motorB: {
      tag: '22-ML101B-N',
      running: true,
      mode: 'MAN',
      speedPct: 35,
      torquePct: 90.01,
      powerKw: 16.9,
      currentA: 19.6,
      tempC: 41.2,
      vibrationMmS: 1.4,
    },
    totalPowerKw: 147.2,

    dilValvePct: 37.9,
    ficDil: {
      tag: 'FIC22030',
      label: 'Raw Water hopper 22-HP-103',
      unit: 'm³/h',
      mode: 'MAN',
      pv: 12.7,
      sp: 12.7,
      op: 37.9,
      kp: 3.8,
      ki: 0.38,
      kd: 0.18,
      ti: 10,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 0,
      maxSp: 30,
      minOp: 0,
      maxOp: 100,
    },

    licHopper: {
      tag: 'LIC22050',
      label: 'Niveau bâche 22-HP-103',
      unit: '%',
      mode: 'MAN',
      pv: 34.5,
      sp: 34.5,
      op: 100.0,
      kp: 1.8,
      ki: 0.08,
      kd: 0.2,
      ti: 22,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 15,
      maxSp: 85,
      minOp: 0,
      maxOp: 100,
    },
    picCyclone: {
      tag: 'PIC22101',
      label: 'Pression cyclone 22-CS-101',
      unit: 'kPa',
      mode: 'MAN',
      pv: 80.4,
      sp: 95.0,
      op: 74.0,
      kp: 0.65,
      ki: 0.09,
      kd: 0.12,
      ti: 7.2,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 40,
      maxSp: 180,
      minOp: 20,
      maxOp: 100,
    },
    pumpRunning: true,
    pumpMode: 'MAN',
    pumpSpeedPct: 74,
    pumpVfdPct: 100.0,
    pitKpa: 80.4,

    pslOk: true,
    lahActive: false,
    fslOk: true,

    faults: {
      lowLubePressure: false,
      cyclonePlugged: false,
      preWetterHighLevel: false,
      pumpSealLoss: false,
      motorBTrip: false,
    },
    wear: {
      ballWearRateGt: 365,
      ballsConsumedKg: 215,
      linerWearPct: 18.4,
      targetRechargeKg: 350,
    },
    physics: blankPhysics(),
  };
}

function makePhotoMill2(): MillTrainState {
  return {
    id: 2,
    name: 'Broyeur Calcaire 2',
    millTag: '22-ML-102',
    hopperFeedTag: '22-HP-102',
    feederTag: '22FE102',
    weigherTag: 'WI22111',
    totalizerTag: 'WQI22111',
    pwValveTag: 'FV22150',
    pwFlowTag: 'FI22150',
    lahTag: 'LAH22131',
    pslTag: 'PSL22141',
    sfcTag: 'GrindingSFC2',
    dilValveTag: 'FV22130',
    dilFlowTag: 'FI22130',
    hopperDischTag: '22-HP-104',
    levelTag: 'LI22150',
    pumpTag: '22PP104',
    pitTag: 'PIT22104',
    fslTag: 'FSL22062',
    cycloneTag: '22-CS-102',

    opMode: 'Maintenance',
    seqState: 'Shutdown',
    seqTimer: 0,
    targetRunning: true,

    feederRunning: true,
    feederMode: 'MAN',
    feederSpeedPct: 83,
    feederVfdPct: 58.0,
    wic: {
      tag: 'WIC22111',
      label: 'Débit calcaire 22-ML-102',
      unit: 't/h',
      mode: 'MAN',
      pv: 9.85,
      sp: 9.85,
      op: 2.76,
      kp: 2.2,
      ki: 0.12,
      kd: 0.15,
      ti: 18,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 0,
      maxSp: 18,
      minOp: 0,
      maxOp: 100,
    },
    todayTotalT: 59.2,
    yesterdayTotalT: 168.9,
    energyTotalKwh: 996.2,
    pumpEnergyTotalKwh: 34.2,
    runHoursToday: 6.01,
    downtimeHoursToday: 0.39,
    rawWaterPwTotalM3: 10.9,
    rawWaterDilTotalM3: 71.2,
    millBallsChargePct: 35,

    pwValvePct: 100.0,
    ficPw: {
      tag: 'FIC22150',
      label: 'Raw Water pré-mouilleur 22-ML-102',
      unit: 'm³/h',
      mode: 'MAN',
      pv: 1.81,
      sp: 1.81,
      op: 0.0,
      kp: 6.5,
      ki: 0.54,
      kd: 0.25,
      ti: 12,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 0,
      maxSp: 12,
      minOp: 0,
      maxOp: 100,
    },

    motorA: {
      tag: '22-ML102A-N',
      running: true,
      mode: 'MAN',
      speedPct: 92,
      torquePct: 90.0,
      powerKw: 140.0,
      currentA: 162.0,
      tempC: 71.1,
      vibrationMmS: 2.3,
    },
    motorB: {
      tag: '22-ML102B-N',
      running: true,
      mode: 'MAN',
      speedPct: 50,
      torquePct: 90.01,
      powerKw: 25.8,
      currentA: 29.9,
      tempC: 46.8,
      vibrationMmS: 1.6,
    },
    totalPowerKw: 165.8,

    dilValvePct: 0.0,
    ficDil: {
      tag: 'FIC22130',
      label: 'Raw Water hopper 22-HP-104',
      unit: 'm³/h',
      mode: 'MAN',
      pv: 11.85,
      sp: 11.85,
      op: 0.0,
      kp: 3.8,
      ki: 0.38,
      kd: 0.18,
      ti: 10,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 0,
      maxSp: 30,
      minOp: 0,
      maxOp: 100,
    },

    licHopper: {
      tag: 'LIC22150',
      label: 'Niveau bâche 22-HP-104',
      unit: '%',
      mode: 'MAN',
      pv: 41.62,
      sp: 41.62,
      op: 80.0,
      kp: 1.8,
      ki: 0.08,
      kd: 0.2,
      ti: 22,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 15,
      maxSp: 85,
      minOp: 0,
      maxOp: 100,
    },
    picCyclone: {
      tag: 'PIC22104',
      label: 'Pression cyclone 22-CS-102',
      unit: 'kPa',
      mode: 'MAN',
      pv: 134.1,
      sp: 105.0,
      op: 91.0,
      kp: 0.65,
      ki: 0.09,
      kd: 0.12,
      ti: 7.2,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 40,
      maxSp: 180,
      minOp: 20,
      maxOp: 100,
    },
    pumpRunning: true,
    pumpMode: 'MAN',
    pumpSpeedPct: 91,
    pumpVfdPct: 100.0,
    pitKpa: 134.1,

    pslOk: true,
    lahActive: false,
    fslOk: true,

    faults: {
      lowLubePressure: false,
      cyclonePlugged: false,
      preWetterHighLevel: false,
      pumpSealLoss: false,
      motorBTrip: false,
    },
    wear: {
      ballWearRateGt: 390,
      ballsConsumedKg: 292,
      linerWearPct: 24.1,
      targetRechargeKg: 350,
    },
    physics: blankPhysics(),
  };
}

function makeCommon(): CommonSectionState {
  return {
    dvTag: 'DV22170',
    dvPositionPct: -0.5,
    dvMode: 'MAN',

    tankTag: '22-TK-101',
    tankLevelPct: 66.1,
    tankCapacityM3: 120,

    agitatorTag: '22-AG-101',
    agitatorRunning: true,
    agitatorMode: 'MAN',
    agitatorSpeedPct: 61,

    sumpPumpTag: '22-PP-103',
    sumpPumpRunning: false,
    sumpPumpMode: 'L',
    sumpPumpSpeedPct: 0,
    sumpLevelPct: 24,
    lsh22901: false,
    lsl22901: false,

    transferPumpTag: '22PP102',
    transferPumpRunning: false,
    transferPumpMode: 'MAN',
    transferPumpSpeedPct: 0,
    transferPumpVfdPct: 0.0,
    pit22175Kpa: 0.0,
    dit22175Tm3: 1.21,
    dic22175: {
      tag: 'DIC22175',
      label: 'Densité pulpe calcaire 22-TK-101',
      unit: 't/m³',
      mode: 'MAN',
      pv: 1.21,
      sp: 1.21,
      op: 100.0,
      kp: 40,
      ki: 1.33,
      kd: 2.0,
      ti: 30,
      integral: 0,
      prevError: 0,
      derivative: 0,
      minSp: 1.05,
      maxSp: 1.55,
      minOp: 0,
      maxOp: 100,
      alarm: 'CRITIQUE',
    },
    fsl22071Ok: true,
    lic20420DemandM3h: 0,

    settlementFactor: 0.02,
    outflowDensityTm3: 1.21,
    outflowSolidsPct: 27.6,
    totalOverflowInM3h: 32.0,
    totalOverflowSolidsTh: 19.26,
    faultSealLoss22PP102: false,
    downstream: {
      neutralisationM3h: 18,
      neutralisationOn: true,
      preLeachM3h: 10,
      preLeachOn: true,
      ironRemovalM3h: 6,
      ironRemovalOn: true,
      autoDemandLink: false,
    },
  };
}

export function createScenarioState(scenario: ScenarioId): PlantState {
  const m1 = makePhotoMill1();
  const m2 = makePhotoMill2();
  const common = makeCommon();
  const params: PlantParams = { ...DEFAULT_PARAMS };
  const now = formatClock();

  if (scenario === 'nominal') {
    for (const m of [m1, m2]) {
      m.opMode = 'Auto';
      m.seqState = 'En Marche';
      m.feederMode = 'AUTO';
      m.feederSpeedPct = 70;
      m.feederVfdPct = 52;
      m.wic.mode = 'AUTO';
      m.wic.sp = 9.5;
      m.wic.pv = 9.5;
      m.wic.op = 52;
      m.wic.alarm = null;
      m.ficPw.mode = 'AUTO';
      m.ficPw.sp = 3.8;
      m.ficPw.pv = 3.8;
      m.ficPw.op = 45;
      m.pwValvePct = 45;
      m.motorA.mode = 'AUTO';
      m.motorA.speedPct = 75;
      m.motorA.torquePct = 78;
      m.motorB.mode = 'AUTO';
      m.motorB.speedPct = 75;
      m.motorB.torquePct = 78;
      m.ficDil.mode = 'AUTO';
      m.ficDil.sp = 13.5;
      m.ficDil.pv = 13.5;
      m.ficDil.op = 54;
      m.dilValvePct = 54;
      m.licHopper.mode = 'AUTO';
      m.licHopper.sp = 45;
      m.licHopper.pv = 45;
      m.licHopper.op = 76;
      m.pumpMode = 'AUTO';
      m.pumpSpeedPct = 76;
      m.pumpVfdPct = 76;
    }
    common.dvPositionPct = 0;
    common.dvMode = 'AUTO';
    common.agitatorSpeedPct = 78;
    common.transferPumpRunning = true;
    common.transferPumpMode = 'AUTO';
    common.transferPumpSpeedPct = 64;
    common.transferPumpVfdPct = 64;
    common.lic20420DemandM3h = 34;
    common.downstream.autoDemandLink = true;
    common.dic22175.mode = 'AUTO';
    common.dic22175.sp = 1.24;
    common.dic22175.alarm = null;
    common.tankLevelPct = 62.0;
  } else if (scenario === 'hard_ore') {
    const base = createScenarioState('nominal');
    base.scenario = 'hard_ore';
    base.params.oreBondWi = 15.8;
    base.params.feedF80Um = 18500;
    base.mills[0].wic.sp = 12.2;
    base.mills[1].wic.sp = 11.8;
    base.events = [
      { id: 'ev-init', timestamp: now, area: 'Système', tag: 'MINERAI', action: 'Scénario minerai calcaire dur chargé (Wi = 15.8 kWh/t, F80 = 18.5 mm)' },
    ];
    return base;
  } else if (scenario === 'cyclone_plug') {
    const base = createScenarioState('nominal');
    base.scenario = 'cyclone_plug';
    base.mills[0].faults.cyclonePlugged = true;
    base.events = [
      { id: 'ev-init', timestamp: now, area: '22-ML-101', tag: '22-CS-101', action: 'Simulation colmatage / cordage hydrocyclone 22-CS-101 activée' },
    ];
    return base;
  } else if (scenario === 'ml102_maint') {
    const base = createScenarioState('nominal');
    base.scenario = 'ml102_maint';
    const mm = base.mills[1];
    mm.opMode = 'Maintenance';
    mm.seqState = 'Shutdown';
    mm.targetRunning = false;
    mm.feederRunning = false;
    mm.feederSpeedPct = 0;
    mm.feederVfdPct = 0;
    mm.wic.pv = 0;
    mm.wic.sp = 0;
    mm.wic.op = 0;
    mm.ficPw.sp = 0;
    mm.ficPw.pv = 0;
    mm.pwValvePct = 0;
    mm.ficDil.sp = 0;
    mm.ficDil.pv = 0;
    mm.dilValvePct = 0;
    mm.motorA.running = false;
    mm.motorA.speedPct = 0;
    mm.motorA.powerKw = 0;
    mm.motorA.currentA = 0;
    mm.motorB.running = false;
    mm.motorB.speedPct = 0;
    mm.motorB.powerKw = 0;
    mm.motorB.currentA = 0;
    mm.totalPowerKw = 0;
    mm.pumpRunning = false;
    mm.pumpSpeedPct = 0;
    mm.pumpVfdPct = 0;
    mm.pitKpa = 0;
    base.mills[0].wic.sp = 13.0;
    base.common.lic20420DemandM3h = 20;
    base.events = [
      { id: 'ev-init', timestamp: now, area: '22-ML-102', tag: '22-ML-102', action: 'Broyeur 22-ML-102 consigné en maintenance — marche simple ligne 22-ML-101' },
    ];
    return base;
  }

  return {
    simTimeSec: 0,
    scenario,
    mills: [m1, m2],
    common,
    params,
    alarms: [],
    events: [
      {
        id: 'ev-boot',
        timestamp: now,
        area: 'Lime Plant',
        tag: 'SYSTEM',
        action:
          scenario === 'photo'
            ? 'État initial calibré sur le relevé DCS NERIN (22-ML-101: 147.2 kW · 22-ML-102: 165.8 kW · DIT22175: 1.21 t/m³)'
            : 'Scénario marche nominale équilibrée chargé',
      },
    ],
    trends: [],
  };
}
