# Data sources

Every number the engine uses lives in a JSON file under [`data/`](../data). Each file carries the official documents it was copied from, the date a person last checked it against them, and whether a credentialed reviewer has signed it off. This page is generated from those files by the export script, so it always matches the code.

- **86 data files**, citing **245 official documents** (IRS, SSA, DOL and state revenue and labor agencies)
- **86 of 86** files signed off by a credentialed reviewer
- Latest check against the sources: **2026-12-13**
- SHA-256 of every file: [`data/CHECKSUMS.sha256`](../data/CHECKSUMS.sha256)

The same list, with the calculators that use each file, is on [payrollfigures.com/sources](https://payrollfigures.com/sources). Found a figure that does not match its source? [Open a rate error issue](https://github.com/payrollfigures/payroll-engine/issues/new?template=rate-error.yml) or see the [corrections log](https://payrollfigures.com/corrections).

## Contents

- [Federal](#federal)
- [Alaska](#alaska)
- [Arizona](#arizona)
- [California](#california)
- [Colorado](#colorado)
- [Florida](#florida)
- [Georgia](#georgia)
- [Illinois](#illinois)
- [Indiana](#indiana)
- [Maryland](#maryland)
- [Massachusetts](#massachusetts)
- [Michigan](#michigan)
- [Minnesota](#minnesota)
- [Nevada](#nevada)
- [Oregon](#oregon)
- [Tennessee](#tennessee)
- [Texas](#texas)
- [US-states](#us-states)
- [Virginia](#virginia)
- [Washington](#washington)
- [Wisconsin](#wisconsin)

## Federal

### 2027 payroll tax changes by state

File: [`data/changes/2027.json`](../data/changes/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [US DOL Wage and Hour Division - State Minimum Wage Laws](https://www.dol.gov/agencies/whd/minimum-wage/state) (Updated November 5, 2026)

### Federal income tax withholding and brackets 2026

File: [`data/federal/2026.json`](../data/federal/2026.json) · Tax year 2026 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [IRS Publication 15-T (2026), Federal Income Tax Withholding Methods](https://www.irs.gov/pub/irs-prior/p15t--2026.pdf) (Dec 3, 2025)
- [IRS Rev. Proc. 2025-32, 2026 inflation adjustments](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf) (As in effect on Oct 9, 2025)
- [IRS Publication 15 (2026), Employer's Tax Guide](https://www.irs.gov/pub/irs-prior/p15--2026.pdf) (Dec 15, 2025)
- [Schedule 1-A (Form 1040) – tips and overtime deduction phase-out](https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf) (2026 form, created 6/16/26)
- [Form W-4 (2026)](https://www.irs.gov/pub/irs-pdf/fw4.pdf) (Created 12/8/25)

### Federal income tax withholding and brackets 2027

File: [`data/federal/2027.json`](../data/federal/2027.json) · Tax year 2027 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [IRS Publication 15-T (2027), Federal Income Tax Withholding Methods](https://www.irs.gov/pub/irs-pdf/p15t.pdf) (Dec 2, 2026)
- [IRS Rev. Proc. 2026-35 (IRB 2026-48), 2027 inflation adjustments](https://www.irs.gov/irb/2026-48_irb) (IRB 2026-48, Nov 23, 2026)
- [IRS news release IR-2026-133: tax year 2027 inflation adjustments](https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts) (Nov 5, 2026)
- [IRS Publication 15 (2027) – draft](https://www.irs.gov/pub/irs-dft/p15--dft.pdf) (Draft, Dec 8, 2026)
- [Schedule 1-A (Form 1040) – tips and overtime deduction phase-out](https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf) (2026 form, created 6/16/26)
- [Form W-4 (2027) – draft](https://www.irs.gov/pub/irs-dft/fw4--dft.pdf) (Draft, created 12/9/26)

### Social Security and Medicare 2026

File: [`data/fica/2026.json`](../data/fica/2026.json) · Tax year 2026 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [SSA – Contribution and Benefit Base](https://www.ssa.gov/oact/cola/cbb.html) (2026 base $184,500)
- [IRS Publication 15 (2026), Employer’s Tax Guide](https://www.irs.gov/pub/irs-prior/p15--2026.pdf) (Dec 15, 2025)

### Social Security and Medicare 2027

File: [`data/fica/2027.json`](../data/fica/2027.json) · Tax year 2027 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [SSA – Contribution and Benefit Base](https://www.ssa.gov/oact/cola/cbb.html) (Announced Oct 2026: "For earnings in 2027, this base is $192,300.")
- [IRS Publication 15 (2027) – draft](https://www.irs.gov/pub/irs-dft/p15--dft.pdf) (Draft, Dec 8, 2026)

### Federal unemployment tax (FUTA) 2027

File: [`data/futa/2027.json`](../data/futa/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [IRS Topic No. 759, Form 940 – Employer's Annual Federal Unemployment (FUTA) Tax Return](https://www.irs.gov/taxtopics/tc759) (Page last reviewed or updated Nov 9, 2026)
- [IRS Instructions for Form 940](https://www.irs.gov/instructions/i940) (Instructions for Form 940 (2026))
- [U.S. Department of Labor – FUTA credit reductions](https://oui.doleta.gov/unemploy/futa_credit.asp) (List updated each November for the current year)

### Federal overtime (FLSA)

File: [`data/overtime-rules/us.json`](../data/overtime-rules/us.json) · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – Overtime Pay](https://www.dol.gov/agencies/whd/overtime)
- [29 CFR 785.48 – Use of time clocks (rounding)](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-B/part-785/subpart-D/section-785.48)
- [29 CFR 785.18 – Rest periods](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-B/part-785/subpart-C/section-785.18)
- [29 CFR 785.19 – Meal periods](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-B/part-785/subpart-C/section-785.19)

### FLSA overtime and the regular rate of pay

File: [`data/rules/flsa-overtime.json`](../data/rules/flsa-overtime.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. DOL Wage and Hour Division – Fact Sheet #23: Overtime Pay Requirements of the FLSA](https://www.dol.gov/agencies/whd/fact-sheets/23-flsa-overtime-pay) (Revised October 2019)
- [U.S. DOL Wage and Hour Division – Fact Sheet #56C: Bonuses under the FLSA](https://www.dol.gov/agencies/whd/fact-sheets/56c-bonuses) (December 2019)

### Full-time and part-time hours definitions

File: [`data/rules/full-time.json`](../data/rules/full-time.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [IRS – Identifying Full-time Employees (Affordable Care Act)](https://www.irs.gov/affordable-care-act/employers/identifying-full-time-employees) (Page updated 14 Sep 2026)
- [IRS – Determining if an Employer is an Applicable Large Employer](https://www.irs.gov/affordable-care-act/employers/determining-if-an-employer-is-an-applicable-large-employer) (Page updated 8 Aug 2026)
- [26 CFR 54.4980H-1 and 54.4980H-2 (employer shared responsibility)](https://www.law.cornell.edu/cfr/text/26/54.4980H-2) (Current regulation text)
- [U.S. Bureau of Labor Statistics – CPS concepts and definitions (full- and part-time)](https://www.bls.gov/cps/definitions.htm) (Page modified 3 Nov 2026)
- [U.S. Department of Labor – Full-Time Employment](https://www.dol.gov/general/topic/workhours/full-time)

### FLSA tipped employees and tip pools

File: [`data/rules/tip-pool.json`](../data/rules/tip-pool.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. DOL Wage and Hour Division – Fact Sheet #15: Tipped Employees Under the FLSA](https://www.dol.gov/agencies/whd/fact-sheets/15-tipped-employees-flsa) (current web page)
- [29 CFR 531.54 – Tip pooling](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-B/part-531/subpart-D/section-531.54) (85 FR 86789 (Dec. 30, 2020), as amended at 86 FR 52986 (Sept. 24, 2021))

### Self-employment tax (Schedule SE) 2027

File: [`data/self-employment/2027.json`](../data/self-employment/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [IRS Topic No. 554, Self-employment tax](https://www.irs.gov/taxtopics/tc554) (Page last reviewed or updated Nov 9, 2026)
- [IRS Instructions for Schedule SE (Form 1040)](https://www.irs.gov/instructions/i1040sse) (2026 instructions, page updated Nov 4, 2026)
- [IRS Form 1040-ES, Estimated Tax for Individuals](https://www.irs.gov/forms-pubs/about-form-1040-es) (Current revision)

## Alaska

### Alaska overtime

File: [`data/overtime-rules/ak.json`](../data/overtime-rules/ak.json) · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Alaska Department of Labor – Wage and Hour FAQ](https://labor.alaska.gov/lss/whfaq.htm)

## Arizona

### Arizona pay frequency, final pay and breaks

File: [`data/pay-rules/az.json`](../data/pay-rules/az.json) · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Arizona Revised Statutes § 23-351 – Designation of paydays](https://www.azleg.gov/ars/23/00351.htm) (Current statute text, read Dec 13, 2026)
- [Arizona Revised Statutes § 23-353 – Payment of wages of discharged employee](https://www.azleg.gov/ars/23/00353.htm) (Current statute text, read Dec 13, 2026)
- [Industrial Commission of Arizona – Substantive Policy: Hours Worked](https://www.azica.gov/labor-substantive-policy-hours-worked)

### Arizona income tax withholding 2026

File: [`data/states/az/2026.json`](../data/states/az/2026.json) · Tax year 2026 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Arizona Department of Revenue – Form A-4, Employee’s Arizona Withholding Election (2026)](https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4_f.pdf) (2026 Form A-4)
- [Arizona Department of Revenue – Form A-4 Employer’s Instructions (2026)](https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4i.pdf) (2026 Form A-4 instructions)
- [Arizona Department of Revenue – Withholding FAQs](https://azdor.gov/business/withholding-tax/withholding-faqs) (Checked Dec 13, 2026)
- [Arizona Department of Revenue – Withholding Tax (Individual): 2.5% rate for 2023 and later, 2.0% default withholding](https://azdor.gov/individuals/withholding-tax-individual) (Checked Dec 13, 2026)
- [Arizona Revised Statutes § 43-401 – Withholding tax; rates; election by employee](https://www.azleg.gov/ars/43/00401.htm) (Current statute text, read Dec 13, 2026)
- [Industrial Commission of Arizona – Minimum Wage](https://www.azica.gov/labor-minimum-wage-main-page) (Checked Dec 13, 2026)
- [Arizona Department of Revenue – Form WEC Employee Withholding Exemption Certificate (residents of CA, IN, OR, VA)](https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2025_WECi.pdf) (2025 Form WEC instructions)

### Arizona income tax withholding 2027

File: [`data/states/az/2027.json`](../data/states/az/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Arizona Department of Revenue – Form A-4, Employee’s Arizona Withholding Election (2026)](https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4_f.pdf) (2026 Form A-4)
- [Arizona Department of Revenue – Form A-4 Employer’s Instructions (2026)](https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4i.pdf) (2026 Form A-4 instructions)
- [Arizona Department of Revenue – Withholding Forms (no 2027 Form A-4 listed)](https://azdor.gov/forms/withholding-forms) (Checked Dec 13, 2026)
- [Arizona Department of Revenue – Withholding FAQs](https://azdor.gov/business/withholding-tax/withholding-faqs) (Checked Dec 13, 2026)
- [Arizona Department of Revenue – Withholding Tax (Individual): 2.5% rate for 2023 and later, 2.0% default withholding](https://azdor.gov/individuals/withholding-tax-individual) (Checked Dec 13, 2026)
- [Arizona Revised Statutes § 43-401 – Withholding tax; rates; election by employee](https://www.azleg.gov/ars/43/00401.htm) (Current statute text, read Dec 13, 2026)
- [Industrial Commission of Arizona – 2027 Fair Wages and Healthy Families Act poster](https://www.azica.gov/sites/default/files/2026-09/2027%20THE%20FAIR%20WAGES%20AND%20HEALTHY%20FAMILIES%20ACT_1.pdf) (Effective January 1, 2027)
- [Arizona Department of Revenue – Form WEC Employee Withholding Exemption Certificate (residents of CA, IN, OR, VA)](https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2025_WECi.pdf) (2025 Form WEC instructions)

## California

### California State Disability Insurance 2026

File: [`data/leave-programs/ca-sdi/2026.json`](../data/leave-programs/ca-sdi/2026.json) · Tax year 2026 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [EDD – Rates and Withholding](https://edd.ca.gov/en/payroll_taxes/rates_and_withholding) (2026 SDI rate 1.3%; no taxable wage limit since Jan 1, 2024)

### California State Disability Insurance 2027

File: [`data/leave-programs/ca-sdi/2027.json`](../data/leave-programs/ca-sdi/2027.json) · Tax year 2027 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [EDD – Rates and Withholding](https://edd.ca.gov/en/payroll_taxes/rates_and_withholding) (2027 SDI rate 1.4%; no taxable wage limit since Jan 1, 2024)

### California overtime

File: [`data/overtime-rules/ca.json`](../data/overtime-rules/ca.json) · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [California DIR – Overtime FAQ](https://www.dir.ca.gov/dlse/faq_overtime.htm)
- [California DIR – Overtime exceptions](https://www.dir.ca.gov/dlse/FAQ_OvertimeExceptions.htm)

### California pay frequency, final pay and breaks

File: [`data/pay-rules/ca.json`](../data/pay-rules/ca.json) · Checked 2026-12-12 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [California Labor Code §204 – paydays](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=204.&lawCode=LAB)
- [California Labor Code §§201–203 – final wages](https://www.dir.ca.gov/dlse/faq_paydays.htm)
- [California DIR – Meal periods FAQ](https://www.dir.ca.gov/dlse/faq_mealperiods.htm)

### California income tax withholding 2026

File: [`data/states/ca/2026.json`](../data/states/ca/2026.json) · Tax year 2026 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [EDD – 2026 Withholding Schedules, Method B (exact calculation)](https://edd.ca.gov/siteassets/files/pdf_pub_ctr/26methb.pdf) (2026 Withholding Schedules – Method B (PDF dated Dec 1, 2025))
- [EDD – California Employer’s Guide (DE 44)](https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de44.pdf)
- [EDD – Employee’s Withholding Allowance Certificate (DE 4)](https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de4.pdf)
- [California DIR – Minimum wage FAQ](https://www.dir.ca.gov/dlse/faq_minimumwage.htm)

### California income tax withholding 2027

File: [`data/states/ca/2027.json`](../data/states/ca/2027.json) · Tax year 2027 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [EDD – 2027 Withholding Schedules, Method B (exact calculation)](https://edd.ca.gov/siteassets/files/pdf_pub_ctr/27methb.pdf) (2027 Withholding Schedules – Method B (PDF dated Nov 5, 2026))
- [EDD – California Employer’s Guide (DE 44)](https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de44.pdf)
- [EDD – Employee’s Withholding Allowance Certificate (DE 4)](https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de4.pdf)
- [California DIR – News Release 2026-66: 2027 minimum wage](https://dir.ca.gov/DIRNews/2026/2026-66.html) (Aug 13, 2026)

## Colorado

### Colorado FAMLI premium 2026

File: [`data/leave-programs/co-famli/2026.json`](../data/leave-programs/co-famli/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Colorado Department of Labor and Employment – FAMLI Business Brief: FAMLI & IRS Updates](https://content.govdelivery.com/accounts/CODLE/bulletins/42ffc1a) (Oct 21, 2026: 2026 premium rate 0.88% of wages)
- [SSA – Contribution and Benefit Base (premium wage cap)](https://www.ssa.gov/oact/cola/cbb.html) (2026 base $184,500)

### Colorado FAMLI premium 2027

File: [`data/leave-programs/co-famli/2027.json`](../data/leave-programs/co-famli/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Colorado Department of Labor and Employment – FAMLI Business Brief: FAMLI & IRS Updates](https://content.govdelivery.com/accounts/CODLE/bulletins/42ffc1a) (Oct 21, 2026: "The 2027 premium rate will be 0.86% of wages", down from 0.88% in 2026)
- [Colorado Department of Labor and Employment – FAMLI Business Brief: Q3 wage reports are due Oct 31](https://content.govdelivery.com/accounts/CODLE/bulletins/42d3518) (Sep 30, 2026: 2027 premium rate 0.86% effective Jan 1, 2027)
- [SSA – Contribution and Benefit Base (premium wage cap)](https://www.ssa.gov/oact/cola/cbb.html) (2027 base $192,300)

### Colorado daily overtime

File: [`data/overtime-rules/co.json`](../data/overtime-rules/co.json) · Checked 2026-12-12 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. DOL – State labor law summary (overtime)](https://www.dol.gov/agencies/whd/minimum-wage/state)

### Colorado pay frequency, final pay and breaks

File: [`data/pay-rules/co.json`](../data/pay-rules/co.json) · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Colorado Wage Act, C.R.S. 8-4-103 (pay frequency) and 8-4-109 (final pay) – CDLE Division of Labor Standards and Statistics](https://cdle.colorado.gov/wage-and-hour-law)
- [Colorado Overtime and Minimum Pay Standards (COMPS) Order, Rule 5 (meal and rest periods) – CDLE](https://cdle.colorado.gov/dlss/labor-laws-by-topic)

### Colorado income tax withholding and occupational privilege taxes 2026

File: [`data/states/co/2026.json`](../data/states/co/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Colorado Department of Revenue – DR 1098, 2026 Colorado Withholding Worksheet for Employers](https://tax.colorado.gov/sites/default/files/documents/DR_1098_Colorado_Withholding_Worksheet_for_Employees.pdf) (DR 1098 (10/21/25))
- [Colorado Department of Revenue – Colorado Wage Withholding Tax Guide](https://tax.colorado.gov/sites/tax/files/documents/Wage_Withholding_Tax_Guide_Jan_2026.pdf) (Revised January 2026)
- [City of Greenwood Village – Occupational Privilege Tax (OPT)](https://www.greenwoodvillage.com/1220/Occupational-Privilege-Tax-OPT) (Checked Dec 13, 2026 (page undated))
- [City of Glendale – Occupational Privilege Tax](https://www.glendale.co.us/355/Occupational-Privilege-Tax) (Checked Dec 13, 2026 (page undated))
- [City of Sheridan – Occupational Privilege Tax](https://ci.sheridan.co.us/288/Occupational-Privilege-Tax) (Checked Dec 13, 2026 (page undated))
- [City of Aurora – Occupational Privilege Tax (repealed)](https://www.auroragov.org/business_services/taxes/occupational_privilege_tax) (Checked Dec 13, 2026: repealed effective Jan 1, 2025)
- [City and County of Denver – Occupational Privilege Tax](https://www.denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Department-of-Finance/Our-Divisions/Treasury/Business-Tax-Information/Occupational-Privilege-Tax) (Not reachable on Dec 13, 2026; figures not re-verified)
- [U.S. Department of Labor – State minimum wage laws (Colorado entry)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Checked Dec 13, 2026: Colorado $15.16)

### Colorado income tax withholding and occupational privilege taxes 2027

File: [`data/states/co/2027.json`](../data/states/co/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Colorado Department of Revenue – DR 1098, 2027 Colorado Withholding Worksheet for Employers](https://tax.colorado.gov/sites/default/files/2026-11/DR_1098_2027.pdf) (DR 1098 (11/17/26))
- [Colorado Department of Revenue – DR 0004, 2027 Colorado Employee Withholding Certificate](https://tax.colorado.gov/sites/default/files/2026-11/DR0004_2027.pdf) (DR 0004 (11/13/26))
- [Colorado Department of Revenue – Colorado Wage Withholding Tax Guide](https://tax.colorado.gov/sites/tax/files/documents/Wage_Withholding_Tax_Guide_Jan_2026.pdf) (Revised January 2026)
- [City of Greenwood Village – Occupational Privilege Tax (OPT)](https://www.greenwoodvillage.com/1220/Occupational-Privilege-Tax-OPT) (Checked Dec 13, 2026 (page undated))
- [City of Glendale – Occupational Privilege Tax](https://www.glendale.co.us/355/Occupational-Privilege-Tax) (Checked Dec 13, 2026 (page undated))
- [City of Sheridan – Occupational Privilege Tax](https://ci.sheridan.co.us/288/Occupational-Privilege-Tax) (Checked Dec 13, 2026 (page undated))
- [City of Aurora – Occupational Privilege Tax (repealed)](https://www.auroragov.org/business_services/taxes/occupational_privilege_tax) (Checked Dec 13, 2026: repealed effective Jan 1, 2025)
- [City and County of Denver – Occupational Privilege Tax](https://www.denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Department-of-Finance/Our-Divisions/Treasury/Business-Tax-Information/Occupational-Privilege-Tax) (Not reachable on Dec 13, 2026; figures not re-verified)
- [Colorado Department of Labor and Employment – 2027 PAY CALC Order, 7 CCR 1103-14](https://cdle.colorado.gov/sites/g/files/lrnvjt4661/files/adopted_2027_pay_calc_order_7_ccr_1103-14_11.5.2026.pdf) (Adopted Nov 5, 2026; effective Jan 1, 2027)
- [Colorado Department of Labor and Employment – Press release: minimum wage will increase to $15.71/hour in 2027](https://cdle.colorado.gov/press-releases/press-release-colorado-minimum-wage-will-increase-to-1571/hour-in-2027) (Aug 13, 2026)
- [U.S. Department of Labor – State minimum wage laws (Colorado entry)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Checked Dec 13, 2026)

## Florida

### Florida pay frequency, final pay, breaks and employee payroll deductions

File: [`data/pay-rules/fl.json`](../data/pay-rules/fl.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – State Payday Requirements (footnote 1: “Alabama and Florida. No regulations or not specified.”)](https://www.dol.gov/agencies/whd/state/payday) (Updated Jan 1, 2023)
- [U.S. Department of Labor – Last Paycheck](https://www.dol.gov/general/topic/wages/lastpaycheck) (Checked Dec 13, 2026: federal law does not require immediate payment of a final paycheck)
- [Florida Statutes s. 450.081 – Hours of work in certain occupations (minors' meal periods)](https://www.flsenate.gov/Laws/Statutes/2026/450.081) (2026 Florida Statutes)
- [U.S. Department of Labor – Minimum Paid Rest Period Requirements Under State Law](https://www.dol.gov/agencies/whd/state/rest-periods) (Revised Jan 1, 2023: Florida not listed (“States not listed do not require paid rest periods”))
- [U.S. Department of Labor – Minimum Length of Meal Period Required under State Law](https://www.dol.gov/agencies/whd/state/meal-breaks) (Revised Jan 1, 2023: Florida listed only for minors)
- [Florida Statutes s. 448.01 – Legal day's work (manual labor)](https://www.flsenate.gov/Laws/Statutes/2026/448.01) (2026 Florida Statutes: 10 hours a legal day's work for manual labor without a written contract; extra pay, no rate set)
- [Florida Statutes s. 443.131 – Contributions (reemployment assistance)](https://www.flsenate.gov/Laws/Statutes/2026/443.131) (2026 Florida Statutes: contributions are payable by each employer and may not be deducted from employees' wages)

### Florida wage taxes and minimum wage 2026

File: [`data/states/fl/2026.json`](../data/states/fl/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [The Florida Constitution – Art. VII, s. 5 (no tax on the income of natural persons) and Art. X, s. 24 (minimum wage)](https://www.flsenate.gov/Laws/Constitution) (Checked Dec 13, 2026: $10.00 on Sept 30, 2021, rising $1.00 each Sept 30 to $15.00 on Sept 30, 2026)
- [U.S. Department of Labor – Minimum Wages for Tipped Employees](https://www.dol.gov/agencies/whd/state/minimum-wage/tipped) (Last revised Nov 5, 2026: Florida maximum tip credit $3.02)

### Florida wage taxes and minimum wage 2027

File: [`data/states/fl/2027.json`](../data/states/fl/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [The Florida Constitution – Art. VII, s. 5 (no tax on the income of natural persons) and Art. X, s. 24 (minimum wage)](https://www.flsenate.gov/Laws/Constitution) (Checked Dec 13, 2026: $15.00 on Sept 30, 2026; CPI adjustment calculated each Sept 30 from 2027, taking effect the following Jan 1)
- [Florida Statutes s. 448.110 – State minimum wage; annual wage adjustment (2026)](https://www.flsenate.gov/Laws/Statutes/2026/448.110) (2026 Florida Statutes: adjusted rate published by Oct 15, effective the following Jan 1)
- [U.S. Department of Labor – Minimum Wages for Tipped Employees](https://www.dol.gov/agencies/whd/state/minimum-wage/tipped) (Last revised Nov 5, 2026: Florida $15.00, maximum tip credit $3.02, cash wage $11.98; annual updates from Jan 1, 2028)
- [U.S. Department of Labor – State Minimum Wage Laws (Florida)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Last updated Nov 5, 2026: Florida $15.00)

## Georgia

### Georgia pay frequency, final pay and breaks

File: [`data/pay-rules/ga.json`](../data/pay-rules/ga.json) · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Georgia Department of Labor – Individuals FAQs: Fair Labor Standards Act (breaks and meal periods)](https://dol.georgia.gov/faqs-individuals/individuals-faqs-fair-labor-standards-act) (Checked Dec 13, 2026)
- [Georgia Department of Labor – Individuals FAQs: Laws and Regulations (final pay disputes)](https://dol.georgia.gov/faqs-individuals/individuals-faqs-laws-and-regulations) (Checked Dec 13, 2026)
- [Georgia Department of Labor – Employment Laws and Rules (O.C.G.A. Title 34)](https://dol.georgia.gov/employment-laws-and-rules)

### Georgia income tax withholding 2026

File: [`data/states/ga/2026.json`](../data/states/ga/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Georgia Department of Revenue – 2026 Employer’s Withholding Tax Guide](https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-september-2026/download) (Revised September 2026 (Percentage Method Tables E and F, p. 51–52; What’s New for 2026, p. 3))
- [Georgia Department of Revenue – Form G-4 Employee’s Withholding Allowance Certificate](https://dor.georgia.gov/document/form/tsdemployeeswithholdingallowancecertificateg-4pdf/download) (G-4 (Rev. 06/03/26))
- [Georgia Department of Labor – Minimum Wage](https://dol.georgia.gov/minimum-wage) (Checked Dec 13, 2026)

### Georgia income tax withholding 2027

File: [`data/states/ga/2027.json`](../data/states/ga/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Georgia Department of Revenue – 2026 Employer’s Withholding Tax Guide](https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-september-2026/download) (Revised September 2026 (Percentage Method Tables E and F, p. 51–52; What’s New for 2026, p. 3))
- [Georgia Department of Revenue – Employer’s Tax Guide page (lists the 2026 guide; no 2027 guide posted)](https://dor.georgia.gov/employers-tax-guide) (Checked Dec 13, 2026)
- [Georgia Department of Revenue – Form G-4 Employee’s Withholding Allowance Certificate](https://dor.georgia.gov/document/form/tsdemployeeswithholdingallowancecertificateg-4pdf/download) (G-4 (Rev. 06/03/26))
- [Georgia Department of Labor – Minimum Wage](https://dol.georgia.gov/minimum-wage) (Checked Dec 13, 2026)
- [Governor of Georgia – HB 463 (2026), Georgia Economic Growth and Tax Relief Act](https://gov.georgia.gov/document/2026-signed-legislation/hb-463/download) (Signed May 11, 2026; 0.125-point annual cuts from Jan 1, 2027, conditional on the December 1 tests)

## Illinois

### Illinois pay frequency and final pay

File: [`data/pay-rules/il.json`](../data/pay-rules/il.json) · Checked 2026-12-12 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Illinois Wage Payment and Collection Act (820 ILCS 115)](https://www.ilga.gov/legislation/ilcs/ilcs3.asp?ActID=2402&ChapterID=68)
- [Illinois Department of Labor – Wage Payment and Collection](https://labor.illinois.gov/laws-rules/fls/wage-payment.html)

### Illinois income tax withholding 2026

File: [`data/states/il/2026.json`](../data/states/il/2026.json) · Tax year 2026 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Illinois Department of Revenue – Booklet IL-700-T (2026)](https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/currentyear/il-700-t.pdf) (R-12/25, effective Jan 1, 2026)
- [Illinois Form IL-W-4](https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/currentyear/il-w-4.pdf) (R-07/23)
- [Illinois Department of Labor – Minimum Wage Law](https://labor.illinois.gov/laws-rules/fls/minimum-wage-law.html)

### Illinois income tax withholding 2027

File: [`data/states/il/2027.json`](../data/states/il/2027.json) · Tax year 2027 · Checked 2026-12-12 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Illinois Department of Revenue – Booklet IL-700-T (2026)](https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/currentyear/il-700-t.pdf) (R-12/25, effective Jan 1, 2026)
- [Illinois Department of Revenue – Withholding tax draft forms (2027 IL-700-T “coming soon”)](https://tax.illinois.gov/taxprofessionals/draft-forms/withholding-tax-draft-forms.html) (Checked Dec 12, 2026)
- [Illinois Department of Labor – Minimum Wage Law](https://labor.illinois.gov/laws-rules/fls/minimum-wage-law.html)

## Indiana

### Indiana pay frequency, final pay and breaks

File: [`data/pay-rules/in.json`](../data/pay-rules/in.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Indiana Code § 22-2-5-1 – Payment; voluntarily leaving employment](https://iga.in.gov/laws/2026/ic/titles/22#22-2-5-1) (2026 Indiana Code (as amended by P.L.51-2007))
- [Indiana Code § 22-2-9-2 – Discharge of employee; unpaid wages](https://iga.in.gov/laws/2026/ic/titles/22#22-2-9-2) (2026 Indiana Code)
- [IN.gov FAQ (Department of Labor) – Does my employer have to give me a break during my work shift?](https://faqs.in.gov/hc/en-us/articles/115005216148-Does-my-employer-have-to-give-me-a-break-during-my-work-shift) (FAQ article, read 13 Dec 2026)
- [Indiana Code § 22-2-18.1-27 – Employment of minors: rules; rest breaks](https://iga.in.gov/laws/2026/ic/titles/22#22-2-18.1-27) (2026 Indiana Code (as amended by P.L.91-2026))

### Indiana state and county income tax withholding 2026

File: [`data/states/in/2026.json`](../data/states/in/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Departmental Notice #1 - Indiana County Tax Rates: Effective Jan. 1, 2026 (superseded; retrieved from Internet Archive copy of the DOR URL)](https://web.archive.org/web/20260116121024/https://www.in.gov/dor/files/dn01.pdf) (Effective Jan. 1, 2026 (R46 / 01-26))
- [Departmental Notice #1 - How to Compute Withholding for State and County Income Tax; Indiana County Tax Rates: Effective Oct. 1, 2026 (current live version as of 13 Dec 2026)](https://www.in.gov/dor/files/dn01.pdf) (Effective Oct. 1, 2026 (R47 / 10-26))
- [Departmental Notice #1 - Indiana County Tax Rates: Effective Oct. 1, 2025 (superseded; Internet Archive copy)](https://web.archive.org/web/20251108221909/https://www.in.gov/dor/files/dn01.pdf) (Effective Oct. 1, 2025 (R46 / 10-25))
- [DOR Rates, Fees & Penalties page (Income tax rates)](https://www.in.gov/dor/resources/tax-rates-and-reports/rates-fees-and-penalties/) (web page, retrieved 13 Dec 2026 (undated))
- [Form WH-4, Employee's Withholding Exemption and County Status Certificate (State Form 48845)](https://forms.in.gov/Download.aspx?id=2702) (R10 / 8-23)
- [Indiana Department of Labor – Indiana Minimum Wage Law poster ($7.25 per hour)](https://www.in.gov/dol/files/updated-pdfs-4-7-2026/Indiana2009MinimumWage.pdf) (Poster file updated 4-7-2026; rate $7.25 since July 24, 2009)

### Indiana state and county income tax withholding 2027

File: [`data/states/in/2027.json`](../data/states/in/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [DOR Rates, Fees & Penalties page (Income tax rates)](https://www.in.gov/dor/resources/tax-rates-and-reports/rates-fees-and-penalties/) (web page, retrieved 13 Dec 2026 (undated))
- [Departmental Notice #1 - How to Compute Withholding for State and County Income Tax; Indiana County Tax Rates: Effective Oct. 1, 2026 (current live version as of 13 Dec 2026)](https://www.in.gov/dor/files/dn01.pdf) (Effective Oct. 1, 2026 (R47 / 10-26))
- [Form WH-4, Employee's Withholding Exemption and County Status Certificate (State Form 48845)](https://forms.in.gov/Download.aspx?id=2702) (R10 / 8-23)
- [DLGF memo 'Legislation Affecting Local Income Taxes' (Jason Cockerill, Commissioner)](https://www.in.gov/dlgf/files/2026-memos/Legislation-Affecting-Local-Income-Taxes.pdf) (dated July 17, 2026)
- [DOR Legislative Synopsis 2026](https://www.in.gov/dor/files/legislative-synopsis-2026.pdf) (Last revised: April 2026)
- [Indiana Department of Labor – Indiana Minimum Wage Law poster ($7.25 per hour)](https://www.in.gov/dol/files/updated-pdfs-4-7-2026/Indiana2009MinimumWage.pdf) (Poster file updated 4-7-2026; rate $7.25 since July 24, 2009)

## Maryland

### Maryland Family and Medical Leave Insurance (FAMLI) contributions 2026

File: [`data/leave-programs/md-famli/2026.json`](../data/leave-programs/md-famli/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Maryland Department of Labor, FAMLI Division – Make contributions](https://paidleave.maryland.gov/employers/make-contributions/) (Checked Dec 13, 2026: 0.9% of wages up to the Social Security wage cap, split 0.45% / 0.45%, for wages paid Jan 1 – Dec 31, 2027)
- [Maryland Department of Labor – FAMLI Frequently Asked Contribution Questions](https://paidleave.maryland.gov/files/famli-faqs-contributions-april-2026.pdf) (April 2026: payroll deductions begin Jan 1, 2027; first quarterly payment due Apr 30, 2027)

### Maryland Family and Medical Leave Insurance (FAMLI) contributions 2027

File: [`data/leave-programs/md-famli/2027.json`](../data/leave-programs/md-famli/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Maryland Department of Labor, FAMLI Division – Make contributions](https://paidleave.maryland.gov/employers/make-contributions/) (Checked Dec 13, 2026: 0.9% of wages up to the Social Security wage cap, split 0.45% / 0.45%, for wages paid Jan 1 – Dec 31, 2027)
- [Maryland Department of Labor – FAMLI Frequently Asked Contribution Questions](https://paidleave.maryland.gov/files/famli-faqs-contributions-april-2026.pdf) (April 2026: payroll deductions begin Jan 1, 2027; first quarterly payment due Apr 30, 2027)
- [Social Security Administration – Contribution and benefit base](https://www.ssa.gov/oact/cola/cbb.html) (Announced Oct 2026: $192,300 for 2027)

### Maryland pay frequency, final pay and breaks

File: [`data/pay-rules/md.json`](../data/pay-rules/md.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Maryland Department of Labor – Frequency of Pay (Maryland Guide to Wage Payment and Employment Standards)](https://www.labor.maryland.gov/labor/wagepay/wpfrequency.shtml) (Checked Dec 13, 2026)
- [Maryland Department of Labor – Termination Pay](https://www.labor.maryland.gov/labor/wagepay/wppayonterm.shtml) (Checked Dec 13, 2026)
- [Maryland Department of Labor – Breaks, Benefits and Days Off](https://www.labor.maryland.gov/labor/wagepay/wpbreaks.shtml) (Checked Dec 13, 2026)
- [Maryland Department of Labor – Healthy Retail Employee Act (Shift Breaks)](https://www.labor.maryland.gov/labor/wagepay/wphealthy.shtml) (Checked Dec 13, 2026)

### Maryland state and local income tax withholding 2026

File: [`data/states/md/2026.json`](../data/states/md/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Comptroller of Maryland – Maryland Employer Withholding Guide (percentage method, effective January 2026)](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/withholding-guide.pdf) (Revised December 2025; standard deduction $3,400, exemption $3,200, state withholding rates 4.75%–6.50%)
- [Comptroller of Maryland – Maryland Income Tax Rates and Brackets (local income tax rates by county)](https://services.marylandcomptroller.gov/taxes/en/maryland-income-tax-rates-and-brackets?id=kb_article_view&sysparm_article=KB0010014) (KB0010014, checked Dec 13, 2026 (lists the 2025 and 2026 tax years))
- [Comptroller of Maryland, Central Payroll Bureau – 2026 Maryland State and Local Income Tax Withholding Information](https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf) (Memo dated Feb 4, 2026)
- [Comptroller of Maryland – Tax Alert: Changes to standard and itemized deductions and to state and local income tax rates from the 2025 Legislative Session](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/legal-publications/alerts/tax-alert-changes-to-standard-and-itemized-deductions-and-to-state-and-local-income-tax-rates-from-the-2025-legislative-session.pdf) (Revised December 22, 2025)
- [Comptroller of Maryland – 2026 withholding exemption certificate instructions and Personal Exemptions Worksheet (exemption value by federal AGI)](https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/forms/withholding/2026-instructions-mw507.pdf) (2026 form, page 2 worksheet)
- [Maryland Department of Labor – Maryland Minimum Wage and Overtime Law](https://www.labor.maryland.gov/labor/wages/wagehrfacts.shtml) (Checked Dec 13, 2026: $15 per hour; county rates as of Jul 1, 2026)

### Maryland state and local income tax withholding 2027

File: [`data/states/md/2027.json`](../data/states/md/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Comptroller of Maryland – Maryland Employer Withholding Guide (percentage method, effective January 2026)](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/withholding-guide.pdf) (Revised December 2025; standard deduction $3,400, exemption $3,200, state withholding rates 4.75%–6.50%)
- [Comptroller of Maryland – 2027 Employer Withholding Guide](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2027/withholding-guide.pdf) (Checked Dec 13, 2026: not yet published (HTTP 404); KB0010014 still lists 2025 and 2026 local rates only)
- [Comptroller of Maryland – Maryland Income Tax Rates and Brackets (local income tax rates by county)](https://services.marylandcomptroller.gov/taxes/en/maryland-income-tax-rates-and-brackets?id=kb_article_view&sysparm_article=KB0010014) (KB0010014, checked Dec 13, 2026 (lists the 2025 and 2026 tax years))
- [Department of Legislative Services – Factors Affecting Local Fiscal Capacity (presentation to the General Assembly), pp. 22–23: CY 2027 county income tax rates](https://mgaleg.maryland.gov/meeting_material/2026/mms%20-%20134377693355794174%20-%20DLS2%20-%20Factors%20Affecting%20Local%20Fiscal%20Capacity.pdf) (October 30, 2026)
- [Montgomery County Council – Resolution 20-1121, County Income Tax – Rate Increase and Brackets](https://apps.montgomerycountymd.gov/ccllims/DownloadFilePage?FileName=12808_1_26787_Resolution_20-1121_Adopted_20260513.pdf) (Adopted May 13, 2026; effective for the taxable year beginning Jan 1, 2027)
- [Comptroller of Maryland – Tax Alert: Changes to standard and itemized deductions and to state and local income tax rates from the 2025 Legislative Session](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/legal-publications/alerts/tax-alert-changes-to-standard-and-itemized-deductions-and-to-state-and-local-income-tax-rates-from-the-2025-legislative-session.pdf) (Revised December 22, 2025)
- [Comptroller of Maryland – 2027 Form MW507 and Personal Exemptions Worksheet](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/forms/2027/mw507.pdf) (COM/RAD-036 11/26; standard deduction $3,500 on page 2)
- [Comptroller of Maryland – 2026 withholding exemption certificate instructions and Personal Exemptions Worksheet (exemption value by federal AGI)](https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/forms/withholding/2026-instructions-mw507.pdf) (2026 form, page 2 worksheet)
- [Maryland Department of Labor – Maryland Minimum Wage and Overtime Law](https://www.labor.maryland.gov/labor/wages/wagehrfacts.shtml) (Checked Dec 13, 2026: $15 per hour; county rates as of Jul 1, 2026)

## Massachusetts

### Massachusetts Paid Family and Medical Leave contributions 2026

File: [`data/leave-programs/ma-pfml/2026.json`](../data/leave-programs/ma-pfml/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Massachusetts DFML – Paid Family and Medical Leave employer contribution rates and calculator (2026 section)](https://www.mass.gov/info-details/paid-family-and-medical-leave-employer-contribution-rates-and-calculator) (Last updated Oct 1, 2026)
- [Massachusetts DFML – Wage contributions & reporting for Paid Family and Medical Leave](https://www.mass.gov/info-details/wage-contributions-reporting-for-paid-family-and-medical-leave) (Last updated Oct 21, 2024: “Individual contributions are capped by the Social Security taxable maximum.”)
- [SSA – Contribution and Benefit Base](https://www.ssa.gov/oact/cola/cbb.html) (2026 base $184,500)

### Massachusetts Paid Family and Medical Leave contributions 2027

File: [`data/leave-programs/ma-pfml/2027.json`](../data/leave-programs/ma-pfml/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Massachusetts DFML – Paid Family and Medical Leave employer contribution rates and calculator (2027 section)](https://www.mass.gov/info-details/paid-family-and-medical-leave-employer-contribution-rates-and-calculator) (Last updated Oct 1, 2026; reflects Chapter 101 of the Acts of 2026)
- [Massachusetts DFML – Wage contributions & reporting for Paid Family and Medical Leave](https://www.mass.gov/info-details/wage-contributions-reporting-for-paid-family-and-medical-leave) (Last updated Oct 21, 2024: “Individual contributions are capped by the Social Security taxable maximum.”)
- [SSA – Contribution and Benefit Base](https://www.ssa.gov/oact/cola/cbb.html) (2027 base $192,300)

### Massachusetts pay frequency, final pay and breaks

File: [`data/pay-rules/ma.json`](../data/pay-rules/ma.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Massachusetts Attorney General – Pay and recordkeeping](https://www.mass.gov/guides/pay-and-recordkeeping) (Checked Dec 13, 2026)
- [Massachusetts Attorney General – Breaks and time off](https://www.mass.gov/guides/breaks-and-time-off) (Checked Dec 13, 2026)
- [M.G.L. c. 149, §§ 100–101 – Meal breaks](https://malegislature.gov/Laws/GeneralLaws/PartI/TitleXXI/Chapter149/Section100)

### Massachusetts income tax withholding 2026

File: [`data/states/ma/2026.json`](../data/states/ma/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Massachusetts DOR – Circular M: Income Tax Withholding Tables at 5.0% Effective January 1, 2026 (percentage method, p. 12–13)](https://www.mass.gov/doc/massachusetts-circular-m-income-tax-withholding-tables-at-50-effective-january-1-2026/download) (Rev. 12/25; percentage method tables updated to include the 4% surtax)
- [Massachusetts DOR – Form M-4, Employee’s Withholding Exemption Certificate](https://www.mass.gov/doc/form-m-4-massachusetts-employees-withholding-exemption-certificate/download) (Rev. 3/24)
- [Massachusetts DOR – 4% surtax on taxable income](https://www.mass.gov/info-details/massachusetts-4-surtax-on-taxable-income) (Updated June 1, 2026: “Tax year 2026 is $1,107,750”)
- [Massachusetts DOR – Tax treatment of non-government pensions (401(k) elective deferrals excluded)](https://www.mass.gov/info-details/tax-treatment-of-non-government-pensions) (Updated April 3, 2026)
- [830 CMR 62B.2.1 – Withholding of taxes on wages and other payments](https://www.mass.gov/regulations/830-CMR-62B21-withholding-of-taxes-on-wages-and-other-payments)
- [Massachusetts Attorney General – Pay and recordkeeping (minimum wage)](https://www.mass.gov/guides/pay-and-recordkeeping) (Checked Dec 13, 2026: “For most employees, the minimum wage is: $15.00 per hour”)

### Massachusetts income tax withholding 2027

File: [`data/states/ma/2027.json`](../data/states/ma/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Massachusetts DOR – Circular M: Income Tax Withholding Tables at 5.0% Effective January 1, 2026 (percentage method, p. 12–13)](https://www.mass.gov/doc/massachusetts-circular-m-income-tax-withholding-tables-at-50-effective-january-1-2026/download) (Rev. 12/25 (2026 edition; carried forward))
- [Massachusetts DOR – Withholding tax forms (no 2027 Circular M listed)](https://www.mass.gov/lists/withholding-tax-forms) (List updated March 20, 2026; checked Dec 13, 2026)
- [Massachusetts DOR – Form M-4, Employee’s Withholding Exemption Certificate](https://www.mass.gov/doc/form-m-4-massachusetts-employees-withholding-exemption-certificate/download) (Rev. 3/24)
- [Massachusetts DOR – 4% surtax on taxable income](https://www.mass.gov/info-details/massachusetts-4-surtax-on-taxable-income) (Updated June 1, 2026: lists thresholds through tax year 2026 only; no 2027 threshold yet)
- [Massachusetts DOR – Tax treatment of non-government pensions (401(k) elective deferrals excluded)](https://www.mass.gov/info-details/tax-treatment-of-non-government-pensions) (Updated April 3, 2026)
- [830 CMR 62B.2.1 – Withholding of taxes on wages and other payments](https://www.mass.gov/regulations/830-CMR-62B21-withholding-of-taxes-on-wages-and-other-payments)
- [Massachusetts Attorney General – Pay and recordkeeping (minimum wage)](https://www.mass.gov/guides/pay-and-recordkeeping) (Checked Dec 13, 2026: “For most employees, the minimum wage is: $15.00 per hour”)

## Michigan

### Michigan pay frequency, final pay and breaks

File: [`data/pay-rules/mi.json`](../data/pay-rules/mi.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Michigan LEO Wage and Hour – Payment of Wages and Fringe Benefits Act, Public Act 390 of 1978](https://www.michigan.gov/leo/bureaus-agencies/ber/wage-and-hour/payment-of-wages-and-fringe-benefits-act-public-act-390-of-1978) (Web page, read 13 Dec 2026)
- [Michigan LEO Wage and Hour FAQs – “When does my last paycheck have to be paid to me?”](https://www.michigan.gov/leo/bureaus-agencies/ber/wage-and-hour/frequently-asked-questions/wage-and-hour/deductions) (Web page, read 13 Dec 2026 (cites Admin. Rule R408.9007))
- [Michigan LEO Wage and Hour FAQs – Breaks, Meal and Rest Periods](https://www.michigan.gov/leo/bureaus-agencies/ber/wage-and-hour/frequently-asked-questions/wage-and-hour/breaks-meal-and-rest-periods) (Web page, read 13 Dec 2026)

### Michigan income tax withholding and city income taxes 2026

File: [`data/states/mi/2026.json`](../data/states/mi/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Michigan Department of Treasury – Form 446, 2026 Michigan Income Tax Withholding Guide](https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/SUW/TY2026/446_Withholding-Guide_2026.pdf) (446 (Rev. 02-26): withholding rate 4.25%, personal exemption $5,900)
- [Michigan Department of Treasury – Withholding Tax Information by Calendar Year](https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information) (Lists 2020–2026 only (2026: 4.25%, $5,900); no 2027 entry as of 13 Dec 2026)
- [Michigan LEO Wage and Hour – Minimum Wage and Overtime FAQ](https://www.michigan.gov/leo/bureaus-agencies/ber/wage-and-hour/frequently-asked-questions/wage-and-hour/minimum-wage-and-overtime-faq) (Table: Feb 21, 2025 $12.48; Jan 1, 2026 $13.73; Jan 1, 2027 $15.00)
- [Michigan Department of Treasury – Which cities impose an income tax?](https://www.michigan.gov/taxes/citytax/what-cities-impose-an-income-tax) (Undated web page; lists the 24 cities that levy an income tax (no rates). Read 13 Dec 2026.)
- [Michigan Department of Treasury news – City of Flint tax processing partnership beginning in 2027](https://www.michigan.gov/treasury/news/2026/10/22/tax-processing-partnership-beginning-in-2027) (October 22, 2026)
- [Battle Creek: Battle Creek, Michigan Income Tax Ordinance and Uniform Rules and Regulations](https://www.battlecreekmi.gov/DocumentCenter/View/155/City-Income-Tax-Ordinance-PDF) (No date printed. Sec. 11: 1% resident / 1/2% nonresident. Sec. 31(3): $750 'for taxable years beginning in 2004 to current'.)
- [Battle Creek: Instructions 2025 - English (individual return instructions)](https://www.battlecreekmi.gov/DocumentCenter/View/18524/Instructions-2025---English) (Tax year 2025: 'Exemptions are $750.00 per person'; rates .01 / .005)
- [Detroit: Form 5469, 2026 City of Detroit Income Tax Withholding Guide (Michigan Department of Treasury)](https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/City-Withholding/TY2026/5469_ty2026.pdf) (5469 (Rev. 05-25), tax year 2026)
- [Detroit: Form 5527, Employee's Withholding Exemption Certificate for the City of Detroit (DW-4)](https://www.michigan.gov/taxes/citytax/forms/withholding/about5527) (undated)
- [East Lansing: 2026 Employer's Withholding Tax Forms and Instructions (2026 Employer Withholding Packet)](https://www.cityofeastlansing.com/DocumentCenter/View/16965/2026-Employer-Withholding-Packet-PDF) (Calendar year 2026. Gives the rates; gives no exemption dollar amount.)
- [East Lansing: East Lansing, Michigan Withholding Tax Guide](https://www.cityofeastlansing.com/DocumentCenter/View/7708/Withholding-Guide-East-Lansing-10292018) (Undated (filename 10/29/2018): 'THE PERSONAL EXEMPTION RATE ... IS $600 PER EXEMPTION')
- [Flint: 2025 City of Flint Employer's Withholding Tax Forms and Instructions](https://cityofflint.com/wp-content/uploads/2025/01/2025-City-of-Flint-Employers-Withholding-Forms-and-Instruction-Booklet.pdf) (Calendar year 2025. Gives rates and rules; gives no exemption amount.)
- [Flint: 2025 F-1040 Individual Return booklet](https://www.cityofflint.com/wp-content/uploads/2026/01/2025-F-1040-Complete-Booklet.pdf) (Tax year 2025: 'multiply this number by $600'; 1% / 0.5%)
- [Grand Rapids: Income Tax Guide for Withholders](https://www.grandrapidsmi.gov/departments/fiscal-services/income-tax/employers-and-withholders/income-tax-guide-for-withholders/) (Undated (c) 2026. Rate table 'July 1, 2010 to present': residents 1.5%, nonresidents 0.75%.)
- [Grand Rapids: City of Grand Rapids Withholding Tax Tables effective July 1, 2010](https://www.grandrapidsmi.gov/media/rjtig3c0/13264_withholding-tax-tables-effective-07-01-10.pdf) (Effective 07-01-2010: rates 1.5% / 0.75%; exemption $600)
- [Grayling: 2025 City of Grayling Individual Income Tax Instructions, Form GR-1040](https://www.cityofgrayling.org/formsandpermits) (Tax year 2025: 'Resident: 1% / Nonresident: 0.5% / Exemption value: $3000'. Opens in an embedded viewer with no stable direct URL.)
- [Grayling: GR W-4 Employee's Withholding Certificate For City of Grayling Income Tax](https://www.cityofgrayling.org/formsandpermits) (Undated: 'Regular $3000 exemption', additional $3,000 for 65 or over, etc.)
- [Hamtramck: 2025 Hamtramck Individual Income Tax Forms and Instructions (H-1040)](https://hamtramckcity.gov/wp-content/uploads/2026/01/H-1040-Individual-Tax-Booklet-with-1040-Tax-Form-and-Instructions-2025-Copy.pdf) (Tax year 2025: 'TAX RATES Resident: 1% Nonresident: 0.5% Exemption value: $600')
- [Hamtramck: HW-4 Employee's Withholding Certificate for City of Hamtramck Income Tax](https://hamtramckcity.gov/wp-content/uploads/2024/06/HW4-Employee-Withholding-Certificate-1.pdf) (Undated scan: 'Regular $600 personal exemption')
- [Highland Park: City Income Tax page (City of Highland Park)](https://www.highlandparkmi.gov/incometax/) (Undated (c) 2026: residents and businesses 2.0%; nonresidents working in the city 1.0%)
- [Highland Park: 2025 Highland Park Individual Income Tax Forms and Instructions (HP-1040)](https://highlandparkmi.gov/media/v1vavnzl/hp-1040-individual-tax-booklet.pdf) (Tax year 2025: 'TAX RATES Resident: 2% Nonresident: 1% Exemption value: $600')
- [Hudson: Income Tax Office general information (City of Hudson)](https://www.ci.hudson.mi.us/_files/ugd/6c24f6_9dee134a5bb24cecbee1a773aaf17560.pdf) (Created January 14, 2026)
- [Hudson: Questions & Answers (City of Hudson)](https://www.ci.hudson.mi.us/_files/ugd/6c24f6_ba260ac308f94038802a47c94a6423e2.pdf) (Undated: 'When completing the HU-W4 ... it is a straight 1% for residents, 1/2% for non-residents. Your exemptions are calculated when you file your City tax re)
- [Ionia: City Income Tax page (City of Ionia)](https://cityofionia.org/229/City-Income-Tax) (Undated: 1% residents; 1/2% nonresidents; '$700 is allowed for each exemption.')
- [Ionia: 2026 City of Ionia Employer's Withholding Tax Forms and Instructions](https://cityofionia.org/DocumentCenter/View/2311/Employer-Withholding-Tax-Forms-and-Instructions-2026-PDF) (Tax year 2026; no exemption amount stated)
- [Jackson: Income Tax Division page (City of Jackson)](https://www.cityofjackson.org/224/Income-Tax-Division) (Undated: residents 1%; nonresidents working in the city 0.5%)
- [Jackson: JW-4 Employee's Withholding Certificate for City of Jackson Income Tax](https://www.cityofjackson.org/DocumentCenter/View/14216) (Undated: 'Regular $600 exemption')
- [Lapeer: Lapeer Michigan Withholding Tax Guide (City of Lapeer Income Tax Department)](https://cms4files.revize.com/lapeermi/Forms-IT/withholding%20tax%20guide1.pdf) (Undated (PDF created January 25, 2016): 1.0% / .5%; 'Each exemption is valued at $600.00 per year.')
- [Lapeer: City of Lapeer Chapter 23 Income Tax Ordinance (Act 284 with regulations)](https://cms4files.revize.com/lapeermi/Forms%20-%20Income%20Tax/Michigan%20PA%20284%20of%201964%20with%20regulations%2011-29-18.pdf) (11-29-18: $600 per exemption)
- [Muskegon: 2025 Muskegon Individual Income Tax Return Forms and Instructions, Form CF-M1040](https://muskegon-mi.gov/cresources/2025-CF-M1040-Form-and-Instructions-PROOF-3.pdf-final.pdf) (Tax year 2025: 1% / .5%; exemption value $600)
- [Muskegon: 2026 Declaration of Estimated Income Tax M-1040ES](https://muskegon-mi.gov/cresources/Income-Tax-Payment-Voucher-2026-PROOF-2.pdffinal.pdf) (Tax year 2026: $600 per exemption; 1/2% nonresident, 1% others)
- [Pontiac: City of Pontiac Income Tax 2025 resident return instructions (1040R; City of Pontiac revize CMS)](https://cms3.revize.com/revize/pontiacminew/1040r-2025-instructions.pdf) (Tax year 2025 (PDF modified December 10, 2025). 'Each exemption is $600.00.' Tax: 'resident rate of 1% (0.01) or the non-resident rate of one-half percent (0.00)
- [Port Huron: City of Port Huron Income Tax Withholding Guide For Employers](https://cms9files.revize.com/porthuronminw/Documents/Government/Departments/Finance/Income%20Tax/Employer%20Information%20and%20Income%20Tax%20Forms/Withholding%20Guide%202.pdf) (Undated (PDF created December 10, 2019): 'Each exemption has a value of $600/year. Resident tax rate is 1%. Nonresident tax rate is .5%.')
- [Port Huron: 2025 Instructions for Form PH-1040](https://cms9files.revize.com/porthuronminw/Documents/Government/Departments/Finance/Income%20Tax/2025/1040%20instructions%202025.pdf) (Tax year 2025: exemption $600; 1% (.01) / 1/2 of 1% (.005))
- [Saginaw: Saginaw Withholding Tax Guide](https://www.saginaw-mi.com/DocumentCenter/View/711/2020-Withholding-Tax-Guide-PDF) (No tax year printed; PDF metadata December 2024. '1.5% (multiply by .015) ... nonresidents is 0.75% (multiply by .0075)'; 'Each exemption is valued at $750.00 p)
- [Saginaw: 2025 Instructions for Filing](https://www.saginaw-mi.com/DocumentCenter/View/4689) (Tax year 2025: '$750 FOR EACH EXEMPTION'; 1.50% / 0.75%)
- [Walker: Walker Withholding Tax Guide](https://www.walker.city/DocumentCenter/View/997/Employer-Withholding-Tax-Guide-PDF) (Undated: '$600 PER EXEMPTION')
- [Walker: Withholding Tax Tables](https://www.walker.city/DocumentCenter/View/994/Withholding-Tax-Tables-PDF) (Changes effective July 1, 2010: 1.0% / 0.50%; exemption $600)

### Michigan income tax withholding and city income taxes 2027

File: [`data/states/mi/2027.json`](../data/states/mi/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Michigan Department of Treasury – Form 446, 2026 Michigan Income Tax Withholding Guide](https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/SUW/TY2026/446_Withholding-Guide_2026.pdf) (446 (Rev. 02-26): withholding rate 4.25%, personal exemption $5,900)
- [Michigan Department of Treasury – Withholding Tax Information by Calendar Year](https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information) (Lists 2020–2026 only (2026: 4.25%, $5,900); no 2027 entry as of 13 Dec 2026)
- [Michigan Department of Treasury – Withholding tax forms by year (2026 page; no 2027 page published)](https://www.michigan.gov/taxes/biz-forms/withholding/2026-withholding-tax-forms) (Checked 13 Dec 2026: /2027-withholding-tax-forms returns 404)
- [Michigan LEO Wage and Hour – Minimum Wage and Overtime FAQ](https://www.michigan.gov/leo/bureaus-agencies/ber/wage-and-hour/frequently-asked-questions/wage-and-hour/minimum-wage-and-overtime-faq) (Table: Feb 21, 2025 $12.48; Jan 1, 2026 $13.73; Jan 1, 2027 $15.00)
- [Michigan Department of Treasury – Which cities impose an income tax?](https://www.michigan.gov/taxes/citytax/what-cities-impose-an-income-tax) (Undated web page; lists the 24 cities that levy an income tax (no rates). Read 13 Dec 2026.)
- [Michigan Department of Treasury news – City of Flint tax processing partnership beginning in 2027](https://www.michigan.gov/treasury/news/2026/10/22/tax-processing-partnership-beginning-in-2027) (October 22, 2026)
- [Battle Creek: Battle Creek, Michigan Income Tax Ordinance and Uniform Rules and Regulations](https://www.battlecreekmi.gov/DocumentCenter/View/155/City-Income-Tax-Ordinance-PDF) (No date printed. Sec. 11: 1% resident / 1/2% nonresident. Sec. 31(3): $750 'for taxable years beginning in 2004 to current'.)
- [Battle Creek: Instructions 2025 - English (individual return instructions)](https://www.battlecreekmi.gov/DocumentCenter/View/18524/Instructions-2025---English) (Tax year 2025: 'Exemptions are $750.00 per person'; rates .01 / .005)
- [Detroit: Form 5469, 2026 City of Detroit Income Tax Withholding Guide (Michigan Department of Treasury)](https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/City-Withholding/TY2026/5469_ty2026.pdf) (5469 (Rev. 05-25), tax year 2026)
- [Detroit: Form 5527, Employee's Withholding Exemption Certificate for the City of Detroit (DW-4)](https://www.michigan.gov/taxes/citytax/forms/withholding/about5527) (undated)
- [East Lansing: 2026 Employer's Withholding Tax Forms and Instructions (2026 Employer Withholding Packet)](https://www.cityofeastlansing.com/DocumentCenter/View/16965/2026-Employer-Withholding-Packet-PDF) (Calendar year 2026. Gives the rates; gives no exemption dollar amount.)
- [East Lansing: East Lansing, Michigan Withholding Tax Guide](https://www.cityofeastlansing.com/DocumentCenter/View/7708/Withholding-Guide-East-Lansing-10292018) (Undated (filename 10/29/2018): 'THE PERSONAL EXEMPTION RATE ... IS $600 PER EXEMPTION')
- [Flint: 2025 City of Flint Employer's Withholding Tax Forms and Instructions](https://cityofflint.com/wp-content/uploads/2025/01/2025-City-of-Flint-Employers-Withholding-Forms-and-Instruction-Booklet.pdf) (Calendar year 2025. Gives rates and rules; gives no exemption amount.)
- [Flint: 2025 F-1040 Individual Return booklet](https://www.cityofflint.com/wp-content/uploads/2026/01/2025-F-1040-Complete-Booklet.pdf) (Tax year 2025: 'multiply this number by $600'; 1% / 0.5%)
- [Grand Rapids: Income Tax Guide for Withholders](https://www.grandrapidsmi.gov/departments/fiscal-services/income-tax/employers-and-withholders/income-tax-guide-for-withholders/) (Undated (c) 2026. Rate table 'July 1, 2010 to present': residents 1.5%, nonresidents 0.75%.)
- [Grand Rapids: City of Grand Rapids Withholding Tax Tables effective July 1, 2010](https://www.grandrapidsmi.gov/media/rjtig3c0/13264_withholding-tax-tables-effective-07-01-10.pdf) (Effective 07-01-2010: rates 1.5% / 0.75%; exemption $600)
- [Grayling: 2025 City of Grayling Individual Income Tax Instructions, Form GR-1040](https://www.cityofgrayling.org/formsandpermits) (Tax year 2025: 'Resident: 1% / Nonresident: 0.5% / Exemption value: $3000'. Opens in an embedded viewer with no stable direct URL.)
- [Grayling: GR W-4 Employee's Withholding Certificate For City of Grayling Income Tax](https://www.cityofgrayling.org/formsandpermits) (Undated: 'Regular $3000 exemption', additional $3,000 for 65 or over, etc.)
- [Hamtramck: 2025 Hamtramck Individual Income Tax Forms and Instructions (H-1040)](https://hamtramckcity.gov/wp-content/uploads/2026/01/H-1040-Individual-Tax-Booklet-with-1040-Tax-Form-and-Instructions-2025-Copy.pdf) (Tax year 2025: 'TAX RATES Resident: 1% Nonresident: 0.5% Exemption value: $600')
- [Hamtramck: HW-4 Employee's Withholding Certificate for City of Hamtramck Income Tax](https://hamtramckcity.gov/wp-content/uploads/2024/06/HW4-Employee-Withholding-Certificate-1.pdf) (Undated scan: 'Regular $600 personal exemption')
- [Highland Park: City Income Tax page (City of Highland Park)](https://www.highlandparkmi.gov/incometax/) (Undated (c) 2026: residents and businesses 2.0%; nonresidents working in the city 1.0%)
- [Highland Park: 2025 Highland Park Individual Income Tax Forms and Instructions (HP-1040)](https://highlandparkmi.gov/media/v1vavnzl/hp-1040-individual-tax-booklet.pdf) (Tax year 2025: 'TAX RATES Resident: 2% Nonresident: 1% Exemption value: $600')
- [Hudson: Income Tax Office general information (City of Hudson)](https://www.ci.hudson.mi.us/_files/ugd/6c24f6_9dee134a5bb24cecbee1a773aaf17560.pdf) (Created January 14, 2026)
- [Hudson: Questions & Answers (City of Hudson)](https://www.ci.hudson.mi.us/_files/ugd/6c24f6_ba260ac308f94038802a47c94a6423e2.pdf) (Undated: 'When completing the HU-W4 ... it is a straight 1% for residents, 1/2% for non-residents. Your exemptions are calculated when you file your City tax re)
- [Ionia: City Income Tax page (City of Ionia)](https://cityofionia.org/229/City-Income-Tax) (Undated: 1% residents; 1/2% nonresidents; '$700 is allowed for each exemption.')
- [Ionia: 2026 City of Ionia Employer's Withholding Tax Forms and Instructions](https://cityofionia.org/DocumentCenter/View/2311/Employer-Withholding-Tax-Forms-and-Instructions-2026-PDF) (Tax year 2026; no exemption amount stated)
- [Jackson: Income Tax Division page (City of Jackson)](https://www.cityofjackson.org/224/Income-Tax-Division) (Undated: residents 1%; nonresidents working in the city 0.5%)
- [Jackson: JW-4 Employee's Withholding Certificate for City of Jackson Income Tax](https://www.cityofjackson.org/DocumentCenter/View/14216) (Undated: 'Regular $600 exemption')
- [Lapeer: Lapeer Michigan Withholding Tax Guide (City of Lapeer Income Tax Department)](https://cms4files.revize.com/lapeermi/Forms-IT/withholding%20tax%20guide1.pdf) (Undated (PDF created January 25, 2016): 1.0% / .5%; 'Each exemption is valued at $600.00 per year.')
- [Lapeer: City of Lapeer Chapter 23 Income Tax Ordinance (Act 284 with regulations)](https://cms4files.revize.com/lapeermi/Forms%20-%20Income%20Tax/Michigan%20PA%20284%20of%201964%20with%20regulations%2011-29-18.pdf) (11-29-18: $600 per exemption)
- [Muskegon: 2025 Muskegon Individual Income Tax Return Forms and Instructions, Form CF-M1040](https://muskegon-mi.gov/cresources/2025-CF-M1040-Form-and-Instructions-PROOF-3.pdf-final.pdf) (Tax year 2025: 1% / .5%; exemption value $600)
- [Muskegon: 2026 Declaration of Estimated Income Tax M-1040ES](https://muskegon-mi.gov/cresources/Income-Tax-Payment-Voucher-2026-PROOF-2.pdffinal.pdf) (Tax year 2026: $600 per exemption; 1/2% nonresident, 1% others)
- [Pontiac: City of Pontiac Income Tax 2025 resident return instructions (1040R; City of Pontiac revize CMS)](https://cms3.revize.com/revize/pontiacminew/1040r-2025-instructions.pdf) (Tax year 2025 (PDF modified December 10, 2025). 'Each exemption is $600.00.' Tax: 'resident rate of 1% (0.01) or the non-resident rate of one-half percent (0.00)
- [Port Huron: City of Port Huron Income Tax Withholding Guide For Employers](https://cms9files.revize.com/porthuronminw/Documents/Government/Departments/Finance/Income%20Tax/Employer%20Information%20and%20Income%20Tax%20Forms/Withholding%20Guide%202.pdf) (Undated (PDF created December 10, 2019): 'Each exemption has a value of $600/year. Resident tax rate is 1%. Nonresident tax rate is .5%.')
- [Port Huron: 2025 Instructions for Form PH-1040](https://cms9files.revize.com/porthuronminw/Documents/Government/Departments/Finance/Income%20Tax/2025/1040%20instructions%202025.pdf) (Tax year 2025: exemption $600; 1% (.01) / 1/2 of 1% (.005))
- [Saginaw: Saginaw Withholding Tax Guide](https://www.saginaw-mi.com/DocumentCenter/View/711/2020-Withholding-Tax-Guide-PDF) (No tax year printed; PDF metadata December 2024. '1.5% (multiply by .015) ... nonresidents is 0.75% (multiply by .0075)'; 'Each exemption is valued at $750.00 p)
- [Saginaw: 2025 Instructions for Filing](https://www.saginaw-mi.com/DocumentCenter/View/4689) (Tax year 2025: '$750 FOR EACH EXEMPTION'; 1.50% / 0.75%)
- [Walker: Walker Withholding Tax Guide](https://www.walker.city/DocumentCenter/View/997/Employer-Withholding-Tax-Guide-PDF) (Undated: '$600 PER EXEMPTION')
- [Walker: Withholding Tax Tables](https://www.walker.city/DocumentCenter/View/994/Withholding-Tax-Tables-PDF) (Changes effective July 1, 2010: 1.0% / 0.50%; exemption $600)

## Minnesota

### Minnesota Paid Leave premium 2026

File: [`data/leave-programs/mn-paid-leave/2026.json`](../data/leave-programs/mn-paid-leave/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Minnesota DEED – Paid Leave Premium Rate Unchanged for 2027](https://content.govdelivery.com/accounts/MNDEED/bulletins/422fdf7) (Jul 31, 2026: the 0.88% rate for 2027 is the same as the current (2026) year)
- [Minnesota Statutes § 268B.14 (premiums; wage cap; small employer rate)](https://www.revisor.mn.gov/statutes/cite/268B.14) (Subd. 4: wage cap equals the Social Security maximum earnings)
- [SSA – Contribution and Benefit Base](https://www.ssa.gov/oact/cola/cbb.html) (2026 base $184,500)

### Minnesota Paid Leave premium 2027

File: [`data/leave-programs/mn-paid-leave/2027.json`](../data/leave-programs/mn-paid-leave/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Minnesota DEED – Paid Leave Premium Rate Unchanged for 2027](https://content.govdelivery.com/accounts/MNDEED/bulletins/422fdf7) (Jul 31, 2026: 0.88% of covered wages for 2027; employers can collect up to 0.44% from employees; small employers pay as little as 0.22%)
- [Minnesota Statutes § 268B.14 (premiums; wage cap; small employer rate)](https://www.revisor.mn.gov/statutes/cite/268B.14) (Subd. 4: maximum wages subject to premium equal the maximum earnings subject to Social Security (OASDI); subd. 5a: small employer rate is 75% of the annual rate)
- [SSA – Contribution and Benefit Base](https://www.ssa.gov/oact/cola/cbb.html) (2027 base $192,300)

### Minnesota pay frequency, final pay and breaks

File: [`data/pay-rules/mn.json`](../data/pay-rules/mn.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Minnesota Statutes § 181.101 (wages; how often paid)](https://www.revisor.mn.gov/statutes/cite/181.101) (Read on revisor.mn.gov, Dec 13, 2026)
- [Minnesota Statutes § 181.13 (discharged employees)](https://www.revisor.mn.gov/statutes/cite/181.13) (Read on revisor.mn.gov, Dec 13, 2026)
- [Minnesota Statutes § 181.14 (employees who quit or resign)](https://www.revisor.mn.gov/statutes/cite/181.14) (Read on revisor.mn.gov, Dec 13, 2026)
- [Minnesota Statutes § 177.253 (rest breaks)](https://www.revisor.mn.gov/statutes/cite/177.253) (Read on revisor.mn.gov, Dec 13, 2026)
- [Minnesota Statutes § 177.254 (meal breaks)](https://www.revisor.mn.gov/statutes/cite/177.254) (Read on revisor.mn.gov, Dec 13, 2026)

### Minnesota income tax withholding 2026

File: [`data/states/mn/2026.json`](../data/states/mn/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Minnesota Department of Revenue – 2026 Minnesota Income Tax Withholding Instruction Booklet and Tax Tables (Computer Formula, p. 34)](https://www.revenue.state.mn.us/sites/default/files/2025-12/wh-inst-26.pdf) (2026 booklet, "Start using this booklet Jan. 1, 2026")
- [Minnesota Department of Revenue – Form W-4MN, Minnesota Employee Withholding Certificate](https://www.revenue.state.mn.us/sites/default/files/2026-04/w-4mn.pdf) (2026 W-4MN, Rev. 4/26)
- [Minnesota Department of Labor and Industry – Minimum wage in Minnesota](https://www.dli.mn.gov/business/employment-practices/minimum-wage-minnesota) (Checked Dec 13, 2026: $11.41 for 2026)
- [U.S. Department of Labor – State minimum wage laws (Minnesota overtime after 48 hours)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Checked Dec 13, 2026)

### Minnesota income tax withholding 2027

File: [`data/states/mn/2027.json`](../data/states/mn/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Minnesota Department of Revenue – 2027 Minnesota Income Tax Withholding Instruction Booklet and Tax Tables (Computer Formula, p. 34)](https://www.revenue.state.mn.us/sites/default/files/2026-12/wh-inst-27.pdf) (2027 booklet, "Start using this booklet Jan. 1, 2027")
- [Minnesota Department of Revenue – Form W-4MN, Minnesota Employee Withholding Certificate](https://www.revenue.state.mn.us/sites/default/files/2026-04/w-4mn.pdf) (2026 W-4MN, Rev. 4/26 (latest posted as of Dec 13, 2026))
- [Minnesota Department of Labor and Industry – Minimum wage in Minnesota](https://www.dli.mn.gov/business/employment-practices/minimum-wage-minnesota) (Checked Dec 13, 2026: $11.87 from Jan 1, 2027)
- [U.S. Department of Labor – State minimum wage laws (Minnesota overtime after 48 hours)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Checked Dec 13, 2026)

## Nevada

### Nevada daily overtime

File: [`data/overtime-rules/nv.json`](../data/overtime-rules/nv.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Nevada Labor Commissioner – Daily overtime 2026 annual bulletin](https://labor.nv.gov/uploadedFiles/labornvgov/content/Employer/26.06.29%20Annual%20Bulletin%20-%20Daily%20Overtime.pdf) (Posted June 29, 2026: under $18.00 an hour)

### Nevada pay frequency, final pay, breaks and employee payroll deductions

File: [`data/pay-rules/nv.json`](../data/pay-rules/nv.json) · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Nevada Labor Commissioner – Rules to be Observed by Employers](https://labor.nv.gov/uploadedFiles/labornvgov/content/Employer/Rules%20to%20be%20Observed%20by%20Employers%2001.16.2025.pdf) (Revised Jan 16, 2025 (paydays, final pay, tips))
- [Nevada Labor Commissioner – Frequently Asked Questions](https://www.labor.nv.gov/uploadedFiles/labornvgov/content/Employer/26.04.21%20Frequently%20Asked%20Questions.pdf) (Rev. 4/2026)
- [Nevada Labor Commissioner – State of Nevada Requirements for Meals and Rest Periods (NRS 608.019, NAC 608.145)](https://www.labor.nv.gov/uploadedFiles/labornvgov/content/Employer/Meals%20and%20Rest%20Periods%2011.2023.pdf) (Checked Dec 13, 2026)
- [Nevada Department of Taxation – Modified Business Tax (MBT) FAQs](https://tax.nv.gov/faqs/modified-business-tax-faqs/) (Checked Dec 13, 2026: the MBT may not be deducted from employees' wages)
- [Nevada DETR Employment Security Division – Notice to Employees (unemployment insurance)](https://detr.nv.gov/content/media/Notice_To_Employees_ENG.pdf) (Could not be loaded from our network on Dec 13, 2026; “No part of the contribution is deducted from the wages of employees” taken from the agency's search listing)

### Nevada wage taxes and minimum wage 2026

File: [`data/states/nv/2026.json`](../data/states/nv/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Nevada Labor Commissioner – State of Nevada Minimum Wage 2025 Annual Bulletin](https://www.labor.nv.gov/uploadedFiles/labornvgov/content/Wages/25.06.23%20-%202025%20Minimum%20Wage%20Bulletin(1).pdf) (Posted June 23, 2025: $12.00 from July 1, 2025)
- [Nevada Labor Commissioner – State of Nevada Minimum Wage 2026 Annual Bulletin](https://labor.nv.gov/uploadedFiles/labornvgov/content/Employer/26.06.29%20-%202026%20Minimum%20Wage%20Bulletin.pdf) (Posted June 29, 2026: $12.00 from July 1, 2026)
- [Nevada Labor Commissioner – State of Nevada Daily Overtime 2026 Annual Bulletin](https://labor.nv.gov/uploadedFiles/labornvgov/content/Employer/26.06.29%20Annual%20Bulletin%20-%20Daily%20Overtime.pdf) (Posted June 29, 2026: daily overtime for employees earning less than $18.00 an hour)

### Nevada wage taxes and minimum wage 2027

File: [`data/states/nv/2027.json`](../data/states/nv/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Nevada Labor Commissioner – State of Nevada Minimum Wage 2026 Annual Bulletin](https://labor.nv.gov/uploadedFiles/labornvgov/content/Employer/26.06.29%20-%202026%20Minimum%20Wage%20Bulletin.pdf) (Posted June 29, 2026: $12.00 from July 1, 2026, for all employees regardless of health benefits)
- [Nevada Labor Commissioner – State of Nevada Daily Overtime 2026 Annual Bulletin](https://labor.nv.gov/uploadedFiles/labornvgov/content/Employer/26.06.29%20Annual%20Bulletin%20-%20Daily%20Overtime.pdf) (Posted June 29, 2026: employees earning less than $18.00 an hour get 1.5× over 8 hours in a 24-hour period)
- [Nevada Labor Commissioner – Rules to be Observed by Employers](https://labor.nv.gov/uploadedFiles/labornvgov/content/Employer/Rules%20to%20be%20Observed%20by%20Employers%2001.16.2025.pdf) (Revised Jan 16, 2025: tips may not be credited against the minimum wage)
- [Nevada Department of Taxation – Nevada Tax Notes, Issue 194](https://tax.nv.gov/wp-content/uploads/2024/05/01-2023-Tax-Notes-Issue-194-compressed.pdf) (January 2023: “The State of Nevada does not impose an individual or business income tax.”)
- [Nevada Department of Taxation – Modified Business Tax](https://tax.nv.gov/tax-types/modified-business-tax/) (Checked Dec 13, 2026: rates effective July 1, 2023 (general business 1.17% of quarterly wages over $50,000))
- [Nevada Department of Taxation – Modified Business Tax (MBT) FAQs](https://tax.nv.gov/faqs/modified-business-tax-faqs/) (Checked Dec 13, 2026: the tax may not be deducted from employees' wages)

## Oregon

### Paid Leave Oregon contributions 2026

File: [`data/leave-programs/or-paid-leave/2026.json`](../data/leave-programs/or-paid-leave/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Oregon Employment Department – Unemployment Insurance tax and Paid Leave Oregon contribution rates hold steady for 2026](https://www.oregon.gov/employ/NewsAndMedia/Documents/2025-11-18_Tax_Rate_2026_Press_Release.pdf) (Press release, Nov. 18, 2025: 1% total rate, employees pay 60%, maximum wage $184,500)
- [Paid Leave Oregon – Calculate your contribution](https://paidleave.oregon.gov/employers/contributions-calculator.html) (Checked Dec 13, 2026: 2026 maximum $184,500)

### Paid Leave Oregon contributions 2027

File: [`data/leave-programs/or-paid-leave/2027.json`](../data/leave-programs/or-paid-leave/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Oregon Employment Department – Oregon Unemployment Insurance tax rates will decrease in 2027 (Paid Leave Oregon rate stays at 1%)](https://www.oregon.gov/employ/NewsAndMedia/Documents/2026-11-16-Press-Release-UI-tax-rates-decreasing-in-2027.pdf) (Press release, Nov. 16, 2026: 1% total rate, employees pay 60%, maximum wage $192,300)
- [Paid Leave Oregon – Calculate your contribution](https://paidleave.oregon.gov/employers/contributions-calculator.html) (Checked Dec 13, 2026: 60% employee share of the 1% rate; under-25 employers exempt from the employer share)

### Oregon pay frequency, final pay and breaks

File: [`data/pay-rules/or.json`](../data/pay-rules/or.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Oregon Bureau of Labor and Industries – Paychecks (ORS 652.120, ORS 652.140, OAR 839-001-0420)](https://www.oregon.gov/boli/workers/pages/paychecks.aspx) (Checked Dec 13, 2026)
- [Oregon Bureau of Labor and Industries – Meals and breaks (ORS 653.261, OAR 839-020-0050)](https://www.oregon.gov/boli/workers/Pages/meals-and-breaks.aspx) (Checked Dec 13, 2026)

### Oregon income tax withholding, statewide transit tax and Portland-area local taxes 2026

File: [`data/states/or/2026.json`](../data/states/or/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Oregon Department of Revenue – Oregon Withholding Tax Formulas, 150-206-436 (2026)](https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2026.pdf) (150-206-436 (Rev. 12-31-25), effective January 1, 2026)
- [Oregon Department of Revenue – Oregon Withholding Tax Tables, 150-206-430 (2026)](https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-tables_206-430_2026.pdf) (150-206-430 (Rev. 12-18-25), effective January 1, 2026)
- [Oregon Department of Revenue – Statewide Transit Tax](https://www.oregon.gov/dor/programs/businesses/Pages/Statewide-Transit-Tax.aspx) (Checked Dec 13, 2026: Measure 120 did not pass (May 19, 2026); continue to withhold 0.1%)
- [City of Portland Revenue Division – Personal tax (Metro SHS and Multnomah County PFA rates and thresholds)](https://www.portland.gov/revenue/personal-tax) (Checked Dec 13, 2026: Metro SHS thresholds 2026 $128,000 single / $205,000 joint)
- [City of Portland Revenue Division – Metro SHS and Multnomah County PFA payroll withholding](https://www.portland.gov/revenue/withholding) (Checked Dec 13, 2026)
- [Oregon Bureau of Labor and Industries – Minimum wage schedule](https://www.oregon.gov/boli/workers/Pages/minimum-wage-schedule.aspx) (Rates from July 1, 2025 and July 1, 2026)

### Oregon income tax withholding, statewide transit tax and Portland-area local taxes 2027

File: [`data/states/or/2027.json`](../data/states/or/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Oregon Department of Revenue – Oregon Withholding Tax Formulas, 150-206-436 (2026)](https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2026.pdf) (150-206-436 (Rev. 12-31-25), effective January 1, 2026 – carried forward to 2027)
- [Oregon Department of Revenue – Oregon Withholding Tax Formulas, 150-206-436 (2027)](https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2027.pdf) (Checked Dec 13, 2026: not yet published (HTTP 404); 2027 tables 150-206-430 also not yet published)
- [Oregon Department of Revenue – Statewide Transit Tax](https://www.oregon.gov/dor/programs/businesses/Pages/Statewide-Transit-Tax.aspx) (Checked Dec 13, 2026: Measure 120 did not pass (May 19, 2026); continue to withhold 0.1%)
- [City of Portland Revenue Division – Personal tax (Metro SHS and Multnomah County PFA rates and thresholds)](https://www.portland.gov/revenue/personal-tax) (Checked Dec 13, 2026: Metro SHS thresholds 2027 $132,000 single / $211,000 joint; PFA increase in 2028)
- [City of Portland Revenue Division – Metro SHS and Multnomah County PFA payroll withholding](https://www.portland.gov/revenue/withholding) (Checked Dec 13, 2026)
- [Multnomah County – Commissioners unanimously delay Preschool for All income tax increase for one year](https://multco.us/news/news-release-multnomah-county-commissioners-unanimously-delay-preschool-all-income-tax) (News release, Aug 27, 2026)
- [Oregon Bureau of Labor and Industries – Minimum wage schedule](https://www.oregon.gov/boli/workers/Pages/minimum-wage-schedule.aspx) (July 1, 2026 – June 30, 2027 rates; July 1, 2027 rate not yet announced)

## Tennessee

### Tennessee pay frequency, final pay, breaks and employee payroll deductions

File: [`data/pay-rules/tn.json`](../data/pay-rules/tn.json) · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – State Payday Requirements (Tennessee: semi-monthly)](https://www.dol.gov/agencies/whd/state/payday) (Updated Jan 1, 2023)
- [Tennessee Department of Labor and Workforce Development – Wages, Fringe Benefits, Paychecks & Breaks](https://www.tn.gov/workforce/employees/labor-laws/labor-laws-redirect/wages-breaks.html) (Could not be loaded from our network on Dec 13, 2026; wording taken from the agency's search listing)
- [U.S. Department of Labor – Minimum Length of Meal Period Required under State Law (Tennessee)](https://www.dol.gov/agencies/whd/state/meal-breaks) (Revised Jan 1, 2023)
- [U.S. Department of Labor – Minimum Paid Rest Period Requirements Under State Law](https://www.dol.gov/agencies/whd/state/rest-periods) (Revised Jan 1, 2023: Tennessee not listed (“States not listed do not require paid rest periods”))
- [Tennessee Department of Revenue – Hall Income Tax](https://www.tn.gov/revenue/taxes/hall-income-tax.html) (Could not be loaded from our network on Dec 13, 2026; repeal for tax periods beginning on or after Jan 1, 2021 taken from the agency's search listing)
- [Tennessee Department of Revenue – GEN-34: Income Tax Withholding](https://revenue.support.tn.gov/hc/en-us/articles/360057595051-GEN-34-Income-Tax-Withholding) (Could not be loaded from our network on Dec 13, 2026; wording taken from the agency's search listing)
- [Tennessee Department of Revenue – Professional Privilege Tax](https://www.tn.gov/revenue/taxes/professional-privilege-tax.html) (Could not be loaded from our network on Dec 13, 2026)

### Tennessee wage taxes and minimum wage 2026

File: [`data/states/tn/2026.json`](../data/states/tn/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – State Minimum Wage Laws (Tennessee)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Last updated Nov 5, 2026: no state minimum wage law; FLSA employers pay the federal $7.25)
- [U.S. Department of Labor – Minimum Wages for Tipped Employees](https://www.dol.gov/agencies/whd/state/minimum-wage/tipped) (Last revised Nov 5, 2026: Tennessee cash wage $2.13, maximum tip credit $5.12)

### Tennessee wage taxes and minimum wage 2027

File: [`data/states/tn/2027.json`](../data/states/tn/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – State Minimum Wage Laws (Tennessee)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Last updated Nov 5, 2026: no state minimum wage law; FLSA employers pay the federal $7.25)
- [U.S. Department of Labor – Minimum Wages for Tipped Employees](https://www.dol.gov/agencies/whd/state/minimum-wage/tipped) (Last revised Nov 5, 2026: Tennessee cash wage $2.13, maximum tip credit $5.12)

## Texas

### Texas pay frequency, final pay, breaks and employee payroll deductions

File: [`data/pay-rules/tx.json`](../data/pay-rules/tx.json) · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – State Payday Requirements (Texas, footnote 21)](https://www.dol.gov/agencies/whd/state/payday) (Updated Jan 1, 2023)
- [Texas Workforce Commission – Texas Guidebook for Employers: Final Pay](https://efte.twc.texas.gov/final_pay.html) (Could not be loaded from our network on Dec 13, 2026; wording taken from the agency's search listing)
- [Texas Workforce Commission – Texas Payday Law](https://www.twc.texas.gov/programs/wage-and-hour/texas-payday-law) (Could not be loaded from our network on Dec 13, 2026; wording taken from the agency's search listing)
- [U.S. Department of Labor – Minimum Paid Rest Period Requirements Under State Law](https://www.dol.gov/agencies/whd/state/rest-periods) (Revised Jan 1, 2023: Texas not listed (“States not listed do not require paid rest periods”))
- [U.S. Department of Labor – Minimum Length of Meal Period Required under State Law](https://www.dol.gov/agencies/whd/state/meal-breaks) (Revised Jan 1, 2023: Texas not listed)
- [U.S. Department of Labor – Breaks and Meal Periods](https://www.dol.gov/general/topic/workhours/breaks) (Checked Dec 13, 2026)
- [Texas Workforce Commission – Unemployment Tax Basics](https://www.twc.texas.gov/programs/unemployment-tax/unemployment-tax-basics) (Could not be loaded from our network on Dec 13, 2026; wording taken from the agency's search listing)
- [Texas Comptroller – Texas is open for small business (Fiscal Notes, 2025)](https://comptroller.texas.gov/economy/fiscal-notes/industry/2025/small-biz-info/) (Could not be loaded from our network on Dec 13, 2026; “no state income tax” taken from the agency's search listing)

### Texas wage taxes and minimum wage 2026

File: [`data/states/tx/2026.json`](../data/states/tx/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – State Minimum Wage Laws (Texas)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Last updated Nov 5, 2026: Texas $7.25, adopting the federal rate by reference)
- [U.S. Department of Labor – Minimum Wages for Tipped Employees](https://www.dol.gov/agencies/whd/state/minimum-wage/tipped) (Last revised Nov 5, 2026: Texas cash wage $2.13, maximum tip credit $5.12, tipped employee = more than $20 a month in tips)

### Texas wage taxes and minimum wage 2027

File: [`data/states/tx/2027.json`](../data/states/tx/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [U.S. Department of Labor – State Minimum Wage Laws (Texas)](https://www.dol.gov/agencies/whd/minimum-wage/state) (Last updated Nov 5, 2026: Texas $7.25, adopting the federal rate by reference; no scheduled change)
- [U.S. Department of Labor – Minimum Wages for Tipped Employees](https://www.dol.gov/agencies/whd/state/minimum-wage/tipped) (Last revised Nov 5, 2026: Texas cash wage $2.13, maximum tip credit $5.12, tipped employee = more than $20 a month in tips)

## US-states

### State income tax types (as of 1 Jan 2026)

File: [`data/states/index.json`](../data/states/index.json) · Tax year 2026 · Checked 2026-12-12 · Secondary source only
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Tax Foundation – State Individual Income Tax Rates and Brackets, 2026](https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/) (2026 edition) *Secondary source.*

## Virginia

### Virginia pay frequency and final pay

File: [`data/pay-rules/va.json`](../data/pay-rules/va.json) · Checked 2026-12-12 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Code of Virginia §40.1-29 – Time and medium of payment](https://law.lis.virginia.gov/vacode/title40.1/chapter3/section40.1-29/)

### Virginia income tax withholding 2026

File: [`data/states/va/2026.json`](../data/states/va/2026.json) · Tax year 2026 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Virginia Tax – Withholding table for wages paid Jul 1, 2025 to Dec 31, 2026](https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/employer-withholding-tables-july-2025-december-2026-any.pdf) (Effective for wages paid after Jul 1, 2025)
- [Virginia Form VA-4](https://www.tax.virginia.gov/withholding-tax) (Rev. 04/26)
- [Code of Virginia §40.1-28.10 – Minimum wage](https://law.lis.virginia.gov/vacode/title40.1/chapter3/section40.1-28.10/)

### Virginia income tax withholding 2027

File: [`data/states/va/2027.json`](../data/states/va/2027.json) · Tax year 2027 · Checked 2026-12-12 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Virginia Tax – Withholding table for wages paid Jan 1, 2027 to Dec 31, 2027](https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/employer-withholding-tables-january-2027-and-later-any.pdf) (PDF dated Sep 29, 2026)
- [Virginia Tax – 2026 Legislative Summary (standard deduction for 2027–2029)](https://www.tax.virginia.gov/sites/default/files/inline-files/2026-legislative-summary.pdf) (Jul 6, 2026)
- [Virginia Tax – Employer Withholding Instructions](https://www.tax.virginia.gov/sites/default/files/vatax-pdf/employer-withholding-instructions.pdf) (Rev. 10/26 (still shows the older $8,750 formula))
- [Code of Virginia §40.1-28.10 – Minimum wage](https://law.lis.virginia.gov/vacode/title40.1/chapter3/section40.1-28.10/)

## Washington

### WA Cares Fund premium 2026

File: [`data/leave-programs/wa-cares/2026.json`](../data/leave-programs/wa-cares/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [WA Cares Fund – Employer information](https://wacaresfund.wa.gov/employers) (Checked Dec 13, 2026: “The premium is 0.58% of an employee's gross wages”; premiums “are not capped at the taxable maximum for social security”)
- [WA Cares Fund – How it works](https://wacaresfund.wa.gov/how-it-works) (Checked Dec 13, 2026: contribute 0.58% of each paycheck)
- [RCW 50B.04.080 – Premium assessment](https://app.leg.wa.gov/RCW/default.aspx?cite=50B.04.080)

### WA Cares Fund premium 2027

File: [`data/leave-programs/wa-cares/2027.json`](../data/leave-programs/wa-cares/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [WA Cares Fund – Employer information](https://wacaresfund.wa.gov/employers) (Checked Dec 13, 2026: “The premium is 0.58% of an employee's gross wages”; premiums “are not capped at the taxable maximum for social security”)
- [WA Cares Fund – How it works](https://wacaresfund.wa.gov/how-it-works) (Checked Dec 13, 2026: contribute 0.58% of each paycheck)
- [RCW 50B.04.080 – Premium assessment](https://app.leg.wa.gov/RCW/default.aspx?cite=50B.04.080)

### Washington Paid Family & Medical Leave premium 2026

File: [`data/leave-programs/wa-pfml/2026.json`](../data/leave-programs/wa-pfml/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Washington ESD – Paid Family & Medical Leave premium rate increases to 1.13% in 2026](https://esd.wa.gov/about-us/news-release/2025/paid-family-medical-leave-premium-rate-increases-113-2026) (News release, Oct 29, 2025)
- [Washington Paid Leave – 2026 paycheck insert](https://paidleave.wa.gov/app/uploads/2025/12/Paycheck-insert-2026-1.pdf) (Dec 2025: “1.13% of gross wages, up to the social security cap of $184,500”)

### Washington Paid Family & Medical Leave premium 2027

File: [`data/leave-programs/wa-pfml/2027.json`](../data/leave-programs/wa-pfml/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Washington ESD – Paid Family & Medical Leave premium rate increases to 1.2% in 2027](https://esd.wa.gov/node/3525) (News release, Oct 16, 2026)
- [Washington ESD – What to know about Paid Leave in 2027 (employer bulletin)](https://content.govdelivery.com/accounts/WAESD/bulletins/433525e) (Sent Nov 20, 2026: “The Social Security cap for 2027 will increase to $192,300.”)

### Washington pay frequency, final pay and breaks

File: [`data/pay-rules/wa.json`](../data/pay-rules/wa.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Washington L&I – Getting paid](https://lni.wa.gov/workers-rights/wages/getting-paid/) (Checked Dec 13, 2026)
- [Washington L&I – Rest breaks, meal periods and schedules](https://lni.wa.gov/workers-rights/workplace-policies/rest-breaks-meal-periods-and-schedules) (Checked Dec 13, 2026)

### Washington wage taxes and minimum wage 2026

File: [`data/states/wa/2026.json`](../data/states/wa/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Washington L&I – Higher wages, new tower crane rules in store for 2026 (news release 25-36)](https://www.lni.wa.gov/news-events/article/25-36) (2026 minimum wage $17.13)
- [Washington L&I – Washington’s minimum wage rises to $17.73 an hour in 2027 (news release 26-17)](https://www.lni.wa.gov/news-events/article/26-17) (Released Sep 30, 2026; gives the current 2026 rates ($17.13; $14.56 for ages 14–15))
- [Seattle Office of Labor Standards – Minimum Wage](https://www.seattle.gov/laborstandards/ordinances/minimum-wage) (Checked Dec 13, 2026: 2026 minimum wage $21.30)
- [Washington L&I – Paycheck deductions (workers’ compensation employee share)](https://lni.wa.gov/workers-rights/wages/getting-paid/paycheck-deductions) (Checked Dec 13, 2026)

### Washington wage taxes and minimum wage 2027

File: [`data/states/wa/2027.json`](../data/states/wa/2027.json) · Tax year 2027 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Washington L&I – Washington’s minimum wage rises to $17.73 an hour in 2027 (news release 26-17)](https://www.lni.wa.gov/news-events/article/26-17) (Released Sep 30, 2026)
- [Seattle Office of Labor Standards – Minimum Wage](https://www.seattle.gov/laborstandards/ordinances/minimum-wage) (Checked Dec 13, 2026: 2027 minimum wage $22.14)
- [Washington L&I – Paycheck deductions (workers’ compensation employee share)](https://lni.wa.gov/workers-rights/wages/getting-paid/paycheck-deductions) (Checked Dec 13, 2026)
- [Washington L&I – How L&I calculates the premium rate for an individual business](https://lni.wa.gov/insurance/rates-risk-classes/rates-for-workers-compensation/calculating-premium-rates) (Checked Dec 13, 2026)
- [Washington L&I – 2027 workers’ compensation rates](https://lni.wa.gov/2027Rates) (Adopted 2027 rates; average increase 4.9%)

## Wisconsin

### Wisconsin pay frequency, final pay and breaks

File: [`data/pay-rules/wi.json`](../data/pay-rules/wi.json) · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Wisconsin DWD – Wage Payment and Collection Law (Chapter 109, Wis. Stats.)](https://dwd.wisconsin.gov/er/labor-standards/wages-deductions/payment-collection) (Checked Dec 13, 2026)
- [Wisconsin DWD – Breaks and Meal Periods (Wis. Admin. Code DWD 274.02)](https://dwd.wisconsin.gov/er/labor-standards/ot-breaks-scheduling/breaks-meals) (Checked Dec 13, 2026)

### Wisconsin income tax withholding 2026

File: [`data/states/wi/2026.json`](../data/states/wi/2026.json) · Tax year 2026 · Checked 2026-12-13 · Verified against the official source
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Wisconsin Department of Revenue – Publication W-166, Withholding Tax Guide (Alternate Method of Withholding Wisconsin Income Tax, pp. 25–27)](https://www.revenue.wi.gov/DOR%20Publications/pb166.pdf) (Publication W-166 (1/26); laws enacted as of January 15, 2026)
- [Wisconsin Department of Workforce Development – Minimum Wage](https://dwd.wisconsin.gov/er/labor-standards/wages-deductions/minimum-wage) (Rates as of 7/24/09; checked Dec 13, 2026)

### Wisconsin income tax withholding 2027

File: [`data/states/wi/2027.json`](../data/states/wi/2027.json) · Tax year 2027 · Checked 2026-12-13 · Pending: not yet published or not yet verified
Reviewed by Shannon Rigali, CPA on 2026-12-13.

- [Wisconsin Department of Revenue – Publication W-166, Withholding Tax Guide (Alternate Method of Withholding Wisconsin Income Tax, pp. 25–27)](https://www.revenue.wi.gov/DOR%20Publications/pb166.pdf) (Publication W-166 (1/26) – carried forward to 2027)
- [Wisconsin Department of Revenue – Withholding Tax Update 2026-1 (WTU-001)](https://www.revenue.wi.gov/WithholdingTaxUpdate/26-1.pdf) (October 2026: "there are no plans to change the withholding tax rates"; current rates are in W-166)
- [Wisconsin Department of Workforce Development – Minimum Wage](https://dwd.wisconsin.gov/er/labor-standards/wages-deductions/minimum-wage) (Rates as of 7/24/09; checked Dec 13, 2026)
