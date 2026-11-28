# How I deploy the SNIPADOO preview

The preview is just the static site in the web folder. No build step, no env vars, nothing secret. The Devvit server is not part of this preview, it only runs on Reddit.

1. Open vercel.com/dashboard and sign in.
2. Click Add New, then Project.
3. Pick Import Git Repository and choose hqmdtbmw/snipadoo.
4. Leave Root Directory blank. The vercel.json in the repo sends every path to the web folder. Setting it to web also works.
5. Set Framework Preset to Other.
6. Leave Build Command empty and Output Directory as it is.
7. Click Deploy.
8. When it finishes, Vercel shows the preview URL. That is the link to share and test on a phone.

If I push a new change to main, Vercel puts up a fresh preview on its own. To update the preview, just push and wait for the new deploy.
