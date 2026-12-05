# INK BEFORE DARK

*Whatever you leave off the chart, she finds in the dark.*

A single-file browser game with one verb: **draw**. You get twenty seconds of failing light and one bottle of ink to chart a small bay. Then Odile takes the mail boat round three harbour lamps by your chart alone. She keeps clear of your ink and trusts blank paper completely. Every rock you left off costs her time, and the bay inks it onto your chart in red. If the tide goes out before the third lamp, she waits the night on the bar.

Your chart doesn't have to be true. It has to bring her home.

**Status:** v0.20.1 (2026-12-05): inking a pirate ship no longer makes it harmless; she skirts their reach and has to outrun them. v0.20.0 (2026-12-04): tonight's bay as a daily challenge in three levels. v0.19.1 (2026-12-04): the coasts in a new order, ice on loops you can always see, three coasts renamed. v0.19.0 (2026-12-03): barges adrift, a lighthouse coast in place of the Drying Shore, thicker and more varied cloud, a winter coast and a pirate coast. v0.18.1 (2026-11-28): security fixes from a pre-submission audit (`store/SECURITY_AUDIT.md`); tutorial cards and a guided first night; the App Store wrapper builds and runs in the iOS Simulator on iPhone and iPad, and has been played by hand there on an iPhone and an iPad in both orientations, test ad included (not yet on a device). Otherwise frozen for a playtest. Ten coasts, 100 charts; App Store wrapper prepared, not yet built.

**▶ Play in your browser: https://jeffersonpikejr.github.io/ink-before-dark/** — on an iPad or iPhone, Share → Add to Home Screen runs it full-screen.

## Run it locally

```bash
python3 -m http.server 8471 --directory ~/code/ink-before-dark
```

Then open http://localhost:8471. Or double-click `index.html`: it is one self-contained file with no dependencies and no build step.

- **Dusk.** Draw with a finger or the mouse. Three of the six harbour lamps are numbered tonight: she visits them in that order. The light fails over twenty seconds, and the ink bar is all you get. `Space` casts off early.
- **Night.** Watch. Her dotted course is pencilled on your chart. Hold the pointer (or `Space`) to hurry.
- **Dawn.** Her night is retraced along her wake, and the truth appears beneath it.
- Three nights on one bay. The chart persists; each dusk brings a fresh, smaller bottle and three other lamps. `M` mutes.

## The rules she sails by (all of them)

1. She plans the shortest way to the lit lamp that stays 14 units clear of your ink. The faint margin round every stroke is exactly that water.
2. She knows the plain shoreline. She does not know rocks, or the land that juts out from the shore: headlands, spits and islands. Touch one of those with ink and she knows all of it; a rock needs a stroke across her course. When you lift the pen, a rock your stroke covers end to end is hatched in ink; one it only partly covers gets a dashed pencil ring, because she could still clip it.
3. When she strikes a rock it costs her about two seconds, the bay draws that rock on your chart in red, and she re-plans around it.
4. If your ink leaves her no way through, she crosses your thinnest line.
5. The tide allows her about one strike. Two and she is late. Walling off half the bay makes her late too.
6. A stroke *across* her course turns her. A stroke *along* it does nothing. A stroke can also send her into a rock you did not mark.

## The bench

`node test/bench.mjs` runs three bots across 400 seeded bays and prints how often each brings her home. It exists because the design had a written kill criterion: a blank chart must nearly always lose, a chart drawn with perfect knowledge must nearly always win, and a sensible chart drawn without knowing the lamp order must land in between.

| Bot | What it does | Home, nights 1 / 2 / 3 | All nights | Bar set beforehand |
|---|---|---|---|---|
| blank | draws nothing | 6% / 13% / 24% | **14%** | ≤ 15% |
| slash ("six-line ruler") | one stroke across every rock on the six lines joining start and lamps | 53% / 70% / 90% | **71%** | 40–70% |
| omni | knows tonight's lamp order, same ink | 93% / 91% / 95% | **93%** | ≥ 90% |

