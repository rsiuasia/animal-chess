# 鬥獸棋 Animal Chess

A browser game for children who have never played chess. They play against a rabbit called 琪琪 (KiKi) or with family, in Traditional Chinese or English. Made for iPad and iPhone.

**Play it: https://rsiuasia.github.io/animal-chess/**

- Eight short lessons, one new rule at a time
- A little board for the first games, and the big board with the river, traps and dens
- 20 levels against KiKi, from very easy to hard. Five wins open the next level; a lost game never takes a star away
- Against KiKi (Easy or Harder), or two players on one device
- Reads every message aloud, with soft sound effects. Both can be turned off

## Put it on the Home Screen

1. Open the address in Safari, then Share → Add to Home Screen.
2. Open it once from the Home Screen with internet, and wait about a minute. After that it also works without internet.

The app on the Home Screen keeps its own players, apart from those in Safari. If there are no speaker buttons, the device has no voice for that language: add one in the settings of the device, under Accessibility → Spoken Content → Voices.

There is no login and no server. Players and games are saved on the device only, and nothing is sent anywhere. The app only asks its own address for a newer version when it opens.

Settings opens with a passcode. It only keeps children out. It is **not real security**: anyone can read it in the code.

## Work on it

Plain HTML, CSS and JavaScript, without a build step. Node is only needed for tests and tools.

```
npm install                       # once
npx playwright install webkit     # once
npm start                         # http://localhost:8080
npm test                          # rules, saving, text, font and the list of offline files
npm run check                     # every screen, five sizes, both languages
npm run play                      # whole games with taps
npm run offline                   # without internet, and the change to a new version
npm run font                      # after a change in content/: makes the small Chinese font again
```

All text is in `content/`.

**To publish a change, raise the number in `version.json`** and push to `main`. Devices that already have the app only get a change when this number is new. They download it when the app opens, and use it from the next opening, never in the middle of a game. A new file must also be added to the list in `sw.js`; `npm test` says so if it is missing.

## Rights

The animals, KiKi and all other artwork are the owner's own drawings. All rights reserved; they may not be reused. The fonts have open licenses, in `fonts/`.
