# PayrollFigures Engine

**The open source US payroll engine behind [PayrollFigures](https://payrollfigures.com).**

Every paycheck, overtime and time card calculator on [https://payrollfigures.com](https://payrollfigures.com) runs this code, with these data files. It is published so anyone can read exactly how a result is worked out, check each rate against the agency that sets it, and run the same tests we run before every release.

[![CI](https://github.com/payrollfigures/payroll-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/payrollfigures/payroll-engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-1d9a6c.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-532-1d9a6c.svg)](tests)
[![Data checked](https://img.shields.io/badge/rates%20checked-2026--12--13-1d9a6c.svg)](docs/DATA-SOURCES.md)

**[Try the live demo](https://payrollfigures.github.io/payroll-engine/)** · **[Use the calculators on PayrollFigures](https://payrollfigures.com)** · [How we calculate](https://payrollfigures.com/methodology) · [Sources](https://payrollfigures.com/sources) · [Corrections log](https://payrollfigures.com/corrections)

---

## Why this is open source

A paycheck figure is only worth trusting if you can see where it comes from. So:

- **Every number is a data file, not a constant in code.** Rates, brackets, wage bases and thresholds live in [`data/`](data), 86 JSON files in all.
- **Every data file cites its official source.** 245 documents from the IRS, SSA, Department of Labor and state revenue and labor agencies, each with its revision date. See [docs/DATA-SOURCES.md](docs/DATA-SOURCES.md).
- **Every file says when a person last checked it**, and whether a credentialed reviewer has signed it off (86 of 86 files so far). The reviewer and their licence are listed on [PayrollFigures's methodology page](https://payrollfigures.com/methodology#review).
- **Every jurisdiction has golden tests worked by hand** from the official tables: 532 test cases, run on every push. PayrollFigures cannot be released if one fails.
- **The published data is the live data.** [`data/CHECKSUMS.sha256`](data/CHECKSUMS.sha256) is written from the files the site calculates with; `npm run checksums` proves your copy matches.

## What it calculates

| Area | Method |
| --- | --- |
| Federal income tax withholding | IRS Publication 15-T, Worksheet 1A percentage method, 2020-or-later and pre-2020 Form W-4 |
| Social Security and Medicare | Employee share, annual wage base, Additional Medicare over the withholding threshold |
| Bonus and supplemental pay | Flat 22% / 37% and aggregate methods, gross-up |
| No tax on tips and overtime | 2025–2028 deduction estimate, phase-out by income, W-4 Step 4(b) effect |
| State income tax withholding | Each state's own formula and certificate (DE 4, IL-W-4, MW507 and so on), local taxes where they apply |
| Paid leave and disability programs | CA SDI, WA PFML and WA Cares, OR, CO, MA, MD, MN programs with their wage caps |
| Time cards and overtime | Clock-in/out, breaks, rounding, FLSA weekly overtime, California, Alaska, Colorado and Nevada daily rules |
| Pay tools | Salary/hourly conversion, pay periods per year, raises, PTO accrual, shift differentials, tip pools, employer cost, self-employment tax, W-4 helper |

Tax years 2026 and 2027.

### States

| State | Income tax | Calculator |
| --- | --- | --- |
| Arizona | Flat income tax | [Arizona paycheck calculator](https://payrollfigures.com/arizona-paycheck-calculator) |
| California | Graduated income tax | [California paycheck calculator](https://payrollfigures.com/california-paycheck-calculator) |
| Colorado | Flat income tax | [Colorado paycheck calculator](https://payrollfigures.com/colorado-paycheck-calculator) |
| Florida | No state income tax | [Florida paycheck calculator](https://payrollfigures.com/florida-paycheck-calculator) |
| Georgia | Flat income tax | [Georgia paycheck calculator](https://payrollfigures.com/georgia-paycheck-calculator) |
| Illinois | Flat income tax | [Illinois paycheck calculator](https://payrollfigures.com/illinois-paycheck-calculator) |
| Indiana | Flat income tax | [Indiana paycheck calculator](https://payrollfigures.com/indiana-paycheck-calculator) |
| Maryland | Graduated income tax | [Maryland paycheck calculator](https://payrollfigures.com/maryland-paycheck-calculator) |
| Massachusetts | Graduated income tax | [Massachusetts paycheck calculator](https://payrollfigures.com/massachusetts-paycheck-calculator) |
| Michigan | Flat income tax | [Michigan paycheck calculator](https://payrollfigures.com/michigan-paycheck-calculator) |
| Minnesota | Graduated income tax | [Minnesota paycheck calculator](https://payrollfigures.com/minnesota-paycheck-calculator) |
| Nevada | No state income tax | [Nevada paycheck calculator](https://payrollfigures.com/nevada-paycheck-calculator) |
| Oregon | Graduated income tax | [Oregon paycheck calculator](https://payrollfigures.com/oregon-paycheck-calculator) |
| Tennessee | No state income tax | [Tennessee paycheck calculator](https://payrollfigures.com/tennessee-paycheck-calculator) |
| Texas | No state income tax | [Texas paycheck calculator](https://payrollfigures.com/texas-paycheck-calculator) |
| Virginia | Graduated income tax | [Virginia paycheck calculator](https://payrollfigures.com/virginia-paycheck-calculator) |
| Washington | No state income tax | [Washington paycheck calculator](https://payrollfigures.com/washington-paycheck-calculator) |
| Wisconsin | Graduated income tax | [Wisconsin paycheck calculator](https://payrollfigures.com/wisconsin-paycheck-calculator) |

Other states are not approximated with bracket tables: until a state has its own module and tests, the engine returns federal taxes only and says so (`stateModelled: false`).

## Install

```sh
npm install github:payrollfigures/payroll-engine
```

The package is named `@payrollfigures/engine`, so imports look the same however it is installed. No runtime dependencies. Works in Node 18+ and every modern browser; nothing performs I/O, so pay figures never leave the device the code runs on.

## Use

### Take-home pay

```ts
import { calculatePaycheck } from '@payrollfigures/engine';

const result = calculatePaycheck({
  year: 2027,
  frequency: 'biweekly',
  payType: 'salary',
  salary: 60000,
  salaryPer: 'year',
  w4: { form: '2020', filingStatus: 'single', step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 },
  state: { code: 'CA', inputs: { status: 'single', allowances: 1 } },
});

result.gross.perPeriod; // 2307.69
result.net.perPeriod;   // 1841.83
result.lines;           // federal 190.46, Social Security 143.08, Medicare 33.46, CA 66.55, CA SDI 32.31
result.federalSteps;    // each Worksheet 1A line, so the result can be checked by hand
```

That example is one of the [golden tests](tests/golden/paycheck.test.ts). Compare it with the [California paycheck calculator](https://payrollfigures.com/california-paycheck-calculator) on PayrollFigures: same inputs, same answer.

### Time cards

```ts
import { calculateTimecard } from '@payrollfigures/engine';

const day = { in: '07:00', out: '16:30', breaks: [{ minutes: 30, paid: false }] };
const week = calculateTimecard({ days: [day, day, day, day, day, {}, {}], rate: 18 });
week.regularMinutes;  // 2400 (40 hours)
week.overtimeMinutes; // 300 (5 hours at time and a half)
week.pay.gross;       // 855
```

### State modules, sources and dates

```ts
import { STATE_MODULES, getStateModule, federalData } from '@payrollfigures/engine';

const ca = getStateModule('CA');
ca.method;          // the withholding method the module implements
ca.inputs(2027);    // the fields on the state's withholding certificate
ca.meta(2027);      // the data files it reads: official sources, verified_on, reviewed_by

federalData(2027).meta.source_urls; // IRS Pub 15-T (2027), Rev. Proc. 2026-35, ...
```

Smaller tools are under `@payrollfigures/engine/tools/*`, for example `@payrollfigures/engine/tools/bonus` and `@payrollfigures/engine/tools/overtime`.

## Check it yourself

```sh
git clone https://github.com/payrollfigures/payroll-engine.git
cd payroll-engine
npm ci
npm run checksums   # data files match the live site
npm test            # every golden test
```

To check a single rate, open its file in [`data/`](data), follow the link in `meta.source_urls`, and compare. If they differ, please tell us.

## Found an error?

[Open a rate error issue](https://github.com/payrollfigures/payroll-engine/issues/new?template=rate-error.yml) with the official source, or use the [contact page](https://payrollfigures.com/contact) on PayrollFigures. Confirmed errors are fixed here and on the site together, and logged publicly in the [corrections log](https://payrollfigures.com/corrections).

## How this repository is maintained

This repository is exported from the PayrollFigures codebase, where the engine lives as a package the site imports directly. The export copies the engine's source, data and tests unchanged and regenerates the data source list and checksums, so the code here is always the code the site runs. See [CONTRIBUTING.md](CONTRIBUTING.md) for how changes flow back.

## Disclaimer

The engine produces estimates of payroll withholding, not tax, legal or financial advice. Withholding is not the same as the tax you will owe for the year. For official guidance use the [IRS Tax Withholding Estimator](https://www.irs.gov/individuals/tax-withholding-estimator) and your state revenue agency. See the [PayrollFigures disclaimer](https://payrollfigures.com/disclaimer).

## License

[MIT](LICENSE) © 2026 Ethan Caldwell (PayrollFigures). Built and maintained by the team behind [PayrollFigures](https://payrollfigures.com), free US paycheck and payroll calculators.
