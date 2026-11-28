import { Hono } from 'hono';

import { context, reddit, redis } from '@devvit/web/server';

import { publicBoard, replay } from '../daily.js';

import type {
  CommunityResponse,
  DailyBoardResponse,
  DailyCompleteResponse,
  DailyResponse,
  InitResponse,
  LeaderboardResponse,
  RankResponse,
  RankResultResponse,
  ShareResponse,
  VoteResponse,
} from '../../shared/api.js';

const today = () => new Date().toISOString().slice(0, 10);

// I get the signed in player's name, or nothing if they are outside Reddit or signed out.
async function safeUsername(): Promise<string | null> {
  try {
    return (await reddit.getCurrentUsername()) ?? null;
  } catch {
    return null;
  }
}

// I get the id of the post the game is running in, or nothing outside Reddit.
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

// This is what the home screen needs, today's date plus the player's streak and best score today.
// I made it work for people who are not signed in too, they just get a streak of 0 and the game falls back to what it saved on their phone.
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

// I save a finished Daily Snip here, I update the best score for today and the streak, and I add the score to today's leaderboard.
// I made it so a failed call never blocks the game, the phone still saves it.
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
    // I already played today, so I do not grow the streak twice.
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

// I return the top 10 scores for that day. If there is nothing there yet I just send back an empty list, not an error.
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

// I made the daily ranked with one real board a day that I checked ahead of time. I replay the player's swipes on the server, so nobody can just post a made up score. Only the first result they send in for the day counts, retries before that are free and practice never counts.
const RANK_KEY = (date: string) => `snipadoo:rank:${date}`;
const ENTRY_KEY = (date: string, alias: string) => `snipadoo:ranked-entry:${date}:${alias}`;
const COMMUNITY_KEY = (date: string) => `snipadoo:community:${date}`;
const VOTE_KEY = (date: string) => `snipadoo:votes:${date}`;
const VOTE_CAST_KEY = (date: string, username: string) => `snipadoo:vote-cast:${date}:${username}`;
const COMMUNITY_TARGET = 100;

