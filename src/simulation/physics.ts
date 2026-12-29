import { formatClock } from './initialState';
import {
  AlarmItem,
  AlarmSeverity,
  MillTrainState,
  PIDController,
  PlantParams,
  PlantState,
  TrendPoint,
} from './types';

// Electrical motor constant calibrated directly to the NERIN DCS photo:
// 130.3 kW @ 150.9 A => 0.8635 kW/A  (600 V 3-phase, cos(phi)=0.90, eta=0.923)
export const KW_PER_AMP = 0.8635;
const G = 9.81;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function approach(current: number, target: number, rate: number): number {
  return current + (target - current) * clamp(rate, 0, 1);
}

/**
 * Full parallel PID controller update (Kp, Ki, Kd) with anti-windup and
 * low-pass filtered derivative. Tracks output cleanly in MAN for bumpless transfer.
 */
function updatePid(pid: PIDController, dt: number, errorOverride?: number): number {
  const error = errorOverride ?? pid.sp - pid.pv;
  if (pid.mode !== 'AUTO') {
    pid.integral = 0;
    pid.derivative = 0;
    pid.prevError = error;
    return pid.op;
  }
  const pTerm = pid.kp * error;
  const nextIntegral = pid.integral + pid.ki * error * dt;
  const rawDeriv = dt > 0.001 ? (error - pid.prevError) / dt : 0;
  // First-order derivative filter (alpha=0.35) to reject measurement spikes
  pid.derivative = pid.derivative * 0.65 + rawDeriv * 0.35;
  const dTerm = pid.kd * pid.derivative;

  const rawOp = pTerm + nextIntegral + dTerm;
  const clamped = clamp(rawOp, pid.minOp, pid.maxOp);
  // Anti-windup
  if (clamped === rawOp || Math.sign(error) !== Math.sign(rawOp - clamped)) {
    pid.integral = clamp(nextIntegral, pid.minOp - 50, pid.maxOp + 50);
  }
  pid.prevError = error;
  pid.ti = pid.ki > 0.001 ? pid.kp / pid.ki : 999;
  pid.op = clamped;
  return pid.op;
}

export interface PidStepPoint {
  t: number;
  pvPct: number; // normalized 0..150% of unit step
  opPct: number;
}

/**
 * Simulates a unit-step closed-loop response for a first-order-plus-lag process
 * using the live Kp, Ki, Kd gains — ideal for real-time tuning preview.
 */
export function simulatePidStepResponse(
  kp: number,
  ki: number,
  kd: number,
  processGain: number,
  tauSec: number,
  totalSec = 30
): { points: PidStepPoint[]; overshootPct: number; settlingSec: number } {
  const dt = 0.25;
  let pv = 0;
  let integral = 0;
  let prevErr = 1;
  let deriv = 0;
  const points: PidStepPoint[] = [];
  let maxPv = 0;
  let lastOutside = 0;
  for (let t = 0; t <= totalSec; t += dt) {
    const err = 1 - pv;
    integral = clamp(integral + ki * err * dt, -20, 20);
    const rawD = (err - prevErr) / dt;
    deriv = deriv * 0.65 + rawD * 0.35;
    prevErr = err;
    const op = clamp(kp * err + integral + kd * deriv, 0, 12);
    // First-order process dynamics
    const dPv = ((processGain * op - pv) / Math.max(0.6, tauSec)) * dt;
    pv = clamp(pv + dPv, 0, 1.8);
    if (pv > maxPv) maxPv = pv;
    if (Math.abs(pv - 1) > 0.05) lastOutside = t;
    if (Math.round(t * 4) % 2 === 0) {
      points.push({ t, pvPct: pv * 100, opPct: (op / 12) * 100 });
    }
  }
  return {
    points,
    overshootPct: Math.max(0, (maxPv - 1) * 100),
    settlingSec: lastOutside,
  };
}

/**
 * Bond's Third Theory: compute product P80 (µm) given specific energy (kWh/t),
 * Bond Work Index Wi (kWh/t), and feed size F80 (µm).
 */
export function computeBondP80(energyKwhT: number, wi: number, f80Um: number): number {
  if (energyKwhT <= 0.1) return f80Um;
  const invSqrtF = 1 / Math.sqrt(Math.max(100, f80Um));
  const invSqrtP = invSqrtF + energyKwhT / (10 * Math.max(4, wi));
  const p80 = 1 / (invSqrtP * invSqrtP);
  return clamp(p80, 18, f80Um);
}

export function computeBondTargetEnergy(wi: number, f80Um: number, targetP80Um: number): number {
  return 10 * wi * (1 / Math.sqrt(targetP80Um) - 1 / Math.sqrt(f80Um));
}

/**
 * Critical speed Nc (rpm) = 42.3 / sqrt(D - d)
 */
export function computeCriticalSpeedRpm(millDiameterM: number, ballSizeM: number): number {
  return 42.3 / Math.sqrt(Math.max(0.5, millDiameterM - ballSizeM));
}

/**
 * Slurry density from solids mass fraction (Cw in 0..1)
 */
export function slurryDensityFromCw(cw: number, rhoS: number, rhoW: number): number {
  const c = clamp(cw, 0, 0.85);
  return 1 / (c / rhoS + (1 - c) / rhoW);
}

/**
 * Solids mass fraction from slurry density
 */
export function cwFromSlurryDensity(rhoSl: number, rhoS: number, rhoW: number): number {
  if (rhoSl <= rhoW) return 0;
  return clamp((rhoS * (rhoSl - rhoW)) / (rhoSl * (rhoS - rhoW)), 0, 0.85);
}

/**
 * Simplified Plitt Tromp partition curve: probability of a particle of size d (µm)
 * reporting to the hydrocyclone underflow.
 */
export function trompPartition(dUm: number, d50cUm: number, sharpnessM: number, rf: number): number {
  if (d50cUm <= 0) return 1;
  const corrected = 1 - Math.exp(-0.693 * Math.pow(Math.max(0, dUm) / d50cUm, sharpnessM));
  return clamp(rf + (1 - rf) * corrected, 0, 1);
}

/**
 * Compute Tromp curve points for charts.
 */
