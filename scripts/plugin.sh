#!/usr/bin/env bash
# Decision 104, held on Tests/LintFixture: its sources say what each target is there for, wanted() has the lines that each
# build is to be refused with, and each further check says what it wants where it stands below.
# Usage: scripts/plugin.sh [<target>]: every check, the gate's plugin step on Linux, or the refusals of one target of
# Tests/LintFixture alone. Its plugin-mac step names Site, which shows what is the Mac's own (decision 91).
set -euo pipefail
targets=(Site Page Shop StaleTests Spelt Made)
if (($# > 1)); then
  echo "plugin: ${*:2} after $1: call scripts/plugin.sh with one target's name, or with none for every check" >&2
  exit 2
fi
only=${1:-}
if (($# == 1)) && [[ "$only" == *" "* || " ${targets[*]} " != *" $only "* ]]; then
  echo "plugin: no target $only of Tests/LintFixture holds a refusal: name one of ${targets[*]}, or call scripts/plugin.sh with none for every check" >&2
  exit 2
fi
# -P: the compiler names the file by its physical path, so a checkout reached through a symlink compares that one.
cd -P "$(dirname "$0")/.."
fixture=Tests/LintFixture
page=$(grep -n 'name: "Page"' "$fixture/Package.swift" | cut -d: -f1)
# The refusal gives the kit by SwiftPM's id, which of a package reached by its path is its folder, lowercased: a worktree's
# own folder name, not cider-ui, which is the kit's name in its manifest and the name: the fixture gives the dependency.
kit=$(basename "$PWD" | tr '[:upper:]' '[:lower:]')
# TypedHTML's words for a class whose name it does not read.
unread="takes any text, and one put together or chosen at run time no lint can read in the source: write each class as a literal alone where the declared type is Class or [Class], as class: [\"card\"], let tone: Class = \"card\" or let tones: [Class] = [\"card\", \"wide\"]; a class chosen at run time is a switch over literals"
parts="ciderui's class or id, written by its parts alone"
wanted() { # <target>: each line its build is to refuse, as <path>:<line>: error: <words>
  case $1 in
    Site)
      printf '%s\n' \
        "$fixture/Sources/Site/Planted.swift:5: error: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton" \
        "$fixture/Sources/Site/Planted.swift:6: error: \"text-(--cui-c-text)\": reads ciderui's color variable directly: write text-body" \
        "$fixture/Sources/Shared/Skip.swift:6: error: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of Shared and use GlobalNav in a target that depends on CiderSite or CiderConsole, as Shared does not (Site depends on Shared, directly or through another target)" \
        "$fixture/Cards/Sources/Names/Headline.swift:5: error: \"cui-headline\": ciderui's class: take it out of Names and write TypeStyle.headline.class in a target that depends on CiderSite or CiderConsole, as Names does not (Site depends on Names, directly or through another target)"
      ;;
    Page)
      printf '%s\n' \
        "$fixture/Package.swift:$page: error: target Page depends on $kit, whose kit is checked by its CiderLint plugin: add .plugin(name: \"CiderLint\", package: \"$kit\") to its plugins: (or, where the manifest gives that dependency a name: of its own, that name as the package:)"
      ;;
    Shop)
      printf '%s\n' \
        "$fixture/Sources/Shared/Skip.swift:6: error: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of Shared and use GlobalNav in a target that depends on CiderSite or CiderConsole, as Shared does not (Shop depends on Shared, directly or through another target)" \
        "$fixture/Cards/Sources/Names/Headline.swift:5: error: \"cui-headline\": ciderui's class: take it out of Names and write TypeStyle.headline.class in a target that depends on CiderSite or CiderConsole, as Names does not (Shop depends on Names, directly or through another target)" \
        "$fixture/Sources/Badges/Badges.swift:6: error: \"cui-ribbon\": ciderui's class or id, written by its parts alone: take it out of Badges and use Ribbon in a target that depends on CiderSite or CiderConsole, as Badges does not (Shop depends on Badges, directly or through another target)"
      ;;
    StaleTests)
      printf '%s\n' \
        "$fixture/Tests/StaleTests/Absent.swift:3: error: \"cui-footer-links\": the kit renamed cui-footer cui-global-footer and writes no cui-global-footer-links: it writes cui-global-footer, cui-global-footer-content, cui-global-footer-copyright, cui-global-footer-legal under cui-global-footer: name one of them, or, where the test asserts it absent, delete that assertion, which can never fail, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
      ;;
    Spelt)
      printf '%s\n' \
        "$fixture/Sources/Spelt/Tones.swift:4: error: \"cui-prose\": $parts: use Prose" \
        "$fixture/Sources/Spelt/Tones.swift:5: error: \"cui-ribbon\": $parts: use Ribbon" \
        "$fixture/Sources/Spelt/Spelt.swift:14: error: \"cui-pill-button-full-width\": $parts: use PillButton" \
        "$fixture/Sources/Spelt/Spelt.swift:15: error: \"cui-skip\": $parts: use GlobalNav" \
        "$fixture/Sources/Spelt/Spelt.swift:16: error: \"cui-message\": $parts: use Message" \
        "$fixture/Sources/Spelt/Spelt.swift:17: error: \"cui-accordion\": $parts: use Accordion" \
        "$fixture/Sources/Spelt/Spelt.swift:18: error: \"cui-text-link\": $parts: use TextLink" \
        "$fixture/Sources/Spelt/Spelt.swift:24: error: \"cui-global-footer\": $parts: use GlobalFooter"
      ;;
    Made)
      printf '%s\n' \
        "$fixture/Sources/Made/Made.swift:12: error: Class(stringLiteral:) $unread" \
        "$fixture/Sources/Made/Made.swift:13: error: .init(stringLiteral:) $unread; where the value is of another type than Class, write that type's name before .init, as Status.init(stringLiteral:)" \
        "$fixture/Sources/Made/Made.swift:14: error: Class.init $unread" \
        "$fixture/Sources/Made/Made.swift:16: error: Class: a literal in \"\"\" may carry a name over the end of a line, so its name is not read: write it on one line, as \"card\""
      ;;
    *)
      echo "plugin: no lines are wanted of $1: write them in wanted() in scripts/plugin.sh" >&2
      return 1
      ;;
  esac
}
if [[ -z "$only" ]]; then
  if ! built=$(swift build --package-path "$fixture" --scratch-path .build/lint-fixture --target SiteTests 2>&1); then
    grep -E 'error|warning' <<<"$built" | cut -c1-400 >&2
    echo "plugin: the fixture's SiteTests failed, where a test target's kit class and marked planted name pass" >&2
    exit 1
  fi
  if ! built=$(swift build --package-path "$fixture" --scratch-path .build/lint-fixture --product Served 2>&1); then
    grep -E 'error|warning|undefined' <<<"$built" | cut -c1-400 >&2
    echo "plugin: the fixture's Served does not build, a site's program that imports no Foundation: mend the errors above; a symbol the linker finds undefined is one the kit calls, whose library the kit's target asks for in Package.swift, linkerSettings: [.linkedLibrary(\"<library>\", .when(platforms: [.linux]))]" >&2
    exit 1
  fi
