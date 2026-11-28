// I copied the board maths from the game itself so the server can replay a player's cuts and check the result.
// The server never draws anything, it just checks. If I ever change the maths in the game I have to change it here too, or the checks will stop matching.
export type Point = { x: number; y: number };
export type Creature = { id: number; x: number; y: number; s: number };
export type Group = { poly: Point[]; d: Creature[] };
export type Cut = { nx: number; ny: number; d: number };

export type Zone = { name: string; range: number; shift: number };

export const ZONES: Zone[] = [
  { name: 'Wobblewood', range: 130, shift: 9 },
  { name: 'Bubble Bay', range: 112, shift: 17 },
  { name: 'Echo Caverns', range: 159, shift: 7 },
  { name: 'Puff Peaks', range: 121, shift: 22 },
  { name: 'Dooniverse', range: 147, shift: 13 },
];

const TAU = Math.PI * 2;

export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function circle(x: number, y: number, r: number): Point[] {
  return Array.from({ length: 32 }, (_, i) => ({
    x: x + r * Math.cos((i * TAU) / 32),
    y: y + r * Math.sin((i * TAU) / 32),
  }));
}

export function center(poly: Point[]): Point {
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p.x;
    y += p.y;
  }
  return { x: x / poly.length, y: y / poly.length };
}

const side = (p: Point, l: Cut) => p.x * l.nx + p.y * l.ny - l.d;

function clip(poly: Point[], l: Cut, s: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const u = side(a, l) * s;
    const v = side(b, l) * s;
    if (u >= -1e-6) out.push(a);
    if (u * v < 0) {
      const k = u / (u - v);
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    }
  }
  return out;
}

function shiftPart(poly: Point[], d: Creature[], dx: number, dy: number): Group {
  const W = 390;
  const H = 560;
  const minx = Math.min(...poly.map((p) => p.x));
  const maxx = Math.max(...poly.map((p) => p.x));
  const miny = Math.min(...poly.map((p) => p.y));
  const maxy = Math.max(...poly.map((p) => p.y));
  dx = clamp(dx, 5 - minx, W - 5 - maxx);
  dy = clamp(dy, 5 - miny, H - 5 - maxy);
  return {
    poly: poly.map((p) => ({ x: p.x + dx, y: p.y + dy })),
    d: d.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
  };
}

export function split(groups: Group[], l: Cut, zone: Zone): Group[] | null {
  let changed = false;
  const out: Group[] = [];
  for (const g of groups) {
    const a: Creature[] = [];
    const b: Creature[] = [];
    for (const p of g.d) (side(p, l) > 0 ? a : b).push(p);
    if (!a.length || !b.length) {
      out.push(g);
      continue;
    }
    if (g.d.some((p) => Math.abs(side(p, l)) < 6)) return null;
    const pa = clip(g.poly, l, 1);
    const pb = clip(g.poly, l, -1);
    if (pa.length < 3 || pb.length < 3) return null;
    changed = true;
    const force = zone.shift;
    out.push(shiftPart(pa, a, l.nx * force, l.ny * force));
    out.push(shiftPart(pb, b, -l.nx * force, -l.ny * force));
  }
  return changed ? out : null;
}

export function resolve(groups: Group[], range: number): { groups: Group[]; waves: Creature[][] } {
  let current = groups;
  const waves: Creature[][] = [];
  let callers: Creature[] = [];
  for (let round = 0; round < 60; round++) {
    const rescued: Creature[] = [];
    const next: Group[] = [];
    for (const g of current) {
      const left: Creature[] = [];
      for (const p of g.d) {
        const caller = callers.find((q) => q.s === p.s && dist(q, p) <= range);
        if (caller) rescued.push({ ...p, from: caller } as Creature);
        else left.push(p);
      }
      if (left.length >= 2 && left.every((p) => p.s === left[0].s)) {
        rescued.push(...left);
        left.length = 0;
      }
      if (left.length) next.push({ ...g, d: left });
    }
    if (!rescued.length) break;
    current = next;
    waves.push(rescued);
    callers = rescued;
  }
  return { groups: current, waves };
}

export function rem(g: Group[]): number {
  return g.reduce((n, x) => n + x.d.length, 0);
}

export function counts(g: Group[]): number[] {
  const a = [0, 0, 0, 0];
  for (const b of g) for (const p of b.d) a[p.s]++;
  return a;
}
