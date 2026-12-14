# Contributing

Thank you for helping keep these figures right. The most useful contribution is a **checked error report**: a figure in `data/` or a calculated result that does not match the official source.

## Reporting a rate or result error

[Open a rate error issue](https://github.com/payrollfigures/payroll-engine/issues/new?template=rate-error.yml). Include:

1. The data file or function.
2. What the official source says, with a link to the agency document and its revision date.
3. What the engine has or returns. For a calculation, made-up example inputs are fine.

Please never post your own salary, SSN or anything else that identifies you.

Confirmed errors are fixed in the engine and on [PayrollFigures](https://payrollfigures.com) together, and logged in the public [corrections log](https://payrollfigures.com/corrections).

## Pull requests

This repository is exported from the PayrollFigures codebase, so a merged pull request is applied there first and then appears here in the next export. Pull requests are welcome; the rules the engine follows are:

- **Every number comes from a data file.** No rates, thresholds or wage bases as constants in code.
- **Every data file cites official sources** in `meta.source_urls` (the agency that sets the rule, with the document's revision date). Secondary sources are marked `"kind": "secondary"` and the file's status is then `aggregator-only`.
- **`verified_on` changes only when figures or tests change**, and is the date a person compared the file with its sources.
- **Every change to a formula or rate comes with a golden test** worked by hand from the official table, in `tests/golden/`.
- **No approximations.** A state is added with its own withholding method and at least five golden tests per tax year, or not at all.
- **No I/O.** The engine never fetches, logs or stores anything; it must stay safe to run on a person's own pay in their browser.

## Development

```sh
npm ci
npm test            # all tests
npm run typecheck
npm run build       # dist/ (ESM + CommonJS + types)
npm run site:dev    # build the GitHub Pages site and serve it locally
```