The band is open, and the middle bot sits one point above its ceiling, so the script exits non-zero and says so. The bots draw instant, clean strokes; they cannot tell you how much of twenty seconds a person wastes. That is what the next phase is for (see `ROADMAP.md`).

Tuning knobs live in one `CFG` object at the top of the script; the bench accepts overrides, e.g. `node test/bench.mjs 200 1 RATION=0.5,0.4,0.36`.

## Under the hood

One `index.html` (about 600 lines): canvas rendering, a Dijkstra pilot on an 8-unit grid with string-pulled paths, seeded bay generation (mulberry32, value noise), Web Audio synth, a versioned `localStorage` save (`ibd_save`, schema 1), fixed-timestep loop. Portrait phones rotate the chart to fill the screen. Timed captions ride the game clock, not `setTimeout`, so a backgrounded tab cannot desynchronise them.

Debug API in the console: `IBD.start(seed)` · `IBD.step(seconds)` (drives time by hand when animation frames are asleep) · `IBD.pause()` · `IBD.still()` (no CSS transitions) · `IBD.pen([[x,y],…])` (draws through the real pointer handlers) · `IBD.castOff()` · `IBD.info()` · `IBD.bench(n)`.

## Changelog

### v0.20.1 — Run for it (2026-12-05)
The owner's ask after playing: a single dab of ink on a pirate ship made it harmless, because she then kept out of the whole circle it watches. Now the dab is a warning, not a wall.
- **Inked, the pirates' reach goes on her chart, not their whole sight.** A firm ink ring at three quarters of their circle appears round the ship. She keeps out of that ring. The rest of their water she will cross when it is the shorter way, though it costs her twice its length in planning, so she cuts across the edge and not the middle.
- **They still give chase.** Cross their water and they weigh anchor and come after her at 0.84 of her speed, leaving a red wake. Warned and kept moving, she outruns them: they turn for home once she is a third of their circle clear of it ("She outran them" the first time). Anything that holds her up in their water (a rock you left off, a ship she gives way to, a turn back at a lamp) lets them catch her, and a catch costs what a strike costs.
- **The chase is shorter for everyone.** Pirates now give up at 1.35 times their circle from the anchor instead of 1.9, so a lamp near their water is no longer a trap she cannot get out of. Unwarned, she still sails straight through.
- Measured on the 11 pirate bays (33 nights): the slash bot (dab on the ship plus a stroke across every rock on its likely courses) was chased on 0 nights before and 13 now, caught on 4, home on 25 (was 22). The perfect-chart bot is chased on 11 and never caught. The fairness check in the generator is unchanged: keeping out of their whole circle still makes the tide on every night, so ink can always buy safety.
- The card now shows her skirting the ring and the pirates chasing and turning back. The dawn line tells a warned player what went wrong.
- Charts, cards, daily, native, offline, service worker, guard and bench pass.

