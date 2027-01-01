#!/usr/bin/env bash
# Usage: check-live-commit.sh <health-url> <expected-sha> [limit-seconds] [pause-seconds]
# Polls the health endpoint until its x-build-commit header equals the expected
# commit, or a commit that contains it (a newer push deployed meanwhile; checked with
# git merge-base --is-ancestor in the current repository, which needs full history).
# Exits 1 if that does not happen within the limit (default 5 minutes,
# request time included; a request every 15 seconds).
set -u
url="$1"; want="$2"; limit="${3:-300}"; pause="${4:-15}"
deadline=$((SECONDS + limit))
got=""
attempt=0
while remaining=$((deadline - SECONDS)); [ "$remaining" -gt 0 ]; do
  attempt=$((attempt + 1))
  got="$(curl -sS -m "$((remaining < 10 ? remaining : 10))" -D - -o /dev/null "$url" 2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="x-build-commit"{print $2}')"
  if [ "$got" = "$want" ]; then
    echo "live commit $got matches the deployed commit"
    exit 0
  fi
  if [ -n "$got" ] && [ "$got" != "unknown" ]; then
    git fetch -q origin 2>/dev/null || true
    if git merge-base --is-ancestor "$want" "$got" 2>/dev/null; then
      echo "live commit $got is newer than the deployed commit $want and contains it"
      exit 0
    fi
  fi
  echo "attempt $attempt: live commit is '${got:-none}', want $want"
  remaining=$((deadline - SECONDS))
  [ "$remaining" -gt 0 ] || break
  sleep "$((remaining < pause ? remaining : pause))"
done
echo "::error::live app serves commit '${got:-none}', expected $want: the deploy did not roll out this build"
exit 1
