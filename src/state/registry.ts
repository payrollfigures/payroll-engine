import type { StateModule } from './types';
import { california } from './ca';
import { illinois } from './il';
import { virginia } from './va';
import { indiana } from './in';
import { michigan } from './mi';
import { wisconsin } from './wi';
import { maryland } from './md';
import { minnesota } from './mn';
import { colorado } from './co';
import { massachusetts } from './ma';
import { washington } from './wa';
import { arizona } from './az';
import { georgia } from './ga';
import { oregon } from './or';
import { texas } from './tx';
import { florida } from './fl';
import { tennessee } from './tn';
import { nevada } from './nv';

export { CA_DATA, CA_SDI } from './ca';
export { IL_DATA } from './il';
export { VA_DATA } from './va';
export { IN_DATA } from './in';
export { MI_DATA } from './mi';
export { WI_DATA } from './wi';
export { MD_DATA, MD_FAMLI } from './md';
export { MN_DATA, MN_PAID_LEAVE } from './mn';
export { CO_DATA, CO_FAMLI } from './co';
export { MA_DATA, MA_PFML } from './ma';
export { WA_DATA, WA_PFML, WA_CARES } from './wa';
export { AZ_DATA, AZ_NO_FORM, AZ_ZERO } from './az';
export { GA_DATA } from './ga';
export { OR_DATA, OR_PAID_LEAVE } from './or';
export { TX_DATA, type TxData } from './tx';
export { FL_DATA, type FlData } from './fl';
export { TN_DATA, type TnData } from './tn';
export { NV_DATA, type NvData } from './nv';

/** States whose withholding the engine models. Others show federal taxes only, with a notice. */
export const STATE_MODULES: Record<string, StateModule> = {
  CA: california,
  IL: illinois,
  VA: virginia,
  IN: indiana,
  MI: michigan,
  WI: wisconsin,
  MD: maryland,
  MN: minnesota,
  CO: colorado,
  MA: massachusetts,
  WA: washington,
  AZ: arizona,
  GA: georgia,
  OR: oregon,
  TX: texas,
  FL: florida,
  TN: tennessee,
  NV: nevada,
};

export function getStateModule(code: string): StateModule | null {
  return STATE_MODULES[code] ?? null;
}