export function computeTrompCurve(d50cUm: number, rf: number, sharpnessM = 2.4) {
  const sizes = [5, 10, 20, 30, 45, 60, 75, 90, 106, 125, 150, 200, 250, 300, 400, 500];
  return sizes.map((d) => ({
    dUm: d,
    euPct: trompPartition(d, d50cUm, sharpnessM, rf) * 100,
    correctedPct: (1 - Math.exp(-0.693 * Math.pow(d / Math.max(1, d50cUm), sharpnessM))) * 100,
  }));
}

/**
 * Pump H-Q curve and system resistance curve (affinity laws scaled by speedPct).
 */
export function computePumpCurves(speedPct: number, slurryDensityTm3: number, staticHeadM = 7.5, kSys = 0.0042) {
  const s = clamp(speedPct, 0, 110) / 100;
  const hShutoff = 22.0 * s * s; // m of slurry at Q=0
  const maxQ = 80;
  const points = [];
  for (let q = 0; q <= maxQ; q += 4) {
    const qRatio = s > 0.02 ? q / (72 * s) : 10;
    const hPump = s > 0.02 ? Math.max(0, hShutoff * (1 - 0.58 * qRatio * qRatio)) : 0;
    const hSys = staticHeadM + kSys * q * q;
    const kpaPump = (hPump * slurryDensityTm3 * G);
    const kpaSys = (hSys * slurryDensityTm3 * G);
    points.push({ q, hPump, hSys, kpaPump, kpaSys });
  }
  return points;
}

/**
 * Rosin-Rammler cumulative % passing curve for feed (F80), mill discharge,
 * and cyclone overflow (P80).
 */
export function rosinRammlerPassing(dUm: number, d80Um: number, spreadN: number): number {
  if (d80Um <= 1) return 100;
  const x632 = d80Um / Math.pow(Math.log(5), 1 / spreadN);
  return clamp((1 - Math.exp(-Math.pow(Math.max(0.01, dUm) / Math.max(0.5, x632), spreadN))) * 100, 0, 100);
}

/**
 * Inverse Rosin-Rammler: returns particle diameter (µm) at cumulative passing fraction pct (0..99.9).
 */
export function rosinRammlerDx(pct: number, d80Um: number, spreadN: number): number {
  const f = clamp(pct / 100, 0.001, 0.999);
  const x632 = d80Um / Math.pow(Math.log(5), 1 / spreadN);
  return x632 * Math.pow(-Math.log(1 - f), 1 / spreadN);
}

export interface PsdProfilePoint {
  dUm: number;
  feedPct: number;
  disch1Pct: number;
  ov1Pct: number;
  disch2Pct: number;
  ov2Pct: number;
}

export function computePsdProfile(
  f80Um: number,
  disch1P80: number,
  ov1P80: number,
  disch2P80: number,
  ov2P80: number,
  minUm: number,
  maxUm: number,
  steps = 80
): PsdProfilePoint[] {
  const logMin = Math.log10(minUm);
  const logMax = Math.log10(maxUm);
  const pts: PsdProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const d = Math.pow(10, logMin + (i / steps) * (logMax - logMin));
    pts.push({
      dUm: d,
      feedPct: rosinRammlerPassing(d, Math.max(200, f80Um), 0.95),
      disch1Pct: rosinRammlerPassing(d, Math.max(30, disch1P80), 1.05),
      ov1Pct: rosinRammlerPassing(d, Math.max(20, ov1P80), 1.38),
      disch2Pct: rosinRammlerPassing(d, Math.max(30, disch2P80), 1.05),
      ov2Pct: rosinRammlerPassing(d, Math.max(20, ov2P80), 1.38),
    });
  }
  return pts;
}

export function computePsdCurve(f80Um: number, millDischargeP80Um: number, overflowP80Um: number) {
  const sizes = [10, 20, 38, 53, 75, 106, 150, 212, 300, 500, 1000, 2000, 4000, 8000, 12000, 18000, 25000];
  return sizes.map((d) => ({
    dUm: d,
    feedPct: rosinRammlerPassing(d, Math.max(200, f80Um), 0.95),
    dischargePct: rosinRammlerPassing(d, Math.max(30, millDischargeP80Um), 1.05),
    overflowPct: rosinRammlerPassing(d, Math.max(20, overflowP80Um), 1.38),
  }));
}

function stepMillSfc(mill: MillTrainState, dt: number): void {
  if (mill.opMode === 'Maintenance') return;

  if (mill.targetRunning) {
    if (mill.seqState === 'Shutdown' || mill.seqState === 'Arrêt') {
      mill.seqState = 'Lubrification';
      mill.seqTimer = 0;
    } else if (mill.seqState === 'Lubrification') {
      if (!mill.pslOk) return; // interlock blocks startup
      mill.seqTimer += dt;
      if (mill.seqTimer >= 2.0) {
        mill.seqState = 'Pompe & Eau';
        mill.seqTimer = 0;
        mill.pumpRunning = true;
        mill.ficDil.mode = 'AUTO';
        mill.ficDil.sp = Math.max(mill.ficDil.sp, 11.5);
        mill.licHopper.mode = 'AUTO';
        mill.licHopper.sp = 42;
      }
    } else if (mill.seqState === 'Pompe & Eau') {
      mill.seqTimer += dt;
      if (mill.seqTimer >= 2.0) {
        mill.seqState = 'Démarrage';
        mill.seqTimer = 0;
        mill.motorA.running = true;
        mill.motorB.running = !mill.faults.motorBTrip;
        mill.motorA.mode = 'AUTO';
        mill.motorB.mode = 'AUTO';
      }
    } else if (mill.seqState === 'Démarrage') {
      mill.seqTimer += dt;
      mill.motorA.speedPct = approach(mill.motorA.speedPct, 75, dt * 0.6);
      if (!mill.faults.motorBTrip) {
        mill.motorB.speedPct = approach(mill.motorB.speedPct, 75, dt * 0.6);
      }
      if (mill.seqTimer >= 3.0) {
        mill.seqState = 'En Marche';
        mill.feederRunning = true;
        mill.wic.mode = 'AUTO';
        mill.ficPw.mode = 'AUTO';
        if (mill.wic.sp < 4) mill.wic.sp = 9.5;
        if (mill.ficPw.sp < 1.5) mill.ficPw.sp = 3.5;
      }
    }
  } else {
    if (mill.seqState === 'En Marche' || mill.seqState === 'Démarrage' || mill.seqState === 'Pompe & Eau' || mill.seqState === 'Lubrification') {
      mill.seqState = 'Arrêt';
      mill.seqTimer = 0;
      mill.feederRunning = false;
      mill.wic.sp = 0;
    } else if (mill.seqState === 'Arrêt') {
      mill.seqTimer += dt;
      mill.motorA.speedPct = approach(mill.motorA.speedPct, 0, dt * 0.8);
      mill.motorB.speedPct = approach(mill.motorB.speedPct, 0, dt * 0.8);
      if (mill.seqTimer >= 3.0) {
        mill.motorA.running = false;
        mill.motorB.running = false;
        mill.motorA.speedPct = 0;
        mill.motorB.speedPct = 0;
        mill.pumpRunning = false;
        mill.pumpSpeedPct = 0;
        mill.seqState = 'Shutdown';
      }
    }
  }
}

