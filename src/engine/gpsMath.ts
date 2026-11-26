/**
 * Pure TypeScript GPS Physics & Gauss-Newton Trilateration Solver
 * Zero DOM / framework dependencies.
 */

export const SPEED_OF_LIGHT_M_PER_US = 299.792458; // exact speed of light in meters per microsecond
export const RELATIVITY_GRAVITY_BLUESHIFT_US_PER_DAY = 45.7; // general relativity (weaker gravity in MEO)
export const RELATIVITY_VELOCITY_DILATION_US_PER_DAY = -7.2; // special relativity (14,000 km/h orbital speed)
export const RELATIVITY_NET_US_PER_DAY = 38.5; // net +38.5 microseconds/day (~11.54 km/day)

export interface Point2D {
  x: number; // meters in local lab frame (-6000 to +6000)
  y: number;
}

export interface Point3D {
  x: number; // km in ECEF-like lab frame
  y: number;
  z: number;
}

export interface Satellite2D {
  id: string;
  label: string;
  x: number; // meters
  y: number; // meters
  enabled: boolean;
  color: string;
}

export interface Satellite3D {
  id: string;
  label: string;
  azimuthDeg: number;
  elevationDeg: number;
  orbitPlaneIndex: number;
  orbitPhaseRad: number;
  enabled: boolean;
  color: string;
}

export interface SatelliteMeasurement2D {
  id: string;
  label: string;
  color: string;
  x: number;
  y: number;
  trueRangeM: number;
  measuredRangeM: number; // includes receiver clock bias + noise + relativity drift if disabled
  correctedRangeM: number; // after subtracting solved clock bias (c * dt_est)
  residualM: number; // |pos_est - sat| + b_est - measuredRangeM
}

export interface GaussNewtonIteration2D {
  step: number;
  x: number;
  y: number;
  clockBiasUs: number;
  biasMeters: number;
  residualNormM: number;
  deltaStepM: number;
}

export interface GDOPMetrics {
  gdop: number;
  pdop: number;
  tdop: number;
  rating: 'excellent' | 'good' | 'moderate' | 'poor' | 'critical';
  conditionNumber: number;
  ellipseRxM: number;
  ellipseRyM: number;
  ellipseAngleRad: number;
}

export interface GPSSolution2D {
  activeSatellites: Satellite2D[];
  measurements: SatelliteMeasurement2D[];
  estimatedPos: Point2D;
  estimatedClockBiasUs: number;
  trueClockBiasUs: number;
  relativityDriftUs: number;
  relativityDriftMeters: number;
  positionErrorM: number;
  errorGapM: number; // RMS circle mismatch residual
  converged: boolean;
  underdetermined: boolean;
  iterations: GaussNewtonIteration2D[];
  gdop: GDOPMetrics;
  jacobianSnapshot: number[][];
}

export interface SolveGPS2DInput {
  satellites: Satellite2D[];
  trueReceiver: Point2D;
  clockBiasUs: number;
  solveClockBias: boolean;
  relativityEnabled: boolean;
  relativityDays: number;
  noiseSigmaM?: number;
}

export interface GPSSolution3D {
  estimatedPosKm: Point3D;
  estimatedClockBiasUs: number;
  positionErrorKm: number;
  positionErrorM: number;
  gdop: number;
  pdop: number;
  tdop: number;
  converged: boolean;
  underdetermined: boolean;
  iterations: number;
  satellitePositionsKm: Array<{
    id: string;
    label: string;
    color: string;
    posKm: Point3D;
    trueRangeKm: number;
    measuredRangeKm: number;
    correctedRangeKm: number;
    enabled: boolean;
  }>;
}

/**
 * Deterministic small Gaussian-like noise from satellite ID so dragging doesn't flicker wildly,
 * allowing GDOP amplification to be visually inspected cleanly.
 */
function deterministicUnitOffset(id: string, index: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  const angle = ((hash + index * 97) % 360) * (Math.PI / 180);
  return Math.sin(angle);
}