// I make a short nickname from a username so the leaderboard stays anonymous.
function aliasFor(username: string): string {
  let h = 2166136261;
  for (const ch of `snipadoo:${username}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

// I send today's board with the answer taken out, plus the par.
api.get('/daily-board', async (c) => {
  const date = c.req.query('date') || today();
  const username = await safeUsername();
  try {
    const board = publicBoard(date);
    return c.json<DailyBoardResponse>({ date, board, par: board.moves - 1, signedIn: !!username });
  } catch {
    return c.json({ error: 'No board for that date' }, 404);
  }
});

// I check a daily result and rank the first one a player sends in today. If they already sent one in, I send back that first result, so a worse retry can never replace it.
api.post('/result', async (c) => {
  const username = await safeUsername();
  if (!username) return c.json({ error: 'Sign in to Reddit to rank your result.' }, 401);
  const body = await c.req.json().catch(() => ({}));
  const date = typeof body.date === 'string' ? body.date : '';
  const cuts = Array.isArray(body.cuts) ? body.cuts : [];
  if (date !== today()) return c.json({ error: 'The daily challenge has changed.' }, 409);
  let result;
  try {
    result = replay(date, cuts);
  } catch (e) {
    return c.json({ error: e instanceof Error ? e.message : 'Could not verify those swipes.' }, 400);
  }
  const alias = aliasFor(username);
  const entryKey = ENTRY_KEY(date, alias);
  const existing = await redis.get(entryKey);
  if (existing) {
    const stored = JSON.parse(existing);
    return c.json<RankResultResponse>({ ...stored, alreadySubmitted: true });
  }
  await redis.set(entryKey, JSON.stringify(result), { nx: true });
  const storedRaw = await redis.get(entryKey);
  const stored = storedRaw ? JSON.parse(storedRaw) : result;
  await Promise.all([
    redis.zAdd(RANK_KEY(date), { member: alias, score: stored.rankScore }),
    redis.incrBy(COMMUNITY_KEY(date), stored.rescued),
  ]);
  return c.json<RankResultResponse>({ ...stored, alreadySubmitted: false });
});

// I send the top 10 checked results for today.
api.get('/rank', async (c) => {
  const date = today();
  const username = await safeUsername();
  const alias = username ? aliasFor(username) : null;
  try {
    const [n, rows] = await Promise.all([
      redis.zCard(RANK_KEY(date)),
      redis.zRange(RANK_KEY(date), 0, 9, { by: 'rank', reverse: true }),
    ]);
    const entries = rows.map((r) => {
      const v = r.score % 1000000000;
      return {
        name: `Explorer ${r.member.slice(0, 6)}`,
        rescued: Math.floor(v / 1000000),
        score: Math.floor((v % 1000000) / 10),
        you: alias !== null && r.member === alias,
      };
    });
    return c.json<RankResponse>({ date, players: n, rows: entries });
  } catch (error) {
    console.error('Rank read failed:', error);
    return c.json<RankResponse>({ date, players: 0, rows: [] });
  }
});

// I count how many checked players rescued how much today.
api.get('/community', async (c) => {
  const date = today();
  try {
    const [n, rescuedRaw] = await Promise.all([
      redis.zCard(RANK_KEY(date)),
      redis.get(COMMUNITY_KEY(date)),
    ]);
    return c.json<CommunityResponse>({
      date,
      players: n,
      rescued: rescuedRaw ? parseInt(rescuedRaw, 10) : 0,
      target: COMMUNITY_TARGET,
    });
  } catch (error) {
    console.error('Community read failed:', error);
    return c.json<CommunityResponse>({ date, players: 0, rescued: 0, target: COMMUNITY_TARGET });
  }
});

// This is the vote for tomorrow's Doodalanche realm. The winning realm becomes tomorrow's chain game zone, and a vote never changes tomorrow's daily board, that stays the board I already made.
api.get('/vote', async (c) => {
  const date = tomorrow();
  const username = await safeUsername();
  try {
    const [counts, yourVote] = await Promise.all([
      Promise.all([0, 1, 2, 3, 4].map((i) => redis.get(`${VOTE_KEY(date)}:${i}`))),
      username ? redis.get(VOTE_CAST_KEY(date, username)) : Promise.resolve(null),
    ]);
    const nums = counts.map((v) => (v ? parseInt(v, 10) : 0));
    const total = nums.reduce((a, b) => a + b, 0);
    const winner = total > 0 ? nums.indexOf(Math.max(...nums)) : null;
    return c.json<VoteResponse>({
      date,
      counts: nums,
      yourVote: yourVote != null ? parseInt(yourVote, 10) : null,
      winner,
    });
  } catch (error) {
    console.error('Vote read failed:', error);
    return c.json<VoteResponse>({ date, counts: [0, 0, 0, 0, 0], yourVote: null, winner: null });
  }
});

// I take one vote per player per day for tomorrow.
api.post('/vote', async (c) => {
  const username = await safeUsername();
  if (!username) return c.json({ error: 'Sign in to Reddit to vote.' }, 401);
  const body = await c.req.json().catch(() => ({}));
  const realm = typeof body.realm === 'number' ? Math.floor(body.realm) : -1;
  if (realm < 0 || realm > 4) return c.json({ error: 'Pick a realm.' }, 400);
  const date = tomorrow();
  const castKey = VOTE_CAST_KEY(date, username);
  const existing = await redis.get(castKey);
  if (existing !== null && existing !== undefined) {
    return c.json({ error: 'You already voted for tomorrow.' }, 409);
  }
  await redis.set(castKey, String(realm), { nx: true });
  await redis.incrBy(`${VOTE_KEY(date)}:${realm}`, 1);
  const counts = await Promise.all([0, 1, 2, 3, 4].map((i) => redis.get(`${VOTE_KEY(date)}:${i}`)));
  const nums = counts.map((v) => (v ? parseInt(v, 10) : 0));
  const winner = nums.indexOf(Math.max(...nums));
  return c.json<VoteResponse>({ date, counts: nums, yourVote: realm, winner });
});

// I just check the server can be reached from the game.
api.get('/init', async (c) => {
  let subredditName: string | null = null;
  try {
    subredditName = context.subredditName ?? null;
  } catch {
    subredditName = null;
  }
  return c.json<InitResponse>({ postId: safePostId(), date: today(), subredditName });
});

// I post the player's result card as a comment on the post, under their own name, but only when they tap Post as a comment. Nothing posts on its own.
// If there is no post, or they are signed out, or Reddit says no, I just tell the game it did not post and it falls back to copy or share.
api.post('/share', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    return c.json<ShareResponse>({ posted: false, reason: 'failed' });
  }
  // Reddit comments stop at 10,000 characters and our card is about 300. I turn down anything silly long instead of cutting a player's result off halfway.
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
