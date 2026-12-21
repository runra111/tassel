import { EXAMPLES, SHELF } from '../data/examples.js';
import { drawTable } from '../engine/random.js';
import { simulate, GPA_SPREAD } from '../engine/simulate.js';
import { summarise } from '../engine/measure.js';
const n = 50000, T = drawTable(n, 4), cases = [];
for (const k in EXAMPLES) [...EXAMPLES[k].offers, ...SHELF[k]].forEach((o, i) => {
  const student = EXAMPLES[k].student, s = summarise(simulate(student, o, i, T));
  cases.push({ student, offer: o, result: { ...s, planned: s.shares[0] } });
});
console.log(JSON.stringify({ n, spread: GPA_SPREAD, cases }));
