# Security audit — Ink Before Dark

_Audited 2026-11-28 at v0.18 (commit `1f718d7`). Fixes are in v0.18.1._

This file is in a public repository and is served by GitHub Pages like everything else in it (see L-08). Every high and medium finding below is fixed in v0.18.1, so nothing here hands an attacker something that still works. The open items are low: hardening, owner decisions and store paperwork.

## Result

| | Count | State |
|---|---|---|
| Critical | 0 | |
| High | 0 | |
| Medium | 6 | all fixed in v0.18.1, each re-tested |
| Low and informational | 18 | 2 fixed, 16 open: accepted, or the owner's to do before submission |

No secret, key or credential is in the repository or anywhere in its history. No dependency has a known vulnerability at the locked versions. `npm test` passes with the fixes in.

## How it was done, and what it could not do

- **Where.** A Linux container, not the Mac. There was **no Xcode and no iOS Simulator**. Everything on the web side was reproduced in a real browser (Chromium through Playwright). Everything native was proved from the source of Capacitor and the plugins as installed (file and line are given), and the game's own native-facing code was run against stand-in plugins, the same way `test/native.mjs` does. Nothing in this report was observed on iOS. The last section lists what a Simulator pass should confirm.
- **Tools.** gitleaks 8 over every commit and ref, trufflehog 3 and detect-secrets over the history and every blob, `npm audit`, `npm audit signatures`, osv-scanner 2.7 over `package-lock.json` and `Package.resolved`, semgrep 1.187 (Swift and JavaScript rule sets), Playwright with Chromium, and purpose-built harnesses: a save fuzzer (729 hostile saves driven through every screen), a service-worker rig that answers like GitHub Pages, a consent-flow harness and an entitlement-forgery harness.
- **References fetched on the day**, not recalled: OWASP MASVS v2.1.0 (24 controls, mas.owasp.org), GitHub's advisory database through osv.dev, Google's Mobile Ads and UMP documentation, Google's Publisher Policies and EU User Consent Policy, Apple's privacy-manifest and App Review pages.
- **Passes.** (1) Ten area reviews ran in parallel, gathered evidence and built the exploit harnesses. They were cut off by a usage limit before writing up, so the findings were drawn from their logs and scripts, and every one was run again by hand. (2) Every finding was reproduced before it was fixed. (3) After the fixes, every original exploit was run again against the fixed build. (4) The save fuzzer was run against both builds. (5) A last read of each claim against the code removed what did not hold: severities below are after that pass. (6) A second, independent reviewer was then set to break the fixes. It confirmed three defects in them, all since fixed and tested: a save whose day key was not a string made the new normaliser throw, and the whole save was then discarded; a checkout with Windows line endings would have produced a script hash the browser rejects; and the self-test's injector had lost its message. Its own fuzz of the normaliser (1,056 saves) found nothing else.
- **Severity** is judged for this app: an offline game with no accounts and no server, one purchase that removes interstitials, an ad SDK, a Game Center leaderboard. Medium means real impact that needs local access, a tampered save or one click from the victim, or a compliance gap with real exposure. Nothing reached high: no finding gave a remote attacker code execution or data without one of those conditions.

## Findings fixed in v0.18.1

### M-01 Stored script injection from the save, reaching the native bridge — Medium, fixed

