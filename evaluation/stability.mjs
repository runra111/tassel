// How much do the answers move if the random numbers change? 20 seeds, 10,000 futures each.
import { writeFileSync } from 'node:fs';
import { EXAMPLES } from '../data/examples.js';
import { drawTable } from '../engine/random.js';
import { simulate } from '../engine/simulate.js';
import { summarise } from '../engine/measure.js';
import { sensitivity, questions } from '../engine/decide.js';
const sd = a => { const m = a.reduce((x, y) => x + y) / a.length; return [m, Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1))]; };
const out = { futures: 10000, seeds: 20, examples: {} };
for (const k of ['us', 'nl']) {
  const { student, offers } = EXAMPLES[k], S = offers.map(() => ({ mean: [], tail: [], short: [] })), gap = [], lead = [], tailLead = [], first = [], flip = [], voi = [], flipKey = [];
  for (let s = 1; s <= out.seeds; s++) {
    const T = drawTable(10000, s), R = offers.map((o, i) => summarise(simulate(student, o, i, T)));
    R.forEach((r, i) => { S[i].mean.push(r.mean); S[i].tail.push(r.tail); S[i].short.push(r.short); });
    gap.push(R[0].mean - R[1].mean); lead.push(R[0].mean < R[1].mean ? 0 : 1); tailLead.push(R[0].tail < R[1].tail ? 0 : 1);
    const w = sensitivity(student, offers, T, 'mean'), g = w.rows.find(r => r.key === (k === 'us' ? 'gpa' : 'living')); if (g?.flip) flip.push(g.flip.v); flipKey.push(`${w.rows[0].key}/${w.rows[0].who}`);
    const q = questions(student, offers, T, 'mean').rows[0]; first.push(`${q.offer}:${q.fact}`); voi.push(q.value);
  }
  const r3 = a => sd(a).map(v => +v.toPrecision(4)), tally = a => Object.fromEntries([...new Set(a)].map(v => [v, a.filter(x => x === v).length]));
  out.examples[k] = { offers: offers.map((o, i) => ({ name: o.name, mean: r3(S[i].mean), tail: r3(S[i].tail), short: r3(S[i].short) })), meanGap: r3(gap), cheaperOnAverage: tally(lead), milderBadCase: tally(tailLead), flipPoint: { of: k === 'us' ? 'gpa' : 'living, first offer', value: r3(flip), found: flip.length }, closestFlip: tally(flipKey), firstQuestion: tally(first), valueOfFirstQuestion: r3(voi) };
}
writeFileSync('evaluation/stability.json', JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out.examples));