### v0.20.0 — Tonight's bay, three ways (2026-12-04)
The owner's design. Tonight's bay becomes a daily challenge; Another bay becomes practice.
- **Tonight's bay opens a picker with three levels of one day's bay, the same for everyone.** Easy adds one complication from the coasts to a plain bay, Medium two, Hard three: river mouth (current), barges (the River), ice (the Icy Coast), trade routes, cloud (the Cloudy Coast), short day, pirates, lighthouse, six lamps (the Long Passage). The day's draw comes from a shuffled deck seeded by the date, so Hard holds Medium's complications and Medium holds Easy's. The picker names them before you choose.
- **Every level is checked fair before it is offered.** The game runs the charts rule on each candidate bay at run time: a blank chart must lose the first night and a perfect one win all three. A draw that fails tries the next seed (four per draw), then the next complication in the day's deck. Pairs that cannot share a bay are never drawn: river mouth with the river (the river has no open sea), and the river with ice or pirates (too narrow; neither would generate). The search runs a slice at a time while the title is up, about 1.5 s on average and 7 s at worst on a laptop, and gives the same bays on every device.
- **A second and third complication add a little ink and tide** (+35 ink floor and +0.15 s of tide each, half what a coast gives for one). Reading from `node test/daily.mjs 14`: the slash bot gets home 55% / 69% / 71% of nights on Easy / Medium / Hard. The bot is not hidden from by cloud, the lighthouse or a short dusk, so for a person Hard is harder than that reads.
- **Lanterns.** The log is still kept by finishing any level, win or lose. A day's lanterns are the hardest level on which she came home two nights of three: Easy 1, Medium 2, Hard 3. The title strip shows each day as ① ② ③ (● for a day kept without a lantern), and the line counts the lanterns in the current run. Playing a harder level later the same day raises that day's lanterns; it never lowers them.
- **A leaderboard per level** (`…tonight.easy`, `.medium`, `.hard`), first try at each level only. The single `…tonight` board is gone; none has been created in App Store Connect yet.
- **Another bay is off the title.** It lives on the picker and on the end of a practice bay: a fresh bay at the level you last chose, with its own random complications, made fair the same way, and no log or leaderboard. Reason: with a daily that already gives variety and the coast for progress, a third button for an unranked plain bay split the title's choice three ways for the least of them.
- Save: each day's record gains `lv` (lanterns, 0 to 3) and `t` (first-try nights home per level, -1 for not sailed), both cleaned by `cleanSave`. An older day counts one lantern if she came home two nights of three.
- `test/daily.mjs` (new, 5 days in `npm test`) checks every level of each day exists, is nested, pairs nothing that clashes, is fair, and comes out the same twice. `test/native.mjs` checks the per-level boards and the lanterns. The card walk now plays tonight's Hard. Charts, cards, native, offline, service worker, guard, bench and the walk at four sizes pass.

### v0.19.1 — A new order, ice on its rounds (2026-12-04)
The owner's asks after playing. No rule the pilot sails by changes.
- **The coasts in a new order:** 1 The Strait, 2 The River Mouths, 3 The River, 4 The Icy Coast, 5 Trade Routes, 6 The Cloudy Coast, 7 The Short Days, 8 The Pirate Coast, 9 The Lighthouse, 10 The Long Passage. The Ice is renamed the Icy Coast, the Roads Trade Routes and the Low Cloud the Cloudy Coast. Each coast keeps its own ten bays.
- **Ice runs on loops.** Every berg now goes round a closed loop at a steady pace, drawn dashed with arrows for its way round. It is in sight at dusk, at night and at dawn, and it keeps going between them: where it stands when the dusk ends is where it is when she sets out, with no jump. Each loop is placed clear of every port and checked against that night's best course.
- **Saves follow their coasts.** Progress is kept by position, so a save from before this version has each coast's record moved to the coast's new place (the save gains `layout: 2`). A coast you have already played stays open even if the coast now before it is not finished.
- **Rebalance for the new places.** The Lighthouse, now ninth, adds current from its third bay and drying rocks on its late bays. The Icy Coast's late bays keep their cloud, which the card explains before the Cloudy Coast teaches it. Trade Routes add drying rocks late in place of bars.
- New seeds where the new ice or the new mix needed them, so every chart still passes: a blank chart loses night 1 and a perfect one brings her home all three nights.

