#!/usr/bin/env bash
# Smoke test of a running production stack, through Nginx: the SPA is served, the API is up,
# dish photos are served, and one solo session can be played to a Match. Used by CI after starting the images (P2-0);
# can be run by hand against a local stack. Writes one room to the database it talks to, so
# do not point it at the live server.
#
#   usage: smoke-test.sh [base-url]      default: http://localhost
set -euo pipefail

BASE="${1:-http://localhost}"
API="$BASE/api/v1"

step() { printf '%s ... ' "$1"; }
ok() { echo "ok${1:+ ($1)}"; }
fail() { echo "FAILED: $1" >&2; exit 1; }

# -f: fail on HTTP errors; --retry: the stack may still be warming up behind Nginx.
get() { curl -fsS --max-time 10 --retry 5 --retry-delay 2 --retry-all-errors "$@"; }
post() { curl -fsS --max-time 10 -X POST -H 'Content-Type: application/json' "$@"; }

step "SPA served by Nginx"
get "$BASE/" | grep -qi '<div id="root">' || fail "no app shell at $BASE/"
ok

step "health"
get "$BASE/actuator/health" | jq -e '.status == "UP"' >/dev/null || fail "health is not UP"
ok

step "tags"
groups=$(get "$API/tags" | jq 'length')
[[ "$groups" -eq 3 ]] || fail "expected 3 tag groups, got $groups"
ok "$groups groups"

step "dish photo"
image=$(get "$API/dishes" | jq -r '[.[] | select(.imageCredit != null)][0].imageUrl') || fail "GET /dishes"
[[ "$image" == /images/dishes/* ]] || fail "no dish with a credited photo"
type=$(get -o /dev/null -w '%{content_type}' "$BASE$image")
[[ "$type" == image/webp ]] || fail "$image served as '$type'"
ok "$image"

step "create solo room"
room=$(post "$API/rooms" -d '{"solo":true}') || fail "POST /rooms"
code=$(jq -r '.code' <<<"$room")
token=$(jq -r '.memberToken' <<<"$room")
[[ "$code" =~ ^[A-Z0-9]{6}$ && -n "$token" ]] || fail "unexpected response: $room"
ok "$code"

step "deck"
first=$(get "$API/rooms/$code/deck" | jq -e '.[0].id') || fail "empty deck"
ok "first card $first"

step "consider first card"
status=$(post "$API/rooms/$code/swipes" -H "X-Member-Token: $token" \
  -d "{\"dishId\":$first,\"liked\":true}" | jq -r '.status')
[[ "$status" == "OPEN" ]] || fail "expected OPEN, got $status"
ok

step "choose it"
matched=$(post "$API/rooms/$code/pick" -H "X-Member-Token: $token" \
  -d "{\"dishId\":$first}" | jq -r '"\(.status) \(.matchedDish.id)"')
[[ "$matched" == "MATCHED $first" ]] || fail "expected MATCHED $first, got $matched"
ok

echo "Smoke test passed against $BASE"
