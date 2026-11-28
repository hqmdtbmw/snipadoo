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

// I send back what happened when I tried to post a result card as a comment.
export type ShareResponse = {
  // I set this true only when Reddit took the comment.
  posted: boolean;
  // I say why it did not post, no post to comment on, not signed in, too long, or it just failed.
  reason?: 'no-post' | 'not-signed-in' | 'too-long' | 'failed';
  commentId?: string;
};

// I send today's board with the answer taken out.
export type DailyBoardResponse = {
  date: string;
  board: {
    groups: { poly: { x: number; y: number }[]; d: { id: number; x: number; y: number; s: number }[] }[];
    moves: number;
    seed: number;
    zone: number;
    date: string;
  };
  par: number;
  signedIn: boolean;
};

// I send back a daily result I already checked on the server.
export type RankResultResponse = {
  date: string;
  complete: boolean;
  rescued: number;
  total: number;
  score: number;
  maxChain: number;
  moves: number;
  rankScore: number;
  alreadySubmitted: boolean;
};

// I send the checked first results for today.
export type RankResponse = {
  date: string;
  players: number;
  rows: { name: string; rescued: number; score: number; you: boolean }[];
};

// I send today's checked community progress.
export type CommunityResponse = {
  date: string;
  players: number;
  rescued: number;
  target: number;
};

// I send the vote for tomorrow's Doodalanche realm.
export type VoteResponse = {
  date: string;
  counts: number[];
  yourVote: number | null;
  winner: number | null;
};

// I send back that the server is reachable, plus the post I am running in.
export type InitResponse = {
  postId: string | null;
  date: string;
  subredditName: string | null;
};