### v0.19.0 — Moving water, turning light (2026-12-03)
The owner's asks after playing. Coast 4 changes completely; the River and the Low Cloud change in how they look and play; no rule the pilot sails by changes.
- **Coast 4 is now the Lighthouse.** A lighthouse stands on the top shore and its beam turns once every three seconds, about seven and a half turns before the light is gone. At dusk you see the bay only where the beam is and, fading, just behind it; the rest shows the plain shore she already knows. Ten new bays, each picked so that a blank chart loses all three nights, a perfect one wins all three, and no night's three lamps sit bunched together (every night's shortest course is at least ten seconds). The old Drying Shore's bay 1, night 3 had all its lamps in one corner and nothing to do; that cannot happen on this coast. Drying rocks still appear on later coasts. A save's lamps on coast 4 carry over to the new bays.
- **Barges drift.** On the River's third night each barge goes straight across the river, bank to bank and back, at a steady pace from the moment she casts off, timed so that it is on her best course when she gets there. At dusk you see where it lies, the line it drifts along and (faint) where it is as the night goes. A barge is no longer a rock under the chart: ink where it will be. Its strike costs the same as a rock. The card is now "Barges adrift". Rocks and lamps on every River bay are unchanged.
- **More cloud, of every thickness.** The cloud coast's dusks now have 9 to 13 banks a night instead of 3 to 5, each with its own thickness: some you can read through, some you squint through, most you cannot. Banks have soft edges and darken where they overlap. A rock answers your stroke only where the cloud over it is thin. The original banks keep their places; the new ones come from a stream of their own, so no rock, berg or ship moves.
- **Coasts 6 to 8 are re-cut.** The Delta (sand that closed after a numbered lamp) is gone. Coast 6 is now **the Ice** (its bays unchanged) and coast 7 is **the Short Days**: winter, ice drifting, and a dusk of 14 seconds on the first bay down to 11 on the tenth, shorter again on nights two and three (88% and 78%), with snow on the chart. Ten new bays: blank loses the first and third nights, a perfect chart wins all three.
- **Pirates replace the Wreckers' Coast** (coast 8, same bays). A pirate ship lies at anchor in each bay with the circle of water it watches drawn round it. When she sails into the circle they give chase at 84% of her speed, give up once she is nearly two circles clear of their anchorage, and if they catch her it costs what a strike costs. Touch the ship with ink and she keeps out of the circle for good, the long way round; every bay is checked so that the long way still makes the tide on all three nights. With every rock charted and the pirates ignored, they catch her on 1 or 2 of the 3 nights in every bay. The Long Passage has pirates in place of false lights, and the Roads' last bays have drying rocks in place of bars.
- Save progress is stored per coast slot, so a save's lamps on the old coasts 6 to 8 now count toward the coasts in those slots.
- **Ink on top.** Your strokes now draw above everything the bay shows (bare rocks, ice, barges, sand), and cloud now lies over the rocks you have hatched as well as the islands. Only your strokes and the lamps show through cloud.
- `test/cards.mjs` expects the lighthouse card on coast 4. Charts, cards, native, offline, service worker, guard and bench all pass.

### v0.18.7 — A caution, not a rule (2026-12-02)
The owner's call: v0.18.4 taught that a stroke must cross a rock edge to edge, and that was wrong. A stroke counts when it turns her, and the margin round every stroke (rule 1) can carry a stroke past a rock it does not span. The flag stays, as advice.
- A stroke that touches a rock without covering it now gets a dashed pencil ring, a soft tick and "Careful: that rock could still catch her. A stroke across all of it is safer." It used to get a red ring, an error buzz and "Too short to count."
- A rock counts as covered, and is hatched in ink, when one stroke reaches within 8 units of its outline on both sides (it was 5). On 300 bays, straight strokes across her course that stopped that far short still turned her 99% of the time.
- The draw card is back to "Strike through rocks." The `T` play-log event stays (`shortStrokes`), and now counts these cautions.

### v0.18.6 — New light (2026-12-01)
A new app icon from the owner: the lighthouse throwing its beam over the sea, a chart in the corner, in ink on night blue. It replaces the old icon everywhere: the iOS AppIcon (1024, full-bleed and opaque, so iOS rounds the corners itself), the home-screen icon, the favicon and the web manifest. The unused vector `assets/icon.svg` is removed. Play does not change.

