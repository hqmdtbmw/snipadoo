// I use this to pick the daily board and check a player's swipes.
// The bank is ready made, 23 boards from 28 Nov to 20 Dec 2026, each with a solution I already checked.
// The player never sees the solutions, I strip them out before a board leaves the server.
import { BANK } from './bank.js';
import { ZONES, clone, rem, resolve, split } from './engine.js';
import type { Cut, Group } from './engine.js';

export type Board = {
  groups: Group[];
  solution: Cut[];
  moves: number;
  seed: number;
  zone: number;
  date: string;
};

export type PublicBoard = Omit<Board, 'solution'>;

export type ReplayResult = {
  date: string;
  complete: boolean;
  rescued: number;
  total: number;
  score: number;
  maxChain: number;
  moves: number;
  rankScore: number;
};

const DAY = 86400000;
const origin = Date.parse((BANK[0] as Board).date + 'T00:00:00Z');

export function challenge(date: string = new Date().toISOString().slice(0, 10)): Board {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error('Invalid date');
  const n = Math.floor((Date.parse(date + 'T00:00:00Z') - origin) / DAY);
  if (!Number.isFinite(n)) throw Error('Invalid date');
  const board = BANK[((n % BANK.length) + BANK.length) % BANK.length] as Board;
  return { ...board, date };
}

export function publicBoard(date: string): PublicBoard {
  const { solution: _solution, ...b } = challenge(date);
  return b;
}

export function replay(date: string, cuts: unknown): ReplayResult {
  const b = challenge(date);
  let groups = clone(b.groups);
  let score = 0;
  let maxChain = 0;
  let rescued = 0;
  const total = rem(groups);
  const zone = ZONES[b.zone];
  if (!Array.isArray(cuts) || !cuts.length || cuts.length > b.moves) {
    throw Error('Invalid move count');
  }
  for (const l of cuts as Cut[]) {
    if (
      !l ||
      ![l.nx, l.ny, l.d].every(Number.isFinite) ||
      Math.abs(Math.hypot(l.nx, l.ny) - 1) > 1e-6 ||
      Math.abs(l.d) > 700
    ) {
      throw Error('Invalid cut');
    }
    if (!rem(groups) || groups.every((g) => g.d.length === 1)) {
      throw Error('Round already ended');
    }
    const s = split(groups, l, zone);
    if (!s) throw Error('Illegal cut');
    const q = resolve(s, zone.range);
    groups = q.groups;
    maxChain = Math.max(maxChain, q.waves.length);
    q.waves.forEach((w, i) => {
      rescued += w.length;
      score += w.length * 100 * (i + 1);
    });
  }
  const complete = !rem(groups);
  if (!complete && cuts.length < b.moves && !groups.every((g) => g.d.length === 1)) {
    throw Error('Round is not finished');
  }
  // I rank a full clear above a partial one, then I use the chain to break ties before I count unused moves.
  return {
    date,
    complete,
    rescued,
    total,
    score,
    maxChain,
    moves: cuts.length,
    rankScore:
      (complete ? 1000000000 : 0) + rescued * 1000000 + score * 10 + (b.moves - cuts.length),
  };
}
