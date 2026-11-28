# How I put the SNIPADOO preview on Vercel

The game is plain HTML in the web folder, no build step, no env vars, nothing secret. The Devvit server is not part of this preview, it only runs on Reddit.

## Why it 404d before

I deployed the repo root and Vercel served the root. There is no index.html at the root, the game lives in web, so Vercel showed "this page doesn't exist". The game itself was fine.

## The fix, already in the repo

vercel.json at the repo root sends every path to the web folder, so the root URL loads web/index.html. There is also a small index.html at the root that just sends you to ./web/ if the rewrite ever gets skipped. Either way the game loads. No Vite, no framework, plain HTML deploys fine once Vercel knows where the site is.

## Deploy it again

1. Open vercel.com/dashboard and sign in with the same GitHub account, hqmdtbmw.
2. Click Add New, then Project.
3. Pick Import Git Repository and choose hqmdtbmw/snipadoo.
4. Leave Root Directory blank. The vercel.json in the repo does the work. Setting it to web also works, but blank is fine now.
5. Set Framework Preset to Other.
6. Leave Build Command empty and Output Directory as it is.
7. Click Deploy.
8. When it finishes, Vercel shows the preview URL. That is the link to test on a phone.

If I push a new change to main, Vercel puts up a fresh preview on its own. To update the preview, just push and wait for the new deploy. If the phone still shows the old game, close the tab and open the link fresh, the old service worker can hold the last version for a bit.

## If it still 404s

Check the project settings in Vercel: Root Directory should be blank or web, never anything else, and the deploy log should list web/index.html. If the project was made before vercel.json was pushed, hit Redeploy in Vercel after the push.
