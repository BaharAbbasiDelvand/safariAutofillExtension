#!/bin/bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
project="$root/safari/Resume Autofill"
app="$root/safari/build/Build/Products/Debug/Resume Autofill.app"

team="${TEAM_ID:-}"
if [ -z "$team" ]; then
  team="$(defaults read com.apple.dt.Xcode IDEProvisioningTeamByIdentifier 2>/dev/null \
    | sed -n 's/.*teamID = \([A-Z0-9]\{10\}\);.*/\1/p' | head -1 || true)"
fi
if [ -z "$team" ]; then
  team="$(security find-certificate -c "Apple Development" -p 2>/dev/null \
    | openssl x509 -noout -subject 2>/dev/null \
    | sed -n 's/.*OU *= *\([A-Z0-9]\{10\}\).*/\1/p' | head -1 || true)"
fi

stamp=$(( ($(date +%s) / 60) % 60000 ))
versions=(CURRENT_PROJECT_VERSION="$stamp" MARKETING_VERSION="0.1.$stamp")
echo "Building version 0.1.$stamp"

cd "$project"
if [ -n "$team" ]; then
  echo "Signing with team $team"
  xcodebuild -scheme "Resume Autofill" -configuration Debug -derivedDataPath ../build \
    -allowProvisioningUpdates DEVELOPMENT_TEAM="$team" CODE_SIGN_STYLE=Automatic \
    CODE_SIGN_IDENTITY="Apple Development" "${versions[@]}" build | grep -E "^\*\* BUILD|: error:|warning: .*sign" || true
else
  echo "No Apple ID in Xcode, so this build is unsigned and Safari will hide it after restarts."
  xcodebuild -scheme "Resume Autofill" -configuration Debug -derivedDataPath ../build \
    CODE_SIGN_IDENTITY="-" CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM="" "${versions[@]}" build | grep -E "^\*\* BUILD|: error:" || true
fi

codesign -dv "$app" 2>&1 | grep -E "^Authority|^TeamIdentifier|^Signature" || true
open "$app"
