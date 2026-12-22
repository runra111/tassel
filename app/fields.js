// One description of every input: used to draw the form, to read it, and to
// clean anything that arrives through a shared link.
import { BLANK_OFFER, EXAMPLES } from '../data/examples.js';
import { CURRENCIES } from './format.js';

const money = (label, max = 1e10, per = '') => ({ kind: 'money', label, min: 0, max, per });
const pc = (label, min, max, per = '') => ({ kind: 'percent', label, min, max, per });
const FACT = [[1, 'Yes'], [.75, 'Probably'], [.5, 'I don’t know'], [.25, 'Probably not'], [0, 'No']];
const fact = label => ({ kind: 'choice', label, options: FACT, fact: true });
const hasGrant = o => o.grantType !== 'none', tied = o => hasGrant(o) && o.gpaMin > 0, loan = o => o.loanLimit > 0;

export const STUDENT = {
  currency: { kind: 'currency', label: 'Your currency' },
  savings: money('Savings for studying'),
  family: money('Family can add', 1e10, 'a year'),
  familyIndexed: { kind: 'check', label: 'Family support rises with prices' },
  gpa: { kind: 'number', label: 'Average grade you expect', min: 0, max: 100, digits: 2 },
  gpaMax: { kind: 'choice', label: 'Grade scale', options: [[4, 'Out of 4'], [5, 'Out of 5'], [10, 'Out of 10'], [20, 'Out of 20'], [100, 'Out of 100']] },
  sure: { kind: 'choice', label: 'What is that based on?', options: [['none', 'A guess, no grades yet'], ['term', 'One term of grades'], ['year', 'A full year of grades']] },
  swing: { kind: 'choice', label: 'Grades from term to term', options: [[.6, 'Steady'], [1, 'Typical'], [1.4, 'Up and down']] },
  inflMean: pc('Prices at home rise', -.05, .6, 'a year'),
  inflSd: pc('Give or take', 0, .3),
};
export const OFFER = {
  name: { kind: 'text', label: 'Name' },
  tuition: money('Tuition, first year'),
  years: { kind: 'number', label: 'Length', min: 1, max: 5, digits: 0, per: 'years' },
  growthMean: pc('Tuition rises', -.1, .5, 'a year'),
  growthSd: pc('Give or take', 0, .3),
  'facts.fixedPrice': fact('Is tuition fixed for all years?'),
  grantType: { kind: 'choice', label: 'Grant or scholarship', options: [['none', 'None'], ['percent', 'Share of tuition'], ['amount', 'Fixed amount'], ['full', 'Full tuition']] },
  grantValue: { kind: 'grant', label: 'How much', min: 0, max: 1e10, when: o => o.grantType === 'percent' || o.grantType === 'amount' },
  stipend: { ...money('Stipend on top', 1e9, 'a month'), when: hasGrant },
  gpaMin: { kind: 'number', label: 'Grade average to keep it (0 = none)', min: 0, max: 100, digits: 2, when: hasGrant },
  check: { kind: 'choice', label: 'The average is checked', options: [['term', 'After every term'], ['year', 'Once a year'], ['later', 'Every term after year 1']], when: tied },
  'facts.warning': { ...fact('Is there a warning term first?'), when: tied },
  'facts.regain': { ...fact('Can you win it back once?'), when: tied },
  'facts.extraCovered': { ...fact('Does it cover an extra year?'), when: hasGrant },
  living: money('Living costs', 1e9, 'a month'),
  months: { kind: 'number', label: 'Months paid for', min: 1, max: 12, digits: 0, per: 'a year' },
  other: money('Books, travel, one-off fees', 1e10, 'a year'),
  dormExtra: money('Extra rent without a dorm place', 1e9, 'a month'),
  'facts.dorm': { ...fact('Is a dorm place yours for all years?'), when: o => o.dormExtra > 0 },
  extraProb: pc('Chance of needing an extra year', 0, 1),
  'facts.direct': fact('Can you start without a foundation year?'),
  workMonth: money('Pay from a student job', 1e9, 'a month'),
  workProb: { ...pc('Chance of having the job', 0, 1, 'each term'), when: o => o.workMonth > 0 },
  loanLimit: money('Loan you could take', 1e10, 'a year'),
  loanRate: { ...pc('Interest', 0, 1, 'a year'), when: loan },
  loanYears: { kind: 'number', label: 'Time to repay', min: 1, max: 40, digits: 0, per: 'years', when: loan },
  loanAccrues: { kind: 'check', label: 'Interest runs while you study', when: loan },
  currency: { kind: 'currency', label: 'Charged in' },
  fx: { kind: 'number', label: 'Price of one unit today', min: 1e-9, max: 1e9, digits: 4, foreign: true },
  fxDrift: { ...pc('It gets dearer by', -.5, 1, 'a year'), foreign: true },
  fxVol: { ...pc('Give or take', 0, 1), foreign: true },
  priceMean: { ...pc('Prices there rise', -.05, .6, 'a year'), foreign: true },
  priceSd: { ...pc('Give or take', 0, .3), foreign: true },
};
export const GROUPS = [
  ['Tuition', ['tuition', 'years', 'growthMean', 'growthSd', 'facts.fixedPrice']],
  ['Grant', ['grantType', 'grantValue', 'stipend', 'gpaMin', 'check', 'facts.warning', 'facts.regain', 'facts.extraCovered']],
  ['Living', ['living', 'months', 'other', 'dormExtra', 'facts.dorm']],
  ['Time', ['extraProb', 'facts.direct']],
  ['Job and loan', ['workMonth', 'workProb', 'loanLimit', 'loanRate', 'loanYears', 'loanAccrues']],
  ['Currency', ['currency', 'fx', 'fxDrift', 'fxVol', 'priceMean', 'priceSd']],
];
export const read = (o, k) => k.startsWith('facts.') ? o.facts[k.slice(6)] : o[k];
export const write = (o, k, v) => k.startsWith('facts.') ? { ...o, facts: { ...o.facts, [k.slice(6)]: v } } : { ...o, [k]: v };
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;