### v0.18.5 — Tide in hand (2026-12-01)
Onboarding fixes for the week-1 playtest, from the go-to-market review and approved by the owner. No rule the pilot sails by changes.
- **The tide shows while you draw.** At dusk a tide bar sits under the ink bar. Full is her shortest course; each detour your ink forces takes some away, and it turns red when what is left would not cover one strike. It sails a copy of the bay that holds only what your chart shows (your ink, the shore, flagged land, rocks in red) and the current you can see, so it tells you nothing you could not work out. Ships and false lights are left out, so it reads a little generous where they lie. The first time it moves, a line under the chart says what it is.
- **The first night ever puts a bottle of ink in the locker**, said at dawn, ready for the second dusk. The log's supplies still come as before.
- **The first bay is kept winnable.** `test/charts.mjs` now also fails if the slash bot (strikes the rocks on likely courses, without knowing the lamp order) does not bring her home on all three nights of coast 1, bay 1. Today it does, with 1.9 to 4.5 seconds to spare, so a player who has learned the stroke rule can end the first session on a win.
- (Holding the light for the first stroke on nights 2 and 3 of the first bay shipped in v0.18.4.)

### v0.18.4 — Did it count? (2026-12-01)
A teaching fix before the week-1 playtest, from first-hand play: short strokes across a rock sometimes showed no ink and did not count, and the player only learned it at night. No rule the pilot sails by changes; the bench and every chart read as before.
- **Ink never vanishes in the failing light.** Ink used to fade from dark to light at the same pace the paper fades from light to dark, so for a few seconds halfway through the dusk every stroke was the colour of the paper, and a short one on a rock disappeared into it. It now turns over quickly at that point and stays readable all dusk (and at dawn).
- **A stroke is answered when you lift the pen.** A rock you can see that one stroke crosses edge to edge is hatched in ink with a soft chime, in the same marks the bay uses in red at dawn. A rock you touched but did not cross gets a red dashed ring, a buzz and "Too short to count. A stroke must cross the whole rock, edge to edge." It answers only for rocks in sight: not under cloud, not hidden, not after the light has mostly gone. It says the ink covers the rock, not that she will miss it: a stroke along her course still does nothing.
- **The first bay holds the light on all three nights** until your first stroke, not only on the guided first night.
- The play log counts too-short strokes (`shortStrokes`, event `T`), so the playtest shows whether players learn the rule.
- The draw card now says "Strike through rocks, edge to edge."

### v0.18.3 — No dead end (2026-12-01)
A fix for the week-1 playtest. Nothing about play changes.
- **Send play log never ends at "Could not copy."** When neither the share sheet nor the clipboard answers (some in-app browsers, or a share sheet closed without sending), the log now appears in a box under the links, selected, with a line saying to send all of it to whoever sent the game.

### v0.18.2 — Honest labels (2026-12-01)
Privacy disclosures brought into line with what the ad SDK does. Nothing about play changes.
- **The App Store privacy label** (`store/SECURITY_AUDIT.md`): performance data is linked to the user, advertising data and product interaction are declared as tracking alongside the device identifier, and "developer's advertising" is no longer claimed as a purpose.
- **The tracking prompt** no longer says the ads are ones "you choose to watch"; the ads between charts are not chosen.
- **Ads are capped at Google's PG rating**, so an ad cannot run above the game's App Store age rating.

