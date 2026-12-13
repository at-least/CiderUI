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
# Decisions 78 and 135: the examples and the confirm script, written again into a directory of the gate's own so the
# tree is left as it is, match it.
snapshot=$(mktemp -d)
trap 'rm -rf "$snapshot"' EXIT
copy_examples() {
  mkdir -p "$snapshot/$1"
  { find components -path '*/examples/*.html' -print0; printf 'dist/console-confirm.js\0'; } |
    tar -cf - --null -T - | tar -C "$snapshot/$1" -xf -
}
copy_examples tree
copy_examples written
# Past the format and the build each test step runs whatever another found, so one run names every failure.
failed=()
step() {
  local name=$1
  shift
  "$@" || failed+=("$name")
  timed "$name"
}
examples() {
  swift run --skip-build examples "$snapshot/written" >/dev/null || return 1
  (cd "$snapshot" && git diff --no-index --exit-code tree written) || {
    echo "swift gate: the examples or the confirm script above are not what the parts write: swift run examples writes them; look at the change and keep it with the part's, or fix the part" >&2
    return 1
  }
}
host_tests() {
  local out tests
  out=$(swift test --skip-build 2>&1) || {
    swift/scripts/test-failures.sh <<<"$out" >&2
    echo "swift gate: swift test failed on the host: the failures are above" >&2
    return 1
  }
  tests=$(awk '/^✔ Test run with [0-9]+ tests/ {s += $5; n++} END {if (n) print s}' <<<"$out")
  [ -n "$tests" ] || {
    echo "swift gate: swift test passed and printed no line \"✔ Test run with <n> tests\": the count's form changed; read swift test's output and match its new form here" >&2
    return 1
  }
  echo "swift gate: $tests tests passed on the host"
}
linux_tests() {
  swift/scripts/linux.sh | tee "$snapshot/linux.out" || return 1
  linux=$(sed -n 's/^linux: steps //p' "$snapshot/linux.out")
  [ -n "$linux" ] || {
    echo "swift gate: linux.sh printed no 'linux: steps ' line: its last echo names each step's seconds" >&2
    return 1
  }
}
step examples examples
step test host_tests
step compile-fail swift/scripts/compile-fail.sh
step plugin swift/scripts/plugin.sh
step linux linux_tests
total=$(awk -v a="$started" -v b="$EPOCHREALTIME" 'BEGIN { printf "%.1f", b - a }')
if [ ${#failed[@]} -gt 0 ]; then
  echo "swift gate: failed at $(IFS=,; sed 's/,/, /g' <<<"${failed[*]}") in ${total}s: each one's output is above" >&2
  exit 1
fi
echo "GATE PASS in ${total}s: $(IFS=,; sed 's/,/, /g' <<<"${times[*]}") ($linux)"
