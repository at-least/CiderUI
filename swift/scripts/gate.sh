#!/usr/bin/env bash
# The Swift kit's gate, which npm run gate runs.
set -euo pipefail
cd "$(dirname "$0")/../.."
started=$EPOCHREALTIME
mark=$started
times=()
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
# Decision 78: the examples, written again into a directory of the gate's own so the tree is left as it is, match it.
snapshot=$(mktemp -d)
trap 'rm -rf "$snapshot"' EXIT
copy_examples() {
  mkdir -p "$snapshot/$1"
  find components -path '*/examples/*.html' -print0 | tar -cf - --null -T - | tar -C "$snapshot/$1" -xf -
}
copy_examples tree
copy_examples written
swift run --skip-build examples "$snapshot/written" >/dev/null
if ! (cd "$snapshot" && git diff --no-index --exit-code tree written); then
  echo "swift gate: the examples above are not what the parts write: swift run examples writes them; look at the change and keep it with the part's, or fix the part" >&2
  exit 1
fi
timed examples
out=$(swift test --skip-build 2>&1) || {
  swift/scripts/test-failures.sh <<<"$out" >&2
  echo "swift gate: swift test failed on the host: the failures are above" >&2
  exit 1
}
tests=$(awk '/^✔ Test run with [0-9]+ tests/ {s += $5; n++} END {if (n) print s}' <<<"$out")
[ -n "$tests" ] || {
  echo "swift gate: swift test passed and printed no line \"✔ Test run with <n> tests\": the count's form changed; read swift test's output and match its new form here" >&2
  exit 1
}
echo "swift gate: $tests tests passed on the host"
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
[ -n "$linux" ] || {
  echo "swift gate: linux.sh printed no 'linux: steps ' line: its last echo names each step's seconds" >&2
  exit 1
}
total=$(awk -v a="$started" -v b="$EPOCHREALTIME" 'BEGIN { printf "%.1f", b - a }')
echo "GATE PASS in ${total}s: $(IFS=,; sed 's/,/, /g' <<<"${times[*]}") ($linux)"
