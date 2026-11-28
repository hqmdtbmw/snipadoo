import { Hono } from 'hono';

export const triggers = new Hono();

// I run this when someone installs the app, right now I just log it.
triggers.post('/on-app-install', async (c) => {
  console.log('SNIPADOO installed');
  return c.json({ ok: true });
});
