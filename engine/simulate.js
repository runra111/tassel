// One offer, n futures. Money is tracked term by term (two terms a year) in the
// student's home currency. The model is described in docs/MODEL.md.
import { COL, OFF, WIDTH, MAX_TERMS, MAX_YEARS, offerCol, normCdf, normInv } from './random.js';

// Spread of term GPAs, fitted to 48,521 student records (calibration/result.json).
export const GPA_SPREAD = {
  level: { none: 0.3127, term: 0.2619, year: 0.2482 },
  drift: 0.3608, rho: 0.7934, term: 0.3152,
  extraCorr: -0.2312,
};
export const FACTS = ['fixedPrice', 'regain', 'warning', 'extraCovered', 'dorm', 'direct'];

// Expected value of min(cap, N(mu, s²)).
export const cappedMean = (mu, s, cap) => {
  if (s <= 0) return Math.min(cap, mu);
  const d = (cap - mu) / s, pdf = Math.exp(-d * d / 2) / Math.sqrt(2 * Math.PI);
  return mu * normCdf(d) - s * pdf + cap * (1 - normCdf(d));
};
// The student types the average they expect. Term GPAs cannot pass the cap, so
// the uncapped centre has to sit a little higher to give that average.
export function gpaCentre(mean, s, cap) {
  if (s <= 0) return mean;
  const target = Math.min(mean, cap - 0.01 * cap);
  let lo = target - s, hi = cap + 6 * s;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; cappedMean(m, s, cap) < target ? lo = m : hi = m; }
  return (lo + hi) / 2;
}

export function gpaSpread(student) {
  const k = (student.gpaMax || 4) / 4, swing = student.swing ?? 1;
  return {
    level: k * (student.levelSd ?? GPA_SPREAD.level[student.sure || 'none']),
    drift: k * swing * GPA_SPREAD.drift, noise: k * swing * GPA_SPREAD.term, rho: GPA_SPREAD.rho,
  };
}

// Which unknown facts can matter for this offer at all.
export function liveFacts(o) {
  const grant = o.grantType !== 'none' && (o.grantType === 'full' || o.grantValue > 0 || o.stipend > 0);
  const lose = grant && o.gpaMin > 0;
  return {
    fixedPrice: o.tuition > 0 && (o.growthMean !== 0 || o.growthSd > 0),
    regain: lose, warning: lose, extraCovered: grant && o.extraProb > 0,
    dorm: o.dormExtra > 0, direct: true,
  };
}

export const annuity = (i, n) => i === 0 ? n : (1 - (1 + i) ** -n) / i;

/**
 * @returns per-future arrays: cost, gap, short (term in which money first runs
 * out, 0 = never), cls (0 as planned, 1 grant lost, 2 longer, 3 both), lost
 * (term after which the grant stops, 0 = kept), pay (monthly loan payment),
 * and for the first `keep` futures the running cost at every term.
 */
