// Vite only follows links and CSS when it builds, but I load the creature sprites, the service worker and the big icon from code and the manifest, so Vite leaves them out. I copy them over after every build instead, and I run this as part of npm run build. I copy the daily bank too, so the daily board is there when the game loads.
import { cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src', 'client');
const out = join(root, 'dist', 'client');

for (const [from, to] of [
  ['assets', 'assets'],
  ['sw.js', 'sw.js'],
  ['daily-bank.json', 'daily-bank.json'],
  ['icon-512.png', 'icon-512.png'],
]) {
  const s = join(src, from);
  if (!existsSync(s)) throw new Error(`missing client file: ${s}`);
  cpSync(s, join(out, to), { recursive: true });
}
console.log('client assets copied to dist/client');