### v0.18.1 — Battened down (2026-11-28)
Security fixes only, from an audit before submission. `store/SECURITY_AUDIT.md` has every finding, its evidence and its state. Nothing about play changes.
- **The save is no longer trusted.** A save (the browser's, or the app's own copy) is read field by field, each forced to its type and range, and anything else is dropped. Before, an edited save could put markup on the title screen that ran as script (inside the app, with every native plugin in reach), or stop the game from starting at all.
- **A Content-Security-Policy.** The page runs its one script and nothing else: no inline handlers, nothing from another host. `npm run build` keeps the script's hash current and `npm test` fails if it is stale.
- **Remove Ads follows the App Store.** The saved flag used to be switched on and never off, so an edited save or a refunded purchase kept ads off for good. Now the store's answer decides: one empty answer changes nothing, three separate days of "not owned" end it, and a verified purchase counts at once.
- **No ad is requested until Google's consent SDK says one may be.** Before, a consent check that failed or was never answered was ignored and the ad was requested anyway. "Ad privacy choices" is now on the supply wheel whenever Google has asked for it, not only after the first ad of a session.
- **The offline copy cannot be broken from outside.** The service worker kept whatever the network answered, so one error page, or one link with an over-long address, replaced the offline game until the next version. It now keeps six named files and only good answers. `node test/sw.mjs` holds it.
- **The privacy page** says what declining tracking does and does not do, links Google's own account of what it collects, and says how to delete what is saved.
- **No personal name in the project's files.** The app, purchase and leaderboard identifiers are now `com.inkbeforedark.game…` (nothing had been registered under the old ones), and the documents say "the owner". The repository's address and its history still carry a name; `store/APP_STORE.md` says what moving them takes.

### v0.18 — Sideways (2026-11-28)
Fixes only, from the first time the iOS app was driven by hand in the Simulator.
- An ad now holds the game until it has **closed**. Before, the supply wheel spun and named its prize under the ad's last card, and the ad between charts would have let the next bay's dusk run underneath it.
- An ad that is slow to load is given up on (9 s on the wheel, 4 s between charts), so no signal never leaves the wheel stuck on "Loading…".
- A phone on its side: the supply wheel was cut off top and bottom and now sits beside its words; the title fits one screen; the title and the coast open at their top instead of their middle; the coast keeps clear of the notch.

### v0.17 — It builds (2026-11-27)
- The iOS app compiles and runs in the Simulator on an iPhone 18 Pro and an iPad Pro 11-inch (Xcode 27.2). `store/APP_STORE.md` says what that proved and what it did not.
- Fixed, from running it: at night on a phone the tide meter was pushed off the right edge of the screen (web and app); the Game Center check could wait for ever when nobody is signed in; the status bar showed over the game; the first-night hint was hard to read over the chart.
- The app can test itself in the Simulator without anyone tapping it: `scripts/selftest.mjs` and `scripts/sim-selftest.sh`.

### v0.16 — The first night (2026-11-27)
- **Tutorial cards.** One small animated chart and one sentence each, in the game's own ink and failing light. The first bay has five, each shown at the moment it explains: Dusk and Draw before the first dusk, Night at the first cast-off, why she wrecks at the first strike, ink at the second dusk. After that a card appears only the first time something new is met (a current, the river, ice, shipping lanes, bars, supplies, marks and the rest).
- **A guided first night.** Her course is pencilled in up to the first thing she would strike, the stroke to make is shown being made, and the light holds until the first stroke. It tells you when her course runs clean. The second night you judge it yourself.
- A newcomer's first tap on The Coast opens the first bay.
- "Tutorial cards: on/off" and "Replay the tutorial" on the title. Cards honour the device's reduce-motion setting. Seen cards are kept in the save; older saves are credited with what their players already know.
- **For the App Store build** (written, not yet compiled): haptics, a Game Center leaderboard for tonight's bay, a Remove Ads purchase with restore, Google's consent form before the first ad, safe areas, a copy of the save outside the web view. A stroke now belongs to the pointer that began it, so a resting hand cannot add to a Pencil line.
- `npm test` now also checks the cards, the native code against stand-in plugins, and that nothing is loaded from another host.

