import { drawTable } from '../engine/random.js';
import { simulate } from '../engine/simulate.js';
import { summarise } from '../engine/measure.js';
import { sensitivity, questions } from '../engine/decide.js';

const N = 10000, KEEP = 2400;
let table = null, latest = 0;
const rest = () => new Promise(r => setTimeout(r));

onmessage = async ({ data: m }) => {
  latest = m.id;
  try {
    table ||= drawTable(N);
    const runs = m.offers.map((o, i) => simulate(m.student, o, i, table, { keep: KEEP, real: m.real }));
    const stats = runs.map(summarise), threads = runs.map(r => ({
      path: r.path, gpa: r.gpaPath, keep: r.keep, cls: r.cls.slice(0, KEEP), lost: r.lost.slice(0, KEEP), len: r.len.slice(0, KEEP),
      short: r.short.slice(0, KEEP), gap: r.gap.slice(0, KEEP), pay: r.pay.slice(0, KEEP), cost: r.cost.slice(0, KEEP),
    }));
    postMessage({ id: m.id, kind: 'futures', stats, threads }, threads.flatMap(t => [t.path.buffer, t.gpa.buffer]));
    await rest(); if (latest !== m.id) return;
    const ask = questions(m.student, m.offers, table, m.criterion, { real: m.real });
    await rest(); if (latest !== m.id) return;
    const switches = m.offers.length > 1 ? sensitivity(m.student, m.offers, table, m.criterion, { real: m.real }) : null;
    postMessage({ id: m.id, kind: 'decide', ask, switches });
  } catch (e) { postMessage({ id: m.id, kind: 'error', message: String(e && e.message || e) }); }
};
