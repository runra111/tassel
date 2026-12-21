// Seeded uniform numbers and one fixed table of draws per future.
// Every offer and every what-if run reads the same row for future i, so two
// runs differ only because of the assumption that changed (common random numbers).

export function sfc32(seed) {
  let a = 0x9e3779b9 ^ seed, b = 0x243f6a88 + seed | 0, c = 0xb7e15162, d = 1;
  const next = () => {
    const t = (a + b | 0) + d | 0;
    d = d + 1 | 0;
    a = b ^ b >>> 9;
    b = c + (c << 3) | 0;
    c = (c << 21 | c >>> 11) + t | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 20; i++) next();
  return next;
}

// Standard normal quantile, P. J. Acklam's rational approximation (|rel err| < 1.2e-9).
const A = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
const B = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
const C = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
const D = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
export function normInv(p) {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
  }
  if (p > 0.97575) return -normInv(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) * q / (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1);
}

// Normal CDF, W. J. Cody style series/continued fraction, good to ~1e-13.
export function normCdf(x) {
  const z = Math.abs(x);
  let p;
  if (z > 38) p = 0;
  else if (z < 3) {
    let s = z, t = z;
    for (let k = 1; k < 200 && t > 1e-17 * s; k++) { t *= z * z / (2 * k + 1); s += t; }
    p = 0.5 - s * Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  } else {
    let f = 0;
    for (let k = 60; k > 0; k--) f = k / (z + f);
    p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) / (z + f);
  }
  return x > 0 ? 1 - p : p;
}

export const MAX_YEARS = 7, MAX_TERMS = 14, MAX_OFFERS = 3;
// Columns of the table. Shared by all offers: the same student, the same economy.
export const COL = { level: 0, extra: 1, drift: 2, noise: 16, home: 30, fx: 37, work: 44, offer: 58 };
const PER_OFFER = 7 + 7 + 6; // tuition growth, local prices, unknown facts
export const OFF = { tuition: 0, price: 7, fact: 14 };
export const WIDTH = COL.offer + MAX_OFFERS * PER_OFFER;
export const offerCol = slot => COL.offer + slot * PER_OFFER;

export function drawTable(n, seed = 2027) {
  const u = sfc32(seed), z = new Float64Array(n * WIDTH);
  const uniform = new Uint8Array(WIDTH);
  for (let k = 0; k < MAX_TERMS; k++) uniform[COL.work + k] = 1;
  for (let s = 0; s < MAX_OFFERS; s++) for (let f = 0; f < 6; f++) uniform[offerCol(s) + OFF.fact + f] = 1;
  for (let i = 0, o = 0; i < n; i++) for (let c = 0; c < WIDTH; c++, o++) {
    const x = (Math.floor(u() * 4294967296) + 0.5) / 4294967296;
    z[o] = uniform[c] ? x : normInv(x);
  }
  return { n, z };
}