export function simulate(student, o, slot, table, opts = {}) {
  const n = Math.min(opts.n || table.n, table.n), Z = table.z, keep = Math.min(opts.keep || 0, n);
  const real = opts.real !== false, force = opts.force || {};
  const G = gpaSpread(student), cap = student.gpaMax || 4;
  const centre = gpaCentre(student.gpa, Math.hypot(G.level, G.drift, G.noise), cap);
  const innov = Math.sqrt(1 - G.rho * G.rho) * G.drift;
  const live = liveFacts(o), pf = FACTS.map((f, k) => live[f] ? (force[f] ?? o.facts?.[f] ?? 1) : (f === 'fixedPrice' ? 0 : 1));
  const oc = offerCol(slot), foreign = o.currency !== student.currency;
  const fx0 = foreign ? o.fx : 1, fxDrift = foreign ? o.fxDrift : 0, fxVol = foreign ? o.fxVol : 0;
  const planned = o.years * 2, extraP = o.extraProb;
  const zExtra = extraP <= 0 ? Infinity : extraP >= 1 ? -Infinity : -normInv(extraP);
  const rhoX = o.extraCorr ?? GPA_SPREAD.extraCorr, rhoY = Math.sqrt(1 - rhoX * rhoX);
  const months = o.months / 2, sWork = (o.workMonth || 0) * months;
  const granted = o.grantType !== 'none';
  const lm = (o.loanRate || 0) / 12, loanN = Math.round((o.loanYears || 0) * 12);
  const jm = real ? (1 + student.inflMean) ** (1 / 12) - 1 : 0;

  const cost = new Float64Array(n), gap = new Float64Array(n), pay = new Float64Array(n), debt = new Float64Array(n);
  const short = new Uint8Array(n), cls = new Uint8Array(n), lost = new Uint8Array(n), len = new Uint8Array(n);
  const path = keep ? new Float32Array(keep * (MAX_TERMS + 1)) : null, gpaPath = keep ? new Float32Array(keep * MAX_TERMS) : null;
  const outflow = new Float64Array(MAX_TERMS + 1);
  const T = new Float64Array(MAX_YEARS), P = new Float64Array(MAX_YEARS), H = new Float64Array(MAX_YEARS), X = new Float64Array(MAX_YEARS);
  let last = 0;

  for (let i = 0, r = 0; i < n; i++, r += WIDTH) {
    const fixed = Z[r + oc + OFF.fact] < pf[0], regain = Z[r + oc + OFF.fact + 1] < pf[1], warnTerm = Z[r + oc + OFF.fact + 2] < pf[2];
    const cover = Z[r + oc + OFF.fact + 3] < pf[3], dorm = Z[r + oc + OFF.fact + 4] < pf[4], direct = Z[r + oc + OFF.fact + 5] < pf[5];
    const zl = Z[r + COL.level];
    const longer = rhoX * zl + rhoY * Z[r + COL.extra] > zExtra;
    const lead = direct ? 0 : 2, study = planned + (longer ? 2 : 0), terms = Math.min(MAX_TERMS, lead + study);

    // Yearly price indices. Year one is what the offer letter says.
    T[0] = P[0] = H[0] = X[0] = 1;
    for (let y = 1; y < MAX_YEARS; y++) {
      const g = student.inflMean + student.inflSd * Z[r + COL.home + y];
      H[y] = H[y - 1] * (1 + (g > -0.5 ? g : -0.5));
      if (foreign) {
        const p = o.priceMean + o.priceSd * Z[r + oc + OFF.price + y];
        P[y] = P[y - 1] * (1 + (p > -0.5 ? p : -0.5));
        X[y] = X[y - 1] * Math.exp(fxDrift + fxVol * Z[r + COL.fx + y]);
      } else { P[y] = H[y]; X[y] = 1; }
      const t = o.growthMean + o.growthSd * Z[r + oc + OFF.tuition + y];
      T[y] = fixed ? 1 : T[y - 1] * (1 + (t > -0.5 ? t : -0.5));
    }

    let held = granted, warned = false, losses = 0, lostAt = 0, sum = 0, w = 0;
    let cash = student.savings, borrowed = 0, realBorrowed = 0, accrued = 0, total = 0, missing = 0, shortAt = 0, room = 0;

    for (let t = 0; t < terms; t++) {
      const y = t >> 1, s = t - lead, defl = real ? H[y] : 1;
      if (!(t & 1)) room = o.loanLimit || 0;
      const fee = o.tuition / 2 * T[y] * fx0 * X[y];
      let aid = 0;
      if (held && s >= 0 && (s < planned || cover)) {
        const g = o.grantType === 'full' ? fee : o.grantType === 'percent' ? fee * o.grantValue / 100 : Math.min(fee, o.grantValue / 2 * fx0 * X[y]);
        aid = g + (o.stipend || 0) * months * fx0 * X[y];
      }
      const living = (o.living + (!dorm && y > 0 ? o.dormExtra : 0)) * months + (o.other || 0) / 2;
      const out = fee - aid + living * P[y] * fx0 * X[y];
      const inn = student.family / 2 * (student.familyIndexed ? H[y] : 1) + (Z[r + COL.work + t] < o.workProb ? sWork * P[y] * fx0 * X[y] : 0);
      total += out / defl; outflow[t + 1] = total;
      cash += inn - out;
      if (cash < 0) {
        const d = Math.min(-cash, room);
        if (d > 0) { cash += d; room -= d; borrowed += d; realBorrowed += d / defl; if (o.loanAccrues) accrued += d * o.loanRate * ((terms - t) / 2 + 0.5); }
        if (cash < -1e-6) { missing -= cash / defl; if (!shortAt) shortAt = t + 1; }
        if (cash < 0) cash = 0;
      }

      if (s >= 0) {
        w = s === 0 ? G.drift * Z[r + COL.drift] : G.rho * w + innov * Z[r + COL.drift + s];
        let g = centre + G.level * zl + w + G.noise * Z[r + COL.noise + s];
        g = g > cap ? cap : g < 0 ? 0 : g;
        sum += g;
        if (i < keep) gpaPath[i * MAX_TERMS + t] = sum / (s + 1);
        const k = s + 1;
        if (granted && o.gpaMin > 0 && t + 1 < terms && (o.check === 'term' || (o.check === 'year' && !(k & 1)) || (o.check === 'later' && k > 1))) {
          if (sum / k < o.gpaMin - 1e-9) {
            if (held) { if (warnTerm && !warned) warned = true; else { held = false; losses++; if (!lostAt) lostAt = t + 1; } }
          } else { warned = false; if (!held && regain && losses === 1) held = true; }
        }
      } else if (i < keep) gpaPath[i * MAX_TERMS + t] = NaN;
    }

    // The loan: simple interest while studying plus six months, then level monthly payments.
    if (borrowed > 0 && loanN > 0) {
      const m = (borrowed + accrued) / annuity(lm, loanN);
      pay[i] = m / (real ? H[(terms - 1) >> 1] : 1); debt[i] = borrowed / (real ? H[(terms - 1) >> 1] : 1);
      const at = real ? H[(terms - 1) >> 1] * Math.sqrt(1 + student.inflMean) : 1;
      total += m * annuity(jm, loanN) / at - realBorrowed;
      outflow[terms] = total;
    }
    cost[i] = total; gap[i] = missing; short[i] = shortAt; lost[i] = lostAt; len[i] = terms;
    cls[i] = (lostAt ? 1 : 0) + (terms > planned ? 2 : 0);
    if (terms > last) last = terms;
    if (i < keep) for (let t = 1; t <= MAX_TERMS; t++) path[i * (MAX_TERMS + 1) + t] = t <= terms ? outflow[t] : NaN;
  }
  return { n, cost, gap, short, cls, lost, len, pay, debt, path, gpaPath, keep, last, planned, quoted: quoted(student, o) };
}

// What most people multiply: the first year's bill times the number of years.
export function quoted(student, o) {
  const fx = o.currency !== student.currency ? o.fx : 1;
  const g = o.grantType === 'full' ? o.tuition : o.grantType === 'percent' ? o.tuition * o.grantValue / 100 : o.grantType === 'amount' ? Math.min(o.tuition, o.grantValue) : 0;
  const s = o.grantType !== 'none' ? (o.stipend || 0) * o.months : 0;
  return (o.tuition - g - s + o.living * o.months + (o.other || 0)) * fx * o.years;
}
