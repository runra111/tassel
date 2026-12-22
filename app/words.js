// The sentences. Kept apart from the drawing code so they can be read in one go.
import { money, pct } from './format.js';

export const brief = name => name.split(',')[0].trim();
export const GROUP_NAME = ['As planned', 'Grant lost', 'Longer than planned', 'Grant lost and longer'];
export const BETTER = { mean: 'has the lower average cost', tail: 'has the milder bad case', short: 'is less likely to run out of money' };

const LABEL = {
  gpa: 'Your grade average', family: 'What your family adds a year', inflMean: 'How fast prices rise at home', growthMean: 'How fast tuition rises', extraProb: 'The chance of an extra year',
  living: 'Living costs a month', workProb: 'The chance of having a job in a term', fxDrift: 'How fast the currency gets dearer', loanRate: 'Loan interest',
};
export const leverName = r => LABEL[r.key];
export const leverValue = (r, v, cur) => r.key === 'gpa' ? v.toFixed(2) : r.key === 'family' || r.key === 'living' ? money(v, cur) : `${(v * 100).toFixed(Math.abs(v) < .2 && v % .01 ? 1 : 0)}%`;

export const QUESTION = {
  fixedPrice: 'Is my tuition fixed for every year of the programme?',
  regain: 'If I lose the grant after a bad term, can I win it back?',
  warning: 'Do I get a warning term before the grant is taken away?',
  extraCovered: 'Does the grant still pay if I need an extra year?',
  dorm: 'Is a dorm place mine for all years, or only the first?',
  direct: 'Can I start the first year directly, without a foundation year?',
};
export const SAID = { fixedPrice: 'tuition is fixed', regain: 'a lost grant can be won back', warning: 'there is a warning term', extraCovered: 'the grant covers an extra year', dorm: 'the dorm place is yours for all years', direct: 'you can start directly' };

export function headline(offers, stats, cur) {
  const n = offers.map(o => brief(o.name)), dup = new Set(n).size < n.length, name = i => dup ? offers[i].name : n[i];
  if (offers.length === 1) {
    const s = stats[0]; return [`You were quoted ${money(s.quoted, cur)}. The average future costs ${money(s.mean, cur)}.`, `In the worst tenth of futures it costs ${money(s.tail, cur)}.`];
  }
  const by = f => stats.map((_, i) => i).sort((a, b) => f(stats[a]) - f(stats[b]));
  const paper = by(s => s.quoted), a = paper[0], rest = paper.slice(1), tail = by(s => s.tail), avg = by(s => s.mean);
  const list = avg.map(i => `${name(i)} ${money(stats[i].mean, cur)}`).join(', '), sub = `Average over 10,000 futures each: ${list}.`;
  const d = (x, y, f) => money(Math.abs(f(stats[x]) - f(stats[y])), cur);
  const same = (x, y, f) => money(f(stats[x]), cur) === money(f(stats[y]), cur);
  if (rest.every(i => same(a, i, s => s.quoted))) {
    if (rest.every(i => same(a, i, s => s.tail))) return [`Both the quoted price and the worst tenth of futures come out level.`, sub];
    return [`The quoted prices are level. In the worst tenth of futures ${name(tail[0])} costs ${d(tail[0], tail[1], s => s.tail)} less.`, sub];
  }
  if (tail[0] !== a && !same(tail[0], a, s => s.tail)) return [`On paper ${name(a)} is ${d(a, tail[0], s => s.quoted)} cheaper. In its worst tenth of futures it costs ${d(a, tail[0], s => s.tail)} more.`, sub];
  if (avg[0] !== a && !same(avg[0], a, s => s.mean)) return [`On paper ${name(a)} is ${d(a, avg[0], s => s.quoted)} cheaper. On average it costs ${d(a, avg[0], s => s.mean)} more.`, sub];
  if (rest.length > 1) return [`${name(a)} is ${d(a, rest[0], s => s.quoted)} cheaper on paper than ${name(rest[0])}. In the worst tenth of futures it is still ${d(tail[0], tail[1], s => s.tail)} cheaper than ${name(tail[1])}.`, sub];
  return [`${name(a)} is ${d(a, rest[0], s => s.quoted)} cheaper on paper, and ${d(a, rest[0], s => s.tail)} cheaper in the worst tenth of futures.`, sub];
}

const TERM = t => `term ${t}`;
/** What happened in one future, in order. */
export function story(set, i, o, cur) {
  const ev = [], len = set.len[i], lost = set.lost[i], sh = set.short[i];
  if (lost) ev.push([lost, o.gpaMin > 0 ? `Average falls to ${set.gpa[i * 14 + lost - 1].toFixed(2)}, grant ends` : 'Grant ends', 1]);
  if (len > o.years * 2) ev.push([o.years * 2 + .5, `${len - o.years * 2 > 2 ? 'Two extra years' : 'One extra year'}`, 2]);
  if (sh) ev.push([sh, `Money runs out, ${money(set.gap[i], cur)} short in all`, 'x']);
  ev.sort((a, b) => a[0] - b[0]);
  return ev.map(([t, text, k]) => ({ when: `After ${TERM(Math.floor(t))}`, text, k }));
}
export const chance = p => pct(p);
