export type DailyResponse = {
  date: string;
  username: string | null;
  streak: number;
  bestToday: number;
};

export type DailyCompleteResponse = {
  date: string;
  streak: number;
  bestToday: number;
};

export type LeaderboardResponse = {
  date: string;
  entries: { username: string; score: number }[];
};

// I use this shape for the share answer.
export type ShareResponse = {
  // I set this true only when Reddit took the comment.
  posted: boolean;
  // I say why it did not post here, no Reddit post, not signed in, too long, or it just failed.
  reason?: 'no-post' | 'not-signed-in' | 'too-long' | 'failed';
  commentId?: string;
};

// I use this shape to say the server is awake and which post we are in.
export type InitResponse = {
  postId: string | null;
  date: string;
  subredditName: string | null;
};
