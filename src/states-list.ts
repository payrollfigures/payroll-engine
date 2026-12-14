import statesFile from '../data/states/index.json';
import type { DataFile } from './types';

export interface StateInfo {
  code: string;
  name: string;
  slug?: string;
  type: 'none' | 'flat' | 'graduated';
  abbrTitle?: boolean;
  neighbors: string[];
}

export const STATES_FILE = statesFile as DataFile<StateInfo[]>;
export const STATES: StateInfo[] = STATES_FILE.data;

export function stateSlug(s: StateInfo): string {
  return s.slug ?? s.name.toLowerCase().replace(/[^a-z]+/g, '-');
}

/** URL of a state's paycheck calculator page. */
export function statePath(s: StateInfo): string {
  return `/${stateSlug(s)}-paycheck-calculator`;
}

export function stateByCode(code: string): StateInfo | undefined {
  return STATES.find((s) => s.code === code);
}
