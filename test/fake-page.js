// Just enough of a web page to run the real screens in a test, without a browser or any packages.
class Style { setProperty(k, v) { this[k] = v; } removeProperty(k) { delete this[k]; } }
const matches = (el, sel) => {
  const m = /^(\w+)?((?:[#.][\w-]+)*)((?:\[[^\]]+\])*)(:checked)?$/.exec(sel); if (!m) throw Error(`selector not supported here: ${sel}`);
  return (!m[1] || el.tagName === m[1]) && (m[2].match(/[#.][\w-]+/g) ?? []).every((x) => (x[0] === '#' ? el.id === x.slice(1) : String(el.className).split(' ').includes(x.slice(1))))
    && (m[3].match(/[^[\]]+/g) ?? []).every((x) => { const [k, v] = x.split('='); return v === undefined ? !!el[k] : String(el[k]) === v; }) && (!m[4] || el.checked);
};
export class El {
  constructor(tagName, id = '') { Object.assign(this, { tagName, id, className: '', nodes: [], style: new Style(), dataset: {}, isConnected: true }); }
  get classList() { const all = () => new Set(this.className.split(' ').filter(Boolean)), put = (s) => { this.className = [...s].join(' '); }; return { add: (c) => put(all().add(c)), remove: (c) => { const s = all(); s.delete(c); put(s); }, toggle: (c, on) => { const s = all(); on ? s.add(c) : s.delete(c); put(s); } }; }
  get children() { return this.nodes.filter((n) => n instanceof El); } get firstChild() { return this.nodes[0]; }
  get textContent() { return this.nodes.map((n) => (n instanceof El ? n.textContent : n)).join(''); } set textContent(v) { this.nodes = v === '' ? [] : [String(v)]; }
  append(...n) { for (const x of n) { if (x instanceof El) x.parentNode = this; this.nodes.push(x instanceof El ? x : String(x)); } }
  replaceChildren(...n) { this.nodes = []; this.append(...n); }
  remove() { if (this.parentNode) this.parentNode.nodes = this.parentNode.nodes.filter((x) => x !== this); }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  setAttribute(k, v) { this[k] = v; }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(sel) { const parts = sel.split(' '), last = parts.pop(), up = (el) => parts.every((p) => { for (let e = el.parentNode; e; e = e.parentNode) if (matches(e, p)) return true; return false; }); return this.all().filter((e) => matches(e, last) && up(e)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
  focus() {} scrollIntoView() {} click() { this.onclick?.({ currentTarget: this, target: this }); } close() { if (this.open) { this.open = false; queueMicrotask(() => this.onclose?.()); } } showModal() { this.open = true; }
  getContext() { return new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : k in o ? o[k] : () => {}), has: () => true }); }
}
/** Sets up a page with this saved data and returns it. */
export function page(saved) {
  const data = new Map(Object.entries(saved).map(([k, v]) => [k, JSON.stringify(v)])), root = new El('html'), body = new El('body');
  root.append(body); for (const [tag, id] of [['main', 'app'], ['button', 'quit'], ['button', 'settings'], ['div', 'toast'], ['dialog', 'sheet']]) body.append(new El(tag, id));
  const steps = [null], heard = {}, history = { get state() { return steps.at(-1); }, pushState(s) { steps.push(s); }, back() { if (steps.length > 1) { steps.pop(); setTimeout(() => heard.popstate?.(), 0); } else history.left = true; } };
  const later = (f) => setTimeout(() => f(performance.now()), 16).unref();
  const define = (o) => { for (const [k, value] of Object.entries(o)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true }); };
  define({ document: { documentElement: root, hidden: false, fonts: { load: async () => [] }, activeElement: body, createElement: (x) => new El(x), createElementNS: (_, x) => new El(x), querySelector: (s) => root.querySelector(s), addEventListener() {} },
    localStorage: { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { userAgent: '', userActivation: { hasBeenActive: false } }, location: { search: '', origin: 'http://x', pathname: '/' }, matchMedia: () => ({ matches: false, addEventListener() {} }),
    fetch: async () => { throw Error('offline'); }, requestAnimationFrame: later, scrollTo() {}, addEventListener(k, f) { heard[k] = f; }, history, window: globalThis, Path2D: class {}, confirm: () => true });
  return { root, data, history, find: (s) => root.querySelector(s), button: (text) => root.querySelectorAll('button').find((b) => b.textContent === text) };
}
