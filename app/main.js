import { EXAMPLES, SHELF, SOURCES, BLANK_OFFER } from '../data/examples.js';
import { MAX_TERMS } from '../engine/random.js';
import { Stage, GROUP } from './stage.js';
import { STUDENT, OFFER, GROUPS, read, write, sanitise, pack, unpack } from './fields.js';
import { CURRENCIES, money, exact, short, pct, letter } from './format.js';
import { h, $, fill } from './dom.js';
import { headline, story, brief, GROUP_NAME, BETTER, leverName, leverValue, QUESTION, SAID } from './words.js';

const KEY = 'tassel.v1', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let state, stats = null, decide = null, job = 0, sets = null, moreSwitches = false;
const cur = () => state.student.currency;
const fresh = k => ({ ...structuredClone({ student: EXAMPLES[k].student, offers: EXAMPLES[k].offers }), criterion: EXAMPLES[k].criterion, real: true, example: k });

/* ---------- state in and out ---------- */
function notice(text, ...actions) { fill($('notice'), h('span', {}, text), actions); $('notice').hidden = !text; }
function load() {
  const m = location.hash.match(/^#o=([\w-]+)$/);
  if (m) {
    const s = unpack(m[1]); history.replaceState(null, '', location.pathname + location.search);
    if (s) { notice(s.mine ? 'These offers came from a shared link.' : 'These offers came from a shared link, without the sender’s money and grades. Put in your own under “Edit the offers”.'); return { ...s, example: 'own' }; }
    notice('That link is damaged, so the example is shown instead. Ask the sender to copy it again.');
  }
  try { const s = sanitise(JSON.parse(localStorage.getItem(KEY))); if (s) return s; } catch { /* storage blocked or empty */ }
  return fresh('us');
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: the page still works */ } };

/* ---------- worker ---------- */
let worker, timer;
function start() {
  try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); }
  catch { return fail('This browser cannot run the simulation in the background. Try a current version of Chrome, Edge, Firefox or Safari.'); }
  worker.onerror = () => fail('The simulation could not start. Reload the page to try again.');
  worker.onmessage = ({ data: m }) => {
    if (m.id !== job) return;
    if (m.kind === 'error') return fail(`The simulation stopped: ${m.message}. Undo the last change or reload.`);
    if (m.kind === 'futures') { stats = m.stats; sets = m.threads; decide = null; document.body.classList.remove('busy'); showFutures(); }
    if (m.kind === 'decide') { decide = m; showDecide(); document.body.dataset.ready = job; }
  };
}
const fail = text => { document.body.classList.remove('busy'); notice(text); };
function run(delay = 0) {
  save(); clearTimeout(timer); document.body.classList.add('busy');
  timer = setTimeout(() => worker?.postMessage({ id: ++job, student: state.student, offers: state.offers, criterion: state.criterion, real: state.real }), delay);
}

