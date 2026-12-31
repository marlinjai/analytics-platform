#!/usr/bin/env bash
# Usage: check-live-commit.sh <health-url> <expected-sha> [attempts] [sleep-seconds]
# Polls the health endpoint until its x-build-commit header equals the expected
# commit. Exits 1 if that does not happen in time (default 20 x 15s = 5 minutes).
set -u
url="$1"; want="$2"; attempts="${3:-20}"; pause="${4:-15}"
got=""
for i in $(seq 1 "$attempts"); do
  got="$(curl -sS -m 10 -D - -o /dev/null "$url" 2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="x-build-commit"{print $2}')"
  if [ "$got" = "$want" ]; then
    echo "live commit $got matches the deployed commit"
    exit 0
  fi
  echo "attempt $i/$attempts: live commit is '${got:-none}', want $want"
  sleep "$pause"
done
echo "::error::live app serves commit '${got:-none}', expected $want: the deploy did not roll out this build"
exit 1
