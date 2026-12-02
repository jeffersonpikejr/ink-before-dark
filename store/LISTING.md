# App Store listing — draft

_Drafted 2026-12-02 at v0.18.8. Paste into App Store Connect; every field is inside Apple's limit (counts in brackets)._

## Product page

| Field | Text |
|---|---|
| Name (30) | Ink Before Dark `[15]` |
| Subtitle (30) | Chart the bay before nightfall `[30]` |
| Promotional text (170, editable without review) | Twenty seconds of light, one bottle of ink, a hundred hand-drawn bays. No timers to buy, no lives to wait for. Plays fully offline. `[131]` |
| Keywords (100, comma, no spaces) | `draw,chart,map,boat,sketch,lighthouse,tide,route,logic,sea,nautical,pencil,offline,sailing,harbor` `[97]` |
| Primary category | Games › Puzzle |
| Secondary category | Games › Strategy |
| Price | Free, with one in-app purchase |
| Support URL | https://github.com/jeffersonpikejr/ink-before-dark/issues |
| Marketing URL | https://jeffersonpikejr.github.io/ink-before-dark/ (optional) |
| Privacy policy URL | https://jeffersonpikejr.github.io/ink-before-dark/privacy.html |
| Copyright | 2026 Ink Before Dark |

Words already indexed (the name, the category) are left out of the keywords. Do not add "kids" or "children" anywhere (see Age rating).

### Description (4000)

> Whatever you leave off the chart, she finds in the dark.
>
> You have twenty seconds of failing light and one bottle of ink to chart a small bay. Then Odile takes the mail boat round three harbour lamps by your chart alone. She keeps clear of your ink and trusts blank paper completely. Every rock you left off costs her time, and the bay inks it onto your chart in red. If the tide turns before the third lamp, she waits the night on the bar.
>
> Your chart doesn't have to be true. It has to bring her home.
>
> ONE VERB: DRAW
> A stroke across her course turns her. A stroke along it does nothing. Six plain rules, all of them on the screen, and every chart can be won by skill alone.
>
> THREE NIGHTS ON EVERY BAY
> Your chart carries over. Each dusk brings a smaller bottle and new lamps, so the marks that saved her last night can send her the long way round tonight.
>
> TEN COASTS, A HUNDRED CHARTS
> Each coast adds one thing to read and one mark to make: a current that carries her off her line, a river that winds, rocks the tide covers and bares, cloud that crosses the bay while you draw, sandbars that close as the tide falls, drifting ice, false lights ashore, shipping lanes, and a last passage with six lamps on one bottle.
>
> TONIGHT'S BAY
> One bay a day, the same for everyone, on a Game Center leaderboard. First try only.
>
> MADE FOR A PEN
> Draw with a finger or Apple Pencil. Haptics on every strike. Plays fully offline.
>
> FAIR BY DESIGN
> No energy, no lives, no timers to buy. Ads are optional supply-wheel spins and a short ad between some charts; one purchase removes the ads between charts for good.

### What's New (first release)

> The first voyage: ten coasts, a hundred charts, and tonight's bay.

## In-app purchase and leaderboard (App Store Connect)

| What | Id | Settings |
|---|---|---|
| Non-consumable | `com.inkbeforedark.game.removeads` | Reference name and display name "Remove Ads". Description "No adverts between charts. The supply wheel stays." Price tier $3.99. Review screenshot: the title screen with the "Remove ads between charts" link. |
| Leaderboard, classic | `com.inkbeforedark.game.tonight` | "Tonight's Bay". Integer, high to low. Attach to the app version. |

## Age rating questionnaire

Answer as below. The expected result is **4+**.

