#!/usr/bin/env node
/**
 * Builds the GitHub Pages site into _site/.
 * Everything on the page is generated from the built engine (dist/), the data files and the test run,
 * so the page cannot claim anything the code does not do. Run after `npm run build` and `npm run test:json`.
 */
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as engine from '../dist/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(root, '_site');

const SITE = 'https://payrollfigures.com';
const SITE_NAME = 'PayrollFigures';
const SITE_HOST = SITE.replace(/^https?:\/\//, '');
const REPO = 'https://github.com/payrollfigures/payroll-engine';
const PAGES = 'https://payrollfigures.github.io/payroll-engine/';
const NPM = '@payrollfigures/engine';
const VERSION = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${months[m - 1]} ${y}`;
};
const site = (path = '') => `${SITE}${path}`;
const ext = (href, text, cls = '') => `<a href="${esc(href)}"${cls ? ` class="${cls}"` : ''}>${text}</a>`;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// ---- Data files and their metadata -------------------------------------------------------------
const dataFiles = walk(join(root, 'data'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ path: relative(root, f).split(sep).join('/'), meta: JSON.parse(readFileSync(f, 'utf8')).meta }))
  .filter((f) => f.meta);
const official = new Set(dataFiles.flatMap((f) => f.meta.source_urls.filter((s) => s.kind === 'official').map((s) => s.url)));
const latestVerified = dataFiles.map((f) => f.meta.verified_on).sort().at(-1);
const reviewed = dataFiles.filter((f) => f.meta.reviewed_by && f.meta.reviewed_on);
const reviewerName = Object.entries(reviewed.reduce((acc, f) => ((acc[f.meta.reviewed_by] = (acc[f.meta.reviewed_by] ?? 0) + 1), acc), {})).sort((a, b) => b[1] - a[1])[0]?.[0];
const reviewedOn = reviewed.map((f) => f.meta.reviewed_on).sort().at(-1);

const jName = (code) => (code === 'US' ? 'Federal' : engine.STATES.find((s) => s.code === code)?.name ?? code);
const byJ = new Map();
for (const f of dataFiles) {
  const j = f.meta.jurisdiction;
  if (!byJ.has(j)) byJ.set(j, []);
  byJ.get(j).push(f);
}
const jOrder = [...byJ.keys()].sort((a, b) => (a === 'US' ? -1 : b === 'US' ? 1 : jName(a).localeCompare(jName(b))));

// ---- Test results (vitest --reporter=json) -------------------------------------------------------
const testsPath = join(here, 'test-results.json');
const tests = existsSync(testsPath) ? JSON.parse(readFileSync(testsPath, 'utf8')) : null;
const suites = tests
  ? tests.testResults
      .map((r) => ({
        file: relative(root, r.name).split(sep).join('/'),
        total: r.assertionResults.length,
        passed: r.assertionResults.filter((a) => a.status === 'passed').length,
      }))
      .sort((a, b) => a.file.localeCompare(b.file))
  : [];
const sha = process.env.GIT_SHA ?? '';
const testedOn = tests ? new Date(tests.startTime).toISOString().slice(0, 10) : '';

// ---- State coverage -----------------------------------------------------------------------------
const modules = Object.values(engine.STATE_MODULES).sort((a, b) => a.name.localeCompare(b.name));
const stateInfo = (code) => engine.STATES.find((s) => s.code === code);
const fed = engine.federalData(2027).meta;
const fica = engine.ficaData(2027);

// ---- Page ---------------------------------------------------------------------------------------
const mark = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#1d9a6c"/><path d="M9 10.5h14M9 16h9M9 21.5h6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="22.5" cy="21.5" r="2.6" fill="#fff"/></svg>`;
const favicon = `data:image/svg+xml,${encodeURIComponent(mark.replace(' class="mark"', ' xmlns="http://www.w3.org/2000/svg"').replace(' aria-hidden="true"', ''))}`;
const arrow = '<span aria-hidden="true">→</span>';

const title = `${SITE_NAME} Engine: the open source payroll engine behind ${SITE_HOST}`;
const description = `The open source US payroll withholding engine that runs every calculator on ${SITE_HOST}: IRS Pub 15-T, FICA, ${modules.length} states, overtime and time cards, with every rate linked to its official source.`;

const passed = tests ? tests.numPassedTests : null;
const total = tests ? tests.numTotalTests : null;

const stats = [
  passed != null ? [`${passed.toLocaleString('en-US')}`, `of ${total.toLocaleString('en-US')} tests passing`, '#tests'] : null,
  [String(dataFiles.length), 'data files, no hard-coded rates', '#sources'],
  [String(official.size), 'official sources cited', '#sources'],
  [fmtDate(latestVerified), 'latest check against the sources', '#sources'],
].filter(Boolean);

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareSourceCode',
      '@id': `${PAGES}#code`,
      name: `${SITE_NAME} Engine`,
      description,
      codeRepository: REPO,
      programmingLanguage: 'TypeScript',
      runtimePlatform: ['Node.js', 'Web browser'],
      license: 'https://opensource.org/licenses/MIT',
      version: VERSION,
      url: PAGES,
      author: { '@id': `${SITE}/#organization` },
      publisher: { '@id': `${SITE}/#organization` },
      targetProduct: { '@type': 'WebApplication', name: SITE_NAME, url: SITE, applicationCategory: 'FinanceApplication', operatingSystem: 'Any' },
      citation: [...official].slice(0, 50),
    },
    { '@type': 'Organization', '@id': `${SITE}/#organization`, name: SITE_NAME, url: SITE, logo: `${SITE}/logo-512.png`, sameAs: [REPO] },
    { '@type': 'WebPage', '@id': PAGES, url: PAGES, name: title, about: { '@id': `${PAGES}#code` }, isPartOf: { '@type': 'WebSite', url: PAGES }, dateModified: latestVerified },
  ],
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(PAGES)}">
<link rel="icon" href="${favicon}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(PAGES)}">
<meta property="og:image" content="${esc(site('/og/default.png'))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b2a20">
<link rel="stylesheet" href="style.css">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="./">${mark}<span>${esc(SITE_NAME)} <em>Engine</em></span></a>
    <nav aria-label="Sections">
      <a href="#demo">Demo</a><a href="#coverage">Coverage</a><a href="#sources">Sources</a><a href="#tests">Tests</a><a href="${esc(REPO)}">GitHub</a>
    </nav>
    ${ext(SITE, `Open ${esc(SITE_HOST)} ${arrow}`, 'btn btn-sm')}
  </div>