function stepSingleMill(
  mill: MillTrainState,
  params: PlantParams,
  dt: number,
  isPhotoAnchor: boolean
): void {
  // Interlocks from faults
  mill.pslOk = !mill.faults.lowLubePressure;
  mill.fslOk = !mill.faults.pumpSealLoss;
  mill.lahActive = mill.faults.preWetterHighLevel;

  if (mill.faults.lowLubePressure && mill.opMode !== 'Maintenance') {
    mill.motorA.running = false;
    mill.motorB.running = false;
  }
  if (mill.faults.motorBTrip) {
    mill.motorB.running = false;
    mill.motorB.speedPct = approach(mill.motorB.speedPct, 0, dt * 1.8);
  }

  // Run SFC sequencing
  stepMillSfc(mill, dt);

  // 1) Belt Feeder & Weighbridge (WI22011 / WI22111)
  if (mill.feederRunning) {
    if (mill.wic.mode === 'AUTO') {
      const out = updatePid(mill.wic, dt);
      mill.feederVfdPct = out;
      mill.feederSpeedPct = approach(mill.feederSpeedPct, clamp(out * 1.32, 0, 100), dt * 1.2);
    }
    const maxFeederTh = 18.0; // max belt capacity t/h
    // In photo anchor mode, match exact photo calibration smoothly
    const targetFeedTh = isPhotoAnchor
      ? mill.id === 1
        ? 9.41
        : 9.85
      : maxFeederTh * (mill.feederVfdPct / 100) * (mill.id === 1 ? 1.0 : 0.94);
    mill.wic.pv = approach(mill.wic.pv, clamp(targetFeedTh, 0, 20), dt * 1.6);
  } else {
    mill.feederSpeedPct = approach(mill.feederSpeedPct, 0, dt * 2.0);
    mill.feederVfdPct = approach(mill.feederVfdPct, 0, dt * 2.0);
    mill.wic.pv = approach(mill.wic.pv, 0, dt * 2.0);
  }

  // 2) Pre-Wetter water: FV22050 / FV22150 strictly commanded by FIC22050 / FIC22150
  if (mill.ficPw.mode === 'AUTO') {
    updatePid(mill.ficPw, dt);
  }
  if (!isPhotoAnchor) {
    mill.pwValvePct = approach(mill.pwValvePct, clamp(mill.ficPw.op, 0, 100), dt * 2.4);
  }
  const targetPwFlow = isPhotoAnchor
    ? mill.id === 1
      ? 3.0
      : 1.81
    : 10.5 * Math.pow(clamp(mill.pwValvePct, 0, 100) / 100, 0.85);
  mill.ficPw.pv = approach(mill.ficPw.pv, mill.lahActive ? targetPwFlow * 0.25 : targetPwFlow, dt * 1.8);

  // 3) Dilution water: FV22030 / FV22130 strictly commanded by FIC22030 / FIC22130
  if (mill.ficDil.mode === 'AUTO') {
    updatePid(mill.ficDil, dt);
  }
  mill.dilValvePct = approach(mill.dilValvePct, clamp(mill.ficDil.op, 0, 100), dt * 2.4);
  const targetDilFlow = isPhotoAnchor
    ? mill.id === 1
      ? 12.7
      : 11.85
    : 25.0 * Math.pow(clamp(mill.dilValvePct, 0, 100) / 100, 0.88);
  mill.ficDil.pv = approach(mill.ficDil.pv, targetDilFlow, dt * 1.8);

  // 4) Ball Mill Kinematics & Twin-Drive Electrical Power
  const nc = computeCriticalSpeedRpm(params.millDiameterM, params.ballSizeM);
  const effectiveSpeedPct =
    mill.motorA.running && mill.motorB.running
      ? (mill.motorA.speedPct + mill.motorB.speedPct) / 2
      : mill.motorA.running
        ? mill.motorA.speedPct
        : mill.motorB.running
          ? mill.motorB.speedPct
          : 0;

  // Map 75% VFD -> 73% of Nc (~20.3 rpm), 90% -> 84% of Nc
  const phiC = clamp((effectiveSpeedPct / 100) * 0.96, 0, 1.08);
  const actualRpm = nc * phiC;
  let chargeRegime: MillTrainState['physics']['chargeRegime'] = 'Arrêt';
  if (actualRpm < 1) chargeRegime = 'Arrêt';
  else if (phiC < 0.45) chargeRegime = 'Glissement';
  else if (phiC < 0.68) chargeRegime = 'Cascade';
  else if (phiC < 0.86) chargeRegime = 'Cataracte';
  else chargeRegime = 'Centrifugation';

  // Physical power demand scales with ball charge Jb, ore hardness factor, speed & feed solids
  const jFactor = clamp(mill.millBallsChargePct / 33, 0.4, 1.5);
  const hardnessFactor = clamp(params.oreBondWi / 11.6, 0.7, 1.5);
  const speedPowerFactor = phiC < 0.88 ? Math.pow(phiC / 0.72, 1.18) : 1.25 - (phiC - 0.88) * 1.9;
  const ratedMillKw = 158 * jFactor * Math.max(0, speedPowerFactor) * (0.86 + 0.14 * hardnessFactor);

  if (isPhotoAnchor) {
    // Keep exact twin-drive values matching the user's photo!
    if (mill.id === 1) {
      mill.motorA.powerKw = approach(mill.motorA.powerKw, 130.3, dt * 2);
      mill.motorA.currentA = approach(mill.motorA.currentA, 150.9, dt * 2);
      mill.motorB.powerKw = approach(mill.motorB.powerKw, 16.9, dt * 2);
      mill.motorB.currentA = approach(mill.motorB.currentA, 19.6, dt * 2);
    } else {
      mill.motorA.powerKw = approach(mill.motorA.powerKw, 140.0, dt * 2);
      mill.motorA.currentA = approach(mill.motorA.currentA, 162.0, dt * 2);
      mill.motorB.powerKw = approach(mill.motorB.powerKw, 25.8, dt * 2);
      mill.motorB.currentA = approach(mill.motorB.currentA, 29.9, dt * 2);
    }
  } else {
    // Auto load-sharing between Motor A and Motor B based on their speeds
    const runA = mill.motorA.running && mill.motorA.speedPct > 1;
    const runB = mill.motorB.running && mill.motorB.speedPct > 1;
    if (!runA && !runB) {
      mill.motorA.powerKw = approach(mill.motorA.powerKw, 0, dt * 2);
      mill.motorB.powerKw = approach(mill.motorB.powerKw, 0, dt * 2);
      mill.motorA.currentA = 0;
      mill.motorB.currentA = 0;
    } else if (runA && !runB) {
      const pA = clamp(ratedMillKw, 0, 185);
      mill.motorA.powerKw = approach(mill.motorA.powerKw, pA, dt * 1.4);
      mill.motorB.powerKw = approach(mill.motorB.powerKw, 0, dt * 2.0);
      mill.motorA.currentA = mill.motorA.powerKw / KW_PER_AMP;
      mill.motorB.currentA = 0;
      mill.motorA.torquePct = clamp((mill.motorA.powerKw / 145) * 100, 0, 130);
      mill.motorB.torquePct = 0;
    } else if (!runA && runB) {
      const pB = clamp(ratedMillKw, 0, 185);
      mill.motorA.powerKw = approach(mill.motorA.powerKw, 0, dt * 2.0);
      mill.motorB.powerKw = approach(mill.motorB.powerKw, pB, dt * 1.4);
      mill.motorA.currentA = 0;
      mill.motorB.currentA = mill.motorB.powerKw / KW_PER_AMP;
      mill.motorA.torquePct = 0;
      mill.motorB.torquePct = clamp((mill.motorB.powerKw / 145) * 100, 0, 130);
    } else {
      // Twin drive sharing proportional to speed^2.6 (real slip physics)
      const wA = Math.pow(Math.max(0.05, mill.motorA.speedPct), 2.6);
      const wB = Math.pow(Math.max(0.05, mill.motorB.speedPct), 2.6);
      const shareA = wA / (wA + wB);
      const pA = ratedMillKw * shareA;
      const pB = ratedMillKw * (1 - shareA);
      mill.motorA.powerKw = approach(mill.motorA.powerKw, pA, dt * 1.2);
      mill.motorB.powerKw = approach(mill.motorB.powerKw, pB, dt * 1.2);
      mill.motorA.currentA = mill.motorA.powerKw / KW_PER_AMP;
      mill.motorB.currentA = mill.motorB.powerKw / KW_PER_AMP;
      mill.motorA.torquePct = clamp((pA / 95) * 85, 0, 125);
      mill.motorB.torquePct = clamp((pB / 95) * 85, 0, 125);
    }
  }

  // Motor thermal & vibration dynamics
  const targetTempA = params.ambientTempC + mill.motorA.powerKw * 0.32;
  const targetTempB = params.ambientTempC + mill.motorB.powerKw * 0.32;
  mill.motorA.tempC = approach(mill.motorA.tempC, targetTempA, dt * 0.12);
  mill.motorB.tempC = approach(mill.motorB.tempC, targetTempB, dt * 0.12);
  const vibPenalty = chargeRegime === 'Centrifugation' ? 2.4 : 0;
  mill.motorA.vibrationMmS = approach(
    mill.motorA.vibrationMmS,
    mill.motorA.running ? 1.3 + (mill.motorA.powerKw / 160) * 1.2 + vibPenalty : 0.1,
    dt * 0.6
  );
  mill.motorB.vibrationMmS = approach(
    mill.motorB.vibrationMmS,
    mill.motorB.running ? 1.1 + (mill.motorB.powerKw / 160) * 1.1 + vibPenalty : 0.1,
    dt * 0.6
  );

  mill.totalPowerKw = mill.motorA.powerKw + mill.motorB.powerKw;
  const maxI = Math.max(mill.motorA.currentA, mill.motorB.currentA);
  const motorImbalancePct =
    maxI > 5 ? (Math.abs(mill.motorA.currentA - mill.motorB.currentA) / maxI) * 100 : 0;

  // 5) Closed-circuit Mass Balance, Cyclone Plitt Cut Size, and Bond Comminution
  const freshSolidsTh = mill.wic.pv;
  const pwWaterM3h = mill.ficPw.pv;
  const dilWaterM3h = mill.ficDil.pv;

  // Discharge hopper & cyclone feed pump (22PP101 / 22PP104)
  // Either PIC22101/PIC22104 (cyclone pressure loop) OR LIC22050/LIC22150 (hopper level loop) drives pump VFD
  mill.picCyclone.pv = mill.pitKpa;
  if (mill.pumpRunning && mill.fslOk) {
    if (mill.picCyclone.mode === 'AUTO') {
      const out = updatePid(mill.picCyclone, dt);
      mill.pumpVfdPct = out;
      mill.pumpSpeedPct = approach(mill.pumpSpeedPct, clamp(out, 20, 100), dt * 1.4);
      mill.licHopper.op = mill.pumpSpeedPct;
    } else if (mill.licHopper.mode === 'AUTO') {
      // Reverse acting PID for hopper level control (higher level -> faster pump)
      const levelErr = mill.licHopper.pv - mill.licHopper.sp;
      const out = updatePid(mill.licHopper, dt, levelErr);
      mill.pumpVfdPct = out;
      mill.pumpSpeedPct = approach(mill.pumpSpeedPct, clamp(out, 20, 100), dt * 1.0);
      mill.picCyclone.op = mill.pumpSpeedPct;
    } else {
      mill.picCyclone.op = mill.pumpSpeedPct;
    }
  } else if (!mill.pumpRunning) {
    mill.pumpSpeedPct = approach(mill.pumpSpeedPct, 0, dt * 1.8);
    mill.pumpVfdPct = approach(mill.pumpVfdPct, 0, dt * 1.8);
    mill.picCyclone.op = mill.pumpSpeedPct;
  }

  // Hydrocyclone circulating load ratio (depends on cyclone plug fault & pressure)
  const plugFactor = mill.faults.cyclonePlugged ? 1.65 : 1.0;
  const nominalClRatio = clamp(
    (1.45 - clamp((mill.pitKpa - 70) / 280, -0.25, 0.35)) * plugFactor,
    0.85,
    3.6
  );
  const ufSolidsTh = freshSolidsTh > 0.1 ? freshSolidsTh * nominalClRatio : 0;
  const rfBypass = mill.faults.cyclonePlugged ? 0.34 : 0.18;
  const ufWaterM3h = ufSolidsTh > 0.1 ? (ufSolidsTh / 2.65) : 0; // ~72% solids underflow

  // Inside the ball mill
  const millSolidsInTh = freshSolidsTh + ufSolidsTh;
  const millWaterInM3h = pwWaterM3h + ufWaterM3h;
  const feedSolidsPct =
    millSolidsInTh + millWaterInM3h > 0.05
      ? (millSolidsInTh / (millSolidsInTh + millWaterInM3h * params.waterDensityTm3)) * 100
      : 0;

  // Hopper & cyclone feed slurry
  const hopperSolidsTh = millSolidsInTh;
  const hopperWaterM3h = millWaterInM3h + dilWaterM3h;
  const hopperSolidsPct =
    hopperSolidsTh + hopperWaterM3h > 0.05
      ? (hopperSolidsTh / (hopperSolidsTh + hopperWaterM3h * params.waterDensityTm3)) * 100
      : 0;
  const slurryDensityTm3 = slurryDensityFromCw(
    hopperSolidsPct / 100,
    params.oreDensityTm3,
    params.waterDensityTm3
  );
  const totalVolFlowM3h =
    hopperSolidsTh / params.oreDensityTm3 + hopperWaterM3h / params.waterDensityTm3;

  // Pump hydraulics (affinity law + density + cyclone backpressure)
  const s = mill.pumpRunning ? clamp(mill.pumpSpeedPct / 100, 0, 1.1) : 0;
  const baseBackpressure = mill.faults.cyclonePlugged ? 1.38 : 1.0;
  const targetPitKpa = isPhotoAnchor
    ? mill.id === 1
      ? 80.4
      : 134.1
    : s > 0.02
      ? (s * s * 142.0 * (slurryDensityTm3 / 1.24) * baseBackpressure) *
        (mill.licHopper.pv < 12 ? 0.52 : 1.0)
      : 0;
  mill.pitKpa = approach(mill.pitKpa, Math.max(0, targetPitKpa), dt * 1.6);

  const pumpHeadM = mill.pitKpa / (Math.max(1.0, slurryDensityTm3) * G);
  const pumpFlowM3h = s > 0.02 ? clamp(totalVolFlowM3h, 0, 75) : 0;
  const pumpPowerKw =
    (slurryDensityTm3 * G * pumpHeadM * (pumpFlowM3h / 3600)) / 0.68; // 68% slurry pump eff.

  // Hopper level balance (volume = 8 m3 per discharge sump)
  const hopperVolM3 = 8.0;
  const inflowToHopperM3h =
    freshSolidsTh / params.oreDensityTm3 + pwWaterM3h + dilWaterM3h + ufSolidsTh / params.oreDensityTm3 + ufWaterM3h;
  const pumpedOutM3h = mill.pumpRunning ? 48 * Math.pow(s, 1.05) * (mill.licHopper.pv < 8 ? 0.3 : 1) : 0;
  if (!isPhotoAnchor) {
    const dLevelPct = ((inflowToHopperM3h - pumpedOutM3h) / hopperVolM3) * (dt / 3600) * 100 * 6; // accelerated visible dynamics
    mill.licHopper.pv = clamp(mill.licHopper.pv + dLevelPct, 4, 98);
  }
  const pumpNpshMarginM = (mill.licHopper.pv / 100) * 3.8 + 1.2 - (pumpedOutM3h / 60) * 1.4;

  // Hydrocyclone Plitt cut size d50c (µm)
  const dpFactor = Math.pow(Math.max(15, mill.pitKpa) / 100, -0.28);
  const solidsViscFactor = Math.exp(0.026 * Math.max(0, hopperSolidsPct - 35));
  const cyclonePlugSizeBoost = mill.faults.cyclonePlugged ? 1.85 : 1.0;
  const d50cUm = clamp(
    78 * dpFactor * solidsViscFactor * cyclonePlugSizeBoost * (params.cycloneDiameterM / 0.25),
    35,
    420
  );

  // Overflow stream (going to DV22170 -> 22-TK-101)
  const overflowSolidsTh = freshSolidsTh;
  const overflowWaterM3h = Math.max(0, pwWaterM3h + dilWaterM3h);
  const overflowSolidsFrac =
    overflowSolidsTh + overflowWaterM3h > 0.05
      ? overflowSolidsTh / (overflowSolidsTh + overflowWaterM3h * params.waterDensityTm3)
      : 0;
  const overflowDensityTm3 = slurryDensityFromCw(
    overflowSolidsFrac,
    params.oreDensityTm3,
    params.waterDensityTm3
  );

  // Specific energy & Bond P80
  const specificEnergyKwhT = freshSolidsTh > 0.2 ? mill.totalPowerKw / freshSolidsTh : 0;
  // Grinding efficiency drops if too dilute (<58%), choked (>79%), or centrifuging
  let grindEff = 1.0;
  if (feedSolidsPct > 0 && feedSolidsPct < 58) grindEff *= 0.82;
  if (feedSolidsPct > 79) grindEff *= 0.78;
  if (chargeRegime === 'Centrifugation') grindEff *= 0.55;
  if (chargeRegime === 'Glissement') grindEff *= 0.65;
  const rawP80 = computeBondP80(specificEnergyKwhT * grindEff, params.oreBondWi, params.feedF80Um);
  const productP80Um = mill.faults.cyclonePlugged ? rawP80 * 1.48 : rawP80;

  // Integrate totalizers (t, kWh, Raw Water m³, operating/downtime hours)
  mill.todayTotalT += (freshSolidsTh * dt) / 3600;
  mill.energyTotalKwh += (mill.totalPowerKw * dt) / 3600;
  mill.pumpEnergyTotalKwh += ((pumpPowerKw / 0.9) * dt) / 3600; // 90% motor electrical eff.
  mill.rawWaterPwTotalM3 += (pwWaterM3h * dt) / 3600;
  mill.rawWaterDilTotalM3 += (dilWaterM3h * dt) / 3600;
  const isMillOperating = (mill.motorA.running || mill.motorB.running) && mill.totalPowerKw > 5;
  if (isMillOperating) {
    mill.runHoursToday += dt / 3600;
  } else {
    mill.downtimeHoursToday += dt / 3600;
  }

  // Steel balls & liner wear model (g/t ore ground):
  // Increases with ore Bond Wi, dilute slurry (<60% solids -> direct metal-to-metal impact), and centrifuging
  const dilutePenalty = feedSolidsPct > 0 && feedSolidsPct < 60 ? 1.38 : 1.0;
  const speedWearFactor = chargeRegime === 'Centrifugation' ? 1.45 : chargeRegime === 'Cataracte' ? 1.05 : 0.85;
  const wearRateGt = freshSolidsTh > 0.1
    ? 360 * (params.oreBondWi / 11.6) * dilutePenalty * speedWearFactor
    : 0;
  mill.wear = {
    ...mill.wear,
    ballWearRateGt: wearRateGt,
    ballsConsumedKg: mill.wear.ballsConsumedKg + (freshSolidsTh * wearRateGt * dt) / 3600000,
    linerWearPct: clamp(mill.wear.linerWearPct + (freshSolidsTh * dt) / 3600 * 0.00045 * (params.oreBondWi / 11.6), 0, 100),
  };

  mill.physics = {
    criticalSpeedRpm: nc,
    actualSpeedRpm: actualRpm,
    fractionCriticalPct: phiC * 100,
    chargeRegime,
    specificEnergyKwhT,
    bondTargetEnergyKwhT: computeBondTargetEnergy(params.oreBondWi, params.feedF80Um, 90),
    feedSolidsPct,
    hopperSolidsPct,
    slurryDensityTm3,
    totalSlurryFlowM3h: totalVolFlowM3h,
    circulatingLoadPct: nominalClRatio * 100,
    underflowSolidsTh: ufSolidsTh,
    underflowWaterM3h: ufWaterM3h,
    overflowSolidsTh,
    overflowWaterM3h,
    overflowDensityTm3,
    cutSizeD50Um: d50cUm,
    waterBypassRf: rfBypass,
    productP80Um,
    millFillingPct: clamp(mill.millBallsChargePct + (freshSolidsTh > 0 ? 11 : 0), 0, 58),
    motorImbalancePct,
    pumpHeadM,
    pumpPowerKw,
    pumpNpshMarginM,
  };
}

