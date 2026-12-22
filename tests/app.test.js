// Links, saved data, sentences and the offline file list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pack, unpack, sanitise } from '../app/fields.js';
import { headline } from '../app/words.js';
import { money, pct } from '../app/format.js';
import { EXAMPLES, SHELF, SOURCES } from '../data/examples.js';
import { drawTable } from '../engine/random.js';
import { simulate } from '../engine/simulate.js';

const state = k => ({ ...structuredClone({ student: EXAMPLES[k].student, offers: EXAMPLES[k].offers }), criterion: 'tail', real: false, example: k });
const raw = t => JSON.parse(Buffer.from(t.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));

test('a link brings back the same offers, in both examples', () => {
  for (const k of ['us', 'nl']) {
    const s = state(k), back = unpack(pack(s, true));
    assert.deepEqual(back.offers, s.offers); assert.deepEqual(back.student, s.student);
    assert.equal(back.criterion, 'tail'); assert.equal(back.real, false); assert.equal(back.mine, true);
  }
});
test('a plain link holds no savings, family money or grades, not even the fact that they were edited', () => {
  const s = state('us'); s.student = { ...s.student, savings: 777, family: 888, gpa: 2.71, src: { ...s.student.src, savings: 'you', gpa: 'you' } };
  const text = JSON.stringify(raw(pack(s, false)).student);
  assert.doesNotMatch(text, /savings|family|"gpa"|"sure"|"swing"|777|888|2\.71/);
  assert.equal(unpack(pack(s, false)).mine, false);
});
test('names in any script survive the link', () => {
  const s = state('us'); s.offers[0].name = 'Universität Zürich, 東京 & <b>'; assert.equal(unpack(pack(s)).offers[0].name, s.offers[0].name);
});
test('damaged or hostile links never reach the simulator', () => {
  for (const t of ['', 'x', '!!!', 'e30', 'a'.repeat(30000)]) assert.equal(unpack(t), null);
  const bad = sanitise({ offers: [{ name: 5, tuition: 'free', years: 400, extraProb: 9, loanRate: null, facts: { regain: 'x' }, grantType: 'zzz', src: { tuition: 'javascript:alert(1)' } }, {}, {}, {}, {}], student: { gpa: 1e9, gpaMax: 4, savings: -5 }, criterion: 'evil' });
  assert.equal(bad.offers.length, 3); assert.equal(bad.criterion, 'mean'); assert.ok(bad.student.gpa <= 4 && bad.student.savings >= 0);
  const T = drawTable(200, 1), r = simulate(bad.student, bad.offers[0], 0, T, {});
  for (const v of r.cost) assert.ok(Number.isFinite(v));
  assert.ok(bad.offers[0].years <= 6 && bad.offers[0].extraProb <= 1);
});
test('the headline says what the numbers say', () => {
  const S = (quoted, mean, tail) => ({ quoted, mean, tail }), O = [{ name: 'A, x' }, { name: 'B, y' }];
  assert.match(headline(O, [S(100000, 150000, 250000), S(120000, 140000, 180000)], 'USD')[0], /On paper A is \$20,000 cheaper\. In its worst tenth of futures it costs \$70,000 more/);
  assert.match(headline(O, [S(100000, 110000, 120000), S(120000, 140000, 180000)], 'USD')[0], /A is \$20,000 cheaper on paper, and \$60,000 cheaper in the worst tenth/);
  assert.doesNotMatch(headline(O, [S(100000, 110000, 120000), S(100000, 110001, 120004)], 'USD')[0], /\$0/);
});
test('amounts are rounded to three figures and never pretend to more', () => {
  assert.equal(money(161097.2, 'USD'), '$161,000'); assert.equal(money(2544, 'USD'), '$2,540'); assert.equal(pct(.2249), '22%');
});
test('every source key used by an example exists and is an https page', () => {
  for (const o of [...Object.values(EXAMPLES).flatMap(e => [e.student, ...e.offers]), ...SHELF.us]) for (const k of Object.values(o.src).flat()) assert.ok(SOURCES[k]?.url.startsWith('https://'), k);
});
test('the offline list names every script the app loads, and only files that exist', () => {
  const list = [...readFileSync('sw.js', 'utf8').match(/addAll\(\[(.*?)\]\)/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
  for (const f of list) assert.ok(existsSync(f), f);
  for (const d of ['app', 'engine', 'data']) for (const f of readdirSync(d)) assert.ok(list.includes(`${d}/${f}`), `${d}/${f}`);
});