</header>

<main id="main">
<section class="hero">
  <div class="wrap">
    <p class="eyebrow">Open source · MIT licence · v${esc(VERSION)}</p>
    <h1>The payroll engine behind <a href="${esc(SITE)}">${esc(SITE_HOST)}</a>, in the open</h1>
    <p class="lead">Every paycheck, overtime and time card calculator on ${ext(SITE, esc(SITE_NAME))} runs this code and these data files. Read the formulas, check each rate against the agency that sets it, and run the same tests we run before every release.</p>
    <div class="ctas">
      ${ext(SITE, `Use the free calculators ${arrow}`, 'btn')}
      ${ext(REPO, 'View the code on GitHub', 'btn btn-ghost')}
    </div>
    <ul class="stats">
      ${stats.map(([n, l, href]) => `<li><a href="${href}"><strong>${esc(n)}</strong><span>${esc(l)}</span></a></li>`).join('\n      ')}
    </ul>
    ${reviewerName ? `<p class="review-line">Rate tables and formulas reviewed by <strong>${esc(reviewerName)}</strong> on ${esc(fmtDate(reviewedOn))}. ${ext(site('/methodology#review'), 'Licence and review scope')}</p>` : ''}
  </div>
</section>

<section id="demo" class="band">
  <div class="wrap">
    <div class="sec-head">
      <h2>Try it: the same calculation ${esc(SITE_HOST)} runs</h2>
      <p>This demo calls <code>calculatePaycheck()</code> from this repository, in your browser. Nothing you type is sent anywhere: this page has no analytics, cookies or server.</p>
    </div>
    <div class="demo">
      <form id="demo-form" class="card demo-form" autocomplete="off">
        <div class="row2">
          <label>Annual salary<span class="money"><input id="d-salary" type="number" inputmode="decimal" min="0" step="1000" value="60000"></span></label>
          <label>Pay frequency<select id="d-frequency"><option value="weekly">Weekly</option><option value="biweekly" selected>Every two weeks</option><option value="semimonthly">Twice a month</option><option value="monthly">Monthly</option></select></label>
        </div>
        <div class="row2">
          <label>Filing status (W-4)<select id="d-status"><option value="single">Single or married filing separately</option><option value="mfj">Married filing jointly</option><option value="hoh">Head of household</option></select></label>
          <label>Tax year<select id="d-year"><option value="2027">2027</option><option value="2026">2026</option></select></label>
        </div>
        <label>State<select id="d-state"></select></label>
        <fieldset id="d-state-inputs" class="state-inputs" hidden><legend id="d-state-legend">State certificate</legend><div></div></fieldset>
      </form>
      <div class="card demo-out" aria-live="polite">
        <div class="net"><span>Take-home pay per paycheck</span><strong id="d-net">–</strong><small id="d-gross"></small></div>
        <table class="lines"><thead><tr><th scope="col">Line</th><th scope="col">Per paycheck</th><th scope="col">Per year</th></tr></thead><tbody id="d-lines"></tbody></table>
        <details class="working"><summary>Show the working</summary><div id="d-steps"></div></details>
        <p class="demo-cta" id="d-cta"></p>
      </div>
    </div>
  </div>