- **Where (v0.18).** `loadMeta()` merged whatever the save held (`Object.assign(META, m)`), and `showLog()` built the title's log line with `innerHTML` from `META.layDays` and `META.bestRun`.
- **What.** A save with markup in `layDays` ran as script every time the title screen drew. It also worked with an array, and with no `layDays` key at all: a `"__proto__"` key in the JSON replaced the save object's prototype. The game then wrote the payload back to its own storage, so it survived for good.
- **Who can plant it.** Anything that can write the save: any other page on the same `github.io` origin (every GitHub Pages project of the account shares one `localStorage`); on iOS, an edited device backup, or the app's container when the app is run on an Apple Silicon Mac. The app's second copy of the save (the Vault file) carried it too, and with a far-future `stamp` it overrode an honest save.
- **What it reached.** Inside the app the page holds the whole Capacitor bridge. The proof-of-concept, run in Chromium with stand-in plugins, read the Game Center alias and sent it to another host, posted a score of 2,147,483,647, wrote a megabyte to an arbitrary Vault key, and fired again on the next launch. Capacitor also registers `CapacitorHttp`, `CapacitorCookies` and `WebView` (`setServerBasePath`, `persistServerBasePath`) for every app whether or not it uses them (`CapacitorBridge.swift:328`), so script in the page can make any HTTP request with no CORS check.
- **Fix.** `cleanSave()` copies only known fields, each forced to its type and range; nothing else from a save reaches the game, from either copy. The log line is built as nodes. A Content-Security-Policy (L-17) is the second layer.
- **Evidence after.** The three payloads no longer run (`script ran: 0`, no dialog, the stored value is `0`); the hostile Vault file produces no script, no outbound request and no bridge call beyond the game's own. `test/native.mjs` section 8 holds it. Fuzz: 729 hostile saves (every field with every wrong type, nested and prototype tricks, oversized and malformed files), each planted and then played through every screen in Chromium. On v0.18, 55 had an effect: 5 ran script, 50 raised errors, 27 left a coast bay unplayable and 20 tonight's bay, and 10 still broke the game after a relaunch. On v0.18.1 (run again on the final commit): 0, 0, 0, 0 and 0. One probe in the harness, for the animation loop, reads "dead" for every save in both builds, the honest control included; it is an artefact of a headless browser and is not counted.

### M-02 A malformed save could lock the player out for good — Medium, fixed