| Question | Answer |
|---|---|
| Parental controls (in-app) | No |
| Age assurance | No |
| Unrestricted web access | No (the only link out is the privacy page's contact link) |
| User-generated content | No |
| Messaging and chat | No |
| Advertising | **Yes** |
| Cartoon or fantasy violence; realistic violence; prolonged graphic violence | None |
| Sexual content or nudity; mature or suggestive themes | None |
| Profanity or crude humour | None |
| Horror or fear themes | None |
| Alcohol, tobacco or drug use | None |
| Medical or treatment information | None |
| Gambling (real money) | No |
| Simulated gambling | None. The supply wheel has no stake: a free spin, earned by watching an ad, pays a random supply. Nothing is bought or wagered. |
| Contests | No |
| Made for Kids | **No**. Do not choose the Kids category. |

**If the result is 4+, change one line before the submission build:** `maxAdContentRating:'ParentalGuidance'` in `Ads.init` (`index.html`) becomes `'General'`, so Google never serves an ad rated above the app. If the result is 9+ or higher, leave it. Recommendation: take 4+ and `General`; the reach is wider and the fill cost of G-rated ads is small at this scale.

## App privacy (the "nutrition label")

From `store/SECURITY_AUDIT.md` (corrected 2026-12-01) and checked against `audits/ios-native-audit-2026-12-01.md`. The game's own code collects nothing; every type below comes from the Google Mobile Ads SDK. Purchases and Game Center are Apple's and are not declared.

**Do you or your third-party partners collect data from this app?** Yes.

| Data type | Linked to the user | Used to track | Purposes |
|---|---|---|---|
| Identifiers › Device ID | Yes | **Yes** | Third-party advertising, Analytics |
| Usage data › Advertising data | Yes | **Yes** | Third-party advertising, Analytics |
| Usage data › Product interaction | Yes | **Yes** | Third-party advertising, Analytics |
| Location › Coarse location | Yes | No | Third-party advertising, Analytics |
| Diagnostics › Performance data | Yes | No | Third-party advertising, Analytics |
| Diagnostics › Crash data | No | No | Analytics |
| Diagnostics › Other diagnostic data | No | No | Third-party advertising, Analytics |

Not "Developer's advertising or marketing": the game runs no ads of its own.

**One check on the Mac before entering it:** open the `PrivacyInfo.xcprivacy` inside the resolved Google Mobile Ads package (Xcode › Project navigator › Package Dependencies › GoogleMobileAds) and Xcode's merged privacy report (Organizer › the archive › Generate Privacy Report). If either marks a type as collected or tracking that this table does not, the SDK wins; update this table and `SECURITY_AUDIT.md` together.

## Screenshots

Captured from the web build at Apple's required sizes (the app shows the same page in its web view, status bar hidden). Files: `store-listing/screenshots/` in the project files.

| # | iPhone 6.9" (1320×2868), captioned | iPad 13" (2064×2752) | Scene |
|---|---|---|---|
| 1 | "Twenty seconds of light. One bottle of ink." | same scene | Dusk, three strokes down, light going |
| 2 | "Then she sails by your chart alone." | same | Night, her lamp-lit course, one rock struck in red |
| 3 | (the game's own Dawn text) | same | Dawn: her wake retraced, missed rocks in red |
| 4 | "New water the longer you sail." | same | The Ice, bergs and their drift tracks |
| 5 | "Ten coasts. A hundred bays." | same | The coast map |

Apple scales the 6.9" set down for smaller iPhones and the 13" set for smaller iPads, so these two sets are all that is required. Order matters: the first two show in search results.

**Before upload, retake in the Simulator if anything looks off.** The web-build captures use a stand-in serif (Linux has no Georgia), so the type is slightly heavier than on a device. `xcrun simctl io booted screenshot shot.png` on the largest iPhone Simulator (a Pro Max) and the 13-inch iPad Pro Simulator gives exact device output; the captions can be laid over in any editor.

## App preview (video)

One preview per device family, 15–30 s, portrait, no device frame, captured on the Simulator with `xcrun simctl io booted recordVideo --codec h264 preview.mov`. Sizes: iPhone 6.9" 886×1920, iPad 13" 1200×1600 (re-encode with `ffmpeg -vf scale=…` if the capture is native resolution).

| Seconds | Shot |
|---|---|
| 0–2 | Dusk on a fresh bay, light just starting to go, lamps numbered |
| 2–8 | Two quick strokes across rocks on her course; one stroke is hatched at pen-up |
| 8–9 | Cast off |
| 9–16 | Night: her course pencilled, she turns at each stroke; one unmarked rock strikes red |
| 16–21 | Dawn: the wake retraced, the missed rock inked in |
| 21–26 | Second dusk on the same chart, smaller bottle, the red rock now known |
| 26–30 | Hold on the chart; end card is the app's own title screen |

The first 3 s autoplay muted in search, so open on the drawing, not a title. No captions in the video itself beyond what the game shows. These same clips double as featuring and dev-log material.
