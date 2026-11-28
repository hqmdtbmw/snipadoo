import { Hono } from 'hono';

import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';

import { api } from './routes/api.js';
import { menu } from './routes/menu.js';
import { triggers } from './routes/triggers.js';

const app = new Hono();

app.onError((err, c) => {
  // I did not want a stray request with no Reddit context to kill the server, so I just send back a plain error here. Inside Reddit every request carries context, so this should never fire in playtest.
  console.error('Server error:', err);
  return c.json({ status: 'error', message: 'Server error' }, 500);
});

const internal = new Hono();

internal.route('/menu', menu);
internal.route('/triggers', triggers);

app.route('/api', api);
app.route('/internal', internal);

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