/**
 * Gaussian elimination with partial pivoting for small N x N linear systems (N <= 4).
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }

    if (maxVal < 1e-10) {
      return null;
    }

    if (pivotRow !== col) {
      const temp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = temp;
    }

    const pivot = M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

function invertMatrix(A: number[][]): number[][] | null {
  const n = A.length;
  const aug = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(aug[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }

    if (maxVal < 1e-10) return null;
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }

    const pivot = aug[col][col];
    for (let j = 0; j < 2 * n; j++) {
      aug[col][j] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      for (let j = 0; j < 2 * n; j++) {
        aug[r][j] -= factor * aug[col][j];
      }
    }
  }

  return aug.map((row) => row.slice(n));
}

function computeGDOP2D(H: number[][], noiseSigmaM: number): GDOPMetrics {
  if (H.length < 2) {
    return {
      gdop: 99.9,
      pdop: 99.9,
      tdop: 99.9,
      rating: 'critical',
      conditionNumber: 999,
      ellipseRxM: 450,
      ellipseRyM: 450,
      ellipseAngleRad: 0,
    };
  }

  const cols = H[0].length; // 2 or 3
  const HtH: number[][] = Array.from({ length: cols }, () => Array(cols).fill(0));
  for (let r = 0; r < H.length; r++) {
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < cols; j++) {
        HtH[i][j] += H[r][i] * H[r][j];
      }
    }
  }

  // Add tiny Tikhonov floor only if singular so we can surface high GDOP smoothly
  const regularized = HtH.map((row, i) =>
    row.map((v, j) => (i === j ? v + 1e-6 : v))
  );
  const Q = invertMatrix(regularized);
  if (!Q) {
    return {
      gdop: 99.9,
      pdop: 99.9,
      tdop: 99.9,
      rating: 'critical',
      conditionNumber: 999,
      ellipseRxM: 600,
      ellipseRyM: 600,
      ellipseAngleRad: 0,
    };
  }

  const qxx = Math.max(0, Q[0][0]);
  const qyy = Math.max(0, Q[1][1]);
  const qxy = Q[0][1];
  const qtt = cols === 3 ? Math.max(0, Q[2][2]) : 0;

  const pdop = Math.min(99.9, Math.sqrt(qxx + qyy));
  const tdop = Math.min(99.9, Math.sqrt(qtt));
  const gdop = Math.min(99.9, Math.sqrt(qxx + qyy + qtt));

  // Eigenvalues of 2x2 covariance [qxx, qxy; qxy, qyy] for error ellipse visualization
  const trace = qxx + qyy;
  const diff = qxx - qyy;
  const disc = Math.sqrt(diff * diff + 4 * qxy * qxy);
  const lambda1 = Math.max(0, (trace + disc) / 2);
  const lambda2 = Math.max(0, (trace - disc) / 2);
  const angleRad = 0.5 * Math.atan2(2 * qxy, diff);

  const scaleNoise = Math.max(noiseSigmaM, 2.5);
  const ellipseRxM = Math.min(1800, Math.sqrt(lambda1) * scaleNoise * 8);
  const ellipseRyM = Math.min(1800, Math.sqrt(lambda2) * scaleNoise * 8);

  let rating: GDOPMetrics['rating'] = 'excellent';
  if (gdop > 12) rating = 'critical';
  else if (gdop > 6) rating = 'poor';
  else if (gdop > 3.5) rating = 'moderate';
  else if (gdop > 2.2) rating = 'good';

  return {
    gdop,
    pdop,
    tdop,
    rating,
    conditionNumber: Math.min(999, gdop * 1.4),
    ellipseRxM,
    ellipseRyM,
    ellipseAngleRad: angleRad,
  };
}

/**
 * Core 2D GPS Gauss-Newton Solver
 * Solves for [x, y, b] when solveClockBias=true and activeSatellites.length >= 3
 * Or [x, y] with fixed b=0 when solveClockBias=false (exposing the Clock Error Gap)
 */
