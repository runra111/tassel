// The simulator against cases with an exact answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawTable, normInv, normCdf, sfc32, WIDTH } from '../engine/random.js';
import { simulate, gpaCentre, cappedMean, GPA_SPREAD, annuity, quoted } from '../engine/simulate.js';
import { summarise, tailMean, quantile, mean, CRITERIA, blend } from '../engine/measure.js';
import { sensitivity, questions } from '../engine/decide.js';
import { EXAMPLES, SHELF, SOURCES, BLANK_OFFER } from '../data/examples.js';

const N = 40000, T = drawTable(N, 11);
const me = { currency: 'X', gpa: 3.2, gpaMax: 4, sure: 'none', swing: 1, savings: 0, family: 0, familyIndexed: false, inflMean: 0, inflSd: 0 };
const flat = { ...BLANK_OFFER, currency: 'X', years: 4, tuition: 1000, growthMean: 0, growthSd: 0, living: 50, months: 10, other: 20, extraProb: 0, workMonth: 0, facts: { fixedPrice: 0, regain: 0, warning: 0, extraCovered: 0, dorm: 1, direct: 1 } };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, exact ${b}, allowed ${tol}`);
const share = (r, f) => { let k = 0; for (let i = 0; i < r.n; i++) if (f(i)) k++; return k / r.n; };
const se4 = (p, n = N) => 4 * Math.sqrt(p * (1 - p) / n) + 1e-12;

test('normal quantile and distribution invert each other', () => {
  for (const p of [1e-6, .001, .024, .2, .5, .77, .999]) near(normCdf(normInv(p)), p, 1e-8);
  near(normCdf(1.959963984540054), .975, 1e-12);
  near(normCdf(4), 0.9999683287581669, 1e-12);
});
test('same seed gives the same futures, another seed does not', () => {
  const a = drawTable(50, 5), b = drawTable(50, 5), c = drawTable(50, 6);
  assert.deepEqual(a.z, b.z); assert.notDeepEqual(a.z, c.z); assert.equal(a.z.length, 50 * WIDTH);
});
test('with no uncertainty the cost is plain multiplication', () => {
  const r = simulate(me, flat, 0, T, { n: 50 });
  for (let i = 0; i < 50; i++) near(r.cost[i], 4 * (1000 + 500 + 20), 1e-9);
  assert.equal(quoted(me, flat), 6080);
});
test('tuition growth: exact geometric sum, mean and variance', () => {
  const g = .07, sd = .05, base = { ...flat, living: 0, other: 0 };
  near(simulate(me, { ...base, growthMean: g }, 0, T, { n: 5 }).cost[0], 1000 * ((1 + g) ** 4 - 1) / g, 1e-9);
  const r = simulate(me, { ...base, growthMean: g, growthSd: sd, years: 2 }, 0, T);
  // cost = 1000 (2 + G), G normal
  near(mean(r.cost), 2070, 4 * 50 / Math.sqrt(N));
  let v = 0; for (const c of r.cost) v += (c - 2070) ** 2; near(Math.sqrt(v / N), 50, 4 * 50 / Math.sqrt(2 * N));
});
test('grant loss at the first check is a normal probability', () => {
  const o = { ...flat, years: 1, grantType: 'full', gpaMin: 3, check: 'term' };
  const S = Math.hypot(GPA_SPREAD.level.none, GPA_SPREAD.drift, GPA_SPREAD.term), c = gpaCentre(3.2, S, 4);
  const p = normCdf((3 - c) / S);
  const r = simulate(me, o, 0, T); near(share(r, i => r.lost[i] > 0), p, se4(p));
});
test('grant loss at a yearly check: variance of a two-term average, no cap', () => {
  // The cap is moved out of reach so the average of two terms is exactly normal.
  const s = { ...me, gpaMax: 40, gpa: 20, swing: .1, levelSd: .03 }, k = 10; // spreads scale with gpaMax / 4
  const L = k * .03, D = k * .1 * GPA_SPREAD.drift, E = k * .1 * GPA_SPREAD.term, rho = GPA_SPREAD.rho;
  const sd = Math.sqrt(L * L + D * D * (1 + rho) / 2 + E * E / 2), p = normCdf((19.8 - 20) / sd);
  const r = simulate(s, { ...flat, years: 2, grantType: 'full', gpaMin: 19.8, check: 'year' }, 0, T);
  near(share(r, i => r.lost[i] === 2), p, se4(p)); near(share(r, i => r.lost[i] > 0), p, se4(p));
});
test('the average the student types is the average the model produces', () => {
  for (const g of [2.5, 3.2, 3.8]) {
    const S = Math.hypot(GPA_SPREAD.level.none, GPA_SPREAD.drift, GPA_SPREAD.term);
    near(cappedMean(gpaCentre(g, S, 4), S, 4), g, 1e-9);
    const r = simulate({ ...me, gpa: g }, { ...flat, years: 1 }, 0, T, { keep: N });
    let s = 0; for (let i = 0; i < N; i++) s += r.gpaPath[i * 14]; near(s / N, g, 4 * S / Math.sqrt(N) + .002);
  }
});
test('an extra year happens with the probability given, and costs a year', () => {
  const r = simulate(me, { ...flat, extraProb: .3 }, 0, T);
  near(share(r, i => r.cls[i] & 2), .3, se4(.3));
  for (let i = 0; i < 200; i++) near(r.cost[i], (r.cls[i] & 2 ? 5 : 4) * 1520, 1e-9);
});
test('running out of money under a random exchange rate is a lognormal probability', () => {
  const o = { ...flat, currency: 'Y', fx: 1, fxDrift: .05, fxVol: .2, priceMean: 0, priceSd: 0, years: 2, tuition: 1000, living: 0, other: 0 };
  // One lump that covers year one and 1,200 of year two. Year two costs 1000 X.
  const r = simulate({ ...me, savings: 2200 }, o, 0, T), p = 1 - normCdf((Math.log(1.2) - .05) / .2);
  near(share(r, i => r.short[i] > 0), p, se4(p));
  near(mean(r.cost), 1000 + 1000 * Math.exp(.05 + .02), 4 * 1000 * .23 / Math.sqrt(N));
});
test('work income is a coin per term', () => {
  const o = { ...flat, years: 1, tuition: 0, living: 10, other: 0, workMonth: 10, workProb: .6 };
  const r = simulate(me, o, 0, T); near(share(r, i => r.short[i] === 0), .36, se4(.36));
});
test('loan: interest while studying, then the annuity formula, checked month by month', () => {
  const o = { ...flat, years: 1, tuition: 1000, living: 0, other: 0, loanRate: .12, loanLimit: 5000, loanYears: 5, loanAccrues: true };
  const r = simulate(me, o, 0, T, { n: 1, real: false });
  const start = 500 * (1 + .12 * 1.5) + 500 * (1 + .12 * 1), pay = start / annuity(.01, 60);
  near(r.pay[0], pay, 1e-9); near(r.cost[0], 60 * pay, 1e-9);
  let b = start; for (let m = 0; m < 60; m++) b = b * 1.01 - r.pay[0]; near(b, 0, 1e-8);
  const free = simulate(me, { ...o, loanAccrues: false, loanRate: 0 }, 0, T, { n: 1 }); near(free.cost[0], 1000, 1e-9);
});
test("today's money: when everything grows with prices the cost does not move", () => {
  const s = { ...me, inflMean: .1, inflSd: 0 };
  near(simulate(s, { ...flat, growthMean: .1 }, 0, T, { n: 1 }).cost[0], 6080, 1e-8);
  const o = { ...flat, years: 1, tuition: 1000, living: 0, other: 0, loanRate: .1, loanLimit: 5000, loanYears: 5, loanAccrues: false };
  const pay = 1000 / annuity(.1 / 12, 60), j = 1.1 ** (1 / 12) - 1;
  near(simulate(s, o, 0, T, { n: 1 }).cost[0], pay * annuity(j, 60) / Math.sqrt(1.1), 1e-8);
});
test('missing money is counted once and only once', () => {
  const r = simulate({ ...me, savings: 3000 }, flat, 0, T, { n: 1 });
  assert.equal(r.short[0], 4); near(r.gap[0], 3080, 1e-9);
});
test('grant rules: warning helps, a second chance helps, order holds future by future', () => {
  const o = { ...flat, grantType: 'percent', grantValue: 100, gpaMin: 3, check: 'term' };
  const f = x => simulate(me, o, 0, T, { force: { regain: 0, warning: 0, ...x } });
  const hard = f({}), warn = f({ warning: 1 }), back = f({ regain: 1 });
  for (let i = 0; i < N; i++) { assert.ok(warn.cost[i] <= hard.cost[i] + 1e-9); assert.ok(back.cost[i] <= hard.cost[i] + 1e-9); }
  assert.ok(mean(warn.cost) < mean(hard.cost));
});
test('tail average and quantiles on known data', () => {
  const x = Float64Array.from({ length: 100 }, (_, i) => i + 1);
  near(tailMean(x), 95.5, 1e-12); near(quantile(x, .5), 50.5, 1e-12);
  near(tailMean(x, .9, new Float64Array(100).fill(.01)), 95.5, 1e-9);
  near(tailMean(Float64Array.from([1, 2, 3])), 3, 1e-12);
});
test('error shrinks like one over the square root of the number of futures', () => {
  const { student, offers } = EXAMPLES.us, sizes = [250, 1000, 4000], reps = 60;
  const sd = sizes.map(n => { const m = []; for (let k = 0; k < reps; k++) m.push(mean(simulate(student, offers[0], 0, drawTable(n, 1000 + k)).cost)); const a = mean(m); return Math.sqrt(mean(m.map(v => (v - a) ** 2))); });
  const slope = Math.log(sd[2] / sd[0]) / Math.log(sizes[2] / sizes[0]);
  near(slope, -.5, .15, 'slope');
  near(sd[1] / summarise(simulate(student, offers[0], 0, drawTable(1000, 3))).seMean, 1, .3, 'reported standard error');
});
test('value of an answer: hand-computed two-offer case', () => {
  // A costs 6080 with a dorm place, 6080 + 3 years * 10 months * 100 = 9080 without. B costs 7000.
  const A = { ...flat, dormExtra: 100, facts: { ...flat.facts, dorm: .5 } }, B = { ...flat, tuition: 1230 };
  const q = questions(me, [A, B], T, 'mean', { n: 500 }).rows;
  assert.equal(q.length, 1); near(q[0].yes, 6080, 1e-6); near(q[0].no, 9080, 1e-6);
  near(q[0].value, 7000 - (.5 * 6080 + .5 * 7000), 1e-6);
  assert.equal(q[0].pickNow, 1); assert.equal(q[0].pickYes, 0); assert.equal(q[0].pickNo, 1);
});
test('information is never worth less than nothing, for every criterion', () => {
  for (const k in EXAMPLES) for (const c in CRITERIA) for (const r of questions(EXAMPLES[k].student, EXAMPLES[k].offers, T, c, { n: 2000 }).rows) {
    assert.ok(r.value >= 0); const o = EXAMPLES[k].offers[r.offer];
    assert.ok(blend(c, simulate(EXAMPLES[k].student, o, r.offer, T, { n: 2000, force: { [r.fact]: 1 } }), simulate(EXAMPLES[k].student, o, r.offer, T, { n: 2000, force: { [r.fact]: 0 } }), r.p) >= r.p * r.yes + (1 - r.p) * r.no - 1e-6);
  }
});
test('switch point: exact when the costs are straight lines', () => {
  // A = 4(1000 + 10 L + 20), B = 4(1000 + 500 + 20 + 80): equal at L = 58.
  const B = { ...flat, other: 100 };
  const s = sensitivity(me, [flat, B], T, 'mean', { n: 20 }), row = s.rows.find(r => r.who === 0 && r.key === 'living');
  assert.equal(s.lead, 0); near(row.flip.v, 58, .05); assert.equal(row.flip.to, 1);
});
test('every number in the examples has a source or is marked as an assumption', () => {
  for (const k in EXAMPLES) { const all = [EXAMPLES[k].student, ...EXAMPLES[k].offers, ...SHELF[k]]; for (const o of all) for (const v of Object.values(o.src).flat()) assert.ok(SOURCES[v], v); }
  for (const s of Object.values(SOURCES)) assert.match(s.url, /^https:\/\//);
});