function evaluateAlarms(state: PlantState): AlarmItem[] {
  const now = formatClock();
  const prevById = new Map(state.alarms.map((a) => [a.id, a]));
  const next: AlarmItem[] = [];

  const push = (
    id: string,
    tag: string,
    area: AlarmItem['area'],
    severity: AlarmSeverity,
    message: string,
    valueText: string
  ) => {
    const prev = prevById.get(id);
    next.push({
      id,
      tag,
      area,
      severity,
      message,
      valueText,
      active: true,
      acked: prev ? prev.acked : false,
      timestamp: prev ? prev.timestamp : now,
    });
  };

  for (const m of state.mills) {
    const area: AlarmItem['area'] = m.id === 1 ? '22-ML-101' : '22-ML-102';
    m.wic.alarm = null;
    if (m.feederRunning && m.wic.sp === 0 && m.wic.pv > 0.5) {
      m.wic.alarm = 'ALERTE';
      push(`${m.wic.tag}-SP0`, m.wic.tag, area, 'ALERTE', 'Consigne débit à 0 t/h en marche manuelle', `${m.wic.pv.toFixed(2)} t/h`);
    }
    if (m.faults.lowLubePressure) {
      push(`${m.pslTag}`, m.pslTag, area, 'CRITIQUE', 'Pression lubrification paliers basse (verrouillage actif)', 'BAS');
    }
    if (m.faults.preWetterHighLevel) {
      push(`${m.lahTag}`, m.lahTag, area, 'ALERTE', 'Niveau haut pré-mouilleur détecté', 'HAUT');
    }
    if (m.faults.pumpSealLoss) {
      push(`${m.fslTag}`, m.fslTag, area, 'CRITIQUE', `Perte eau de barrage garniture pompe ${m.pumpTag}`, 'BAS');
    }
    if (m.faults.cyclonePlugged) {
      push(`${m.cycloneTag}-PLUG`, m.cycloneTag, area, 'CRITIQUE', `Colmatage / cordage hydrocyclone ${m.cycloneTag}`, `d50 ${m.physics.cutSizeD50Um.toFixed(0)} µm`);
    }
    if (m.faults.motorBTrip) {
      push(`${m.motorB.tag}-TRIP`, m.motorB.tag, area, 'CRITIQUE', `Défaut / déclenchement moteur secondaire ${m.motorB.tag}`, 'DÉCL.');
    }
    if (m.motorA.running && m.motorB.running && m.physics.motorImbalancePct > 45) {
      push(`${m.millTag}-IMBAL`, m.millTag, area, 'ALERTE', 'Déséquilibre de charge entre moteurs A et B', `Δ ${m.physics.motorImbalancePct.toFixed(0)} %`);
    }
    if (m.licHopper.pv < 15 && m.pumpRunning) {
      push(`${m.levelTag}-LOW`, m.levelTag, area, 'ALERTE', `Risque cavitation pompe ${m.pumpTag} (niveau bâche bas)`, `${m.licHopper.pv.toFixed(1)} %`);
    }
    if (m.licHopper.pv > 85) {
      push(`${m.levelTag}-HIGH`, m.levelTag, area, 'CRITIQUE', `Débordement imminent bâche ${m.hopperDischTag}`, `${m.licHopper.pv.toFixed(1)} %`);
    }
    if (m.physics.chargeRegime === 'Centrifugation') {
      push(`${m.millTag}-CENT`, m.millTag, area, 'ALERTE', 'Vitesse critique dépassée — centrifugation de la charge', `${m.physics.fractionCriticalPct.toFixed(1)} % Nc`);
    }
    if (m.wear.ballsConsumedKg >= m.wear.targetRechargeKg) {
      push(`${m.millTag}-BALLS`, m.millTag, area, 'ALERTE', 'Rechargement boulets recommandé (Mill Balls)', `${m.wear.ballsConsumedKg.toFixed(0)} kg usés`);
    }
  }

  const c = state.common;
  c.dic22175.alarm = null;
  if (state.scenario === 'photo' || Math.abs(c.dit22175Tm3 - c.dic22175.sp) > 0.08 || c.dit22175Tm3 < 1.15 || c.dit22175Tm3 > 1.38) {
    if (state.scenario === 'photo' && c.transferPumpSpeedPct === 0) {
      c.dic22175.alarm = 'CRITIQUE';
      push('DIC22175-ALM', 'DIC22175', '22-TK-101', 'CRITIQUE', 'Alarme boucle densité pulpe calcaire / pompe transfert arrêtée', `${c.dit22175Tm3.toFixed(2)} t/m³`);
    } else if (c.dit22175Tm3 < 1.15 || c.dit22175Tm3 > 1.38) {
      c.dic22175.alarm = 'CRITIQUE';
      push('DIC22175-OOS', 'DIC22175', '22-TK-101', 'CRITIQUE', 'Densité pulpe hors spécification (1.15–1.38 t/m³)', `${c.dit22175Tm3.toFixed(2)} t/m³`);
    }
  }
  if (!c.fsl22071Ok) {
    push('FSL22071', 'FSL22071', '22-TK-101', 'CRITIQUE', 'Perte eau de barrage garniture pompe 22PP102', 'BAS');
  }
  if (c.tankLevelPct > 88) {
    push('LI22170-HIGH', 'LI22170', '22-TK-101', 'CRITIQUE', 'Niveau haut cuve de stockage calcaire 22-TK-101', `${c.tankLevelPct.toFixed(1)} %`);
  }
  if (!c.agitatorRunning && c.tankLevelPct > 20) {
    push('22-AG-101-OFF', '22-AG-101', '22-TK-101', 'ALERTE', 'Agitateur arrêté — risque de décantation calcaire', `${(c.settlementFactor * 100).toFixed(0)} %`);
  }
  if (c.lsh22901) {
    push('LSH22901', 'LSH22901', '22-TK-101', 'ALERTE', 'Niveau haut puisard (démarrer 22-PP-103)', `${c.sumpLevelPct.toFixed(0)} %`);
  }

  return next;
}