- **What.** Wrong types in a well-formed save threw on every launch. `"log":"x"` made every event throw before the save could be rewritten, so the game never started and never repaired itself. `"lamps":-1` threw in the coast map (`'●'.repeat(-1)`). In the app the Vault copy restored the bad save after the web view's storage was cleared, and it is in the device backup, so reinstalling from a backup restored it too. The in-game resets could not be reached.
- **Fix.** The same normaliser: every field is coerced or defaulted, so no saved value can throw. Junk that is not an object, or has the wrong schema, is ignored as before.
- **Evidence after.** No page errors for the brick cases; the fuzz figures under M-01 are the measure (27 unplayable and 10 permanent before, none after). Honest saves from v0.6, v0.14, v0.15 and v0.18 load with every field intact (`test/native.mjs` section 8 checks an honest save field by field and a pre-v0.16 save's card credit).

### M-03 Remove Ads could be forged, and was never taken back — Medium, fixed

- **Where (v0.18).** `Native.storeCheck()` switched `META.noAds` on from the App Store's answer and never off; `Ads.off` read only that saved flag.
- **What.** (a) `noAds:true` typed into the save removed interstitials permanently; the store was asked, answered "nothing owned", and was ignored. (b) Buy, ask Apple for a refund, keep the purchase: the same. (c) The Vault file alone restored a forged flag into a clean web view. (d) A purchase that StoreKit verified but had not yet listed was reported as "Not bought".
- **Fix.** Ownership follows the store (`Native.owns`). A verified purchase counts at once. The saved flag is a cache: one empty answer changes nothing and a store that cannot answer changes nothing, but three separate days of "not owned" clear it. The plugin only ever reports StoreKit-verified transactions from `Transaction.currentEntitlements` (`TransactionHelpers.swift:196-212`), which exclude refunded ones.
- **Why three days and not one.** A buyer shown an advert after paying is worse than a forger skipping a few. Three days of grace costs a refund-abuser three days.
- **Evidence after.** `test/native.mjs` section 3b: a flag the store never backed is gone on the third day; a failing store never counts; a positive answer clears the doubt; a lagging list does not undo a verified purchase.
- **What stays possible.** See L-06: without a server the owner of a device can still edit supplies, lamps and the log.

### M-04 Ads were requested without the consent SDK's go-ahead — Medium, fixed

- **Where (v0.18).** `Ads.init()` wrapped the whole consent step in `try/catch`, ignored `canRequestAds`, and initialised the SDK regardless.
- **What.** In four of six cases the game requested an ad that Google's rules say must not be requested: the consent form failed to load, the consent request itself failed, consent was required with no form available, and status unknown. Google's UMP guide: "Before requesting ads, always check `canRequestAds`". For players in the EEA, the UK and Switzerland that is a breach of Google's EU User Consent Policy and of what `privacy.html` promised. Separately, the "Ad privacy choices" link (the way to withdraw consent) appeared only after the first ad request of a session, and not at all in the session where the form had just been answered, because the form's own answer was thrown away.
- **Fix.** No SDK start and no ad request unless `canRequestAds` is true; otherwise the wheel says "No ad to show just now" and the SDK is asked again next time. The form's answer is used. The link is shown wherever Google has ever said it is required (kept in the save as `adOpt`), and tapping it asks the SDK first so the form can load in a new session. The consent request and the SDK's start are each given up after 9 s (4 s between charts), so no signal cannot leave the wheel waiting; Google's own form is not timed, because the player is reading it. After a refusal between charts the count starts over, so the SDK is not asked again at every chart.
- **Evidence after.** The harness's four failing cases now show `SDK initialised: false | ad requested: false`. `test/native.mjs` section 4c.
- **A consequence to know.** If the consent SDK answers with an error there are now no ads at all. An AdMob app with no consent message published is likely to answer with one, so publish the message before using real ids (`store/APP_STORE.md`).
- **Not changed.** The tracking prompt still comes after the first finished chart, which can be after the first ad request. That is allowed: the identifier is not readable until the player answers (L-12).

### M-05 One link could destroy the offline copy of the web game — Medium, fixed

- **Where (v0.18).** `sw.js` stored every GET response, whatever its status, under its full address, and when offline matched with `ignoreSearch`, then fell back to `index.html` for anything.
- **What.** An address with a 9,000-character query string makes GitHub Pages answer `414 URI Too Long`. The worker stored that answer, and offline it matched before the real page. One click on a link (or a pop-up that closes itself) left the player with "Error: URI Too Long" whenever they were offline, through every later healthy visit, until the next version renamed the cache. **Reproduced against the live site**, in the auditor's own browser profile only. The same held for any 404 or 503 during an outage. Every distinct query string also added a 165 KB entry with no limit, and offline the game's page was returned in place of images, scripts and other paths.
- **Fix.** The worker keeps six named files, each under one fixed name without the query string, and only a 200 answer from its own origin that is not a redirect may replace one. Everything else is left to the browser. Old caches are removed by prefix, so another project on the shared origin is not touched.
- **Evidence after.** The same experiments in Chromium: "offline copy SURVIVED" for 404, 503, redirect and 414 by link, pop-up and frame; 310 query strings leave 6 entries; other paths get a network error. `node test/sw.mjs` is part of `npm test`.
- **Scope.** Web build only. The app never registers or ships the worker.

### M-06 The privacy page said things that were not so — Medium, fixed

- "If you decline tracking when iOS asks, ads are not personalised" was too strong. Declining withholds the advertising identifier; Google can still choose ads from approximate location and activity in this app.
- Nothing said how saved data is deleted or how consent is withdrawn, which App Review guideline 5.1.1(i) asks a privacy policy to explain.
- Nothing pointed to Google's own account of what it does with data from apps that show its ads, which Google's Publisher Policies expect a publisher to disclose.
- "You can change your answer from the supply wheel" was only sometimes true (M-04).
- **Fix.** `privacy.html` reworded on those four points. **Read it before submission: it is your statement, not mine.** Everything else on the page was checked against the code and holds: the web build made no request to any other host and set no cookie in a recorded session (local copy and live site), and the play log holds timestamps, event codes and screen size, nothing personal.

### L-17 No Content-Security-Policy — Low on its own, fixed

- A web view that carries a native bridge had no policy, so any markup that reached the page could run and could load or send anything.
- **Fix.** A `<meta>` policy in `index.html`: `default-src 'none'`, the one inline script named by hash, same-origin files only, no `eval`. `privacy.html` has one too. `npm run build` rewrites the hash; `test/offline.mjs` fails if it is stale or loosened.
- **Evidence.** In Chromium, with markup, an inline script, a remote script, an image, a frame, `fetch` and a beacon injected by hand: v0.18 ran all of it and six requests reached a stand-in attacker server; v0.18.1 ran none and zero arrived. The tutorial walk passes under the policy at 375×812, 812×375, 768×1024 and 1024×768 with no violation.
- **Limits.** A `<meta>` policy cannot forbid framing (L-09). It has not been run inside WKWebView: see the last section.

### L-18 The handoff's privacy-label list was one short — Low, fixed

- `store/APP_STORE.md` listed six data types; the privacy manifest inside Google Mobile Ads 13.11.0 declares a seventh, Other Diagnostic Data. Corrected there. The full table is below.

## Open: low and informational

| Id | What | Why it is low | What to do |
|---|---|---|---|
| L-01 | **Capacitor is locked at 8.6.2; 8.6.3 came out on 2026-11-27 and hardens the app's local file handler** (an encoded `..` could leave the web folder; proxied files get a sandbox policy; the internal routes can no longer be opened as pages). The October advisory GHSA-rvm3-566m-v7fv does not affect 8.6.2. | Every path needs script already running in the page, which M-01 and L-17 close. | Before submission: update `@capacitor/core`, `ios` and `cli`, `npm run sync`, build. Not done here because it cannot be compiled here. |
| L-02 | Capacitor's core plugins are always reachable from the page (HTTP without CORS, cookies, moving the web root). No config switch removes them. | Needs script in the page. | Accept. It is the reason M-01 mattered. |
| L-03 | Developer mode is live in the store build (five taps on the small print, or `ibd_dev`), and so is the `IBD` debug object. It opens every coast. | Nothing sold depends on progress today. | Gate both behind a debug build before coast packs exist. |
| L-04 | The Game Center plugin takes the leaderboard id and any integer from the page (`GameCenterPlugin.swift:80-96`). The score is computed on the device, so a save edit or the device clock can post up to the maximum (3,900) or replay a day. | A client-only leaderboard cannot be made honest. | Accept. Optional: pin the id and clamp 0…3900 in Swift. |
| L-05 | The Vault plugin has no size limit on a value and no integrity check; the file has the default data-protection class and is in the device backup, as the privacy page says. | The page is the only caller; the save holds nothing personal. | Accept. Optional: refuse values over 1 MB. |
| L-06 | Supplies, the five-a-day ad limit, the log and lay days are kept on the device and run on its clock. Moving the clock a day gives five more rewarded ads and another night on the log. | No server; nothing is sold against them. | Accept and do not sell anything that depends on them. `cleanSave` now clamps the counters, which ended the unlimited-reward and never-an-interstitial edits. |
| L-07 | The `github.io` origin is shared by every GitHub Pages project of the account: any of them can read and write the game's save and its offline cache. The origin root is empty today. The handoff plans a root site for `app-ads.txt`. | With M-01 fixed, a hostile save is only data. The policy's `'self'` also means the whole shared origin, not only the game's folder; no way to use that was found. | Keep the root site to that one static file. A custom domain for the game removes the sharing. |
| L-08 | GitHub Pages serves the whole repository, not only the game: `store/APP_STORE.md` (notes about the Mac, the line about an employer's outside-activity policy), `ROADMAP.md` (budgets and gates), `CLAUDE.md`, `.claude/launch.json` (an absolute path with the Mac's account name), and this file. | Already public through the repository; no credential among it. | The account name, the path and every personal name were taken out of the files in v0.18.1. Still to decide: what else belongs in public. Serving Pages from a branch or folder that holds only the game would end it. |
| L-09 | The web game can be framed by another site. | Nothing to click that has value; no accounts. | Accept. |
| L-10 | Test configuration that must not ship: Google's test app id in `Info.plist`, two test unit ids, `initializeForTesting:true`, and one SKAdNetwork id where Google lists 50. All three ids were checked against Google's published test ids. | Known and in the handoff. | Guarded since 2026-12-01: the Release guard build phase warns on every Release build while a test id is in (N-04). |
| L-11 | The app has no privacy manifest of its own. Its own Swift uses no required-reason API, and Capacitor, the AdMob plugin, Google Mobile Ads and UMP each ship theirs. | Not required today. | Added 2026-12-01, `ios/App/App/PrivacyInfo.xcprivacy`, with File timestamp for N-01. The SDKs' own manifests carry tracking and the data types. |
| L-12 | The tracking prompt can follow the first ad request, and `askedATT` is set even if the request fails, so it is not retried. | Allowed; iOS shows its prompt once in any case. | Accept. |
| L-13 | Minimum iOS is 15.0, and there is no way to force an update. | Normal for a small offline game. | Raise the minimum when convenient. |
| L-14 | Supply chain. Versions are caret ranges held by the lock (108 packages, all with verified registry signatures). The AdMob plugin pulls `webview-native-ui/engine`, first published 2026-10-27 by the plugin's own maintainer, on a `from:` range held only by `Package.resolved`. No CI or branch protection is visible, and a push to `main` is live at once. | No known vulnerability; the lock and `Package.resolved` are committed. | Use `npm ci`, not `npm install`. Read the diff when `Package.resolved` changes. |
| L-15 | The in-app self-test stays in the synced bundle until `npx cap copy ios` is run. | Local to the Mac; it is in `CLAUDE.md`. | Guarded since 2026-12-01: a Release build fails while the self-test is in the bundle (N-04). |
| L-16 | The owner's name is attached to the project in public: every commit carries a personal name and e-mail address (one also a second person's name), and the repository and live site sit under an account named after the owner. Until v0.18.1 the app, purchase and leaderboard identifiers carried it too. | No security impact; it matters because the owner does not want it. | The identifiers and documents are fixed in v0.18.1 (nothing had been registered under the old ids). The address and the history can only be fixed by moving the project: step 6 under "What only the owner can do" in `store/APP_STORE.md`. |

