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
run('live ids, clean bundle', {}, { code: 0, warns: 0 });
run('debug build is not checked', { config: 'Debug', appId: testId, game: 'SELFTEST' }, { code: 0, warns: 0 });
run('self-test left in the bundle fails', { game: '<script>SELFTEST</script>' }, { code: 1, warns: 0 });
run('test app id warns', { appId: testId }, { code: 0, warns: 1 });
run('test unit ids warn', { game: "ids:{rewarded:'ca-app-pub-3940256099942544/1712485313'}" }, { code: 0, warns: 1 });
run('missing game fails', { noGame: true }, { code: 1, warns: 0 });
// the real game file as it is in the repository: test ids today, so two warnings and no failure
run('the repository today', { appId: testId, game: fs.readFileSync(path.join(root, 'index.html'), 'utf8') }, { code: 0, warns: 2 });
// the phase is wired into the Xcode project, last, and the privacy manifest is a resource of the app
const pbx = fs.readFileSync(path.join(root, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj'), 'utf8');
const phases = (pbx.match(/buildPhases = \(([^)]*)\)/) || [])[1] || '';
const wired = (phases.split(',').map(s => s.trim()).filter(Boolean).pop() || '').includes('Release guard');
if (!wired) { fails++; console.log('FAIL the Release guard is not the last build phase of the App target'); } else console.log('ok   the Release guard is the last build phase');
if (!/PrivacyInfo\.xcprivacy in Resources/.test(pbx) || !fs.existsSync(path.join(root, 'ios', 'App', 'App', 'PrivacyInfo.xcprivacy'))) { fails++; console.log('FAIL PrivacyInfo.xcprivacy is not a resource of the app'); }
else console.log('ok   PrivacyInfo.xcprivacy is a resource of the app');
if (fails) { console.log(fails + ' failing'); process.exit(1); }
console.log('release guard: all good');
