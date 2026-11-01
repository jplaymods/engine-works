import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Runs the built engine-works.html in a stub DOM so the offline edition
// can be smoke-tested end to end without a browser.
const html = readFileSync('engine-works.html', 'utf8');

const byId = new Map();
function makeElement(tag) {
  const el = {
    tag,
    children: [],
    options: [],
    style: {},
    attributes: {},
    hidden: false,
    textContent: '',
    disabled: false,
    oninput: null,
    onchange: null,
    onsubmit: null,
    classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
    append(...nodes) {
      el.children.push(...nodes);
      for (const n of nodes) if (n && n.tag === 'option') el.options.push(n);
    },
    appendChild(node) { el.children.push(node); return node; },
    replaceChildren(...nodes) { el.children = nodes.length ? [...nodes] : []; },
    setAttribute(k, v) { el.attributes[k] = String(v); },
    getAttribute(k) { return k in el.attributes ? el.attributes[k] : null; },
  };
  let id = '';
  Object.defineProperty(el, 'id', { get: () => id, set(v) { id = v; byId.set(v, el); } });
  let value = '';
  Object.defineProperty(el, 'value', {
    get() {
      if (value !== '') return value;
      if (el.options.length && el.options[0].value !== undefined) return el.options[0].value;
      return '';
    },
    set(v) { value = String(v); },
  });
  Object.defineProperty(el, 'elements', { value: {} });
  if (tag === 'form') el.elements.name = makeElement('input');
  return el;
}

const documentStub = {
  createElement(tag) { return makeElement(tag); },
  querySelector(sel) {
    const m = /^#(.+)$/.exec(sel);
    if (m) {
      if (!byId.has(m[1])) byId.set(m[1], makeElement(m[1] === 'save-form' ? 'form' : 'div'));
      return byId.get(m[1]);
    }
    return makeElement('div');
  },
  getElementById(id) {
    if (!byId.has(id)) byId.set(id, makeElement('div'));
    return byId.get(id);
  },
  addEventListener() {},
  title: 'Engine Works',
};

const storage = {
  _d: {},
  getItem(k) { return k in this._d ? this._d[k] : null; },
  setItem(k, v) { this._d[k] = String(v); },
  removeItem(k) { delete this._d[k]; },
};

const sandbox = vm.createContext({
  document: documentStub,
  localStorage: storage,
  console,
  setTimeout,
  clearTimeout,
});
sandbox.window = sandbox;

const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
if (scripts.length < 1) throw new Error('no inline scripts found in engine-works.html');
scripts.forEach((src, i) => vm.runInContext(src, sandbox, { filename: `engine-works-inline-${i}.js` }));

const engine = sandbox.EngineWorks;
if (!engine) throw new Error('EngineWorks global missing from the bundle');

const spec = {
  block: { arrangement: 'inline', displacement: 'standard', cylinders: 4 },
  pistons: 'cast-std',
  camshaft: 'stock',
  head: 'stock-8v',
  induction: { id: 'na', psi: 0 },
  exhaust: 'stock',
  fuel: 'regular',
  drivetrain: 'rwd',
  transmission: { finalDrive: 3.9 },
  boltPattern: '5x100',
  materials: { metal: 'aluminum', plastic: 'abs', plasticShare: 0 },
};
const baseline = engine.simulate(spec).stats;
console.log('bundled engine baseline:', { power: baseline.power, torque: baseline.torque, score: baseline.score });

console.log('catalog sizes: metals', engine.METALS.length, '| exhaust', engine.CATALOG.exhaust.length, '| drivetrain', engine.CATALOG.drivetrain.length);
console.log('exhaust select options:', byId.get('part-exhaust').options.map((o) => o.value).join(', '));
console.log('drivetrain select options:', byId.get('part-drivetrain').options.length);

const statList = byId.get('stat-list');
console.log('stat rows rendered:', statList.children.length);
const first = statList.children[0];
console.log('first stat:', [first.children[0].textContent, first.children[1].textContent]);
const costRow = statList.children.find((r) => r.children[0].textContent === 'Cost');
console.log('gauge value:', byId.get('reliability-value').textContent);
console.log('gauge fill:', byId.get('reliability-fill').style.height);
console.log('form labels:', byId.get('part-form').children.length);
console.log('warnings:', byId.get('warnings').children.map((w) => w.textContent));

const share = byId.get('part-plastic-share');
share.value = 50;
share.oninput();
console.log('after slider=50: reliability', byId.get('reliability-value').textContent, '| Cost', costRow.children[1].textContent);
await new Promise((resolve) => setTimeout(resolve, 150));
console.log('after debounce:  reliability', byId.get('reliability-value').textContent, '| Cost', costRow.children[1].textContent);

const form = byId.get('save-form');
form.elements.name.value = 'Test build';
form.onsubmit({ preventDefault() {}, currentTarget: form });
const saved = JSON.parse(storage.getItem('engine-works-builds') || '[]');
console.log('saved builds:', saved.map((b) => `${b.name} score ${b.score}`));
console.log('leaderboard rows:', byId.get('builds').children.length);
console.log('SMOKE OK');