export function stepPlant(prev: PlantState, rawDt: number): PlantState {
  const dt = clamp(rawDt, 0.05, 2.0);
  const state: PlantState = {
    ...prev,
    simTimeSec: prev.simTimeSec + dt,
    mills: [
      { ...prev.mills[0], wic: { ...prev.mills[0].wic }, ficPw: { ...prev.mills[0].ficPw }, ficDil: { ...prev.mills[0].ficDil }, licHopper: { ...prev.mills[0].licHopper }, picCyclone: { ...prev.mills[0].picCyclone }, motorA: { ...prev.mills[0].motorA }, motorB: { ...prev.mills[0].motorB }, faults: { ...prev.mills[0].faults }, wear: { ...prev.mills[0].wear }, physics: { ...prev.mills[0].physics } },
      { ...prev.mills[1], wic: { ...prev.mills[1].wic }, ficPw: { ...prev.mills[1].ficPw }, ficDil: { ...prev.mills[1].ficDil }, licHopper: { ...prev.mills[1].licHopper }, picCyclone: { ...prev.mills[1].picCyclone }, motorA: { ...prev.mills[1].motorA }, motorB: { ...prev.mills[1].motorB }, faults: { ...prev.mills[1].faults }, wear: { ...prev.mills[1].wear }, physics: { ...prev.mills[1].physics } },
    ],
    common: {
      ...prev.common,
      dic22175: { ...prev.common.dic22175 },
      downstream: { ...prev.common.downstream },
    },
    params: { ...prev.params },
  };

  const isPhotoAnchor = state.scenario === 'photo';

  stepSingleMill(state.mills[0], state.params, dt, isPhotoAnchor);
  stepSingleMill(state.mills[1], state.params, dt, isPhotoAnchor);

  // Common Storage Tank 22-TK-101 & Transfer Pump 22PP102
  const c = state.common;
  const toTankFraction = clamp(1 - Math.max(0, c.dvPositionPct) / 100, 0, 1);
  const ov1Solids = state.mills[0].physics.overflowSolidsTh;
  const ov2Solids = state.mills[1].physics.overflowSolidsTh;
  const ov1Water = state.mills[0].physics.overflowWaterM3h;
  const ov2Water = state.mills[1].physics.overflowWaterM3h;

  const totalSolidsInTh = (ov1Solids + ov2Solids) * toTankFraction;
  const totalWaterInM3h = (ov1Water + ov2Water) * toTankFraction;
  const totalInVolM3h =
    totalSolidsInTh / state.params.oreDensityTm3 + totalWaterInM3h / state.params.waterDensityTm3;
  const inDensity =
    totalInVolM3h > 0.05
      ? (totalSolidsInTh + totalWaterInM3h * state.params.waterDensityTm3) / totalInVolM3h
      : c.dit22175Tm3;

  c.totalOverflowInM3h = totalInVolM3h;
  c.totalOverflowSolidsTh = totalSolidsInTh;
  c.fsl22071Ok = !c.faultSealLoss22PP102;

  // Sump dynamics
  const spillRateM3h = (1 - toTankFraction) * (totalInVolM3h * 0.15) + 0.4;
  const sumpOutM3h = c.sumpPumpRunning ? (c.sumpPumpSpeedPct / 100) * 14 : 0;
  if (!isPhotoAnchor) {
    c.sumpLevelPct = clamp(c.sumpLevelPct + (spillRateM3h - sumpOutM3h) * dt * 0.25, 0, 100);
  }
  c.lsh22901 = c.sumpLevelPct >= 78;
  c.lsl22901 = c.sumpLevelPct <= 10;

  // Downstream hydromet consumers (Neutralisation, Pre-Leach, Iron Removal)
  if (c.downstream.autoDemandLink) {
    const sum =
      (c.downstream.neutralisationOn ? c.downstream.neutralisationM3h : 0) +
      (c.downstream.preLeachOn ? c.downstream.preLeachM3h : 0) +
      (c.downstream.ironRemovalOn ? c.downstream.ironRemovalM3h : 0);
    c.lic20420DemandM3h = clamp(sum, 0, 55);
  }

  // Transfer pump 22PP102
  let outflowM3h = 0;
  if (c.transferPumpRunning && c.fsl22071Ok && c.tankLevelPct > 8) {
    if (c.transferPumpMode === 'AUTO') {
      const targetSpeed = clamp((c.lic20420DemandM3h / 55) * 100, 15, 100);
      c.transferPumpSpeedPct = approach(c.transferPumpSpeedPct, targetSpeed, dt * 1.2);
      c.transferPumpVfdPct = c.transferPumpSpeedPct;
    }
    outflowM3h = (c.transferPumpSpeedPct / 100) * 55;
    const s2 = c.transferPumpSpeedPct / 100;
    c.pit22175Kpa = approach(c.pit22175Kpa, 165 * s2 * s2 * (c.dit22175Tm3 / 1.24), dt * 1.6);
  } else {
    c.transferPumpSpeedPct = approach(c.transferPumpSpeedPct, 0, dt * 2.0);
    c.transferPumpVfdPct = approach(c.transferPumpVfdPct, 0, dt * 2.0);
    c.pit22175Kpa = approach(c.pit22175Kpa, 0, dt * 2.0);
  }

  // Tank level & mixing density differential equations
  if (!isPhotoAnchor) {
    const dTankM3 = ((totalInVolM3h + sumpOutM3h - outflowM3h) * dt) / 3600;
    c.tankLevelPct = clamp(c.tankLevelPct + (dTankM3 / c.tankCapacityM3) * 100 * 12, 5, 98);

    const tankVolM3 = Math.max(5, (c.tankLevelPct / 100) * c.tankCapacityM3);
    const blendAlpha = clamp((totalInVolM3h * dt) / (tankVolM3 * 60), 0, 0.2);
    const targetDensity = c.dic22175.mode === 'AUTO'
      ? approach(inDensity, c.dic22175.sp, 0.45)
      : inDensity;
    c.dit22175Tm3 = clamp(
      approach(c.dit22175Tm3, targetDensity, blendAlpha + dt * 0.015),
      1.02,
      1.68
    );

    if (c.dic22175.mode === 'AUTO') {
      updatePid(c.dic22175, dt);
    }
  } else {
    c.dit22175Tm3 = approach(c.dit22175Tm3, 1.21, dt * 2);
  }
  c.dic22175.pv = c.dit22175Tm3;

  // Agitator settlement dynamics
  if (c.agitatorRunning && c.agitatorSpeedPct > 25) {
    c.settlementFactor = approach(c.settlementFactor, 0.02, dt * 0.35);
  } else if (c.tankLevelPct > 15) {
    c.settlementFactor = approach(c.settlementFactor, 1.0, dt * 0.04);
  }
  c.outflowDensityTm3 = clamp(c.dit22175Tm3 + c.settlementFactor * 0.14, 1.02, 1.72);
  c.outflowSolidsPct =
    cwFromSlurryDensity(c.outflowDensityTm3, state.params.oreDensityTm3, state.params.waterDensityTm3) * 100;

  // Alarms evaluation
  state.alarms = evaluateAlarms(state);

  // Append trend sample every ~1s of sim time
  const lastT = state.trends.length > 0 ? state.trends[state.trends.length - 1].t : -10;
  if (state.simTimeSec - lastT >= 1.0) {
    const pt: TrendPoint = {
      t: state.simTimeSec,
      label: formatClock(),
      p1Kw: Number(state.mills[0].totalPowerKw.toFixed(1)),
      p2Kw: Number(state.mills[1].totalPowerKw.toFixed(1)),
      wi1Th: Number(state.mills[0].wic.pv.toFixed(2)),
      wi2Th: Number(state.mills[1].wic.pv.toFixed(2)),
      li1Pct: Number(state.mills[0].licHopper.pv.toFixed(1)),
      li2Pct: Number(state.mills[1].licHopper.pv.toFixed(1)),
      liTankPct: Number(c.tankLevelPct.toFixed(1)),
      pit1Kpa: Number(state.mills[0].pitKpa.toFixed(1)),
      pit2Kpa: Number(state.mills[1].pitKpa.toFixed(1)),
      ditTm3: Number(c.dit22175Tm3.toFixed(3)),
      p80_1Um: Number(state.mills[0].physics.productP80Um.toFixed(1)),
      p80_2Um: Number(state.mills[1].physics.productP80Um.toFixed(1)),
      solids1Pct: Number(state.mills[0].physics.feedSolidsPct.toFixed(1)),
      solids2Pct: Number(state.mills[1].physics.feedSolidsPct.toFixed(1)),
    };
    const nextTrends = [...prev.trends, pt];
    if (nextTrends.length > 140) nextTrends.shift();
    state.trends = nextTrends;
  }

  return state;
}

export function seedInitialTrends(state: PlantState): PlantState {
  // Run 24 quick steps so physics fields and trend sparklines are populated immediately on mount
  let s = state;
  for (let i = 0; i < 24; i++) {
    s = stepPlant(s, 1.0);
  }
  return s;
}
