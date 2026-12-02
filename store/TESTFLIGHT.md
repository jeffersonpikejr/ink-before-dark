# TestFlight — the owner's checklist

_Written 2026-12-02 for v0.18.8 (build 1808). The repository side is done; everything here happens on the Mac, in App Store Connect or in AdMob. Background and the reasons behind each step are in `APP_STORE.md`; the listing copy is in `LISTING.md`._

Tick in order. Steps marked ⏱ have a wait on Apple's or Google's side, so start them first.

## 1. Accounts (start today, they gate everything)

- [ ] ⏱ **Apple Developer Program** enrolment active ($99/yr). Then apply to the **Small Business Program** (15% commission).
- [ ] ⏱ **App Store Connect › Business**: sign the **Paid Apps agreement**, add bank and tax details. Sandbox purchases of Remove Ads do not work until this is active.
- [ ] ⏱ **AdMob account** created (approval can take a day or more). Do not create ad units yet if you want; the TestFlight build uses Google's test ids.

## 2. App Store Connect records

- [ ] **Certificates, Identifiers & Profiles › Identifiers**: App ID `com.inkbeforedark.game`, capabilities **Game Center** and **In-App Purchase**.
- [ ] **Apps › +**: new iOS app, name "Ink Before Dark", bundle id `com.inkbeforedark.game`, SKU `inkbeforedark-ios`, primary language English (U.S.).
- [ ] **In-app purchase** `com.inkbeforedark.game.removeads`, non-consumable, $3.99, as in `LISTING.md`. Its status must reach "Ready to Submit" (needs a review screenshot) to be buyable in TestFlight.
- [ ] **Game Center leaderboard** `com.inkbeforedark.game.tonight`, as in `LISTING.md`. Enable Game Center on the app version.
- [ ] **Users and Access › Sandbox › Test accounts**: one sandbox Apple Account for purchase testing.
- [ ] **App Privacy**: enter the label from `LISTING.md` and the privacy policy URL. (TestFlight external testing needs the privacy policy URL; the label can wait until submission but it is quick.)

## 3. The Mac: pull, update, build

```bash
cd ~/code/ink-before-dark && git fetch && git checkout main && git pull
npm ci
# L-01: Capacitor 8.6.3 hardens the local file handler. Stay on 8.x.
npm install @capacitor/core@^8.6.3 @capacitor/ios@^8.6.3 @capacitor/cli@^8.6.3
npm test
npm run ios          # build www/, cap sync, open Xcode
```

- [ ] In Xcode, let packages resolve. **Then `git diff -- '*Package.resolved'`** and read it: only Capacitor's own pin should have moved. If `webview-native-ui/engine` or Google Mobile Ads moved, revert that file and ask before going on (`CLAUDE.md`, N-02). Never press Update to Latest Package Versions.
- [ ] **Signing & Capabilities**: pick your team; Game Center and In-App Purchase should show. Bundle id `com.inkbeforedark.game`.
- [ ] **General**: Version 1.0, Build 1808. (Both come from the project; nothing to type. A later upload needs a higher build: bump `VERSION` in `index.html` and `CURRENT_PROJECT_VERSION`, `test/guard.mjs` checks they agree.)
- [ ] Run once on the iPhone Simulator: it must open on the title, not a blank page (the Content-Security-Policy has never run inside the app; `APP_STORE.md` explains).
- [ ] **Run on a real iPhone** (cable, Run button). Go through `APP_STORE.md` › First build › step 4: notch, Pencil if on iPad, haptics, airplane mode, force-quit keeps progress.
- [ ] Purchase in the Simulator with `Products.storekit` (Edit Scheme › Run › Options › StoreKit Configuration): buy, restore, refund from Xcode's transaction manager.

## 4. Archive and upload

- [ ] Destination **Any iOS Device (arm64)**, then **Product › Archive**.
- [ ] Read the build log for **Release guard**. Expected for TestFlight: exactly two warnings (test app id, test unit ids). Any **error** stops the archive: read it, it names the fix.
- [ ] N-01 check before uploading:
  ```bash
  A=$(ls -td ~/Library/Developer/Xcode/Archives/*/*.xcarchive | head -1)
  nm -u "$A/Products/Applications/App.app/App" | grep -E '_(f?stat|lstat|fstatat)$'
  ```
  Something prints: leave `PrivacyInfo.xcprivacy` as it is. Nothing prints: the File timestamp entry can come out (optional).
- [ ] **Organizer › Distribute App › App Store Connect › Upload.** Export compliance is answered by `ITSAppUsesNonExemptEncryption = false`.
- [ ] Wait for processing (15–60 min; an e-mail arrives). If it bounces with ITMS-91053 (missing API declaration), send the e-mail text back here.

## 5. TestFlight

- [ ] **Internal testing**: add yourself (and any team members) to an internal group; install from the TestFlight app on the phone.
- [ ] Sandbox purchase on the device: Remove Ads is charged to the sandbox account, not a card. Then delete the app, reinstall, Restore Purchases: the ads stay off.
- [ ] Game Center: sign in on the device, finish tonight's bay, open the leaderboard from the title.
- [ ] Rewarded test ad from the supply wheel pays out after it closes. In a second session, after three finished charts, one test interstitial.
- [ ] **External testing (optional, the playtest stand-in)**: create an external group, fill in Test Information (what to test, feedback e-mail), submit for Beta App Review (usually under a day), then turn on the **public link**. Test ads are right for this build. The title's "Send play log" link still works for testers who want to send their log.

## 6. At submission, not before

These are listed so nothing is forgotten; doing them for TestFlight would send real ads to testers.

- [ ] **AdMob**: register the iOS app, create one **rewarded** and one **interstitial** unit. **Privacy & messaging**: publish the GDPR message, IDFA explainer **off** (N-06).
- [ ] **Paste the real ids, in one commit:**
  - `ios/App/App/Info.plist` › `GADApplicationIdentifier` (`ca-app-pub-…~…`)
  - `index.html` › `const AD_LIVE={rewarded:'ca-app-pub-…/…',interstitial:'ca-app-pub-…/…'}`

  Filling `AD_LIVE` also turns off AdMob's test mode. The Release guard fails the archive if only one side is live, or an id is malformed, and shows no warning once both are.
- [ ] Add Google's full **SKAdNetwork** list to `Info.plist` (https://developers.google.com/admob/ios/quick-start; only Google's own id is in today). It lets advertisers attribute installs, which raises what they bid.
- [ ] **app-ads.txt**: AdMob gives the one line; it goes at the root of the developer website named in the listing.
- [ ] Register your own iPhone as a **test device** in AdMob, then do a final internal TestFlight build with the live ids and check an ad serves. Never tap a live ad on your own device without that.
- [ ] Age rating: if 4+, change `maxAdContentRating` to `'General'` (see `LISTING.md`).
- [ ] Decide whether "Send play log" stays in the shipped app (it is a playtest tool; harmless, but it reads as unfinished).
- [ ] Bump `VERSION` (and the build number with it), archive, upload, submit with the App Review notes in `APP_STORE.md`.
