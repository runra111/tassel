export const CURRENCIES = {
  USD: { sign: '$', before: true }, EUR: { sign: '€', before: true }, GBP: { sign: '£', before: true }, RUB: { sign: '₽' },
  TRY: { sign: '₺' }, INR: { sign: '₹', before: true }, CNY: { sign: '¥', before: true }, JPY: { sign: '¥', before: true }, CHF: { sign: 'CHF' }, SEK: { sign: 'SEK' }, BRL: { sign: 'R$', before: true }, PLN: { sign: 'PLN' }, CZK: { sign: 'CZK' }, CAD: { sign: 'CAD' }, AUD: { sign: 'AUD' },
};
const group = v => Math.round(v).toLocaleString('en-US');
const wrap = (c, s) => { const d = CURRENCIES[c] || { sign: c }; return d.before ? d.sign + s : `${s}\u00a0${d.sign}`; };
const abs = (v, c) => {
  if (v >= 1e9) return wrap(c, `${(v / 1e9).toFixed(1)}bn`);
  if (v >= 1e6) return wrap(c, `${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)}M`);
  if (v >= 1000) return wrap(c, group(Number(v.toPrecision(3))));
  return wrap(c, group(v));
};
/** Rounded to what 10,000 futures can support: three significant figures. */
export const money = (v, c) => (v < 0 ? '−' : '') + abs(Math.abs(v), c);
export const exact = (v, c) => (v < 0 ? '−' : '') + wrap(c, Math.abs(v) < 100 && v % 1 ? Math.abs(v).toFixed(2) : group(Math.abs(v)));
export const short = (v, c) => {
  const a = Math.abs(v), s = a >= 1e6 ? `${+(a / 1e6).toFixed(1)}M` : a >= 1000 ? `${+(a / 1000).toFixed(0)}k` : group(a);
  return (v < 0 ? '−' : '+') + wrap(c, s);
};
export const pct = p => p > 0 && p < .005 ? 'under 1%' : p > .995 && p < 1 ? 'over 99%' : `${Math.round(p * 100)}%`;
export const letter = i => 'ABC'[i];