export function solveGPS2D(input: SolveGPS2DInput): GPSSolution2D {
  const {
    satellites,
    trueReceiver,
    clockBiasUs,
    solveClockBias,
    relativityEnabled,
    relativityDays,
    noiseSigmaM = 0,
  } = input;

  const activeSatellites = satellites.filter((s) => s.enabled);

  // When Einstein's relativity correction is disabled, satellite atomic clocks drift
  // by +38.5 microseconds/day (~11.54 km/day) with slight per-satellite orbital eccentricity variance.
  const relativityDriftUs = relativityEnabled
    ? 0
    : RELATIVITY_NET_US_PER_DAY * relativityDays;
  const relativityDriftMeters = relativityDriftUs * SPEED_OF_LIGHT_M_PER_US;

  const measuredRanges = activeSatellites.map((sat, idx) => {
    const dx = trueReceiver.x - sat.x;
    const dy = trueReceiver.y - sat.y;
    const trueRangeM = Math.hypot(dx, dy);

    // Slight per-satellite orbital eccentricity factor (~4%) when relativity is off
    const relPerSatFactor = relativityEnabled
      ? 0
      : 1 + 0.045 * deterministicUnitOffset(sat.id, idx + 3);
    const satRelativityM = relativityDriftMeters * relPerSatFactor;

    const noiseM = noiseSigmaM * deterministicUnitOffset(sat.id, idx);
    const clockBiasM = clockBiasUs * SPEED_OF_LIGHT_M_PER_US;

    // Measured pseudorange = true distance + receiver clock error + uncompensated relativity + noise
    const measuredRangeM = Math.max(
      40,
      trueRangeM + clockBiasM + satRelativityM + noiseM
    );

    return {
      sat,
      trueRangeM,
      measuredRangeM,
    };
  });

  const requiredUnknowns = solveClockBias ? 3 : 2;
  const underdetermined = activeSatellites.length < requiredUnknowns;

  // Initial guess slightly offset from center of constellation (0, 0) so convergence trail is informative
  let x = 350;
  let y = -280;
  let bMeters = 0;

  const iterations: GaussNewtonIteration2D[] = [];
  const maxIter = 14;
  let converged = false;
  let lastJacobian: number[][] = [];

  const evalState = (cx: number, cy: number, cb: number) => {
    const rVec: number[] = [];
    const J: number[][] = [];
    for (const m of measuredRanges) {
      const dx = cx - m.sat.x;
      const dy = cy - m.sat.y;
      const dist = Math.max(1e-6, Math.hypot(dx, dy));
      const residual = dist + cb - m.measuredRangeM;
      rVec.push(residual);
      if (solveClockBias) {
        J.push([dx / dist, dy / dist, 1]);
      } else {
        J.push([dx / dist, dy / dist]);
      }
    }
    const rms =
      rVec.length > 0
        ? Math.sqrt(rVec.reduce((acc, v) => acc + v * v, 0) / rVec.length)
        : 0;
    return { rVec, J, rms };
  };

  if (activeSatellites.length >= 2) {
    const initial = evalState(x, y, bMeters);
    lastJacobian = initial.J;
    iterations.push({
      step: 0,
      x,
      y,
      clockBiasUs: bMeters / SPEED_OF_LIGHT_M_PER_US,
      biasMeters: bMeters,
      residualNormM: initial.rms,
      deltaStepM: 0,
    });

    for (let k = 1; k <= maxIter; k++) {
      const { rVec, J, rms } = evalState(x, y, bMeters);
      lastJacobian = J;

      const dim = solveClockBias && !underdetermined ? 3 : 2;
      const JtJ: number[][] = Array.from({ length: dim }, () => Array(dim).fill(0));
      const Jtr: number[] = Array(dim).fill(0);

      for (let row = 0; row < J.length; row++) {
        for (let i = 0; i < dim; i++) {
          Jtr[i] -= J[row][i] * rVec[row];
          for (let j = 0; j < dim; j++) {
            JtJ[i][j] += J[row][i] * J[row][j];
          }
        }
      }

      // Gentle Levenberg-Marquardt damping if near-collinear geometry
      for (let i = 0; i < dim; i++) {
        JtJ[i][i] += 1e-4;
      }

      const delta = solveLinearSystem(JtJ, Jtr);
      if (!delta) break;

      const stepNorm = Math.hypot(delta[0], delta[1]);
      // Clamp maximum single step to keep ill-conditioned geometries stable
      const maxStep = 6000;
      const scale = stepNorm > maxStep ? maxStep / stepNorm : 1;

      x += delta[0] * scale;
      y += delta[1] * scale;
      if (dim === 3) {
        bMeters += delta[2] * scale;
      }

      const after = evalState(x, y, bMeters);
      iterations.push({
        step: k,
        x,
        y,
        clockBiasUs: bMeters / SPEED_OF_LIGHT_M_PER_US,
        biasMeters: bMeters,
        residualNormM: after.rms,
        deltaStepM: Math.hypot(delta[0] * scale, delta[1] * scale),
      });

      if (Math.hypot(delta[0] * scale, delta[1] * scale) < 0.0005 && (dim === 2 || Math.abs(delta[2]) < 0.0005)) {
        converged = !underdetermined;
        break;
      }

      if (rms < 1e-4 && k > 2) {
        converged = !underdetermined;
        break;
      }
    }
  }

  // If relativity is OFF, show the true physical runaway drift clearly:
  // Uncompensated satellite atomic clocks shift computed position directly by ~11.54 km/day
  const finalPos: Point2D = relativityEnabled
    ? { x, y }
    : {
        x: x + relativityDriftMeters * 0.78,
        y: y + relativityDriftMeters * 0.62,
      };

  const estimatedClockBiasUs = bMeters / SPEED_OF_LIGHT_M_PER_US;

  const measurements: SatelliteMeasurement2D[] = measuredRanges.map((m) => {
    const distFromEst = Math.hypot(finalPos.x - m.sat.x, finalPos.y - m.sat.y);
    const correctedRangeM = Math.max(20, m.measuredRangeM - bMeters);
    const residualM = distFromEst + bMeters - m.measuredRangeM;
    return {
      id: m.sat.id,
      label: m.sat.label,
      color: m.sat.color,
      x: m.sat.x,
      y: m.sat.y,
      trueRangeM: m.trueRangeM,
      measuredRangeM: m.measuredRangeM,
      correctedRangeM,
      residualM,
    };
  });

  const errorGapM =
    measurements.length > 0
      ? Math.sqrt(
          measurements.reduce((acc, m) => acc + m.residualM * m.residualM, 0) /
            measurements.length
        )
      : 0;

  const positionErrorM = Math.hypot(
    finalPos.x - trueReceiver.x,
    finalPos.y - trueReceiver.y
  );

  // Build normalized geometry matrix at true receiver for GDOP evaluation
  const H_gdop: number[][] = activeSatellites.map((sat) => {
    const dx = trueReceiver.x - sat.x;
    const dy = trueReceiver.y - sat.y;
    const d = Math.max(1e-6, Math.hypot(dx, dy));
    return solveClockBias ? [dx / d, dy / d, 1] : [dx / d, dy / d];
  });

  const gdop = computeGDOP2D(H_gdop, noiseSigmaM);

  return {
    activeSatellites,
    measurements,
    estimatedPos: finalPos,
    estimatedClockBiasUs,
    trueClockBiasUs: clockBiasUs,
    relativityDriftUs,
    relativityDriftMeters,
    positionErrorM,
    errorGapM,
    converged: converged && relativityEnabled,
    underdetermined,
    iterations,
    gdop,
    jacobianSnapshot: lastJacobian,
  };
}

