// Two questions on top of the simulator:
// 1. Which single assumption, if it were different, would change the ranking?
// 2. Which answer from a university is worth the most before you choose?
import { simulate, liveFacts, FACTS } from './simulate.js';
import { CRITERIA, blend } from './measure.js';

const get = (o, k) => o[k], put = (o, k, v) => ({ ...o, [k]: v });
export const argmin = a => a.reduce((b, v, i) => v < a[b] - 1e-9 * Math.abs(a[b]) ? i : b, 0);

/** Assumptions worth sweeping, with the range each one is tried over. */
export function levers(student, offers) {
  const L = [], cap = student.gpaMax || 4, k = cap / 4;
  const add = (who, key, lo, hi) => { const base = who < 0 ? get(student, key) : get(offers[who], key); if (hi > lo) L.push({ who, key, lo: Math.min(lo, base), hi: Math.max(hi, base), base }); };
  if (offers.some(o => o.grantType !== 'none' && o.gpaMin > 0)) add(-1, 'gpa', Math.max(0, student.gpa - .6 * k), Math.min(.98 * cap, student.gpa + .6 * k));
  add(-1, 'family', student.family * .5, student.family * 1.5);
  add(-1, 'inflMean', Math.max(0, student.inflMean - .04), student.inflMean + .06);
  offers.forEach((o, i) => {
    if (o.tuition > 0 && (o.facts?.fixedPrice ?? 0) < 1) add(i, 'growthMean', Math.max(0, o.growthMean - .05), o.growthMean + .1);
    add(i, 'extraProb', 0, Math.min(1, o.extraProb + .4));
    add(i, 'living', o.living * .7, o.living * 1.4);
    if (o.workMonth > 0) add(i, 'workProb', 0, 1);
    if (o.currency !== student.currency) add(i, 'fxDrift', o.fxDrift - .1, o.fxDrift + .1);
    if (o.loanLimit > 0) add(i, 'loanRate', Math.max(0, o.loanRate - .05), o.loanRate + .08);
  });
  return L;
}

export function sensitivity(student, offers, table, criterion, opts = {}) {
  const n = opts.n || 4000, real = opts.real, C = CRITERIA[criterion], grid = opts.grid || 9;
  const raw = (s, o, i, m = n) => C(simulate(s, o, i, table, { n: m, real }));
  // What-if runs use fewer futures. Each is shifted by the difference between the
  // full run and the short run of the unchanged offer, so both agree at the base.
  const base = offers.map((o, i) => raw(student, o, i, table.n)), shift = offers.map((o, i) => base[i] - raw(student, o, i));
  const score = (s, o, i) => raw(s, o, i) + shift[i], lead = argmin(base);
  const all = L => v => {
    const S = L.who < 0 ? offers.map((o, i) => score(put(student, L.key, v), o, i)) : base.map((b, i) => i === L.who ? score(student, put(offers[i], L.key, v), i) : b);
    return { S, lead: argmin(S) };
  };
  const rows = levers(student, offers).map(L => {
    const f = all(L), pts = [];
    for (let g = 0; g < grid; g++) { const v = L.lo + (L.hi - L.lo) * g / (grid - 1); const q = f(v); pts.push({ v, ...q }); }
    pts.push({ v: L.base, S: base, lead }); pts.sort((a, b) => a.v - b.v);
    // Refine every change of leader by bisection.
    const cuts = [];
    for (let j = 1; j < pts.length; j++) if (pts[j].lead !== pts[j - 1].lead) {
      let a = pts[j - 1].v, b = pts[j].v; const from = pts[j - 1].lead;
      for (let q = 0; q < 9; q++) { const m = (a + b) / 2; f(m).lead === from ? a = m : b = m; }
      cuts.push({ v: (a + b) / 2, from, to: pts[j].lead });
    }
    const flip = cuts.map(c => c.v < L.base ? { v: c.v, to: c.from } : { v: c.v, to: c.to }).filter(c => c.to !== lead).sort((a, b) => Math.abs(a.v - L.base) - Math.abs(b.v - L.base))[0] || null;
    const own = L.who < 0 ? lead : L.who, vals = pts.map(p => p.S[own]);
    return { ...L, pts, cuts, flip, reach: flip ? Math.abs(flip.v - L.base) / (L.hi - L.lo) : Infinity, swing: Math.max(...vals) - Math.min(...vals), swingOf: own };
  });
  rows.sort((a, b) => a.reach - b.reach || b.swing - a.swing);
  return { base, lead, rows };
}

/**
 * Expected value of perfect information about one yes/no fact:
 *   min over offers of score(not knowing)  -  average over answers of min over offers of score(knowing).
 * Never negative for these criteria: all three are concave in the mixture of futures.
 */
export function questions(student, offers, table, criterion, opts = {}) {
  const n = opts.n || 10000, real = opts.real, C = CRITERIA[criterion];
  const base = offers.map((o, i) => C(simulate(student, o, i, table, { n, real })));
  const rows = [];
  offers.forEach((o, i) => {
    const live = liveFacts(o);
    for (const f of FACTS) {
      const p = o.facts?.[f] ?? 1;
      if (!live[f] || p <= 0 || p >= 1) continue;
      const yes = simulate(student, o, i, table, { n, real, force: { [f]: 1 } }), no = simulate(student, o, i, table, { n, real, force: { [f]: 0 } });
      const y = C(yes), q = C(no), mix = blend(criterion, yes, no, p);
      const others = Math.min(Infinity, ...base.filter((_, j) => j !== i));
      const now = Math.min(mix, others), value = Math.max(0, now - (p * Math.min(y, others) + (1 - p) * Math.min(q, others)));
      const pick = v => argmin(base.map((b, j) => j === i ? v : b));
      rows.push({ offer: i, fact: f, p, yes: y, no: q, mix, value, swing: Math.abs(y - q), pickNow: pick(mix), pickYes: pick(y), pickNo: pick(q) });
    }
  });
  const tiny = 1e-9 * Math.max(1, ...base);
  rows.forEach(r => { if (r.value < tiny) r.value = 0; });
  rows.sort((a, b) => b.value - a.value || b.swing - a.swing);
  return { base, rows };
}
