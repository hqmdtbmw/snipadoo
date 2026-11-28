import { Hono } from 'hono';

import { reddit } from '@devvit/web/server';

export const menu = new Hono();

// I use this for the moderator menu item Create a SNIPADOO post. It makes a post running the game in the subreddit it was opened from, and I use it for the demo post.
menu.post('/post-create', async (c) => {
  const subreddit = await reddit.getCurrentSubreddit();
  const post = await reddit.submitCustomPost({
    entry: 'default',
    subredditName: subreddit.name,
    title: 'SNIPADOO — Daily Snip',
    userGeneratedContent: {
      text: "Play today's Daily Snip: one shared puzzle, same for everyone. Rescue the creatures, then paste your result card in the comments.",
    },
  });
  return c.json({ postId: post.id, url: post.url });
});
