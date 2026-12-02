// Runs scripts/release-guard.sh (the App target's last build phase) against stand-in app bundles.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), guard = path.join(root, 'scripts', 'release-guard.sh');
const testId = 'ca-app-pub-3940256099942544~1458002511', liveId = 'ca-app-pub-1111111111111111~2222222222';
let fails = 0;
function run(name, { config = 'Release', appId = liveId, game = '<html>ca-app-pub-1111111111111111/3333333333</html>', noGame = false }, want) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ibd-guard-')), app = path.join(dir, 'App.app');
  fs.mkdirSync(path.join(app, 'public'), { recursive: true });
  fs.writeFileSync(path.join(app, 'Info.plist'), `<?xml version="1.0"?><plist><dict><key>GADApplicationIdentifier</key><string>${appId}</string></dict></plist>`);
  if (!noGame) fs.writeFileSync(path.join(app, 'public', 'index.html'), game);
  let code = 0, out = '';
  try { out = execFileSync('/bin/sh', [guard], { env: { ...process.env, CONFIGURATION: config, TARGET_BUILD_DIR: dir, WRAPPER_NAME: 'App.app' }, encoding: 'utf8' }); }
  catch (e) { code = e.status; out = String(e.stdout || ''); }
  fs.rmSync(dir, { recursive: true, force: true });
  const warns = (out.match(/^warning:/gm) || []).length, ok = code === want.code && warns === want.warns;
  if (!ok) fails++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + ` (exit ${code}, ${warns} warnings)`);
}
const liveUnits = "const AD_LIVE={rewarded:'ca-app-pub-1111111111111111/3333333333',interstitial:'ca-app-pub-1111111111111111/4444444444'};";
const emptyUnits = "const AD_LIVE={rewarded:'',interstitial:''};";
run('live ids, clean bundle', { game: `<script>${liveUnits}</script>` }, { code: 0, warns: 0 });
run('live ids, older game without AD_LIVE', {}, { code: 0, warns: 0 });
run('debug build is not checked', { config: 'Debug', appId: testId, game: 'SELFTEST' }, { code: 0, warns: 0 });
run('self-test left in the bundle fails', { game: '<script>SELFTEST</script>' }, { code: 1, warns: 0 });
run('test ids on both sides warn twice', { appId: testId, game: emptyUnits }, { code: 0, warns: 2 });
run('live units with the test app id fail', { appId: testId, game: liveUnits }, { code: 1, warns: 0 });
run('test units with a live app id fail', { game: emptyUnits }, { code: 1, warns: 0 });
run('test units with a live app id fail (older game)', { game: "ids:{rewarded:'ca-app-pub-3940256099942544/1712485313'}" }, { code: 1, warns: 0 });
run('placeholder app id fails', { appId: 'ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX', game: liveUnits }, { code: 1, warns: 0 });
run('half-filled AD_LIVE fails', { game: "const AD_LIVE={rewarded:'ca-app-pub-1111111111111111/3333333333',interstitial:''};" }, { code: 1, warns: 0 });
run('test ids pasted into AD_LIVE fail', { game: "const AD_LIVE={rewarded:'ca-app-pub-3940256099942544/1712485313',interstitial:'ca-app-pub-3940256099942544/4411468910'};" }, { code: 1, warns: 0 });
run('missing game fails', { noGame: true }, { code: 1, warns: 0 });
// the real game file as it is in the repository: test ids today, so two warnings and no failure
const realGame = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
run('the repository today', { appId: testId, game: realGame }, { code: 0, warns: 2 });
// and the same file with real ids pasted in, as at submission: clean
run('the repository with live ids', { game: realGame.replace(emptyUnits, liveUnits) }, { code: 0, warns: 0 });
if (!realGame.includes(emptyUnits)) console.log('note: AD_LIVE in index.html is filled in; the last check used it as it is');
// the phase is wired into the Xcode project, last, and the privacy manifest is a resource of the app
const pbx = fs.readFileSync(path.join(root, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj'), 'utf8');
const phases = (pbx.match(/buildPhases = \(([^)]*)\)/) || [])[1] || '';
const wired = (phases.split(',').map(s => s.trim()).filter(Boolean).pop() || '').includes('Release guard');
if (!wired) { fails++; console.log('FAIL the Release guard is not the last build phase of the App target'); } else console.log('ok   the Release guard is the last build phase');
if (!/PrivacyInfo\.xcprivacy in Resources/.test(pbx) || !fs.existsSync(path.join(root, 'ios', 'App', 'App', 'PrivacyInfo.xcprivacy'))) { fails++; console.log('FAIL PrivacyInfo.xcprivacy is not a resource of the app'); }
else console.log('ok   PrivacyInfo.xcprivacy is a resource of the app');
// the build number is the game's version as one number (0.18.8 -> 1808), the same in Debug and Release, so every upload
// to App Store Connect carries a higher one than the last. package.json follows VERSION too.
{ const v = (realGame.match(/const VERSION='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number), want = String(v[0] * 10000 + v[1] * 100 + v[2]);
  const builds = [...pbx.matchAll(/CURRENT_PROJECT_VERSION = (\d+);/g)].map(m => m[1]);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  if (v.length !== 3 || v[2] > 99 || v[1] > 99) { fails++; console.log('FAIL VERSION must be x.y.z with y and z below 100'); }
  else if (!builds.length || builds.some(b => b !== want)) { fails++; console.log(`FAIL CURRENT_PROJECT_VERSION is ${builds.join('/')}; for VERSION ${v.join('.')} it must be ${want}`); }
  else console.log(`ok   build number ${want} matches VERSION ${v.join('.')}`);
  if (pkg !== v.join('.')) { fails++; console.log(`FAIL package.json version ${pkg} is not VERSION ${v.join('.')}`); } }
if (fails) { console.log(fails + ' failing'); process.exit(1); }
console.log('release guard: all good');