</section>

<section id="trust">
  <div class="wrap">
    <div class="sec-head"><h2>Why every number can be checked</h2><p>The rules ${esc(SITE_NAME)} follows, and that this repository lets you verify.</p></div>
    <div class="cards4">
      <article class="card"><h3>Data, not constants</h3><p>All ${dataFiles.length} rate tables, brackets, wage bases and thresholds live in <code>data/</code> as JSON. The code holds formulas only.</p>${ext(REPO + '/tree/main/data', `Browse the data ${arrow}`)}</article>
      <article class="card"><h3>Official sources, dated</h3><p>Each file cites the IRS, SSA, DOL or state agency document it was copied from, with its revision and the date a person last checked it.</p>${ext(site('/sources'), `Sources on ${esc(SITE_HOST)} ${arrow}`)}</article>
      <article class="card"><h3>Tests worked by hand</h3><p>Golden cases calculated from the official tables for every state and tax year. The site cannot be released if one fails.</p><a href="#tests">See the test run ${arrow}</a></article>
      <article class="card"><h3>Reviewed, and corrected in public</h3><p>${reviewerName ? `Reviewed by ${esc(reviewerName)}. ` : ''}Confirmed errors are fixed here and on the site together, and logged with dates.</p>${ext(site('/corrections'), `Corrections log ${arrow}`)}</article>
    </div>
  </div>
</section>

