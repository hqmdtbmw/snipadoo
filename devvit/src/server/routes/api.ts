import { Hono } from 'hono';

import { context, reddit, redis } from '@devvit/web/server';

import type {
  DailyCompleteResponse,
  DailyResponse,
  InitResponse,
  LeaderboardResponse,
  ShareResponse,
} from '../../shared/api.js';

const today = () => new Date().toISOString().slice(0, 10);

// I grab the signed in player's name here, and I get nothing back when there is no Reddit player.
async function safeUsername(): Promise<string | null> {
  try {
    return (await reddit.getCurrentUsername()) ?? null;
  } catch {
    return null;
  }
}

// I grab the id of the post the game is running in, and I get nothing back outside Reddit.
function safePostId(): string | null {
  try {
    return context.postId ?? null;
  } catch {
    return null;
  }
}

// I check the id really is a post id before I try to comment on it.
const isPostId = (id: string): id is `t3_${string}` => id.startsWith('t3_');

const yesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};

export const api = new Hono();

// I use this one to fill the home screen, it sends back today, the player's streak and their best score today. It works for guests too, they just get a zero streak and I save their score on their own device.
api.get('/daily', async (c) => {
  const date = today();
  const username = await safeUsername();
  if (!username) {
    return c.json<DailyResponse>({ date, username: null, streak: 0, bestToday: 0 });
  }
  const [streakRaw, bestRaw] = await Promise.all([
    redis.get(`snipadoo:streak:${username}`),
    redis.get(`snipadoo:daily:${username}:${date}`),
  ]);
  const streak = streakRaw ? JSON.parse(streakRaw).count : 0;
  return c.json<DailyResponse>({
    date,
    username,
    streak,
    bestToday: bestRaw ? parseInt(bestRaw, 10) : 0,
  });
});

// I call this when someone finishes the Daily Snip. I save their best score for today, I grow their streak by one, and I put them on the leaderboard. If this call fails the game still works, I just save it on their device instead.
api.post('/daily/complete', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const score = typeof body.score === 'number' ? Math.floor(body.score) : 0;
  const date = typeof body.date === 'string' ? body.date : today();
  const username = await safeUsername();
  if (!username || score <= 0) {
    return c.json<DailyCompleteResponse>({ date, streak: 0, bestToday: 0 });
  }

  const bestKey = `snipadoo:daily:${username}:${date}`;
  const streakKey = `snipadoo:streak:${username}`;
  const [bestRaw, streakRaw] = await Promise.all([redis.get(bestKey), redis.get(streakKey)]);
  const bestToday = Math.max(bestRaw ? parseInt(bestRaw, 10) : 0, score);
  const prev = streakRaw ? JSON.parse(streakRaw) : { count: 0, lastDate: '' };
  let count = prev.count;
  if (prev.lastDate === date) {
    // I only let the streak grow once a day, playing today again does not count twice.
  } else if (prev.lastDate === yesterday()) {
    count = prev.count + 1;
  } else {
    count = 1;
  }
  await Promise.all([
    redis.set(bestKey, String(bestToday)),
    redis.set(streakKey, JSON.stringify({ count, lastDate: date })),
    redis.zAdd(`snipadoo:leaderboard:${date}`, { member: username, score: bestToday }),
  ]);
  return c.json<DailyCompleteResponse>({ date, streak: count, bestToday });
});

// I send back the top 10 scores for a day here. If there is nothing saved yet I just send back an empty list, I do not throw an error.
api.get('/daily/leaderboard', async (c) => {
  const date = c.req.query('date') || today();
  try {
    const rows = await redis.zRange(`snipadoo:leaderboard:${date}`, 0, 9, { by: 'rank', reverse: true });
    const entries = rows.map((r) => ({ username: r.member, score: r.score }));
    return c.json<LeaderboardResponse>({ date, entries });
  } catch (error) {
    console.error('Leaderboard read failed:', error);
    return c.json<LeaderboardResponse>({ date, entries: [] });
  }
});

// I use this to check the server is awake, and I send back which post and subreddit we are in.
api.get('/init', async (c) => {
  let subredditName: string | null = null;
  try {
    subredditName = context.subredditName ?? null;
  } catch {
    subredditName = null;
  }
  return c.json<InitResponse>({ postId: safePostId(), date: today(), subredditName });
});

// I post the player's result card as a comment on the post they are playing in, under their own name. I never post anything on my own, it only happens when the player taps Post as a comment. If there is no Reddit post, or Reddit says no, I just tell the game it did not post and it falls back to copying the card.
api.post('/share', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    return c.json<ShareResponse>({ posted: false, reason: 'failed' });
  }
  // Reddit caps comments at 10,000 characters and my card is about 300, so I turn away anything silly instead of cutting a result in half.
  if (text.length > 2000) {
    return c.json<ShareResponse>({ posted: false, reason: 'too-long' });
  }
  const postId = safePostId();
  if (!postId || !isPostId(postId)) {
    return c.json<ShareResponse>({ posted: false, reason: 'no-post' });
  }
  try {
    const comment = await reddit.submitComment({ id: postId, text, runAs: 'USER' });
    return c.json<ShareResponse>({ posted: true, commentId: comment.id });
  } catch (error) {
    console.error('Share-to-comments failed:', error);
    return c.json<ShareResponse>({ posted: false, reason: 'failed' });
  }
});
