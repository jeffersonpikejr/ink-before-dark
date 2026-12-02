#!/bin/sh
# The App target's last build phase. In a Release build (and so in every archive) it checks the built app for the two
# launch mistakes that otherwise rely on someone remembering (store/SECURITY_AUDIT.md, L-10, L-15 and N-04):
#   - the in-app self-test (scripts/selftest.mjs) left in the bundle: the build FAILS. Run `npx cap copy ios`.
#   - Google's public test ad ids still in Info.plist or the game: a WARNING, because a TestFlight build for outside
#     testers should show test ads. An ERROR if one side is live and the other test, or a slot holds a placeholder. Real ids go in only at submission; read the warning before pressing Submit.
# Debug builds are not checked. `node test/guard.mjs` runs this script against a stand-in bundle.
set -u
[ "${CONFIGURATION:-}" = "Release" ] || exit 0
APP="${TARGET_BUILD_DIR:?}/${WRAPPER_NAME:?}"
GAME="$APP/public/index.html"
PLIST="$APP/Info.plist"
TEST_PUB="3940256099942544"
status=0

if [ ! -f "$GAME" ]; then
  echo "error: Release guard: $GAME is missing. Run \`npm run sync\` before building."
  exit 1
fi

if grep -q "SELFTEST" "$GAME"; then
  echo "error: Release guard: the in-app self-test is in the bundle. Run \`npx cap copy ios\` (or \`npm run sync\`) and build again."
  status=1
fi

if [ -x /usr/libexec/PlistBuddy ]; then
  app_id=$(/usr/libexec/PlistBuddy -c "Print :GADApplicationIdentifier" "$PLIST" 2>/dev/null || true)
else
  app_id=$(grep -ao "ca-app-pub-[0-9A-Za-z]*~[0-9A-Za-z]*" "$PLIST" 2>/dev/null | head -n 1 || true)
fi

# Which ids does each side use? The game is live when AD_LIVE holds two real unit ids; the app id is live when it is a
# well-formed id that is not Google's test one. Anything else in either slot (a placeholder, half an id) fails.
app_live=0
case "$app_id" in
  *"$TEST_PUB"*) ;;
  *) if printf '%s' "$app_id" | grep -Eq '^ca-app-pub-[0-9]{16}~[0-9]{10}$'; then app_live=1
     else echo "error: Release guard: GADApplicationIdentifier in Info.plist is not a real AdMob app id (ca-app-pub-<16 digits>~<10 digits>): '$app_id'."; status=1; fi ;;
esac
game_live=0
if grep -q "const AD_LIVE=" "$GAME"; then
  if grep -q "const AD_LIVE={rewarded:'',interstitial:''}" "$GAME"; then :
  elif grep -Eq "const AD_LIVE=\{rewarded:'ca-app-pub-[0-9]{16}/[0-9]{10}',interstitial:'ca-app-pub-[0-9]{16}/[0-9]{10}'\}" "$GAME" \
       && ! grep -q "const AD_LIVE={[^}]*$TEST_PUB" "$GAME"; then game_live=1
  else echo "error: Release guard: AD_LIVE in index.html must be empty or hold two real unit ids (ca-app-pub-<16 digits>/<10 digits>)."; status=1; fi
elif ! grep -q "ca-app-pub-$TEST_PUB/" "$GAME"; then game_live=1
fi

if [ $status -eq 0 ] && [ $app_live -ne $game_live ]; then
  echo "error: Release guard: the AdMob app id (Info.plist) and the ad unit ids (AD_LIVE in index.html) must both be test or both be live. Ads fail when they are mixed."
  status=1
fi
if [ $app_live -eq 0 ] && [ $status -eq 0 ]; then
  echo "warning: Release guard: GADApplicationIdentifier is Google's TEST app id. Fine for TestFlight; replace it before App Store submission."
fi
if [ $game_live -eq 0 ] && [ $status -eq 0 ]; then
  echo "warning: Release guard: the game still uses Google's TEST ad unit ids (AD_LIVE in index.html is empty). Fine for TestFlight; replace them before App Store submission."
fi

exit $status