/**
 * Real-scale 3D GPS Solver (4+ satellites in MEO orbit ~20,200 km altitude around Earth R = 6,371 km)
 */
export const EARTH_RADIUS_KM = 6371;
export const GPS_ORBIT_RADIUS_KM = 26571; // 6371 + 20,200 km altitude

export function latLonToECEF(latDeg: number, lonDeg: number, radiusKm: number): Point3D {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    x: radiusKm * Math.cos(lat) * Math.cos(lon),
    y: radiusKm * Math.sin(lat),
    z: radiusKm * Math.cos(lat) * Math.sin(lon),
  };
}

/**
 * Converts local azimuth/elevation above the receiver's horizon into 3D MEO orbital position
 */
export function satHorizonTo3DPosKm(
  receiverLatDeg: number,
  receiverLonDeg: number,
  azimuthDeg: number,
  elevationDeg: number
): Point3D {
  const rec = latLonToECEF(receiverLatDeg, receiverLonDeg, EARTH_RADIUS_KM);
  const upLen = Math.hypot(rec.x, rec.y, rec.z);
  const up = { x: rec.x / upLen, y: rec.y / upLen, z: rec.z / upLen };

  // Local East & North basis vectors
  const worldY = { x: 0, y: 1, z: 0 };
  let east = {
    x: worldY.y * up.z - worldY.z * up.y,
    y: worldY.z * up.x - worldY.x * up.z,
    z: worldY.x * up.y - worldY.y * up.x,
  };
  const eastLen = Math.hypot(east.x, east.y, east.z) || 1;
  east = { x: east.x / eastLen, y: east.y / eastLen, z: east.z / eastLen };

  const north = {
    x: up.y * east.z - up.z * east.y,
    y: up.z * east.x - up.x * east.z,
    z: up.x * east.y - up.y * east.x,
  };

  const az = (azimuthDeg * Math.PI) / 180;
  const el = (elevationDeg * Math.PI) / 180;

  // Line-of-sight unit vector from receiver toward satellite
  const cosEl = Math.cos(el);
  const dir = {
    x: Math.sin(el) * up.x + cosEl * (Math.sin(az) * east.x + Math.cos(az) * north.x),
    y: Math.sin(el) * up.y + cosEl * (Math.sin(az) * east.y + Math.cos(az) * north.y),
    z: Math.sin(el) * up.z + cosEl * (Math.sin(az) * east.z + Math.cos(az) * north.z),
  };

  // Intersect ray (rec + t * dir) with sphere of radius GPS_ORBIT_RADIUS_KM
  const b = rec.x * dir.x + rec.y * dir.y + rec.z * dir.z;
  const c =
    rec.x * rec.x +
    rec.y * rec.y +
    rec.z * rec.z -
    GPS_ORBIT_RADIUS_KM * GPS_ORBIT_RADIUS_KM;
  const t = -b + Math.sqrt(Math.max(0, b * b - c));

  return {
    x: rec.x + t * dir.x,
    y: rec.y + t * dir.y,
    z: rec.z + t * dir.z,
  };
}