<section id="coverage" class="band">
  <div class="wrap">
    <div class="sec-head"><h2>Coverage</h2><p>Tax years ${engine.TAX_YEARS.slice().sort().join(' and ')}. A state is added with its own withholding method and tests, never approximated; other states get federal taxes only, and the result says so.</p></div>
    <div class="table-wrap card">
      <table class="cov">
        <thead><tr><th scope="col">Jurisdiction</th><th scope="col">Method</th><th scope="col">Certificate</th><th scope="col">Calculator on ${esc(SITE_NAME)}</th></tr></thead>
        <tbody>
          <tr><th scope="row">Federal</th><td>IRS Pub 15-T Worksheet 1A percentage method; Social Security to the $${fica.data.social_security.wage_base.toLocaleString('en-US')} wage base (2027), Medicare and Additional Medicare</td><td>Form W-4</td><td>${ext(site('/paycheck-calculator'), 'Paycheck calculator')}</td></tr>
          ${modules
            .map((m) => {
              const st = stateInfo(m.code);
              return `<tr><th scope="row">${esc(m.name)}</th><td>${esc(m.method)}</td><td>${esc(m.formName || '–')}</td><td>${st ? ext(site(engine.statePath(st)), `${esc(m.name)} paycheck calculator`) : ''}</td></tr>`;
            })
            .join('\n          ')}
        </tbody>
      </table>
    </div>
    <p class="more">Also in the engine: ${ext(site('/time-card-calculator'), 'time cards')}, ${ext(site('/overtime-calculator'), 'overtime')}, ${ext(site('/bonus-tax-calculator'), 'bonus tax')}, ${ext(site('/no-tax-on-overtime-calculator'), 'no tax on overtime')}, ${ext(site('/no-tax-on-tips-calculator'), 'no tax on tips')}, ${ext(site('/w4-calculator'), 'W-4')}, ${ext(site('/self-employment-tax-calculator'), 'self-employment tax')} and ${ext(site('/employee-cost-calculator'), 'employer cost')}.</p>
  </div>
</section>