### v0.15 — One gesture each (2026-11-25)
- **Cloud replaces fog.** Banks of cloud cross the bay on the wind while you draw. Nothing under them stays hidden; waiting shows it, and waiting costs light. Your ink and the lamps always show through.
- **Ice is no longer an island that moves.** A berg drifts one way down the wind all night and then grounds. Dusk shows where it lies, the track it will take with a tick for each quarter of the tide, and where it ends. You ink where it will be.
- **Ships run lanes from harbour to harbour**, in convoy, round whatever lies between. Trace a ship's length of a lane and she gives way to its ships; an uncharted lane she crosses blind, and the ship that finds her puts the lane on the chart in red. Two to four lanes a bay, each timed to cross that night's best course.
- **The log.** Nights in a row on tonight's bay, shown on the title as a seven-day strip. Finishing keeps it, win or lose; a lay day covers a missed night; each night kept puts a supply in the locker. (Since v0.20 each day also shows its lanterns.)
- Seven charts re-picked so that all 100 still obey the rule (a blank chart loses the first night, a perfect chart wins all three).

### v0.14 — Do they come back? (2026-11-25)
- A play log kept on the device: sessions, charts started and finished, nights home, start-overs, mid-chart quits, wheel spins. "Send play log" on the title hands the player a text to pass on; nothing is sent anywhere by the game.
- Ad rules tightened after a business review: five rewarded ads a day at most; no interstitial in a player's first session, then at most one for every three finished charts and only after a chart she got home from; tracking consent asked once after the first finished chart, never at launch.
- Features are frozen here until ten outside testers have played.

### v0.13 — Ready to wrap (2026-11-25)
- App icon, web manifest and an offline service worker (network first, so a new version always wins).
- One ad interface for the whole game: a placeholder on the web; AdMob rewarded and interstitial calls inside the app, on Google's test ids. Interstitials only between charts, never on the first coast, never two charts running.
- `privacy.html`.
- `ios/`: a Capacitor 8 project (Swift Package Manager) with the icon, AdMob test app id and tracking-permission text set. **Not built or run: the machine it was made on has no Xcode.** `store/APP_STORE.md` is the step-by-step from here to TestFlight.

### v0.12 — Ten coasts (2026-11-25)
- Seven new coasts, 70 new charts, each built round one new feature and combining earlier ones:
  - **4 The Drying Shore**: dashed rocks are under water tonight and bare on a later night.
  - **5 The Fog Banks**: fog hides part of the chart at dusk, off her course the first night, then moving and growing.
  - **6 The Delta**: dotted sand closes once she has made the lamp numbered on it.
  - **7 The Ice**: floes drift to and fro along lanes shown at dusk.
  - **8 The Wreckers' Coast**: a light with no harbour is false; touch it with ink or she steers for it first.
  - **9 The Roads**: ships keep to their lanes all night, without lights.
  - **10 The Long Passage**: six lamps a night, one bottle, every feature.
- Nights escalate on every new coast (more bare rocks, more fog, more false lights, more traffic).
- Coast screen has previous and next buttons and numbers the coasts.
- `node test/charts.mjs` checks all 100 charts: a blank chart loses the first night and a perfect chart wins all three. All 100 pass.

### v0.11 — Forks and barges (2026-11-25)
- The River reworked to be harder: tighter meanders, islets mid-channel that fork it, rocky spurs off the banks, rougher shores, more rocks, a tighter tide.
- Its nights now escalate. Night one is still water. Night two the river runs against her and sets her west, onto what she cleared before. Night three, barges lie at anchor on the inside of the bends, exactly where she likes to cut.
- Roadmap rewritten for 100 charts on ten coasts, each coast one new feature combined with earlier ones.

### v0.10 — The River (2026-11-23)
- A third coast, opened by twelve lamps on the second: ten reaches of a winding river, sailed west to east. Three ports a night, each farther upriver than the last, always ending at the far port.
- The river winds harder with every reach, from a lazy S on the first to tight meanders on the tenth. No current on this coast.
- She knows the outer line of the valley; each point of land the river bends round is hers to be told about, with a touch of ink. Rocks sit in the channel, where a stroke that is too wide closes it.
- Coast screen cycles through all three coasts.

### v0.9.1 — Developer mode (2026-11-22)
- Developer mode opens every coast and every bay for testing. Turn it on by adding `?dev` to the address, or with five quick taps on the small print under the title; five more turn it off. The title's small print and the coast heading say when it is on.

