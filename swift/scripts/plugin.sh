#!/usr/bin/env bash
# Decision 104: a site's target taking CiderLint fails its build on a cui- name and on a theme slot's utility, each
# line naming what to write, and on nothing else. TypedHTML decision 60: a target building with CiderSite that applies
# TypedHTMLLint without CiderLint fails at its name: line, as typedhtml-kit.txt names CiderLint. Run by the Swift gate
# on macOS and by linux.sh in the container. A test target applying both builds with its cui- literal.
set -euo pipefail
# -P: the compiler names the file by its physical path, so a checkout reached through a symlink compares that one.
cd -P "$(dirname "$0")/../.."
fixture=swift/Tests/LintFixture
page=$(grep -n 'name: "Page"' $fixture/Package.swift | cut -d: -f1)
want=(
  "$fixture/Sources/Site/Planted.swift:2: error: \"cui-btn\": ciderui's class or id, written by its parts alone: use PillButton"
  "$fixture/Sources/Site/Planted.swift:3: error: \"text-(--cui-c-text)\": reads ciderui's color variable directly: write text-body"
  "$fixture/Package.swift:$page: error: target Page depends on ciderui, whose kit is checked by its CiderLint plugin: add .plugin(name: \"CiderLint\", package: \"ciderui\") to its plugins:"
)
if ! built=$(swift build --package-path $fixture --scratch-path .build/lint-fixture --target SiteTests 2>&1); then
  grep -E 'error|warning' <<<"$built" | cut -c1-400 >&2
  echo "plugin: the fixture's SiteTests failed, where a test target's cui- literal passes" >&2
  exit 1
fi
# One build a target: under Linux's SwiftPM a build stops at the first target that fails, before the next one's lint.
out=
for target in Site Page; do
  if built=$(swift build --package-path $fixture --scratch-path .build/lint-fixture --target $target 2>&1); then
    echo "plugin: the fixture's $target built, where it holds a refusal" >&2
    exit 1
  fi
  out+=$built$'\n'
done
for line in "${want[@]}"; do
  grep -qxF "$PWD/$line" <<<"$out" || {
    grep -E 'error|warning' <<<"$out" | cut -c1-400 >&2
    echo "plugin: no line \"$PWD/$line\" in the fixture's build" >&2
    exit 1
  }
done
others=$(grep -F ': error: ' <<<"$out" | grep -vxF -f <(for line in "${want[@]}"; do printf '%s/%s\n' "$PWD" "$line"; done) | grep -v '^error: ' || true)
if [ -n "$others" ]; then
  echo "$others" >&2
  echo "plugin: the fixture's build failed on more than Planted.swift's two lines and Page's missing CiderLint" >&2
  exit 1
fi
echo "plugin: the fixture's build failed on Planted.swift's cui- class and slot utility and Page's missing CiderLint alone; SiteTests built"