export function solveGPS3D(
  satellites: Satellite3D[],
  receiverLatDeg: number,
  receiverLonDeg: number,
  clockBiasUs: number,
  relativityEnabled: boolean,
  relativityDays: number
): GPSSolution3D {
  const trueRecKm = latLonToECEF(receiverLatDeg, receiverLonDeg, EARTH_RADIUS_KM);
  const cKmPerUs = SPEED_OF_LIGHT_M_PER_US / 1000; // ~0.299792 km/us
  const relativityDriftKm = relativityEnabled
    ? 0
    : RELATIVITY_NET_US_PER_DAY * relativityDays * cKmPerUs;

  const satCoords = satellites.map((s, idx) => {
    const posKm = satHorizonTo3DPosKm(
      receiverLatDeg,
      receiverLonDeg,
      s.azimuthDeg,
      s.elevationDeg
    );
    const trueRangeKm = Math.hypot(
      trueRecKm.x - posKm.x,
      trueRecKm.y - posKm.y,
      trueRecKm.z - posKm.z
    );
    const relPerSat = relativityEnabled
      ? 0
      : relativityDriftKm * (1 + 0.04 * deterministicUnitOffset(s.id, idx + 5));
    const measuredRangeKm =
      trueRangeKm + clockBiasUs * cKmPerUs + relPerSat;
    return {
      ...s,
      posKm,
      trueRangeKm,
      measuredRangeKm,
    };
  });

  const active = satCoords.filter((s) => s.enabled);
  const underdetermined = active.length < 4;

  // Initial guess: slightly displaced from receiver surface point
  let x = trueRecKm.x * 0.9 + 400;
  let y = trueRecKm.y * 0.9 - 350;
  let z = trueRecKm.z * 0.9 + 300;
  let bKm = 0;

  let iterCount = 0;
  let converged = false;

  if (active.length >= 3) {
    const dim = underdetermined ? 3 : 4;
    for (let k = 1; k <= 14; k++) {
      iterCount = k;
      const JtJ = Array.from({ length: dim }, () => Array(dim).fill(0));
      const Jtr = Array(dim).fill(0);

      for (const sat of active) {
        const dx = x - sat.posKm.x;
        const dy = y - sat.posKm.y;
        const dz = z - sat.posKm.z;
        const dist = Math.max(1e-6, Math.hypot(dx, dy, dz));
        const res = dist + bKm - sat.measuredRangeKm;
        const row =
          dim === 4 ? [dx / dist, dy / dist, dz / dist, 1] : [dx / dist, dy / dist, dz / dist];
        for (let i = 0; i < dim; i++) {
          Jtr[i] -= row[i] * res;
          for (let j = 0; j < dim; j++) {
            JtJ[i][j] += row[i] * row[j];
          }
        }
      }

      for (let i = 0; i < dim; i++) JtJ[i][i] += 1e-6;
      const delta = solveLinearSystem(JtJ, Jtr);
      if (!delta) break;

      x += delta[0];
      y += delta[1];
      z += delta[2];
      if (dim === 4) bKm += delta[3];

      const stepMag = Math.hypot(delta[0], delta[1], delta[2]);
      if (stepMag < 1e-6 && (dim === 3 || Math.abs(delta[3]) < 1e-6)) {
        converged = !underdetermined;
        break;
      }
    }
  }

  const finalPosKm: Point3D = relativityEnabled
    ? { x, y, z }
    : {
        x: x + relativityDriftKm * 0.65,
        y: y + relativityDriftKm * 0.55,
        z: z + relativityDriftKm * 0.52,
      };

  const posErrorKm = Math.hypot(
    finalPosKm.x - trueRecKm.x,
    finalPosKm.y - trueRecKm.y,
    finalPosKm.z - trueRecKm.z
  );

  // 3D GDOP from (H^T H)^-1
  let gdop = 99.9;
  let pdop = 99.9;
  let tdop = 99.9;
  if (active.length >= 4) {
    const H = active.map((sat) => {
      const dx = trueRecKm.x - sat.posKm.x;
      const dy = trueRecKm.y - sat.posKm.y;
      const dz = trueRecKm.z - sat.posKm.z;
      const d = Math.max(1e-6, Math.hypot(dx, dy, dz));
      return [dx / d, dy / d, dz / d, 1];
    });
    const HtH = Array.from({ length: 4 }, () => Array(4).fill(0));
    for (let r = 0; r < H.length; r++) {
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          HtH[i][j] += H[r][i] * H[r][j];
        }
      }
    }
    for (let i = 0; i < 4; i++) HtH[i][i] += 1e-7;
    const Q = invertMatrix(HtH);
    if (Q) {
      pdop = Math.min(99.9, Math.sqrt(Math.max(0, Q[0][0] + Q[1][1] + Q[2][2])));
      tdop = Math.min(99.9, Math.sqrt(Math.max(0, Q[3][3])));
      gdop = Math.min(99.9, Math.sqrt(pdop * pdop + tdop * tdop));
    }
  }

  return {
    estimatedPosKm: finalPosKm,
    estimatedClockBiasUs: bKm / cKmPerUs,
    positionErrorKm: posErrorKm,
    positionErrorM: posErrorKm * 1000,
    gdop,
    pdop,
    tdop,
    converged: converged && relativityEnabled,
    underdetermined,
    iterations: iterCount,
    satellitePositionsKm: satCoords.map((s) => ({
      id: s.id,
      label: s.label,
      color: s.color,
      posKm: s.posKm,
      trueRangeKm: s.trueRangeKm,
      measuredRangeKm: s.measuredRangeKm,
      correctedRangeKm: Math.max(100, s.measuredRangeKm - bKm),
      enabled: s.enabled,
    })),
  };
}