fi
# The fixture's Package.resolved is git's, so the container builds the fixture on the pins macOS did; the lint read
# here is the kit's only where its TypedHTML pin is the kit's.
kits_pin=$(scripts/typedhtml-pin.sh Package.resolved)
fixtures_pin=$(scripts/typedhtml-pin.sh "$fixture/Package.resolved")
if [[ "$kits_pin" != "$fixtures_pin" ]]; then
  echo "plugin: the fixture resolved TypedHTML $fixtures_pin, the kit $kits_pin: bring the older one up, swift package update for the kit or swift package update --package-path $fixture for the fixture" >&2
  exit 1
fi
# One build a target: under Linux's SwiftPM a build stops at the first target that fails, before the next one's lint.
# SwiftPM writes the refusals and its progress to a stream each, which read as one would cut a line of many in two.
errors=$(mktemp)
trap 'rm -f "$errors"' EXIT
fails_on_its_lines() { # <target>: its build fails on each line wanted of it, and on nothing else
  local built out want line others
  if built=$(swift build --package-path "$fixture" --scratch-path .build/lint-fixture --target "$1" 2>"$errors"); then
    echo "plugin: the fixture's $1 built, where it holds a refusal" >&2
    exit 1
  fi
  out=$built$'\n'$(<"$errors")
  want=$(wanted "$1")
  want=$PWD/${want//$'\n'/$'\n'$PWD/}
  while read -r line; do
    grep -qxF -- "$line" <<<"$out" || {
      grep -E 'error|warning' <<<"$out" | cut -c1-400 >&2
      echo "plugin: no line \"$line\" in the build of the fixture's $1" >&2
      exit 1
    }
  done <<<"$want"
  others=$(grep -F ': error: ' <<<"$out" | grep -vxF -f <(echo "$want") | grep -v '^error: ' || true)
  if [[ -n "$others" ]]; then
    echo "$others" >&2
    echo "plugin: the build of the fixture's $1 failed on more than the lines this script wants, the ones above" >&2
    exit 1
  fi
}
if [[ -n "$only" ]]; then
  fails_on_its_lines "$only"
  lines=$(wanted "$only")
  count=$(grep -c . <<<"$lines")
  echo "plugin: the build of the fixture's $only failed on the $count lines wanted and on nothing else, and the fixture and the kit both pin TypedHTML $kits_pin; as $only was named, no other target was built and no other check made"
  exit 0
fi
for target in "${targets[@]}"; do fails_on_its_lines "$target"; done
# --tests is the first word or none, so no file is read by the rule for a test's beside one read by a site's.
lint=$(swift build --package-path "$fixture" --scratch-path .build/lint-fixture --show-bin-path)/ciderui-lint
clean=$fixture/Sources/Site/Clean.swift
refuses() { # <a word of the command line>...
  local status=0 said
  said=$("$lint" "$@" 2>&1) || status=$?
  if [[ "$status" != 2 || "$said" != "ciderui-lint: \"--"*"; call ciderui-lint ("* ]]; then
    echo "plugin: ciderui-lint $* exited $status and said \"$said\", where it is to name the word that is wrong, then its usage, and exit 2" >&2
    exit 1
  fi
}
refuses "$clean" --tests "$clean"
refuses --tests "$clean" --dependency Shared Shop "$clean"
# A copy, as a file of the checkout is not the script's to change; two folders deep, where the manifest's ../.. is the kit
# too. Its Reread takes no part of the kit, so the run builds the lint, TypedHTML and little else.
copy=.build/lint-reread
rm -rf "$copy"
cp -R "$fixture" "$copy"
reread() { swift build --package-path "$copy" --scratch-path .build/lint-reread-build --target Reread 2>&1; }
if ! built=$(reread); then
  grep -E 'error|warning' <<<"$built" | cut -c1-400 >&2
  echo "plugin: Reread of $copy, the fixture's copy, does not build, where neither it nor Later, which it depends on, holds a refusal, and Drawn, which it depends on too, has no Swift file: Plugins/CiderLint/plugin.swift is to leave such a one out" >&2
  exit 1
fi
printf 'public import TypedHTML\npublic let later: Class = "cui-skip"\n' >"$copy/Sources/Later/Later.swift"
if built=$(reread); then
  echo "plugin: Reread of $copy built again after Later, which it depends on, came to hold \"cui-skip\": the files Plugins/CiderLint/plugin.swift reads of the targets depended on are to be the command's inputFiles too" >&2
  exit 1
fi
if ! grep -qF "$PWD/$copy/Sources/Later/Later.swift:2: error: \"cui-skip\": " <<<"$built"; then
  grep -E 'error|warning' <<<"$built" | cut -c1-400 >&2
  echo "plugin: Reread of $copy failed on something else than the \"cui-skip\" written into Later.swift, its line 2" >&2
  exit 1
fi
# TypedHTML's lint takes no target whose name begins with "-", so a manifest without it stands in the copy for this check.
cat >"$copy/Package.swift" <<'MANIFEST'
// swift-tools-version: 6.2
import PackageDescription

let package = Package(
  name: "lint-fixture",
  platforms: [.macOS(.v15)],
  dependencies: [
    .package(name: "cider-ui", path: "../.."),
    .package(url: "https://github.com/at-least/typed-html.git", from: "0.22.0"),
  ],
  targets: [
    .target(
      name: "-Reread", dependencies: ["-Later"], path: "Sources/Reread",
      plugins: [.plugin(name: "CiderLint", package: "cider-ui")]),
    .target(
      name: "-Later", dependencies: [.product(name: "TypedHTML", package: "typed-html")],
      path: "Sources/Later"),
  ]
)
MANIFEST
printf 'import _Later\n\nlet reread = later\n' >"$copy/Sources/Reread/Reread.swift"
if built=$(swift build --package-path "$copy" --scratch-path .build/lint-reread-build 2>&1); then
  echo "plugin: $copy built with its targets named -Reread and -Later, where Later.swift holds \"cui-skip\"" >&2
  exit 1
fi
refused=$(grep -F "$PWD/$copy/Sources/Later/Later.swift:2: error: \"cui-skip\": " <<<"$built" || true)
if [[ "$refused" != *"(_Reread depends on _Later, "* ]]; then
  grep -E 'error|warning|^ciderui-lint' <<<"$built" | cut -c1-400 >&2
  echo "plugin: $copy with its targets named -Reread and -Later did not fail on the \"cui-skip\" of Later.swift, its line 2: Plugins/CiderLint/plugin.swift is to give ciderui-lint the module's name of a target whose own begins with \"-\"" >&2
  exit 1
fi
echo "plugin: the fixture's build failed on Planted.swift's cui- class and slot utility, the cui- names of Shared and Names, which Site and Shop depend on, and of Badges, which Shop does, Absent.swift's renamed class and Page's missing CiderLint alone, and on nothing of Mail, which does not take TypedHTML, or of Cards, which reaches the kit, both of which Shop depends on; the fixture and the kit both pin TypedHTML $kits_pin; each way Spelt writes a class of the kit's out and Made makes one was refused; SiteTests built, Served linked with no Foundation, and Reread built, which depends on Drawn, a target with no Swift file, and its lint ran again on a change of Later alone, whose class it refused, and refused too with the names of both targets begun with \"-\"; ciderui-lint refused --tests after a path and --dependency after --tests with its usage"
