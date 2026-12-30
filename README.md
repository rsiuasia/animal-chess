# 鬥獸棋 Animal Chess

A browser game for children who have never played chess. They play against a rabbit called 琪琪 (KiKi) or with family, in Traditional Chinese or English. Made for iPad and iPhone: open the page in Safari, then Share → Add to Home Screen.

There is no login and no server. Players and games are saved on the device only, and nothing is sent anywhere.

Settings opens with a passcode. It only keeps children out. It is **not real security**: anyone can read it in the code.

## Work on it

Plain HTML, CSS and JavaScript, without a build step. Node is only needed for tests and tools.

```
npm install                       # once
npx playwright install webkit     # once
npm start                         # http://localhost:8080
npm test                          # rules, saving, text and font
npm run check                     # every screen, five sizes, both languages
npm run play                      # whole games with taps
npm run font                      # after a change in content/: makes the small Chinese font again
```

All text is in `content/`. The version number is in `version.json`.

## Rights

The animals, KiKi and all other artwork are the owner's own drawings. All rights reserved; they may not be reused. The fonts have open licenses, in `fonts/`.
