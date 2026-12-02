# Working rules for Claude — Ink Before Dark

One verb: draw. Read `README.md` for the six rules the pilot sails by and `ROADMAP.md` for scope before changing anything.

## No personal names (the owner, 2026-11-28)
The owner's name must not be attached to this game anywhere. Never write it, a partner's or family member's name, a personal e-mail address, a machine account name or a home-folder path into any file, identifier, commit, pull request, store listing or page. In these documents the person who decides is "the owner". Identifiers start `com.inkbeforedark.game`. Commit as `Ink Before Dark <dev@inkbeforedark.invalid>` (`git -c user.name="Ink Before Dark" -c user.email="dev@inkbeforedark.invalid" commit …`), never with the machine's own git identity. What is still to be done outside the files (the repository's address and its history, the App Store seller name) is listed in `store/APP_STORE.md`.

## Direction (set by the owner 2026-11-22)
The target is an Apple App Store game with ads, and play that gets more interesting the longer you play. `ROADMAP.md` is the plan. The earlier "anything added deletes something" rule and closed cut list are retired; what replaces them are the three tests at the top of the roadmap (drawable, visible, benched).

## Feature freeze (2026-11-25)
Features are frozen at v0.14 until the playtest gate in `ROADMAP.md` passes (4 of 10 outside testers back within 48 hours). Bug fixes and fixes for drop-off points the play logs show are allowed; new mechanics, coasts and store features are not, unless the owner says otherwise. (The owner did on 2026-11-25 for v0.15: cloud, ice, lanes and the log, from the owner's own play notes. That was one exception, not the end of the freeze.) (It did again on 2026-12-01 for v0.18.4 and v0.18.5: teaching and onboarding fixes from the go-to-market review: the stroke answer at pen-up (hatch, and a caution where a stroke only partly covers a rock), ink that stays visible at mid-dusk, the light held on the first bay, the tide bar at dusk, ink after the first night, and the first-bay check in `test/charts.mjs`. On the owner's word (2026-12-02), v0.18.7 turned the v0.18.4 "too short to count" flag into a caution: a stroke counts when it turns her, and its margin can carry a short stroke past a rock, so never teach or enforce edge to edge as a rule. The pencil ring and "could still catch her" line are advice only. The freeze otherwise stands.)

## Feature design rule (the owner, 2026-11-25)
Every feature asks for its own pen gesture and must be beatable by skill alone; nothing may hide information the player has no way to get. New coasts come from new combinations of the deck in `ROADMAP.md` on new terrain. Weather and traffic are generated from their own random stream (`R2` in `tryBay`) so adding one never moves a rock.

## Tutorial cards (v0.16)
The cards are `CARDS` in `index.html`: a picture function, a title, one sentence (16 words at most), and for a mechanic the dusk caption (`h`). Rules:
- **A new mechanic needs a card.** Add it to `CARDS` and to `feats()`, which reads the bay, not the coast number. `node test/cards.mjs` fails if a shipped chart asks for something with no card.
- Pictures are drawn with the `v*` helpers on a 400×250 space, in the game's own colours. No screenshots, no text blocks. Each needs a still moment (`s`) for reduce-motion.
- Seen cards live in `META.cards` (additive; the save schema stays 1). A card is shown once. The guided first night is `S.guide`, spent when that night ends.
- To look at pictures: `IBD.sheet([['ice',2.9],['ice',7.2]],2,.98)` in a browser, then `IBD.unsheet()`. To see one card in its frame: `IBD.cardAt('lanes',6.9)`.
- After any change to cards or the first-night flow, run the walk: clear `ibd_save`, reload, then `await import('./test/walk.js'); WALK.run()` at 375×812, 812×375, 768×1024 and 1024×768. It must report no problems and no card never shown.

## Ship
Public repo `jeffersonpikejr/ink-before-dark`, GitHub Pages from `main` root: https://jeffersonpikejr.github.io/ink-before-dark/ . Ship with the `ship-verify` skill and prove the live URL serves the new `VERSION`. `notes/` is git-ignored and stays off GitHub.

## App Store wrapper
`index.html` at the repo root is the game and what GitHub Pages serves. `npm run build` copies it to `www/` (git-ignored); `npm run ios` syncs it into `ios/` and opens Xcode. Read `store/APP_STORE.md` first: it is the true handoff and says what has never been compiled. The game-side native code is `Native` and `Ads` in `index.html`; this project's own Swift is the local package `native/ibd-native/` (one `@objc` plugin class per file, or `cap sync` misses it). Every native call must be safe to fail: the game plays without any plugin. `node test/native.mjs` runs that code against stand-in plugins and must pass. To build from the command line: `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcodebuild … -packageAuthorizationProvider netrc` (without `netrc` it raises a keychain prompt on the Mac's screen and hangs; never approve that prompt). When nothing can tap the Simulator, the app can test itself: `node scripts/selftest.mjs`, build, then `scripts/sim-selftest.sh "<device>" <new out folder> <App.app>`; always run `npx cap copy ios` afterwards so the self-test is not left in the bundle. An ad plugin's call answering is not the ad closing (a rewarded ad answers when the reward is earned, an interstitial the moment it goes up): `Ads.rewarded` and `Ads.between` wait for the dismissed event through `Ads.closed`, and `test/native.mjs` holds both open to prove it. Since 2026-11-28 `xcode-select` points at Xcode, so the live Simulator panel can tap, draw and rotate; check a phone on its side as well as upright. Ad unit ids in the repo are Google's public test ids; real ids go in only at submission. The App target's last build phase, `scripts/release-guard.sh`, fails a Release build that still holds the self-test and warns while the test ids are in; `node test/guard.mjs` holds it. **`Package.resolved` decides the native code that ships, not `package-lock.json`**: the AdMob plugin takes `webview-native-ui/engine` (with a prebuilt binary) from GitHub on a `from:` range. Do not use Xcode's Update to Latest Package Versions casually, and read every `Package.resolved` diff as code before committing it. The app's own `PrivacyInfo.xcprivacy` declares what its linked code uses; a plugin that adds a required-reason API (UserDefaults, file timestamps, boot time, disk space) needs a line there. When `sw.js` exists, bump its `CACHE` string with every version.