## Native follow-up, 2026-12-01

A read-only pass over the iOS side at `dc1143b`: `ios/`, `capacitor.config.json`, `native/ibd-native/`, Info.plist, entitlements, ATS, privacy manifests, ATT and consent, the AdMob plugin 8.4.2 and `@capgo/native-purchases` 8.11.0 as locked, and `webview-native-ui/engine` cloned at the revision `Package.resolved` pins. No Xcode. Nothing critical, high or medium.

| Id | What | Severity | State |
|---|---|---|---|
| N-01 | The engine's prebuilt Rust library (`NativeUIPng.xcframework`) imports `stat`, `fstat`, `fstatat`, `lstat`, Apple's file-timestamp category; the engine ships no privacy manifest and the app had none. If the symbols survive into the app binary, upload answers ITMS-91053. | Low, not yet confirmed | App manifest added with C617.1. Confirm with `nm` on the first archive (`store/APP_STORE.md`, Before submission). |
| N-02 | The engine comes from GitHub on `from: "1.0.10"`; `package-lock.json` has no say. v1.1.0 (2026-11-28) and v1.2.0 (2026-12-01) are tagged since the pin. Any re-resolve pulls unreviewed native code and a new binary. The pinned 1.0.11 library is byte-identical on npm and the git tag. | Low | Rule in `CLAUDE.md`: read every `Package.resolved` diff. |
| N-03 | `NativeUIGlassCapture.mm` sets the private `CALayer` key `allowsInPlaceFiltering` through KVC. It runs only for native ads, which the game never shows, but the strings ship. | Low, App Review (2.5.1) | Accept. First place to look if a review cites 2.5.1. |
| N-04 | Nothing stopped a build with the self-test or test ad ids. | Low | Fixed: `scripts/release-guard.sh`, the App target's last build phase; `node test/guard.mjs`. |
| N-05 | The engine adds a user script and message handler to the game's web view, only for native ads. Dormant here; the L-02 class otherwise. | Info | Accept. |
| N-06 | If AdMob's IDFA explainer is switched on, UMP raises the tracking prompt inside the consent flow, earlier than the game's own timing. | Info | Publish the GDPR message only; leave the IDFA explainer off. |
| N-07 | Capacitor 8.6.3 (L-01) and 9.0.0 (2026-11-30, kept out by `^8`), AdMob plugin 8.5.1 and native-purchases 8.11.2 are out. | Info | Take 8.6.3; read the plugin diffs first, and N-02 applies. |
| N-08 | Purchases: only StoreKit-verified transactions reach the game, all are finished, and `Transaction.updates` is watched from launch. | Sound | — |

