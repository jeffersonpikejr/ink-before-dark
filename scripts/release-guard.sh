#!/bin/sh
# The App target's last build phase. In a Release build (and so in every archive) it checks the built app for the two
# launch mistakes that otherwise rely on someone remembering (store/SECURITY_AUDIT.md, L-10, L-15 and N-04):
#   - the in-app self-test (scripts/selftest.mjs) left in the bundle: the build FAILS. Run `npx cap copy ios`.
#   - Google's public test ad ids still in Info.plist or the game: a WARNING, because a TestFlight build for outside
#     testers should show test ads. Real ids go in only at submission; read the warning before pressing Submit.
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
  app_id=$(grep -ao "ca-app-pub-[0-9]*~[0-9]*" "$PLIST" 2>/dev/null | head -n 1 || true)
fi
case "$app_id" in
  *"$TEST_PUB"*) echo "warning: Release guard: GADApplicationIdentifier is Google's TEST app id. Fine for TestFlight; replace it before App Store submission." ;;
esac
if grep -q "ca-app-pub-$TEST_PUB/" "$GAME"; then
  echo "warning: Release guard: the game still uses Google's TEST ad unit ids (Ads.ids in index.html). Fine for TestFlight; replace them before App Store submission."
fi

exit $status