/* ---------- stage ---------- */
const stage = new Stage($('gl'), $('over'), { onPick: showStory });
function niceStep(span) { const p = 10 ** Math.floor(Math.log10(span) - 1); return [1, 2, 5, 10, 20, 50].map(k => k * p).find(s => span / s <= 4.2) || 100 * p; }
function labels() {
  if (!stats || !stage.w || stats.length !== state.offers.length) return;
  const small = stage.w < 700, g = $('grid'), l = $('labels'), rows = [], marks = [];
  for (let t = 0; t <= stage.rows; t += 2) rows.push(h('div.yr', { style: { top: `${stage.y(t)}px` } }, h('span', {}, t ? `Year ${t / 2}` : 'Today')));
  state.offers.forEach((o, k) => {
    const s = stats[k], x0 = stage.x(k, 0), bottom = stage.y(stage.rows);
    rows.push(h('div.plumb', { style: { left: `${x0}px`, top: `${stage.top}px`, height: `${bottom - stage.top}px` } }));
    marks.push(h('div.name', { style: { left: `${x0 + (small ? 14 : 18)}px`, width: `${stage.left[k] + stage.cols[k] - x0 - 22}px` } }, h('b', {}, small ? brief(o.name) : o.name)));
    marks.push(h('div.tick.q', { style: { left: `${x0}px`, top: `${bottom + 8}px` } }, small ? h('span', {}, 'Quoted') : h('span', {}, 'Quoted ', money(s.quoted, cur()))));
    const step = niceStep(Math.max(stage.hi - stage.lo, 1)), room = stage.left[k] + stage.cols[k] - x0, w = small ? 46 : 64;
    let last = x0 + (small ? 26 : 64);
    if (stage.scale[1] > 0) for (let v = step; v * stage.scale[1] < room - (small ? 14 : 24); v += step) { const x = stage.x(k, v); if (x - w / 2 < last) continue; last = x + w / 2; marks.push(h('div.tick', { style: { left: `${x}px`, top: `${bottom + 8}px` } }, h('span', {}, short(v, cur())))); }
  });
  fill(g, rows); fill(l, marks);
}
function showFutures() {
  document.body.style.setProperty('--n', state.offers.length);
  stage.pick = null; stage.names = state.offers.map(o => brief(o.name)); stage.setData(sets, stats); labels();
  const [a, b] = headline(state.offers, stats, cur()); $('head').textContent = a; $('sub').textContent = b;
  legend(); numbers(); heads(); showStory(null); sheet();
}
function legend() {
  const all = state.offers.map((_, k) => stats[k].shares), any = i => all.some(s => s[i] > 0);
  fill($('legend'), GROUP_NAME.map((n, i) => any(i) && h('button', {
    type: 'button', 'aria-pressed': String(!!(stage.mask >> i & 1)), style: { '--c': GROUP[i] },
    onclick: e => { stage.mask ^= 1 << i; e.currentTarget.setAttribute('aria-pressed', String(!!(stage.mask >> i & 1))); stage.draw(); },
  }, h('i'), n, h('em', {}, all.map(s => pct(s[i])).join(' / ')))), h('p.hint', {}, `${(stage.gl ? sets[0].n : Math.ceil(sets[0].n / 2)).toLocaleString('en-US')} of the 10,000 futures drawn. Drag to turn`));
}
function pickRank(q, k = 0) { const s = stage.sets[k], r = Math.round(q * (s.n - 1)); stage.select({ k, i: s.order[r] }); }
function showStory(p) {
  const box = $('story');
  if (!stats || stats.length !== state.offers.length) return;
  if (!box.firstChild) {
    fill(box, h('label', { for: 'dial', id: 'diallab' }), h('input', { id: 'dial', type: 'range', min: 0, max: 1000, value: 500, oninput: e => pickRank(e.target.value / 1000, stage.pick?.k ?? 0) }),
      h('div.ends', { 'aria-hidden': 'true' }, h('span', {}, 'cheapest'), h('span', {}, 'dearest')), h('div', { id: 'told', 'aria-live': 'polite' }));
  }
  $('diallab').textContent = p ? `One future, by cost at ${brief(state.offers[p.k].name)}` : 'Read one future: point at a thread or slide';
  $('say').classList.toggle('telling', !!p);
  if (!p) { $('dial').value = 500; return fill($('told')); }
  $('dial').value = Math.round(1000 * stage.sets[p.k].rank[p.i] / (stage.sets[p.k].n - 1));
  fill($('told'), state.offers.map((o, k) => {
    const s = stage.sets[k], ev = story(s, p.i, o, cur()), d = s.cost[p.i] - s.quoted;
    return h('div.tale', {}, h('h3', {}, h('i', { style: { background: GROUP[s.cls[p.i]] } }), brief(o.name), h('b', {}, money(s.cost[p.i], cur()))),
      h('ul', {}, ev.length ? ev.map(e => h('li', { class: e.k === 'x' ? 'out' : `g${e.k}` }, h('span', {}, e.when), e.text)) : h('li', {}, 'Goes as planned'), h('li', {}, `Ends ${money(Math.abs(d), cur())} ${d >= 0 ? 'above' : 'below'} the quoted price${s.pay[p.i] > 0 ? `, then ${money(s.pay[p.i], cur())} a month on the loan` : ''}`)));
  }), h('p.same', {}, state.offers.length > 1 ? 'The same student with the same grades and luck, at each offer.' : ''));
}
{
  const el = $('stage'); let down = null, moved = false;
  const at = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  el.addEventListener('pointerdown', e => { if (e.button) return; down = { x: e.clientX, yaw: stage.yaw }; moved = false; });
  addEventListener('pointermove', e => {
    if (down) { const d = e.clientX - down.x; if (Math.abs(d) > 5) { if (!moved && e.pointerType === 'mouse') try { el.setPointerCapture(e.pointerId); } catch { /* gone */ } moved = true; cancelAnimationFrame(stage.sraf); el.classList.add('turning'); stage.turn(down.yaw + d / 240); } }
    else if (e.pointerType === 'mouse' && el.contains(e.target)) { const p = stage.nearest(...at(e)); if (p && (p.i !== stage.pick?.i || p.k !== stage.pick?.k)) stage.select(p); }
  });
  const up = e => { if (!down) return; if (!moved && e.type === 'pointerup') { const p = stage.nearest(...at(e)); if (p) stage.select(p); } down = null; el.classList.remove('turning'); if (stage.yaw) stage.settle(); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', () => { if (!down && stage.pick && document.activeElement?.id !== 'dial') stage.select(null); });
  new ResizeObserver(() => requestAnimationFrame(labels)).observe(el);
}

/* ---------- numbers ---------- */
function histogram(k, lo, hi, bins = 72) {
  const c = new Float64Array(bins), s = sets[k]; for (const v of s.cost) c[Math.max(0, Math.min(bins - 1, Math.floor((v - lo) / (hi - lo) * bins)))]++;
  return c;
}
function spread(k, lo, hi, top) {
  const c = histogram(k, lo, hi), W = 720, H = 74, s = stats[k], x = v => W * (v - lo) / (hi - lo), w = W / c.length;
  let d = ''; c.forEach((v, i) => { if (v) { const b = Math.max(1.5, H * Math.sqrt(v / top)); d += `M${(i * w).toFixed(1)} ${H}v${-b.toFixed(1)}h${(w - 2).toFixed(1)}V${H}z`; } });
  return h('svg.spread', { viewBox: `0 0 ${W} ${H + 1}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `Where the futures end: 1 in 10 below ${money(s.p10, cur())}, half below ${money(s.p50, cur())}, 1 in 10 above ${money(s.p90, cur())}. Quoted ${money(s.quoted, cur())}.` },
    h('path', { d, fill: 'var(--ink)' }), h('line', { x1: x(s.quoted), x2: x(s.quoted), y1: 0, y2: H, stroke: 'var(--loss)', 'stroke-width': 2, 'stroke-dasharray': '4 3', 'vector-effect': 'non-scaling-stroke' }), h('line', { x1: 0, x2: W, y1: H + .5, y2: H + .5, stroke: 'var(--line)', 'vector-effect': 'non-scaling-stroke' }));
}
function numbers() {
  const lo = Math.min(...stats.flatMap(s => [s.quoted, s.p05])) * .96, hi = Math.max(...sets.map(s => { const a = Float64Array.from(s.cost).sort(); return a[Math.floor(a.length * .993)]; }));
  const top = Math.max(...state.offers.flatMap((_, k) => [...histogram(k, lo, hi)]));
  const best = f => { const v = stats.map(f), m = Math.min(...v); return v.map(x => stats.length > 1 && x <= m * 1.0001); };
  const row = (label, note, f, show, mark = true) => { const b = mark ? best(f) : []; return h('tr', {}, h('th', { scope: 'row' }, label, h('small', {}, note)), stats.map((s, k) => h('td', { class: b[k] ? 'best' : null }, show(s, k)))); };
  const c = cur(), anyLoan = stats.some(s => s.borrow > 0), anyGrant = stats.some(s => s.lost > 0);
  fill($('numbers'), h('div.scroll', {}, h('table', {}, h('caption.vh', {}, 'Offers compared in numbers'), h('colgroup', {}, h('col.first'), stage.cols.map(w => h('col', { style: { width: `${100 * w / stage.w}%` } }))),
    h('thead', {}, h('tr', {}, h('td'), state.offers.map(o => h('th', { scope: 'col' }, o.name)))),
    h('tbody', {},
      h('tr.dist', {}, h('th', { scope: 'row' }, 'Where the futures end', h('small', {}, 'Dashed line: the quoted price. Taller means more futures.')), stats.map((s, k) => h('td', {}, spread(k, lo, hi, top), h('div.ends', {}, h('span', {}, money(lo, c)), h('span', {}, money(hi, c)))))),
      row('Quoted price', 'First-year bill times the years', s => s.quoted, s => money(s.quoted, c)),
      row('Average future', state.real ? 'In today’s money' : 'Without correcting for price rises', s => s.mean, s => money(s.mean, c)),
      row('Bad case', 'Average of the worst tenth', s => s.tail, s => money(s.tail, c)),
      row('Money runs out', 'Before graduation, after savings, family, job and loan', s => s.short, s => h('span', {}, pct(s.short), s.short > 0 && h('small', {}, `short by ${money(s.gapWhenShort, c)} on average`))),
      h('tr.by', {}, h('th', { scope: 'row' }, 'When it runs out', h('small', {}, 'Percent of futures, by the end of each year')), stats.map(s => { const n = Math.ceil(s.last / 2); return h('td', {}, h('div.bars', { role: 'img', 'aria-label': Array.from({ length: n }, (_, y) => `year ${y + 1}: ${pct(s.shortBy[Math.min(MAX_TERMS, y * 2 + 2)])}`).join(', ') }, Array.from({ length: n }, (_, y) => { const v = s.shortBy[Math.min(MAX_TERMS, y * 2 + 2)]; return h('div', { style: { '--v': v } }, h('span', {}, Math.round(v * 100) + (stats.length > 2 && innerWidth < 900 ? '' : '%')), h('i'), h('small', {}, `Y${y + 1}`)); }))); })),
      anyGrant && row('Grant lost', 'At some point before the end', s => s.lost, s => s.lost > 0 ? pct(s.lost) : 'no grade condition', false),
      anyLoan && row('Loan payment', 'Middle case, per month after graduation', s => s.payMedian, s => s.borrow > 0 ? h('span', {}, money(s.payMedian, c), h('small', {}, `1 in 10 pay over ${money(s.payHigh, c)}`)) : 'no loan needed', false),
    ))));
}

/* ---------- what flips the choice ---------- */
const nameOf = i => { const b = state.offers.map(o => brief(o.name)); return new Set(b).size < b.length ? state.offers[i].name : b[i]; };
const critText = (v, c = state.criterion) => c === 'short' ? pct(v) : money(v, cur());
function showDecide() { switches(); questions(); lead(); sheet(); }
/** The two answers this page exists for, next to the threads. */
function lead() {
  const flip = decide.switches?.rows.find(r => r.flip), q = decide.ask.rows[0];
  fill($('lead'), flip && h('a', { href: '#switch' }, h('b', {}, 'What flips it'), h('span', {}, `${leverName(flip)}${who(flip) ? ` (${who(flip)})` : ''} ${flip.flip.v > flip.base ? 'above' : 'below'} ${leverValue(flip, flip.flip.v, unit(flip))}. You have ${leverValue(flip, flip.base, unit(flip))}.`)),
    decide.switches && !flip && h('a', { href: '#switch' }, h('b', {}, 'What flips it'), h('span', {}, 'No single assumption we moved.')),
    q && h('a', { href: '#ask' }, h('b', {}, q.value > 0 ? 'Ask first' : 'Ask about the bill'), h('span', {}, `${nameOf(q.offer)}: ${QUESTION[q.fact]}`)));
}
function flipSentence(r) { const up = r.flip.v > r.base; return `${up ? 'Above' : 'Below'} ${leverValue(r, r.flip.v, unit(r))}, ${nameOf(r.flip.to)} ${BETTER[state.criterion]}.`; }
const unit = r => r.who < 0 || !['living'].includes(r.key) ? cur() : state.offers[r.who].currency;
const who = r => r.who < 0 ? '' : nameOf(r.who);
const edge = p => ({ left: `${p}%`, transform: `translateX(${p < 14 ? 0 : p > 86 ? -100 : -50}%)` });
/** Put a value just past its flip point on the threads, with a way back. */
function attempt(r) {
  const before = structuredClone(state), v = r.flip.v + Math.sign(r.flip.v - r.base) * .04 * (r.hi - r.lo), kept = r.key === 'gpa' ? +v.toFixed(2) : r.key === 'living' || r.key === 'family' ? Math.round(v) : +v.toFixed(3);
  change(r.who, r.key, kept); form();
  const label = `${leverName(r)}${who(r) ? `, ${who(r)}` : ''}: ${leverValue(r, kept, unit(r))} instead of ${leverValue(r, r.base, unit(r))}.`;
  notice(label, h('button', { type: 'button', onclick: () => { state = before; notice(''); document.querySelector(`#crit [value=${state.criterion}]`).checked = true; showExample(); form(); run(); } }, 'Put it back'), h('button', { type: 'button', onclick: () => notice('') }, 'Keep it'));
  scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
}
function switches() {
  const s = decide.switches, box = $('switches'), say = $('switchsay');
  if (!s) { say.textContent = 'Add a second offer to see which single assumption would change the choice between them.'; return fill(box, addButtons()); }
  const flips = s.rows.filter(r => r.flip), solid = s.rows.filter(r => !r.flip), lead = nameOf(s.lead);
  const second = s.base.map((v, i) => [v, i]).filter(x => x[1] !== s.lead).sort((a, b) => a[0] - b[0])[0], near = Math.abs(second[0] - s.base[s.lead]) < .03 * (Math.abs(s.base[s.lead]) || .3);
  say.textContent = `With your numbers ${lead} ${BETTER[state.criterion]}: ${critText(s.base[s.lead])} against ${critText(second[0])}. ` +
    (!flips.length ? 'No single assumption we moved changes that.' : near ? `That is nearly level: any one of these ${flips.length} changes would flip it. The closest come first.` : `Each of these ${flips.length} changes, on its own, would flip it. The closest come first.`);
  const shown = moreSwitches ? flips : flips.slice(0, 5);
  const wide = box.clientWidth - (innerWidth > 900 ? 388 : 0), fits = (a, b, you, text) => { const px = (b - a) / 100 * wide, need = text.length * 7.6 + 18, at = (you - a) / 100 * wide; return px > need && (at < 0 || at > px || (a < 1 ? at > need : px - at > need)); };
  fill(box, shown.map(r => {
    const x = v => 100 * (v - r.lo) / (r.hi - r.lo), edges = [r.lo, ...r.cuts.map(c => c.v), r.hi], first = r.pts[0].lead, leads = [first, ...r.cuts.map(c => c.to)];
    return h('div.sw', {}, h('div', {}, h('h3', {}, leverName(r), who(r) && h('small', {}, who(r))), h('p', {}, flipSentence(r)), h('button.text', { type: 'button', onclick: () => attempt(r) }, 'Try it on the threads')),
      h('div.track', { role: 'img', 'aria-label': `${leverName(r)} ${who(r)}: you have ${leverValue(r, r.base, unit(r))}, the choice flips at ${leverValue(r, r.flip.v, unit(r))}` },
        h('div.seg', {}, leads.map((L, i) => h('i', { class: L === s.lead ? null : 'other', style: { left: `${x(edges[i])}%`, width: `calc(${x(edges[i + 1]) - x(edges[i])}% - 2px)` } }, fits(x(edges[i]), x(edges[i + 1]), x(r.base), nameOf(L)) && h('span', { class: i ? 'end' : null }, nameOf(L))))),
        h('b.you', { style: { left: `${x(r.base)}%` } }), h('span.val.y', { style: edge(x(r.base)) }, `you: ${leverValue(r, r.base, unit(r))}`), h('span.val.at', { style: edge(x(r.flip.v)) }, `flips at ${leverValue(r, r.flip.v, unit(r))}`)));
  }), flips.length > 5 && h('button', { type: 'button', onclick: () => { moreSwitches = !moreSwitches; switches(); } }, moreSwitches ? 'Show fewer' : `Show ${flips.length - 5} more`),
  solid.length > 0 && h('p.solid-note', {}, `Moved across the whole range we tried, these do not flip it: ${solid.map(r => `${leverName(r).toLowerCase()}${who(r) ? ` (${who(r)})` : ''}`).join(', ')}.`));
}

/* ---------- what to ask first ---------- */
function questions() {
  const { rows, base } = decide.ask, say = $('asksay'), box = $('questions'), c = state.criterion;
  rows.forEach(r => { if (r.value < (c === 'short' ? .002 : .001 * Math.min(...base))) r.value = 0; });
  rows.sort((a, b) => b.value - a.value || b.swing - a.swing);
  if (!rows.length) { say.textContent = 'You have marked every rule as known. If you are not sure about one, set it to “I don’t know” under “Edit the offers” and it will be ranked here.'; return fill(box); }
  const useful = rows.filter(r => r.value > 0), top = rows[0], worth = v => c === 'short' ? `about ${(v * 100).toFixed(1)} points less risk` : `about ${money(+v.toPrecision(2), cur())}`;
  say.textContent = useful.length
    ? `Ask ${nameOf(top.offer)} first. Choosing after that one answer, instead of before it, is worth ${worth(top.value)} on average${c === 'tail' ? ' in the bad case' : ''}, because the answer can change which offer wins.`
    : 'No answer below would move the choice by a noticeable amount, so asking is about knowing your bill. The biggest swing comes first.';
  const all = rows.flatMap(r => [r.yes, r.no]).concat(base), lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1, x = v => 100 * (v - lo) / span;
  fill(box, h('div.qhead', { 'aria-hidden': 'true' }, h('span', {}, { mean: 'Average cost', tail: 'Bad case', short: 'Chance of running out' }[c]), state.offers.length > 1 && h('span', {}, h('i'), 'the other offer')),
    rows.map((r, i) => {
      const others = base.map((v, j) => [v, j]).filter(z => z[1] !== r.offer).sort((a, b) => a[0] - b[0])[0], L = Math.min(x(r.yes), x(r.no)), R = Math.max(x(r.yes), x(r.no));
      return h('div.qu', { class: r.value > 0 ? 'qu key' : 'qu' }, h('div', {}, h('h3', {}, QUESTION[r.fact]), h('p', {}, h('b', {}, nameOf(r.offer)), r.value > 0 ? ` Worth asking: ${worth(r.value)}. If yes, ${nameOf(r.pickYes)}; if no, ${nameOf(r.pickNo)}.` : ` Moves the ${c === 'short' ? 'risk' : 'cost'} by ${critText(r.swing)}.${r.pickYes === r.pickNo ? ' Same choice either way.' : ' The offers stay almost level either way.'}`)),
        h('div.dots', { role: 'img', 'aria-label': `If yes ${critText(r.yes)}, if no ${critText(r.no)}${others ? `, ${nameOf(others[1])} ${critText(others[0])}` : ''}` },
          others && h('em', { style: { left: `${x(others[0])}%` } }, i === 0 && h('span', { class: x(others[0]) > 55 ? 'flip' : null }, `${nameOf(others[1])} ${critText(others[0])}`)),
          h('i.bar', { style: { left: `${L}%`, width: `${R - L}%` } }), [['yes', r.yes, r.yes <= r.no], ['no', r.no, r.no < r.yes]].map(([t, v, left]) => h('b', { class: left ? 'l' : 'r', style: { left: `${x(v)}%` } }, h('span', {}, `${t} ${critText(v)}`)))));
    }));
}

/* ---------- form ---------- */
const TOP = new Set(['grantType', 'gpaMin', 'dormExtra', 'workMonth', 'loanLimit', 'currency', 'gpaMax', 'years']);
const plain = v => String(+(+v).toFixed(6));
const shown = (def, v) => def.kind === 'percent' ? plain(v * 100) : def.kind === 'money' || (def.kind === 'grant' && v >= 1000) ? (+(+v).toFixed(2)).toLocaleString('en-US') : plain(v);
function parse(def, text) {
  let t = text.replace(/[\s\u00a0%]/g, ''); t = /,\d{3}(\D|$)/.test(t) || (t.match(/,/g) || []).length > 1 ? t.replace(/,/g, '') : t.replace(',', '.');
  if (!/^-?\d*\.?\d+$/.test(t)) return { error: 'Enter a number' };
  const v = def.kind === 'percent' ? +t / 100 : +t, lo = shown(def, def.min), hi = shown(def, def.max);
  if (v < def.min) return { error: `At least ${lo}` }; if (v > def.max) return { error: `At most ${hi}` };
  return { v: def.digits === 0 ? Math.round(v) : v };
}
function source(o, k) {
  const s = o.src[k]; if (!s) return h('span.src', {}, 'Assumption'); if (s === 'you') return h('span.src.mine', {}, 'Yours');
  return h('span.src', {}, [].concat(s).filter(x => SOURCES[x]).map((x, i) => [i ? ', ' : '', h('a', { href: SOURCES[x].url, target: '_blank', rel: 'noopener', title: SOURCES[x].title }, i ? 'second source' : 'Source')]));
}
function field(who, k, def, o) {
  const id = `f-${who}-${k.replace('.', '-')}`, v = read(o, k), set = val => change(who, k, val);
  if (def.kind === 'check') return h('div.f.checkf', {}, h('label.check', {}, h('input', { id, type: 'checkbox', checked: v, onchange: e => set(e.target.checked) }), h('span', {}, def.label)));
  const c = who < 0 ? cur() : o.currency, sign = (CURRENCIES[c] || {}).sign || c, err = h('span.err', { id: id + '-e', role: 'alert' });
  let unitText = def.kind === 'percent' ? `%${def.per ? ' ' + def.per : ''}` : def.kind === 'money' ? `${sign}${def.per ? ' ' + def.per : ''}` : def.kind === 'grant' ? (o.grantType === 'percent' ? '% of tuition' : `${sign} a year`) : def.foreign ? sign && `${CURRENCIES[cur()].sign} per ${sign}` : def.per || '';
  let input;
  if (def.kind === 'choice') input = h('select', { id, onchange: e => set(def.options[e.target.selectedIndex][0]) }, def.options.map(([val, t]) => h('option', { selected: val === v }, t)));
  else if (def.kind === 'currency') input = h('select', { id, onchange: e => set(e.target.value) }, Object.keys(CURRENCIES).map(x => h('option', { value: x, selected: x === v }, x)));
  else input = h('input', {
    id, type: 'text', inputmode: def.kind === 'text' ? 'text' : 'decimal', autocomplete: 'off', value: shown(def, v), 'aria-describedby': id + '-e',
    oninput: e => { const d = def.kind === 'grant' && o.grantType === 'percent' ? { ...def, max: 100 } : k === 'gpa' ? { ...def, max: state.student.gpaMax } : def, r = parse(d, e.target.value); err.textContent = r.error || ''; e.target.toggleAttribute('aria-invalid', !!r.error); if (!r.error) set(r.v); },
    onblur: e => { e.target.value = shown(def, read(who < 0 ? state.student : state.offers[who], k)); err.textContent = ''; e.target.removeAttribute('aria-invalid'); },
  });
  return h('div.f', {}, h('label', { for: id }, def.label), h('div.in', {}, input, unitText && h('span', {}, unitText)), err, source(o, k));
}
function change(who, k, v) {
  const o = who < 0 ? state.student : state.offers[who]; let n = write(o, k, v); n.src = { ...o.src, [k]: 'you' };
  if (k === 'grantType') { if (v === 'percent') n.grantValue = 50; if (v === 'amount') n.grantValue = Math.round(n.tuition / 2); n.src.grantValue = 'you'; }
  if (who < 0) { if (k === 'gpaMax') { n.gpa = +(o.gpa / o.gpaMax * v).toFixed(2); state.offers = state.offers.map(x => ({ ...x, gpaMin: +(x.gpaMin / o.gpaMax * v).toFixed(2) })); } if (k === 'currency') state.offers = state.offers.map(x => x.currency === o.currency ? { ...x, currency: v } : x); state.student = n; }
  else state.offers = state.offers.map((x, i) => i === who ? n : x);
  if (state.example !== 'own') { state.example = 'own'; showExample(); }
  if (TOP.has(k)) { const f = document.activeElement?.id; form(); if (f) { const e = $(f); e?.focus(); if (e?.setSelectionRange && e.type === 'text') e.setSelectionRange(e.value.length, e.value.length); } }
  run(140);
}
function addButtons() {
  if (state.offers.length >= 3) return null;
  const add = o => { state.offers = [...state.offers, structuredClone(o)]; if (state.example !== 'own') { state.example = 'own'; } showExample(); form(); run(); };
  return h('div.row.add', {}, h('button.solid', { type: 'button', onclick: () => add({ ...BLANK_OFFER, name: `Offer ${letter(state.offers.length)}`, currency: cur(), gpaMin: 0 }) }, 'Add an offer'),
    cur() === 'USD' && SHELF.us.filter(o => !state.offers.some(x => x.name === o.name)).map(o => h('button', { type: 'button', onclick: () => add(o) }, `Add ${o.name}`)));
}
const folds = {};
/** One line that tells what a closed group holds. */
function gist(g) {
  const f = { Tuition: o => `${money(o.tuition, o.currency)} a year`, Grant: o => o.grantType === 'none' ? 'none' : o.grantType === 'percent' ? `${o.grantValue}% of tuition` : o.grantValue ? `${money(o.grantValue, o.currency)} a year` : `${money(o.stipend, o.currency)} a month`, Living: o => `${money(o.living, o.currency)} for ${o.months} months`, Time: o => `${pct(o.extraProb)} take longer`, 'Job and loan': o => `${o.workMonth ? `job ${money(o.workMonth, o.currency)} a month` : 'no job'}, loan at ${+(o.loanRate * 100).toFixed(2)}%`, Currency: o => o.currency }[g];
  return f ? state.offers.map(f).join(' / ') : '';
}
function form() {
  const s = state.student, n = state.offers.length;
  const you = h('div.you', {}, h('h3', {}, 'You'), Object.entries(STUDENT).map(([k, d]) => field(-1, k, d, s)), h('div.f.checkf', {}, h('label.check', {}, h('input', { id: 'real', type: 'checkbox', checked: state.real, onchange: e => { state.real = e.target.checked; run(); } }), h('span', {}, 'Show amounts in today’s money'))));
  const cells = [h('div.oh', {}, state.offers.map((o, i) => h('div', {}, h('label.vh', { for: `f-name-${i}` }, `Name of offer ${letter(i)}`), h('input.nm', { id: `f-name-${i}`, value: o.name, maxlength: 40, autocomplete: 'off', oninput: e => { state.offers = state.offers.map((x, j) => j === i ? { ...x, name: e.target.value.trim() || `Offer ${letter(i)}` } : x); run(300); } }),
    h('p.live', { id: `live-${i}` }), n > 1 && h('button.text', { type: 'button', onclick: () => { state.offers = state.offers.filter((_, j) => j !== i); state.example = 'own'; showExample(); form(); run(); } }, 'Remove'))))];
  for (const [g, keys] of GROUPS) cells.push(h('details.og', { open: folds[g] ?? (g === 'Tuition' || g === 'Grant'), ontoggle: e => { folds[g] = e.target.open; } }, h('summary', {}, h('span', {}, g), h('small', {}, gist(g))), h('div.cols', {}, state.offers.map((o, i) => h('div', {}, keys.filter(k => { const d = OFFER[k]; return (!d.when || d.when(o)) && (!d.foreign || o.currency !== cur()); }).map(k => field(i, k, OFFER[k], o)))))));
  fill($('form'), you, h('div.them', {}, cells, addButtons())); heads();
}
function heads() { if (stats?.length === state.offers.length) state.offers.forEach((_, i) => { const e = $(`live-${i}`), s = stats[i]; if (e && s) fill(e, h('b', {}, money(s.mean, cur())), ' on average, ', h('b', {}, money(s.tail, cur())), ' in the bad case'); }); }

/* ---------- one page ---------- */
function sheet() {
  if (!stats) return; const c = cur(), sw = decide?.switches, S = stats;
  const td = f => S.map((s, i) => h('td', {}, f(s, i)));
  fill($('page'), h('header', {}, h('h3', {}, 'Study offers, compared over 10,000 futures each'), h('p', {}, `${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Amounts in ${c}, ${state.real ? 'today’s money' : 'not corrected for price rises'}. Made with Tassel.`)),
    h('table', {}, h('thead', {}, h('tr', {}, h('td'), state.offers.map(o => h('th', { scope: 'col' }, o.name)))), h('tbody', {},
      [['Quoted price', s => money(s.quoted, c)], ['Average future', s => money(s.mean, c)], ['8 in 10 futures fall between', s => `${money(s.p10, c)} and ${money(s.p90, c)}`], ['Bad case (worst tenth)', s => money(s.tail, c)], ['Money runs out before the end', s => pct(s.short)], ['Grant lost', (s, i) => state.offers[i].gpaMin > 0 && state.offers[i].grantType !== 'none' ? pct(s.lost) : 'no grade condition'], ['Takes longer than planned', s => pct(s.shares[2] + s.shares[3])]].map(([l, f]) => h('tr', {}, h('th', { scope: 'row' }, l), td(f))))),
    sw && h('section', {}, h('h4', {}, 'What would flip the choice'), h('p', {}, `With these numbers ${nameOf(sw.lead)} ${BETTER[state.criterion]}.`), h('ul', {}, sw.rows.filter(r => r.flip).slice(0, 4).map(r => h('li', {}, `${leverName(r)}${who(r) ? `, ${who(r)}` : ''}: now ${leverValue(r, r.base, unit(r))}. ${flipSentence(r)}`)), !sw.rows.some(r => r.flip) && h('li', {}, 'No single assumption we moved.'))),
    decide && h('section', {}, h('h4', {}, 'Questions to ask, most useful first'), decide.ask.rows.length ? h('ol.lines', {}, decide.ask.rows.slice(0, 5).map(r => h('li', {}, h('b', {}, nameOf(r.offer)), QUESTION[r.fact], h('i')))) : h('p', {}, 'Every rule is marked as known.')),
    h('section.assume', {}, h('h4', {}, 'Built on these assumptions'), h('p', {}, `Grades: ${state.student.gpa} out of ${state.student.gpaMax}. Savings ${money(state.student.savings, c)}, family ${money(state.student.family, c)} a year. `, state.offers.map(o => `${nameOf(state.offers.indexOf(o))}: tuition ${money(o.tuition, o.currency)} rising ${pct(o.facts.fixedPrice === 1 ? 0 : o.growthMean)} a year, living ${money(o.living, o.currency)} for ${o.months} months, extra-year chance ${pct(o.extraProb)}. `))),
    h('footer', {}, 'This page shows what follows from the numbers entered. It is not financial advice and does not recommend a loan, a product or a university.'));
}

/* ---------- method ---------- */
async function method() {
  let ev = null; try { ev = await (await fetch('calibration/result.json')).json(); } catch { /* offline first visit */ }
  const t4 = ev?.held_out.through_term_4, used = [...new Set([...Object.values(EXAMPLES).flatMap(e => [e.student, ...e.offers]), ...SHELF.us].flatMap(o => Object.values(o.src).flat()))];
  const calib = t4 && h('figure', {}, h('div.cal', { role: 'img', 'aria-label': t4.calibration.map(([p, y]) => `predicted ${pct(p)}, happened ${pct(y)}`).join('; ') }, t4.calibration.map(([p, y, n]) => h('div', {}, h('div.pair', {}, h('i', { style: { height: `${p * 150}%` } }, h('span', {}, pct(p))), h('i.real', { style: { height: `${y * 150}%` } }, h('span', {}, pct(y)))), h('small', {}, `${n.toLocaleString('en-US')} students`)))),
    h('figcaption', {}, h('span', {}, h('i'), 'model said'), h('span', {}, h('i.real'), 'happened'), `Chance that the average falls below 3.0 within two years, for ${t4.students.toLocaleString('en-US')} students the fit never saw, sorted into five equal groups by predicted risk.`));
  fill($('method'), h('div.intro', {}, h('h2', {}, 'How it works, and where it can be wrong')),
    h('div.cols2', {}, h('div', {}, h('h3', {}, 'One future'), h('p', {}, 'Each thread is a student followed term by term. Grades are drawn from a level you do not fully know yet, a slow drift and a bit of luck per term. The grant is checked by the rules you entered. Tuition, prices and exchange rates move each year. What savings, family and a job do not cover comes from the loan, and what the loan does not cover is counted as money you do not have.'),
      h('p', {}, 'All offers are tried on the same 10,000 students, so a difference between them comes from the offers and not from chance.'),
      h('h3', {}, 'Checked against known answers'), h('p', {}, 'The simulator is tested on cases that can be solved on paper: compound tuition, the loan formula month by month, the normal probability of missing a grade line, the lognormal probability of running out under a moving exchange rate. A second version written separately in Python gives the same summaries.')),
      h('div', {}, h('h3', {}, 'Is the grade model any good?'), t4 ? [h('p', {}, `Its spread comes from ${ev.students_train.toLocaleString('en-US')} open US student records. On held-out students it scores a Brier error of ${t4.app_model.brier.toFixed(3)}. Always guessing the average rate scores ${t4.base_rate.brier.toFixed(3)}, and a model trained directly on the outcome ${t4.logistic_on_gpa.brier.toFixed(3)}. Lower is better. It is a little too hopeful: it expected ${pct(t4.app_model.mean_predicted)} to fall below the line and ${pct(t4.observed_rate)} did.`), calib] : h('p', {}, 'The evaluation file could not be loaded.')),
      h('div', {}, h('h3', {}, 'What it leaves out'), h('ul', {}, ['Dropping out, changing course and transferring.', 'Income after graduation, and what one degree is worth against another.', 'Taxes, benefits and loan forgiveness. Loans are repaid in level monthly payments.', 'More than one extra year, and failing single courses.', 'Links between prices, exchange rates and wages.', 'Grade spreads come from three US universities in 1988 to 2018 and are only rescaled for other grading systems.'].map(t => h('li', {}, t)))),
      h('div', {}, h('h3', {}, 'Sources used in the examples'), h('ul.srcs', {}, used.filter(k => SOURCES[k]).map(k => h('li', {}, h('a', { href: SOURCES[k].url, target: '_blank', rel: 'noopener' }, SOURCES[k].title)))), h('p', {}, 'Read in December 2026. The named universities have no connection with Tassel. Check every number with them before you rely on it.'))));
}

/* ---------- wiring ---------- */
function showExample() { const e = $('example'); e.querySelector('[value=own]').hidden = state.example !== 'own'; e.value = state.example; }
function reset(next) { state = next; moreSwitches = false; stage.mask = 15; decide = null; fill($('story')); document.querySelector(`#crit [value=${state.criterion}]`).checked = true; showExample(); form(); run(); }
$('example').onchange = e => { notice(''); const v = e.target.value; reset(v === 'blank' ? { ...fresh('us'), student: { ...fresh('us').student, savings: 0, family: 0, src: { inflMean: 'wbCpi', inflSd: 'wbCpi', sure: 'midfield' } }, offers: ['A', 'B'].map(x => ({ ...structuredClone(BLANK_OFFER), name: `Offer ${x}` })), example: 'own' } : fresh(v)); };
$('crit').onchange = e => { state.criterion = e.target.value; run(); };
$('print').onclick = () => print();
$('forget').onclick = () => { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } reset(fresh('us')); try { localStorage.removeItem(KEY); } catch { /* same */ } notice('Erased. The example is back.'); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); };
const link = () => { $('link').value = `${location.origin}${location.pathname}#o=${pack(state, $('mine').checked)}`; $('copy').textContent = 'Copy link'; };
$('share').onclick = () => { $('mine').checked = false; link(); $('sharebox').showModal(); };
$('mine').onchange = link; $('closeshare').onclick = () => $('sharebox').close();
$('copy').onclick = async () => { $('link').select(); try { await navigator.clipboard.writeText($('link').value); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Press Ctrl+C to copy'; } };
addEventListener('hashchange', () => { if (location.hash.startsWith('#o=')) reset(load()); });

start(); reset(load()); method();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__tassel = { stage, get state() { return state; }, get stats() { return stats; }, get decide() { return decide; } };