## Checked and found sound

- **Secrets.** gitleaks over 24 commits with changes on every ref: none. trufflehog: none, verified or not. detect-secrets: only lockfile hashes. By hand over every blob that ever existed: no keys, certificates, profiles, team id, `GoogleService-Info.plist` or `.netrc`. `notes/` was never committed. No unreachable objects. The only AdMob ids ever committed are Google's test ids.
- **Dependencies.** `npm audit`: 0. osv-scanner: 0 for 109 npm packages and 4 Swift packages. No install scripts run. Every `resolved` address is the npm registry with a sha512. The binary frameworks (Capacitor, Cordova, Google Mobile Ads 13.11.0, UMP 3.1.0) match their published checksums. No plugin contacts a host of its own.
- **Web view.** No `server` block, so the game loads from `capacitor://localhost` and any top-level navigation elsewhere is cancelled and handed to Safari (`WebViewDelegationHandler.swift:105-118`). The release configuration does not include `debug.xcconfig`, so the web view is not inspectable and plugin calls are not logged (`CAPInstanceDescriptor.swift:137-147`, `CAPInstanceConfiguration.m:24`). The bridge is injected into the main frame only.
- **Info.plist and entitlements.** No ATS exception, no URL scheme, no file sharing, no background mode. The only entitlement is Game Center. `ITSAppUsesNonExemptEncryption` is correctly false. `Products.storekit` is not a member of the target.
- **Swift.** Vault keys are limited to letters, digits, `_` and `-`, so no path can leave its folder. Game Center never shows its sign-in sheet for a silent check. The player's alias is passed to the page and used for nothing. semgrep: nothing real.
- **Injection.** One script, no inline handlers, no `eval`, no URL-driven input except `?dev`. Every other `innerHTML` in the game is fed by constants and numbers computed in the game.
- **Data flows on the web.** A recorded session on the live site: requests to its own origin only, no cookies, and the save under one `localStorage` key (a second, `ibd_dev`, exists only while developer mode is on).