function clean(def, v, fallback) {
  if (def.kind === 'text') return typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40) || fallback : fallback;
  if (def.kind === 'check') return typeof v === 'boolean' ? v : fallback;
  if (def.kind === 'currency') return typeof v === 'string' && Object.hasOwn(CURRENCIES, v) ? v : fallback;
  if (def.kind === 'choice') return def.options.some(o => o[0] === v) ? v : fallback;
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(def.max, Math.max(def.min, def.digits === 0 ? Math.round(v) : v)) : fallback;
}
function cleanAll(defs, raw, base) {
  let out = { ...base, src: {} }; if (base.facts) out.facts = { ...base.facts };
  for (const k in defs) {
    const v = k.startsWith('facts.') ? own(own(raw, 'facts'), k.slice(6)) : own(raw, k);
    out = write(out, k, clean(defs[k], v, read(base, k)));
    const s = own(own(raw, 'src'), k), list = Array.isArray(s) ? s : [s];
    if (list.length && list.length < 4 && list.every(x => typeof x === 'string' && x.length < 20)) out.src[k] = s;
  }
  if (out.grantType === 'percent') out.grantValue = Math.min(100, out.grantValue);
  return out;
}
/** Anything from storage or a link goes through here: unknown keys vanish, numbers are clamped. */
export function sanitise(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.offers) || !raw.offers.length) return null;
  const student = cleanAll(STUDENT, raw.student, EXAMPLES.us.student);
  student.gpa = Math.min(student.gpa, student.gpaMax);
  return {
    student, offers: raw.offers.slice(0, 3).map(o => cleanAll(OFFER, o, { ...BLANK_OFFER, currency: student.currency })),
    criterion: ['mean', 'tail', 'short'].includes(raw.criterion) ? raw.criterion : 'mean', real: raw.real !== false, example: ['us', 'nl'].includes(raw.example) ? raw.example : 'own',
  };
}

const PERSONAL = ['savings', 'family', 'familyIndexed', 'gpa', 'sure', 'swing'];
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
/** Pack for a link. Without `mine`, savings, family money and grades are left out. */
export function pack(state, mine) {
  const student = { ...state.student }; student.src = { ...student.src }; if (!mine) for (const k of PERSONAL) { delete student[k]; delete student.src[k]; }
  return b64(JSON.stringify({ v: 1, mine: !!mine, student, offers: state.offers, criterion: state.criterion, real: state.real }));
}
export function unpack(text) {
  try { if (text.length > 20000) return null; const raw = JSON.parse(unb64(text)), s = sanitise(raw); return s && { ...s, mine: raw.mine === true }; } catch { return null; }
}
