# SNIPADOO branding rebuild — 28 Nov 2026

Daniel approved the ChatGPT brand board exactly, and told us to build the game exactly like it, characters and logo included, no stories. This is that rebuild.

## The design system (the brand board is the truth)

- Cloud White #F8F7F2, Soft Cream #FFF5E9, Ink #202624, Fox Orange #FF8A3D, Peach #FFB36B, Mint #7FD9B5, Leaf Green #69C36D, Axolotl Lilac #B88CFF, Blush Pink #FF8FB8
- White and light, minimalist and clean like LvnChess, Candy Crush and Duolingo
- No dark blue, no gold, no gradients, no glass, no backdrop blur, no forest background

## What changed

### Characters, exactly
Fox, Axolotl, Rabbit and Leafie were cropped from the brand board itself, flood-filled to transparent, edges cleaned, and saved as the game sprites with the same filenames the engine already uses: `assets/fox.webp`, `axo.webp`, `bunny.webp`, `leaf.webp`, in both `web/` and `devvit/src/client/`. Old sprites are backed up in `branding/old-sprites/`. The four are the same art on home, in the bubbles, in the Rescue Goal strip, in results and in Sanctuary. No new characters were invented.

### Logo, exactly
The orange SNIPADOO wordmark with the fox in a bubble, bubbles, green leaves and orange underline, cropped from the brand board, transparent, saved as `assets/logo.webp`. It is the logo on home, daily, loading and results, the same everywhere.

### Home, exactly like home-mockup.png
Logo top, the four creatures together (`assets/hero-group.webp`, cropped from the home mockup), big orange pill "Play Today's Wild", Daily # card in Soft Cream, My Wild / Archive / Sanctuary cards, bottom nav Home / Daily / Archive / Sanctuary.

### Daily, exactly like daily-puzzle-mockup.png
Small logo top, Daily # pill, realm name big in Ink, Swipes Left in Fox Orange, one Soft Cream Rescue Goal bar with the four faces and counts, pale blue bubble board on white, bottom bar Home / Restart (Undo and Hint stay hidden in ranked Daily, that is the ranked rule, not a missing button).

### Results, exactly like results-mockup.png
Daily # Complete pill, rescue count biggest (16/16 Rescued), Perfect Rescue orange pill, rescue summary Fox x4 / Axolotl x4 / Rabbit x4 / Leafie x4, swipes used and best chain rows, Rescueprint, Share Rescueprint, Play My Wild, Back to Home.

### Motion, causal only
Fox tilts his head, Axolotl blinks slow, Rabbit hops in little double bounces, Leafie sways. Bubbles wobble and stretch along the swipe for a beat after a cut, then settle. A rescue holds still and squashes for a beat, then leaps and flies up. The swipe trail decays in 350ms. The HUD only moves when a value changes. Nothing floats identically any more.

### Also fixed in this pass
- The Rescue Goal strip had no size on its images, so the creatures rendered huge and Rabbit and Leafie were cut off. Faces are now 38px, all four visible.
- Bubbles had a rainbow rim and an orange bottom tint. They are now pale blue with a thin blue rim and a white shine, like the mockup.
- The Swipes Left box showed an unreachable "0 / 2,880 pts" bonus target. It now shows the score only once you have one.

## What did not change
Daily Snip # numbering, Par, ranked first-attempt rule, Rescue grade, Doodalanche tiers, Daily Archive, Sanctuary, share-as-comment, daily bank and server replay. Board generation and bubble positions were not touched. `web/index.html` and `devvit/src/client/index.html` are byte-identical.

## Tests (28 Nov 2026, headless Chromium 390x844)
- `node --check` on the inline script: pass. `npm run test:types`: clean. `npm run build`: clean.
- Zero console errors, zero failed requests.
- Daily Snip #1 with the bank witness solution (4 cuts): 16/16 rescued, 1,600 pts, Gold, "Perfect Rescue". A blind solver run rescues 12/16, that is the test driver picking greedy cuts, not the game; the witness solution is the proof the board clears.
- Game screen fits 844px exactly. Finish modal fits 844px.
- Home still scrolls: 1,370px tall at 390 wide. The mockup shows only the top fold, but Sanctuary, the community meter, tomorrow voting and More to play all live below it and must stay, so the page scrolls. That is a choice to confirm, not a bug I hid.

## Honest gaps vs the mockups
- Home has no notification bell: there is no notifications feature to wire it to.
- Results Rescueprint still renders as the green/white circle grid from the share card, not the leaf/heart/star icon row in the mockup; that icon data does not exist.
- The hero group keeps a faint cream ground line under the creatures' feet from the mockup; it is invisible on the white background.
- The new sprite and logo binaries (fox, axo, bunny, leaf, logo, hero-group in both `web/assets/` and `devvit/src/client/assets/`) are NOT on GitHub yet: the push tool here only takes text files. They must be uploaded through the GitHub website to the same paths, or the repo will reference images that are not there yet. Text code is pushed; binaries are listed in the handoff.