## Security (v0.18.1; the audit is `store/SECURITY_AUDIT.md`)
- **The save is not trusted.** `cleanSave` in `index.html` copies only known fields, each forced to its type and range. A new save field must be added there and to the honest save in `test/native.mjs`, or it is dropped at the next launch. Never `Object.assign` a parsed save.
- **No markup from data.** Anything that came from the save, the address or a plugin goes to the page with `textContent` or as nodes, never through `innerHTML`.
- **Content-Security-Policy.** `index.html` carries a `<meta>` policy naming its one script by hash. `npm run build` (and so `npm test`) rewrites the hash; after any edit to the script, run it before loading the page or committing, because a stale hash is a blank game. Keep one inline `<script>`, no `on…=` attributes, nothing from another host. `test/offline.mjs` fails otherwise.
- **Remove Ads follows the App Store** (`Native.owns`): the saved flag is a cache of the store's answer, not the entitlement.
- **No ad without the consent SDK's yes**: `Ads.init()` answers false unless `canRequestAds` is true, and nothing is requested then.
- **`sw.js` keeps six named files** and only good answers. A file the game needs offline goes in `SHELL`. `node test/sw.mjs` holds the rules.
- Supplies, lamps, the log and the leaderboard score live on the device and can be edited by their owner. That is accepted; nothing sold may depend on them without a server.

## Testing
- `npm test` runs everything below plus the card, native, offline and service-worker checks, and rebuilds `www/` first (which also brings the Content-Security-Policy hash up to date).
- `node test/charts.mjs` must report 0 failing charts after any change to the generator, pilot or `CFG`; if it does not, re-pick that coast's seeds.
- `node test/strokes.mjs` holds the stroke answer and the ink's colour: a stroke on a rock in sight is always answered at pen-up, a rock out of sight never is, and ink is fainter than 2:1 on the paper for at most half a second of dusk. Run it after any change to `strokeVerdict`, `rockSeen`, `MARK_TOL`, `inkK` or the dusk timing in `CFG`.
- `node test/bench.mjs` (400 bays, ~40 s) after any change to the pilot, the generator or `CFG`. It prints FAIL when the middle bot is outside 40–70%; at v0.5 it read 71%. Do not edit the thresholds to turn it green.
- When the Browser pane is hidden, animation frames do not fire. Use `IBD.pause(); IBD.still(); IBD.start(seed)` and drive time with `IBD.step(seconds)`; draw through the real handlers with `IBD.pen([[x,y],…])` or the drag tool. A screenshot can lag one paint behind a script: wait two seconds first.
- Save hygiene: tests write `ibd_save` in that browser's localStorage. Remove it when done so the title does not show a test result as tonight's.

## Commits
Author `Ink Before Dark <dev@inkbeforedark.invalid>` (see "No personal names" above). One coherent version per commit on `main`; the README changelog and the `VERSION` const move together.
