#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
swift_version=6.4.2
toolchain=~/Library/Developer/Toolchains/swift-$swift_version-RELEASE.xctoolchain
sdk=swift-$swift_version-RELEASE_static-linux-0.1.0
image=swift:$swift_version
swift=$toolchain/usr/bin/swift
mark=$EPOCHREALTIME
times=()
timed() {
  local now=$EPOCHREALTIME
  times+=("$1 $(awk -v a="$mark" -v b="$now" 'BEGIN { printf "%.1fs", b - a }')")
  mark=$now
}
[ -x "$swift" ] || {
  echo "linux: missing the swift.org toolchain $swift_version at $toolchain: install it from https://www.swift.org/install/macos/" >&2
  exit 1
}
grep -qx "$sdk" <<<"$("$swift" sdk list)" || {
  echo "linux: missing the Static Linux SDK $sdk: install it with $swift sdk install, as https://www.swift.org/documentation/articles/static-linux-getting-started.html says" >&2
  exit 1
}
for arch in x86_64 aarch64; do
  for product in CiderSite CiderConsole CiderIcons CiderFonts; do
    # Apart from .build, which holds the Xcode toolchain's macOS build.
    "$swift" build --swift-sdk $arch-swift-linux-musl --scratch-path .build/static-linux --product $product --quiet
  done
  echo "linux: CiderSite, CiderConsole, CiderIcons and CiderFonts build for $arch-swift-linux-musl"
  timed "$arch"
done
[ -f node_modules/lucide-static/icon-nodes.json ] || {
  echo "linux: node_modules/lucide-static is not installed, which the tests read: run npm ci" >&2
  exit 1
}
# The container's .build is a named volume, so the Linux build is incremental; one per checkout, so two worktrees'
# runs do not build into one.
volume=ciderui-swift-linux-$(printf %s "$PWD" | shasum | cut -c1-12)
out=$(docker run --rm -v "$PWD":/src/ciderui:ro \
  -v "$volume":/work/ciderui/.build "$image" bash -c '
  set -euo pipefail
  mkdir -p /work/ciderui
  tar -C /src/ciderui --exclude=./.build --exclude=./swift/Tests/LintFixture/.build --exclude=./swift/Tests/LintFixture/Package.resolved --exclude=./.git --exclude=./.claude/worktrees --exclude=./node_modules -cf - . | tar -C /work/ciderui -xf -
  # Lucide, from npm (decision 88): the one package the Swift tests read.
  mkdir -p /work/ciderui/node_modules/lucide-static
  cp /src/ciderui/node_modules/lucide-static/package.json /src/ciderui/node_modules/lucide-static/icon-nodes.json /work/ciderui/node_modules/lucide-static/
  cd /work/ciderui
  # each runs whatever the other found: 10 plus 1 for swift test, plus 2 for the plugin
  failed=0
  swift test 2>&1 || failed=$((failed + 1))
  swift/scripts/plugin.sh 2>&1 || failed=$((failed + 2))
  [ "$failed" = 0 ] || exit $((10 + failed))' 2>&1) || {
  status=$?
  swift/scripts/test-failures.sh <<<"$out" >&2
  if [ "$status" -ge 11 ] && [ "$status" -le 13 ]; then
    if (((status - 10) & 1)); then echo "linux: swift test failed in $image: the failures are above" >&2; fi
    if (((status - 10) & 2)); then echo "linux: swift/scripts/plugin.sh failed in $image: its lines are above" >&2; fi
  else
    echo "linux: docker run $image exited $status before swift test ran, at Docker or the copy of the checkout: its output is above" >&2
  fi
  exit 1
}
tests=$(awk '/^✔ Test run with [0-9]+ tests/ {s += $5; n++} END {if (n) print s}' <<<"$out")
[ -n "$tests" ] || {
  echo "linux: swift test passed in $image and printed no line \"✔ Test run with <n> tests\": the count's form changed; read swift test's output and match its new form here" >&2
  exit 1
}
echo "linux: $tests tests passed in $image ($(docker image inspect "$image" --format '{{.Architecture}}'))"
grep -E '^plugin: ' <<<"$out" | sed 's/^/linux: /'
timed container
echo "linux: steps $(IFS=,; sed 's/,/, /g' <<<"${times[*]}")"
