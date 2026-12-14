/** Social Security and Medicare (FICA), employee share. Pub 15 §9. */
import { cents, clamp0 } from './money';

export interface FicaData {
  social_security: { employee_rate: number; employer_rate: number; wage_base: number };
  medicare: { employee_rate: number; employer_rate: number };
  additional_medicare: { employee_rate: number; withholding_threshold: number };
}

export interface FicaResult {
  socialSecurity: number;
  medicare: number;
  additionalMedicare: number;
}

/**
 * FICA for one pay period, given wages paid earlier in the year (ytd).
 * Social Security stops at the wage base; Additional Medicare is withheld only on
 * wages over the $200,000 threshold, whatever the filing status.
 */
export function ficaForPeriod(f: FicaData, ficaWages: number, ytdBefore = 0): FicaResult {
  const ssRoom = clamp0(f.social_security.wage_base - ytdBefore);
  const ssWages = Math.min(ficaWages, ssRoom);
  const addlWages = clamp0(ytdBefore + ficaWages - Math.max(f.additional_medicare.withholding_threshold, ytdBefore));
  return {
    socialSecurity: cents(ssWages * f.social_security.employee_rate),
    medicare: cents(ficaWages * f.medicare.employee_rate),
    additionalMedicare: cents(addlWages * f.additional_medicare.employee_rate),
  };
}

/** FICA for a whole year of wages. */
export function ficaAnnual(f: FicaData, annualFicaWages: number): FicaResult {
  return ficaForPeriod(f, annualFicaWages, 0);
}

/** Employer share for a year of wages (used by employer-cost tools). */
export function ficaEmployerAnnual(f: FicaData, annualFicaWages: number): number {
  return cents(
    Math.min(annualFicaWages, f.social_security.wage_base) * f.social_security.employer_rate +
      annualFicaWages * f.medicare.employer_rate,
  );
}
