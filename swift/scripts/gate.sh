#!/usr/bin/env bash
# The Swift kit's gate, which npm run gate runs.
set -euo pipefail
cd "$(dirname "$0")/../.."
started=$SECONDS
swift/scripts/swift-format.sh lint || {
  echo "swift gate: swift-format lint failed: swift/scripts/swift-format.sh format rewrites what it names" >&2
  exit 1
}
swift build --build-tests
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
out=$(swift test --skip-build 2>&1) || {
  swift/scripts/test-failures.sh <<<"$out" >&2
  echo "swift gate: swift test failed on the host: the failures are above" >&2
  exit 1
}
echo "swift gate: $(grep -E '^✔ Test run with [0-9]+ tests' <<<"$out" | awk '{s += $5} END {print s}') tests passed on the host"
swift/scripts/compile-fail.sh
swift/scripts/plugin.sh
echo "swift gate: host checks passed in $((SECONDS - started))s"
swift/scripts/linux.sh
echo "GATE PASS in $((SECONDS - started))s"
