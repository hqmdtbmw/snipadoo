# SNIPADOO

A daily game I built for the Reddit Game of the Day Hackathon 2026.

You swipe through a bubble between creatures. A matching pair escapes and calls nearby creatures of the same kind, and one good cut can set off a whole chain. Every day there is one puzzle everyone plays, and you can replay past days from the archive.

## How to play

Open `web/index.html` in a browser, or serve the `web` folder with `python -m http.server` and open localhost. It works offline once it has loaded, and you can install it on your phone from the browser.

The Daily Snip is the first thing you see. It shows today's date, the puzzle number and the par, and your streak carries over when you come back tomorrow. The share card copies a little emoji grid, like Wordle, so you can post your result without spoiling the puzzle for anyone else.

There is also a Journey mode with chapters, a Doo Lab where you can play a puzzle from a seed, and Duel and Together modes you play with someone on the same phone.

## What is in here

- `web/` is the game itself. Plain HTML, CSS and JavaScript, no build step, no framework. I kept it that way on purpose, the whole game is one canvas and the swipe has to feel right, and a framework would only get in the way.
- `devvit/` is the Reddit version. It wraps the same game in a Devvit Web app, with a small server that keeps your daily streak and the leaderboard, and a share button that posts your result card as a comment.
- `snipadoo-wilds.html` is the first version of the game as one single file. I kept it here so I can always go back to it.
- `snipadoo-home-preview.png` and `snipadoo-game-preview.png` are screenshots of the real game.

## Running the Reddit version

You need Node 24 or newer.

```bash
cd devvit
npm install
npm run test:types
npm run build
npm run login
npm run dev
```

`npm run dev` starts a playtest. Do not run the publish step during the hackathon, the app stays private and you only upload it to playtest.

## Why I built it this way

I started from the psychology of games people come back to every day. One shared puzzle, a result you can compare with friends, a streak that hurts a little to lose, and a little world that grows as you rescue creatures. I did not want energy or gems or any of that, just a good puzzle and a reason to come back tomorrow.

The creature and forest art was made for this game. I kept the records of how it was made, and I use it here for this project.

## Hackathon

Reddit Game of the Day Hackathon 2026 on Devpost. Best Daily Game is $15,000 and Best Ported Daily Game is $6,000, out of $35,000 in total. The deadline is 8 December 2026 at 6pm Pacific.