### v0.9 — The River Mouths (2026-11-22)
- A second coast of ten bays, opened by twelve lamps on the first. A river cuts through the north shore of each bay and its current carries her down-stream of her pencilled course, so rocks beside the line matter and strokes have to be drawn with the drift in mind.
- The current is drawn as moving arrows at dusk and faintly at night; it grows from gentle on bay 1 to strong on bay 10.
- Coast screen switches between The Strait and The River Mouths; Reset coast clears the one on screen.
- Bench takes `COAST=1`.

### v0.8 — What juts out (2026-11-22)
- Terrain: ragged, lobed islands; angular rocks; shores with fine noise that bites deeper on headlands; bays now vary in shape, with one to three headlands (sometimes a long peninsula), coves, and spits off either side.
- The land is a hazard: she knows the plain shore but not headlands, spits or islands. Any ink that touches one flags the whole piece for her; one she strikes unflagged costs time and is revealed whole.
- Two more mastery marks, SPARE (a third of every bottle unused) and FIRST (three lamps on the first try), beside DRY.
- The coast screen is a drawn strait: bays 1–5 in coves along the north shore, 6–10 back along the south.
- Bots follow the numbered order. Bench, 80 bays: blank 8%, ruler 64%, perfect knowledge 93–95%.

### v0.7 — Harbours (2026-11-22)
- Pencil and touch precision: strokes are mapped through the canvas's real on-screen box, and every coalesced Pencil sample is used.
- More ink: every coast bay gets at least the bottle bay ten gets.
- Tonight's lamps are numbered 1, 2, 3 in the order she visits them.
- Harbours: planked piers on a quay, a few roofs and a spire or lighthouse behind each. Later bays put harbours on islands.
- Supplies: a wheel (behind an ad placeholder) wins one-night extras — ink, dusk light, tide — spent with buttons at dusk.

### v0.6 — The Coast (2026-11-22)
- A coast of ten bays, each harder than the last (ten rocks and a generous bottle on bay 1; twenty-two and a lean one on bay 10). Every night she gets home lights one of a bay's three lamps; two lamps open the next bay. Progress is saved.
- The ten bays are fixed seeds picked by the bench: on each, a blank chart loses and a perfect chart brings her home all three nights.
- **Start over** (bottom right, two taps): the same bay from its first dusk with a blank chart. **Reset coast** on the coast screen erases all lamps.
- A Leave button; bench accepts `LEVEL=0..9` to test a coast bay's difficulty.

### v0.5 — Out of the drawer (2026-11-22)
- Public repo and GitHub Pages hosting; home-screen meta tags so it runs full-screen on iPad and iPhone.
- Roadmap rewritten: from a three-night prototype to a coast of bays, new waters, pilots, daily habits, and an App Store build.

### v0.4 — Dawn reads it back (2026-11-18)
- Dawn retraces her night in order: the truth appears along her wake as the sweep passes, each strike landing as it is reached. On the last dawn the rest of the bay follows.
- Title shows the first result on tonight's bay.
- Played at human pace on an unseen bay: seven strokes used the whole bottle in 16.6 seconds.

### v0.3 — A chart has an edge (2026-11-18)
- Portrait phones rotate the chart; thumb strokes map correctly through the rotation.
- The night runs 16% faster with strike cost and tide rescaled together.
- The final dawn ends on Odile's verdict of the chart.
- A neatline frames the chart; captions get their own band.

### v0.2 — The margin she keeps (2026-11-18)
- Six lamp sites, a new trio each night on the same bay and chart.
- The dusk clock starts when the bay appears. She can see the land. A fresh bottle each dusk.
- A faint margin round every stroke shows the water she will keep out of.
- Captions moved to the game clock; the first missed tide teaches that a stroke across her course is enough.

### v0.1 — Dusk, night, dawn (2026-11-18)
- First playable: draw, watch, read back. Bots and the bench.