## OWASP MASVS v2.1.0

| Control | Applies | Verdict |
|---|---|---|
| STORAGE-1, -2 | Yes | Pass. The save holds no personal data; it is in the backup by design and disclosed. |
| CRYPTO-1, -2 | No | The app does no cryptography of its own. |
| AUTH-1, -2, -3 | No | No accounts. Game Center and purchases are Apple's. |
| NETWORK-1, -2 | Yes | Pass. ATS on, no endpoint of its own; only Apple's and Google's SDKs use the network. |
| PLATFORM-1 | Yes | Pass. No URL scheme, no extension, no shared container. |
| PLATFORM-2 | Yes | Was a fail (M-01, L-17); pass after the fixes. L-01 and L-02 remain. |
| PLATFORM-3 | Yes | Pass. Nothing sensitive is shown. |
| CODE-1 | Yes | Partial: iOS 15 minimum (L-13). |
| CODE-2 | Yes | Partial: no enforced update (L-13). |
| CODE-3 | Yes | Pass, with L-01 and L-14. |
| CODE-4 | Yes | Was a fail (M-01, M-02); pass after the fixes. |
| RESILIENCE-1 to -4 | Lightly | Not a goal for a free offline game. L-03 and L-06 are the honest state. |
| PRIVACY-1 | Yes | Pass: the game collects nothing itself. |
| PRIVACY-2 | Yes | Pass with the label below; tracking only after the iOS prompt. |
| PRIVACY-3 | Yes | Was a fail (M-06); pass after the fix. |
| PRIVACY-4 | Yes | Was a fail (M-04: consent could not always be withdrawn, and was not always obtained); pass after the fix. |