<section id="sources">
  <div class="wrap">
    <div class="sec-head"><h2>Data sources</h2><p>${dataFiles.length} files citing ${official.size} official documents. Latest check: ${esc(fmtDate(latestVerified))}. Generated from <code>data/</code>, so this list always matches the code. The same list is on ${ext(site('/sources'), esc(SITE_HOST + '/sources'))}.</p></div>
    <div class="jlist">
      ${jOrder
        .map((j) => {
          const list = byJ.get(j).sort((a, b) => a.path.localeCompare(b.path));
          return `<details class="card j"${j === 'US' ? ' open' : ''}><summary><strong>${esc(jName(j))}</strong><span>${list.length} file${list.length === 1 ? '' : 's'}</span></summary>${list
            .map(
              (f) => `<div class="df"><h3>${esc(f.meta.topic)}</h3><p class="df-meta"><a href="${esc(`${REPO}/blob/main/${f.path}`)}"><code>${esc(f.path)}</code></a> · checked ${esc(fmtDate(f.meta.verified_on))}${f.meta.reviewed_by && f.meta.reviewed_on ? ` · reviewed ${esc(fmtDate(f.meta.reviewed_on))}` : ' · <span class="pending">not yet reviewed</span>'}${f.meta.status !== 'verified' ? ` · <span class="pending">${esc(f.meta.status)}</span>` : ''}</p><ul>${f.meta.source_urls
                .map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>${s.revision ? ` <span class="rev">(${esc(s.revision)})</span>` : ''}${s.kind === 'secondary' ? ' <span class="pending">secondary</span>' : ''}</li>`)
                .join('')}</ul></div>`,
            )
            .join('')}</details>`;
        })
        .join('\n      ')}
    </div>
  </div>
</section>

<section id="tests" class="band">
  <div class="wrap">
    <div class="sec-head">
      <h2>Test run</h2>
      ${
        tests
          ? `<p><strong>${passed} of ${total} tests passed</strong> on ${esc(fmtDate(testedOn))}${sha ? ` at commit ${ext(`${REPO}/commit/${sha}`, `<code>${esc(sha.slice(0, 7))}</code>`)}` : ''}. This page is rebuilt from a fresh test run on every push; ${ext(`${REPO}/actions`, 'see the runs on GitHub Actions')}.</p>`
          : `<p>Tests run on every push: ${ext(`${REPO}/actions`, 'see the runs on GitHub Actions')}.</p>`
      }
    </div>
    ${
      suites.length
        ? `<div class="card table-wrap"><table class="suites"><thead><tr><th scope="col">Test file</th><th scope="col">Passed</th></tr></thead><tbody>${suites
            .map((s) => `<tr><td><a href="${esc(`${REPO}/blob/main/${s.file}`)}"><code>${esc(s.file)}</code></a></td><td class="${s.passed === s.total ? 'ok' : 'bad'}">${s.passed} / ${s.total}</td></tr>`)
            .join('')}</tbody></table></div>`
        : ''
    }
  </div>
</section>

<section id="install">
  <div class="wrap two">
    <div>
      <h2>Use it in your own code</h2>
      <p>No runtime dependencies, no I/O. Node 18+ and every modern browser. ESM, CommonJS and TypeScript types.</p>
      <pre><code>${esc('npm install github:payrollfigures/payroll-engine')}</code></pre>
      <p>${ext(`${REPO}#use`, `Examples in the README ${arrow}`)}</p>
    </div>
    <div>
      <h2>Found a figure that looks wrong?</h2>
      <p>Tell us with the official source. Confirmed errors are fixed in the engine and on ${esc(SITE_HOST)} together, and logged publicly.</p>
      <p class="ctas">${ext(`${REPO}/issues/new?template=rate-error.yml`, 'Report a rate error', 'btn btn-ghost')} ${ext(site('/corrections'), `Corrections log ${arrow}`)}</p>
    </div>
  </div>
</section>
</main>

<footer class="foot">
  <div class="wrap foot-in">
    <div>
      <a class="brand" href="${esc(SITE)}">${mark}<span>${esc(SITE_NAME)}</span></a>
      <p>Free US paycheck, payroll and time card calculators built on the official tables, with every rate linked to its source. This engine is the code behind them.</p>
    </div>
    <div>
      <p class="foot-h">Calculators on ${esc(SITE_HOST)}</p>
      <ul>
        <li>${ext(site('/paycheck-calculator'), 'Paycheck calculator')}</li>
        <li>${ext(site('/time-card-calculator'), 'Time card calculator')}</li>
        <li>${ext(site('/overtime-calculator'), 'Overtime calculator')}</li>
        <li>${ext(site('/bonus-tax-calculator'), 'Bonus tax calculator')}</li>
        <li>${ext(site('/w4-calculator'), 'W-4 calculator')}</li>
      </ul>
    </div>
    <div>
      <p class="foot-h">Trust</p>
      <ul>
        <li>${ext(site('/methodology'), 'How we calculate')}</li>
        <li>${ext(site('/sources'), 'Sources')}</li>
        <li>${ext(site('/corrections'), 'Corrections')}</li>
        <li>${ext(site('/about'), 'About')}</li>
      </ul>
    </div>
    <div>
      <p class="foot-h">This project</p>
      <ul>
        <li>${ext(REPO, 'Source on GitHub')}</li>
        <li>${ext(`${REPO}/blob/main/docs/DATA-SOURCES.md`, 'Data sources')}</li>
        <li>${ext(`${REPO}/issues`, 'Issues')}</li>
        <li>${ext(`${REPO}/blob/main/LICENSE`, 'MIT licence')}</li>
      </ul>
    </div>
  </div>
  <p class="wrap fine">Estimates of payroll withholding, not tax, legal or financial advice. For official guidance use the ${ext('https://www.irs.gov/individuals/tax-withholding-estimator', 'IRS Tax Withholding Estimator')}. Federal method: ${esc(fed.source_revision)}.</p>
</footer>
<script type="module" src="demo.js"></script>
</body>
</html>
`;

// ---- Write ---------------------------------------------------------------------------------------
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.html'), html);
cpSync(join(here, 'style.css'), join(out, 'style.css'));
writeFileSync(join(out, '.nojekyll'), '');
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${PAGES}sitemap.xml\n`);
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${PAGES}</loc><lastmod>${latestVerified}</lastmod></url></urlset>\n`,
);
await build({
  entryPoints: [join(here, 'demo.ts')],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  outfile: join(out, 'demo.js'),
  define: { __SITE_URL__: JSON.stringify(SITE) },
  logLevel: 'warning',
});
console.log(`Built _site/ (${dataFiles.length} data files, ${modules.length} states${tests ? `, ${passed}/${total} tests` : ''})`);
