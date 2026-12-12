#!/usr/bin/env bash
# Decision 131: a kit trap in an optimized build names the site's file, line and message on standard error.
# swift/Sources/release-trap is built -c release and run; its one trap is its GlobalNav, of an empty home.
set -euo pipefail
cd "$(dirname "$0")/../.."
if ! out=$(swift build -c release --product release-trap 2>&1); then
  echo "$out" >&2
  echo "release-trap: swift build -c release --product release-trap failed: its errors are above" >&2
  exit 1
fi
source=swift/Sources/release-trap/main.swift
line=$(grep -n 'GlobalNav(' "$source" | cut -d: -f1)
want="release_trap/main.swift:$line: Fatal error: GlobalNav home is empty: give the URL it links to"
if got=$("$(swift build -c release --show-bin-path)/release-trap" 2>&1); then
  echo "release-trap: the release build ran to its end: want its trap, $want" >&2
  exit 1
fi
if ! grep -qF -- "$want" <<<"$got"; then
  echo "release-trap: a trap of the release build printed \"$got\", want \"$want\": trap with fatalError(message, file:line:), which prints in an optimized build (decision 131)" >&2
  exit 1
fi
echo "release-trap: the release build's trap named $want"