## The privacy label to enter in App Store Connect

Taken from the privacy manifests inside Google Mobile Ads 13.11.0 and UMP 3.1.0 as resolved, and Google's data-disclosure page (last updated 2026-11-26, describing SDK 13.12.0). Check it against both again at submission, because a newer SDK can change it. Corrected 2026-12-01 (v0.18.2): see the notes under the table.

| Data type | Linked to the user | Used to track | Purposes |
|---|---|---|---|
| Device ID | Yes | **Yes** | Third-party advertising, analytics |
| Advertising data | Yes | **Yes** | Third-party advertising, analytics |
| Coarse location | Yes | No | Third-party advertising, analytics |
| Product interaction | Yes | **Yes** | Third-party advertising, analytics |
| Performance data | **Yes** | No | Third-party advertising, analytics |
| Crash data | No | No | Analytics |
| Other diagnostic data | No | No | Third-party advertising, analytics |

The game itself collects none of these. Purchases and Game Center are Apple's and are not declared.

What changed on 2026-12-01, and why:
- **Performance data is linked.** Google's disclosure page calls it "user-associated performance data such as app launch time, hang rate, or energy usage". The table had it as not linked.
- **Advertising data and product interaction are tracking.** Once a player allows tracking, Google uses the ads they saw and how they interacted with them together with the advertising identifier to choose ads across other companies' apps, which is Apple's definition of tracking. Declaring only the device identifier undersold it. If the `PrivacyInfo.xcprivacy` inside the resolved Google Mobile Ads package marks a type as tracking that this table does not, the manifest wins; open it on the Mac (Xcode's `SourcePackages`) before submission. The app-level privacy manifest, if one is added, must say the same as this table.
- **"Developer's advertising or marketing" is dropped.** Apple means the developer's own ads or marketing; this game runs neither. Every ad is Google's (third-party advertising).

## What the Simulator and a device still have to confirm

1. **The app starts under the Content-Security-Policy.** Capacitor injects its bridge natively as a user script, which a page's policy should not govern, but this build has only been run in Chromium. Run the self-test once. A blank web view would mean the policy; `scripts/csp.mjs` is the one place to change it.
2. **The purchase**, with `Products.storekit`: buy; refund it in Xcode's transaction manager; launch on three different days; the link should come back. Buy again; it should be owned at once.
3. **Consent**: with a UMP test geography in the EEA, decline, and check that "Ad privacy choices" is on the wheel in the next session before any ad.
4. **Capacitor 8.6.3** builds (L-01).
5. No Swift was changed, so nothing native needs re-proving beyond these.

## Re-running the checks

`npm test` runs the regression tests for M-01 to M-05 and L-17: `test/native.mjs` (sections 3b, 4c and 8), `test/sw.mjs`, `test/offline.mjs`. The exploit scripts, the fuzzer and their logs were working files of the audit session and are not in the repository; the numbers quoted here are from those runs on 2026-11-28.
