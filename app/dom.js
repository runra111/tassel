// Tiny element builder. Text always goes in as text, never as markup.
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), svg = SVG.has(name), e = svg ? document.createElementNS('http://www.w3.org/2000/svg', name) : document.createElement(name || 'div');
  if (cls.length) e.setAttribute('class', cls.join(' '));
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) p.startsWith('--') ? e.style.setProperty(p, x) : e.style[p] = x;
    else if (!svg && (k === 'value' || k === 'checked' || k === 'selected')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const SVG = new Set(['svg', 'path', 'line', 'rect', 'circle', 'g', 'text']);
export const $ = id => document.getElementById(id);
export const fill = (el, ...kids) => { el.replaceChildren(...kids.flat(3).filter(k => k != null && k !== false)); return el; };
