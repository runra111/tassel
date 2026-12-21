// Turning futures into statements a person can use.
import { MAX_TERMS } from './random.js';

export const quantile = (sorted, p) => {
  const h = (sorted.length - 1) * p, k = Math.floor(h);
  return k + 1 < sorted.length ? sorted[k] + (h - k) * (sorted[k + 1] - sorted[k]) : sorted[k];
};

/** Average of the worst (1 - a) share. `w` optionally weights the values. */
export function tailMean(x, a = 0.9, w = null) {
  if (!w) {
    const s = Float64Array.from(x).sort(), m = s.length * (1 - a), whole = Math.floor(m + 1e-9), part = m - whole;
    let t = 0;
    for (let k = 0; k < whole; k++) t += s[s.length - 1 - k];
    if (part > 1e-9) t += part * s[s.length - 1 - whole];
    return t / m;
  }
  const idx = Uint32Array.from(x, (_, i) => i).sort((p, q) => x[q] - x[p]);
  let all = 0; for (const v of w) all += v;
  let left = all * (1 - a), t = 0; const m = left;
  for (const i of idx) { const u = Math.min(left, w[i]); t += u * x[i]; left -= u; if (left <= 1e-12) break; }
  return t / m;
}
export const mean = x => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; return s / x.length; };

export function summarise(r) {
  const s = Float64Array.from(r.cost).sort(), n = r.n, m = mean(r.cost);
  let v = 0; for (let i = 0; i < n; i++) v += (r.cost[i] - m) ** 2;
  const shares = [0, 0, 0, 0], shortBy = new Float64Array(MAX_TERMS + 1), lostBy = new Float64Array(MAX_TERMS + 1), at = new Float64Array(MAX_TERMS + 1);
  let ran = 0, lost = 0, gap = 0, owe = 0; const pays = [];
  for (let i = 0; i < n; i++) {
    shares[r.cls[i]]++;
    if (r.short[i]) { ran++; gap += r.gap[i]; shortBy[r.short[i]]++; }
    if (r.lost[i]) { lost++; lostBy[r.lost[i]]++; }
    if (r.pay[i] > 0) { owe++; pays.push(r.pay[i]); }
    for (let t = 1; t <= r.len[i]; t++) at[t]++;
  }
  for (let t = 1; t <= MAX_TERMS; t++) { shortBy[t] += shortBy[t - 1]; lostBy[t] += lostBy[t - 1]; }
  pays.sort((a, b) => a - b);
  const p = ran / n;
  return {
    n, quoted: r.quoted, planned: r.planned, last: r.last, mean: m, seMean: Math.sqrt(v / (n - 1) / n),
    p05: quantile(s, .05), p10: quantile(s, .1), p25: quantile(s, .25), p50: quantile(s, .5), p75: quantile(s, .75), p90: quantile(s, .9), p95: quantile(s, .95), tail: tailMean(s),
    short: p, seShort: Math.sqrt(p * (1 - p) / n), gapWhenShort: ran ? gap / ran : 0,
    lost: lost / n, shares: shares.map(k => k / n), shortBy: Array.from(shortBy, k => k / n), lostBy: Array.from(lostBy, k => k / n), studying: Array.from(at, k => k / n),
    borrow: owe / n, payMedian: pays.length ? quantile(pays, .5) : 0, payHigh: pays.length ? quantile(pays, .9) : 0,
  };
}

/** The three things a student can choose to care about most. Lower is better in all of them. */
export const CRITERIA = {
  mean: r => mean(r.cost),
  tail: r => tailMean(r.cost),
  short: r => { let k = 0; for (let i = 0; i < r.n; i++) if (r.short[i]) k++; return k / r.n; },
};
/** Same criteria for "yes with probability p, otherwise no". */
export function blend(criterion, yes, no, p) {
  if (criterion !== 'tail') return p * CRITERIA[criterion](yes) + (1 - p) * CRITERIA[criterion](no);
  const x = new Float64Array(yes.n + no.n), w = new Float64Array(x.length);
  x.set(yes.cost); x.set(no.cost, yes.n); w.fill(p / yes.n, 0, yes.n); w.fill((1 - p) / no.n, yes.n);
  return tailMean(x, .9, w);
}