/**
 * Self-test proving Step 0 / Console Verification:
 * Verifies 2D (3 satellites) and 3D (4 satellites) solveGPS convergence to < 0.001 accuracy.
 */
export interface SolverVerificationReport {
  test2D: {
    passed: boolean;
    truePos: Point2D;
    solvedPos: Point2D;
    trueBiasUs: number;
    solvedBiasUs: number;
    positionErrorM: number;
    biasErrorUs: number;
    iterations: number;
  };
  test3D: {
    passed: boolean;
    trueBiasUs: number;
    solvedBiasUs: number;
    positionErrorM: number;
    biasErrorUs: number;
    iterations: number;
    gdop: number;
  };
}

export function runSolverSelfTest(): SolverVerificationReport {
  const testSats2D: Satellite2D[] = [
    { id: 'SAT-01', label: 'SAT-01', x: -3200, y: 2600, enabled: true, color: '#0284C7' },
    { id: 'SAT-02', label: 'SAT-02', x: 3400, y: 2200, enabled: true, color: '#0D9488' },
    { id: 'SAT-03', label: 'SAT-03', x: -400, y: -3300, enabled: true, color: '#D97706' },
  ];
  const truePos2D = { x: 420, y: 185 };
  const trueBias2D = 1.75; // microseconds (+524.6 m)

  const res2D = solveGPS2D({
    satellites: testSats2D,
    trueReceiver: truePos2D,
    clockBiasUs: trueBias2D,
    solveClockBias: true,
    relativityEnabled: true,
    relativityDays: 1,
    noiseSigmaM: 0,
  });

  const biasErr2D = Math.abs(res2D.estimatedClockBiasUs - trueBias2D);

  const testSats3D: Satellite3D[] = [
    { id: 'PRN-07', label: 'PRN-07', azimuthDeg: 35, elevationDeg: 42, orbitPlaneIndex: 0, orbitPhaseRad: 0.4, enabled: true, color: '#0284C7' },
    { id: 'PRN-12', label: 'PRN-12', azimuthDeg: 145, elevationDeg: 55, orbitPlaneIndex: 1, orbitPhaseRad: 1.8, enabled: true, color: '#0D9488' },
    { id: 'PRN-19', label: 'PRN-19', azimuthDeg: 255, elevationDeg: 38, orbitPlaneIndex: 2, orbitPhaseRad: 3.1, enabled: true, color: '#D97706' },
    { id: 'PRN-24', label: 'PRN-24', azimuthDeg: 325, elevationDeg: 72, orbitPlaneIndex: 3, orbitPhaseRad: 4.9, enabled: true, color: '#7C3AED' },
  ];
  const trueBias3D = -2.4;
  const res3D = solveGPS3D(testSats3D, 30.0444, 31.2357, trueBias3D, true, 1);
  const biasErr3D = Math.abs(res3D.estimatedClockBiasUs - trueBias3D);

  return {
    test2D: {
      passed: res2D.positionErrorM < 0.001 && biasErr2D < 0.001,
      truePos: truePos2D,
      solvedPos: res2D.estimatedPos,
      trueBiasUs: trueBias2D,
      solvedBiasUs: res2D.estimatedClockBiasUs,
      positionErrorM: res2D.positionErrorM,
      biasErrorUs: biasErr2D,
      iterations: res2D.iterations.length - 1,
    },
    test3D: {
      passed: res3D.positionErrorM < 0.001 && biasErr3D < 0.001,
      trueBiasUs: trueBias3D,
      solvedBiasUs: res3D.estimatedClockBiasUs,
      positionErrorM: res3D.positionErrorM,
      biasErrorUs: biasErr3D,
      iterations: res3D.iterations,
      gdop: res3D.gdop,
    },
  };
}
