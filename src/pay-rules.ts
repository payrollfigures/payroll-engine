import ca from '../data/pay-rules/ca.json';
import il from '../data/pay-rules/il.json';
import va from '../data/pay-rules/va.json';
import inRules from '../data/pay-rules/in.json';
import miRules from '../data/pay-rules/mi.json';
import wiRules from '../data/pay-rules/wi.json';
import mdRules from '../data/pay-rules/md.json';
import mnRules from '../data/pay-rules/mn.json';
import coRules from '../data/pay-rules/co.json';
import maRules from '../data/pay-rules/ma.json';
import waRules from '../data/pay-rules/wa.json';
import azRules from '../data/pay-rules/az.json';
import gaRules from '../data/pay-rules/ga.json';
import orRules from '../data/pay-rules/or.json';
import txRules from '../data/pay-rules/tx.json';
import flRules from '../data/pay-rules/fl.json';
import tnRules from '../data/pay-rules/tn.json';
import nvRules from '../data/pay-rules/nv.json';
import type { DataFile } from './types';

export interface PayRules {
  pay_frequency: string;
  final_pay: string;
  breaks: string;
  /** States with no employee-paid state payroll tax say so here, with the sources in the same file. */
  employee_payroll_taxes?: string;
}

export const PAY_RULES: Record<string, DataFile<PayRules>> = {
  CA: ca as DataFile<PayRules>,
  IL: il as DataFile<PayRules>,
  VA: va as DataFile<PayRules>,
  IN: inRules as DataFile<PayRules>,
  MI: miRules as DataFile<PayRules>,
  WI: wiRules as DataFile<PayRules>,
  MD: mdRules as DataFile<PayRules>,
  MN: mnRules as DataFile<PayRules>,
  CO: coRules as DataFile<PayRules>,
  MA: maRules as DataFile<PayRules>,
  WA: waRules as DataFile<PayRules>,
  AZ: azRules as DataFile<PayRules>,
  GA: gaRules as DataFile<PayRules>,
  OR: orRules as DataFile<PayRules>,
  TX: txRules as DataFile<PayRules>,
  FL: flRules as DataFile<PayRules>,
  TN: tnRules as DataFile<PayRules>,
  NV: nvRules as DataFile<PayRules>,
};
