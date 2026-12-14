/**
 * Live demo on the GitHub Pages site. Calls the engine straight from src/, bundled by esbuild.
 * Runs only in the visitor's browser: no network requests, no storage, no analytics.
 */
import { calculatePaycheck, getStateModule, STATE_MODULES, STATES, statePath } from '../src';
import type { FilingStatus, PayFrequency, StateInputValue, TaxYear } from '../src';

declare const __SITE_URL__: string;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = (n: number) => usd.format(n);

const salaryEl = $<HTMLInputElement>('d-salary');
const freqEl = $<HTMLSelectElement>('d-frequency');
const statusEl = $<HTMLSelectElement>('d-status');
const yearEl = $<HTMLSelectElement>('d-year');
const stateEl = $<HTMLSelectElement>('d-state');
const stateBox = $<HTMLFieldSetElement>('d-state-inputs');
const stateLegend = $<HTMLElement>('d-state-legend');
const stateFields = stateBox.querySelector('div')!;

// State list: every modelled state, plus "federal only".
const modelled = Object.values(STATE_MODULES).sort((a, b) => a.name.localeCompare(b.name));
stateEl.append(new Option('No state tax (federal only)', ''));
for (const m of modelled) stateEl.append(new Option(m.name, m.code, false, m.code === 'CA'));

function renderStateInputs() {
  const mod = getStateModule(stateEl.value);
  const year = Number(yearEl.value) as TaxYear;
  stateFields.replaceChildren();
  const defs = mod && mod.years.includes(year) ? mod.inputs(year) : [];
  stateBox.hidden = defs.length === 0;
  if (!mod) return;
  stateLegend.textContent = `${mod.name} ${mod.formName ? `(${mod.formName})` : 'inputs'}`;
  for (const def of defs) {
    const label = document.createElement('label');
    label.className = def.type === 'checkbox' ? 'check' : '';
    let input: HTMLInputElement | HTMLSelectElement;
    if (def.type === 'select') {
      const sel = document.createElement('select');
      for (const o of def.options ?? []) sel.append(new Option(o.label, o.value, false, o.value === String(def.default)));
      input = sel;
    } else {
      const inp = document.createElement('input');
      inp.type = def.type === 'checkbox' ? 'checkbox' : 'number';
      if (def.type === 'checkbox') inp.checked = Boolean(def.default);
      else {
        inp.value = String(def.default);
        inp.inputMode = 'decimal';
        if (def.min != null) inp.min = String(def.min);
        if (def.max != null) inp.max = String(def.max);
        if (def.step != null) inp.step = String(def.step);
      }
      input = inp;
    }
    input.dataset.id = def.id;
    input.dataset.kind = def.type;
    if (def.type === 'checkbox') label.append(input, document.createTextNode(` ${def.label}`));
    else label.append(document.createTextNode(def.label), input);
    if (def.help) {
      const small = document.createElement('small');
      small.textContent = def.help;
      label.append(small);
    }
    stateFields.append(label);
  }
}

function stateInputs(): Record<string, StateInputValue> {
  const out: Record<string, StateInputValue> = {};
  stateFields.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-id]').forEach((el) => {
    const id = el.dataset.id!;
    if (el.dataset.kind === 'checkbox') out[id] = (el as HTMLInputElement).checked;
    else if (el.dataset.kind === 'number') out[id] = Number(el.value) || 0;
    else out[id] = el.value;
  });
  return out;
}

function cell(tag: 'td' | 'th', text: string, cls = '') {
  const c = document.createElement(tag);
  c.textContent = text;
  if (cls) c.className = cls;
  if (tag === 'th') c.scope = 'row';
  return c;
}

function stepsBlock(title: string, steps: { label: string; value: number | string }[]) {
  const wrap = document.createElement('div');
  const h = document.createElement('h3');
  h.textContent = title;
  const ol = document.createElement('ol');
  for (const s of steps) {
    const li = document.createElement('li');
    const v = document.createElement('span');
    v.textContent = typeof s.value === 'number' ? money(s.value) : s.value;
    li.append(document.createTextNode(s.label), v);
    ol.append(li);
  }
  wrap.append(h, ol);
  return wrap;
}

function run() {
  const year = Number(yearEl.value) as TaxYear;
  const code = stateEl.value;
  const mod = getStateModule(code);
  const salary = Math.max(0, Number(salaryEl.value) || 0);
  const r = calculatePaycheck({
    year,
    frequency: freqEl.value as PayFrequency,
    payType: 'salary',
    salary,
    salaryPer: 'year',
    w4: { form: '2020', filingStatus: statusEl.value as FilingStatus, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 },
    state: code && mod?.years.includes(year) ? { code, inputs: stateInputs() } : null,
  });

  $('d-net').textContent = money(r.net.perPeriod);
  $('d-gross').textContent = `from ${money(r.gross.perPeriod)} gross · ${(r.effectiveRate * 100).toFixed(1)}% of pay withheld`;
  const body = $('d-lines');
  body.replaceChildren();
  for (const l of r.lines) {
    const tr = document.createElement('tr');
    if (l.key === 'net') tr.className = 'total';
    tr.append(cell('th', l.label), cell('td', money(l.perPeriod), 'num'), cell('td', money(l.annual), 'num'));
    body.append(tr);
  }

  const steps = $('d-steps');
  steps.replaceChildren(stepsBlock('Federal withholding (Pub 15-T Worksheet 1A)', r.federalSteps));
  if (r.stateSteps.length && mod) steps.append(stepsBlock(`${mod.name}: ${mod.method}`, r.stateSteps));

  const st = STATES.find((s) => s.code === code);
  const href = `${__SITE_URL__}${st && mod ? statePath(st) : '/paycheck-calculator'}`;
  const name = st && mod ? `${st.name} paycheck calculator` : 'paycheck calculator';
  const cta = $('d-cta');
  cta.replaceChildren();
  cta.append(document.createTextNode('This demo covers salary and the basic W-4. For hourly pay, overtime, tips, pre-tax deductions and every W-4 step, use the '));
  const a = document.createElement('a');
  a.href = href;
  a.textContent = `${name} on ${__SITE_URL__.replace(/^https?:\/\//, '')} →`;
  cta.append(a);
}

stateEl.addEventListener('change', () => {
  renderStateInputs();
  run();
});
yearEl.addEventListener('change', () => {
  renderStateInputs();
  run();
});
$('demo-form').addEventListener('input', run);
$('demo-form').addEventListener('submit', (e) => e.preventDefault());
renderStateInputs();
run();
