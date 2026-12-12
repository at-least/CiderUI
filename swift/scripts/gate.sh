#!/usr/bin/env bash
# The Swift kit's gate, which npm run gate runs.
set -euo pipefail
cd "$(dirname "$0")/../.."
started=$EPOCHREALTIME
mark=$started
times=()
# each step's seconds, printed on GATE PASS's line
timed() {
  local now=$EPOCHREALTIME
  times+=("$1 $(awk -v a="$mark" -v b="$now" 'BEGIN { printf "%.1fs", b - a }')")
  mark=$now
}
swift/scripts/swift-format.sh lint || {
  echo "swift gate: swift-format lint failed: swift/scripts/swift-format.sh format rewrites what it names" >&2
  exit 1
}
timed format
swift build --build-tests
timed build
# The examples are what the parts write (decision 78): written again, none may change. Here alone: linux.sh's tests
# run on a copy of the checkout, where a rewritten file reaches no one.
snapshot=$(mktemp -d)
trap 'rm -rf "$snapshot"' EXIT
copy_examples() {
  mkdir -p "$snapshot/$1"
  find components -path '*/examples/*.html' -print0 | tar -cf - --null -T - | tar -C "$snapshot/$1" -xf -
}
copy_examples before
swift run --skip-build examples >/dev/null
copy_examples after
if ! (cd "$snapshot" && git diff --no-index --exit-code before after); then
  echo "swift gate: the examples above are not what the parts write; swift run examples, run here, wrote them: look at the change and keep it with the part's, or fix the part" >&2
  exit 1
fi
timed examples
out=$(swift test --skip-build 2>&1) || {
  swift/scripts/test-failures.sh <<<"$out" >&2
  echo "swift gate: swift test failed on the host: the failures are above" >&2
  exit 1
}
echo "swift gate: $(grep -E '^✔ Test run with [0-9]+ tests' <<<"$out" | awk '{s += $5} END {print s}') tests passed on the host"
timed test
swift/scripts/compile-fail.sh
timed compile-fail
swift/scripts/release-trap.sh
timed release-trap
swift/scripts/plugin.sh
timed plugin
swift/scripts/linux.sh | tee "$snapshot/linux.out"
timed linux
linux=$(sed -n 's/^linux: steps //p' "$snapshot/linux.out")
total=$(awk -v a="$started" -v b="$EPOCHREALTIME" 'BEGIN { printf "%.1f", b - a }')
echo "GATE PASS in ${total}s: $(IFS=,; sed 's/,/, /g' <<<"${times[*]}") ($linux)"
