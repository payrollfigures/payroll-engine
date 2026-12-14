/** Typed access to the data files. Pages and the engine read every number from here. */
import fed2026 from '../data/federal/2026.json';
import fed2027 from '../data/federal/2027.json';
import fica2026 from '../data/fica/2026.json';
import fica2027 from '../data/fica/2027.json';
import type { DataFile, DataMeta, TaxYear } from './types';
import type { FederalData } from './federal/worksheet1a';
import type { FicaData } from './fica';

const FEDERAL: Record<TaxYear, DataFile<FederalData>> = {
  2026: fed2026 as DataFile<FederalData>,
  2027: fed2027 as DataFile<FederalData>,
};
const FICA: Record<TaxYear, DataFile<FicaData>> = {
  2026: fica2026 as DataFile<FicaData>,
  2027: fica2027 as DataFile<FicaData>,
};

export function federalData(year: TaxYear): DataFile<FederalData> {
  return FEDERAL[year];
}

export function ficaData(year: TaxYear): DataFile<FicaData> {
  return FICA[year];
}

/** Latest verified_on date among a set of data files (for the "rates verified on" stamp). */
export function latestVerified(metas: DataMeta[]): string {
  return metas.map((m) => m.verified_on).sort().at(-1) ?? '';
}
