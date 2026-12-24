#!/usr/bin/env bash
# Decision 104: a site's target taking CiderLint fails its build on a cui- name and on a theme slot's utility, each
# line naming what to write, and on nothing else. TypedHTML decision 60: a target building with CiderSite that applies
# TypedHTMLLint without CiderLint fails at its name: line, as typedhtml-kit.txt names CiderLint. A target taking
# CiderLint fails on a cui- name in a target that takes TypedHTML, directly or through another target alone, and not the
# kit, and that it depends on, directly or not, at that file and line, and its lint runs again when that file alone
# changed. A target that reaches the kit is not read, nor one that does not take TypedHTML, and a test target reads its
# own files alone. A test target applying both builds with a cui- class the kit writes and a planted one on a marked
# line; one naming a class the kit renamed fails at it. A class of the kit's is refused in each way Spelt writes one out,
# by CiderLint, and Made makes one from text, by TypedHTMLLint, as no part looks for one; and so is the conformance of
# Class to ExpressibleByStringInterpolation, in a target depended on. A program that takes the kit's four products and
# imports no Foundation links, as nothing but the kit asks the linker for what the kit calls.
# Run by the gate's plugin step on each system.
set -euo pipefail
if (($# > 0)); then
  echo "plugin: no word $1 is known: call scripts/plugin.sh with none, and it builds every target of Tests/LintFixture" >&2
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
want=(
  "$fixture/Sources/Site/Planted.swift:2: error: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
  "$fixture/Sources/Site/Planted.swift:3: error: \"text-(--cui-c-text)\": reads ciderui's color variable directly: write text-body"
  "$fixture/Tests/StaleTests/Absent.swift:3: error: \"cui-footer-links\": the kit renamed cui-footer cui-global-footer (0.10.0) and writes no cui-global-footer-links: it writes cui-global-footer, cui-global-footer-content, cui-global-footer-copyright, cui-global-footer-directory, cui-global-footer-legal, cui-global-footer-list, cui-global-footer-section, cui-global-footer-title, cui-global-footer-toggle under cui-global-footer: name one of them, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
  "$fixture/Sources/Shared/Skip.swift:6: error: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of Shared and use GlobalNav in a target that depends on CiderSite or CiderConsole, as Shared does not (Shop depends on Shared, directly or through another target)"
  "$fixture/Cards/Sources/Names/Headline.swift:5: error: \"cui-headline\": ciderui's class: take it out of Names and write TypeStyle.headline.class in a target that depends on CiderSite or CiderConsole, as Names does not (Shop depends on Names, directly or through another target)"
  "$fixture/Sources/Badges/Badges.swift:6: error: \"cui-ribbon\": ciderui's class or id, written by its parts alone: take it out of Badges and use Ribbon in a target that depends on CiderSite or CiderConsole, as Badges does not (Shop depends on Badges, directly or through another target)"
  "$fixture/Package.swift:$page: error: target Page depends on $kit, whose kit is checked by its CiderLint plugin: add .plugin(name: \"CiderLint\", package: \"$kit\") to its plugins: (or, where the manifest gives that dependency a name: of its own, that name as the package:)"
  "$fixture/Sources/Spelt/Tones.swift:4: error: \"cui-prose\": $parts: use Prose"
  "$fixture/Sources/Spelt/Tones.swift:5: error: \"cui-ribbon\": $parts: use Ribbon"
  "$fixture/Sources/Spelt/Spelt.swift:14: error: \"cui-pill-button-full-width\": $parts: use PillButton"
  "$fixture/Sources/Spelt/Spelt.swift:15: error: \"cui-skip\": $parts: use GlobalNav"
  "$fixture/Sources/Spelt/Spelt.swift:16: error: \"cui-message\": $parts: use Message"
  "$fixture/Sources/Spelt/Spelt.swift:17: error: \"cui-accordion\": $parts: use Accordion"
  "$fixture/Sources/Spelt/Spelt.swift:18: error: \"cui-text-link\": $parts: use TextLink"
  "$fixture/Sources/Spelt/Spelt.swift:24: error: \"cui-global-footer\": $parts: use GlobalFooter"
  "$fixture/Sources/Made/Made.swift:12: error: Class(stringLiteral:) $unread"
  "$fixture/Sources/Made/Made.swift:13: error: .init(stringLiteral:) $unread; where the value is of another type than Class, write that type's name before .init, as Status.init(stringLiteral:)"
  "$fixture/Sources/Made/Made.swift:14: error: Class.init $unread"
  "$fixture/Sources/Made/Made.swift:16: error: Class: a literal in \"\"\" may carry a name over the end of a line, so its name is not read: write it on one line, as \"card\""
)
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
# The fixture's Package.resolved is git's, so the container builds the fixture on the pins macOS did; the lint read
# here is the kit's only where its TypedHTML pin is the kit's.
typedhtml() {
  local version pinned
  version=$(sed -n '/"identity" : "typed-html"/,/"version"/s/.*"version" : "\(.*\)".*/\1/p' "$1")
  if [[ -z "$version" ]]; then
    pinned=$(sed -n 's/.*"identity" : "\(.*\)".*/\1/p' "$1" | paste -sd ' ' -)
    echo "plugin: $1 pins no version of a package whose \"identity\" is typed-html (it pins: ${pinned:-none}): where one of those is TypedHTML, write that identity, as it stands there, in place of typed-html in the sed pattern of typedhtml() in scripts/plugin.sh; where none is, run swift package resolve --package-path $(dirname "$1")" >&2
    return 1
  fi
  echo "$version"
}
kit=$(typedhtml Package.resolved)
fixtures=$(typedhtml "$fixture/Package.resolved")
if [[ "$kit" != "$fixtures" ]]; then
  echo "plugin: the fixture resolved TypedHTML $fixtures, the kit $kit: bring the older one up, swift package update for the kit or swift package update --package-path $fixture for the fixture" >&2
  exit 1
fi
# One build a target: under Linux's SwiftPM a build stops at the first target that fails, before the next one's lint.
# SwiftPM writes the refusals and its progress to a stream each, which read as one would cut a line of many in two.
out=
errors=$(mktemp)
trap 'rm -f "$errors"' EXIT
for target in Site Page Shop StaleTests Spelt Made; do
  if built=$(swift build --package-path "$fixture" --scratch-path .build/lint-fixture --target "$target" 2>"$errors"); then
    echo "plugin: the fixture's $target built, where it holds a refusal" >&2
    exit 1
  fi
  out+=$built$'\n'$(<"$errors")$'\n'
done
for line in "${want[@]}"; do
  grep -qxF "$PWD/$line" <<<"$out" || {
    grep -E 'error|warning' <<<"$out" | cut -c1-400 >&2
    echo "plugin: no line \"$PWD/$line\" in the fixture's build" >&2
    exit 1
  }
done
others=$(grep -F ': error: ' <<<"$out" | grep -vxF -f <(for line in "${want[@]}"; do printf '%s/%s\n' "$PWD" "$line"; done) | grep -v '^error: ' || true)
if [[ -n "$others" ]]; then
  echo "$others" >&2
  echo "plugin: the fixture's build failed on more than the lines this script wants, the ones above" >&2
  exit 1
fi
# --tests is the first word or none, so no file is read by the rule for a test's beside one read by a site's.
lint=$(swift build --package-path "$fixture" --scratch-path .build/lint-fixture --show-bin-path)/ciderui-lint
clean=$fixture/Sources/Site/Clean.swift
refuses() { # <a word of the command line>...
  local status=0 said
  said=$("$lint" "$@" 2>&1) || status=$?
  if [[ "$status" != 2 || "$said" != "usage: "* ]]; then
    echo "plugin: ciderui-lint $* exited $status and said \"$said\", where it is to refuse the words with its usage and exit 2" >&2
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
  echo "plugin: Reread of $copy, the fixture's copy, does not build, where neither it nor Later, which it depends on, holds a refusal" >&2
  exit 1
fi
# The conformance is written here, as OneGate's standard takes no @retroactive in a file of the checkout.
cat >"$copy/Sources/Later/Later.swift" <<'LATER'
public import TypedHTML
public let later: Class = "cui-skip"
extension Class: @retroactive ExpressibleByStringInterpolation {}
LATER
if built=$(reread); then
  echo "plugin: Reread of $copy built again after Later, which it depends on, came to hold \"cui-skip\": the files Plugins/CiderLint/plugin.swift reads of the targets depended on are to be the command's inputFiles too" >&2
  exit 1
fi
for line in '2: error: "cui-skip": ' "3: error: extension Class: ExpressibleByStringInterpolation: a class with an interpolation has a name that stands nowhere in the source, where no lint reads it: delete the conformance and write each class as a literal, as class: [\"card\"]; a class chosen at run time is a switch over literals, as let width: Class = switch size { case .large: \"card-wide\"; case .small: \"card\" }"; do
  if ! grep -qF -- "$PWD/$copy/Sources/Later/Later.swift:$line" <<<"$built"; then
    grep -E 'error|warning' <<<"$built" | cut -c1-400 >&2
    echo "plugin: Reread of $copy, whose Later.swift came to hold \"cui-skip\" and the conformance of Class to ExpressibleByStringInterpolation, was not refused by Later.swift:$line" >&2
    exit 1
  fi
done
echo "plugin: the fixture's build failed on Planted.swift's cui- class and slot utility, the cui- names of Shared, Names and Badges, which Shop depends on, Absent.swift's renamed class and Page's missing CiderLint alone, and on nothing of Mail, which does not take TypedHTML; each way Spelt writes a class of the kit's out and Made makes one was refused; SiteTests built, Served linked with no Foundation, and Reread's lint ran again on a change of Later alone, whose class and whose conformance of Class to ExpressibleByStringInterpolation it refused; ciderui-lint refused --tests after a path and --dependency after --tests with its usage"
