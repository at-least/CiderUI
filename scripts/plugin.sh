#!/usr/bin/env bash
# Decision 104: a site's target taking CiderLint fails its build on a cui- name and on a theme slot's utility, each
# line naming what to write, and on nothing else. TypedHTML decision 60: a target building with CiderSite that applies
# TypedHTMLLint without CiderLint fails at its name: line, as typedhtml-kit.txt names CiderLint. Run by the gate's
# plugin step on each system. A target taking CiderLint fails on a cui- name in a target without the kit that it depends
# on, directly or not, at that file and line, and its lint runs again when that file alone changed. A fetched target is
# read where it takes TypedHTML; a target that reaches the kit is not, and a test target reads its own files alone. A
# test target applying both builds with a cui- class the kit writes and a planted one on a marked line; one naming a
# class the kit renamed fails at it. A program that takes the kit's four products and imports no Foundation links, as
# nothing but the kit asks the linker for what the kit calls.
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
want=(
  "$fixture/Sources/Site/Planted.swift:2: error: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
  "$fixture/Sources/Site/Planted.swift:3: error: \"text-(--cui-c-text)\": reads ciderui's color variable directly: write text-body"
  "$fixture/Tests/StaleTests/Absent.swift:3: error: \"cui-footer-links\": the kit renamed cui-footer cui-global-footer (0.10.0) and writes no cui-global-footer-links: it writes cui-global-footer, cui-global-footer-content, cui-global-footer-copyright, cui-global-footer-directory, cui-global-footer-legal, cui-global-footer-list, cui-global-footer-section, cui-global-footer-title, cui-global-footer-toggle under cui-global-footer: name one of them, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
  "$fixture/Sources/Shared/Skip.swift:6: error: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of Shared and use GlobalNav in a target that depends on ciderui, as Shared, which Shop depends on, does not"
  "$fixture/Sources/Names/Headline.swift:2: error: \"cui-headline\": ciderui's class: take it out of Names and write TypeStyle.headline.class in a target that depends on ciderui, as Names, which Shop depends on, does not"
  "$fixture/Package.swift:$page: error: target Page depends on $kit, whose kit is checked by its CiderLint plugin: add .plugin(name: \"CiderLint\", package: \"$kit\") to its plugins: (or, where the manifest gives that dependency a name: of its own, that name as the package:)"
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
out=
for target in Site Page Shop StaleTests; do
  if built=$(swift build --package-path "$fixture" --scratch-path .build/lint-fixture --target "$target" 2>&1); then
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
if [[ -n "$others" ]]; then
  echo "$others" >&2
  echo "plugin: the fixture's build failed on more than Planted.swift's two lines, Skip.swift's, Headline.swift's, Absent.swift's and Page's missing CiderLint" >&2
  exit 1
fi
# A copy, as a file of the checkout is not the script's to change; two folders deep, where the manifest's ../.. is the kit
# too. Its Reread takes no part of the kit, so the run builds the lint, TypedHTML and little else.
copy=.build/lint-reread
fetched=.build/lint-fetched
rm -rf "$copy" "$fetched"
cp -R "$fixture" "$copy"
# SwiftPM fetches a git repository alone. One commit of one date, so its hash moves with its files and nothing else.
cp -R "$fixture/Fetched" "$fetched"
git -C "$fetched" init --quiet
git -C "$fetched" add --all
GIT_AUTHOR_DATE="2026-01-01T00:00:00Z" GIT_COMMITTER_DATE="2026-01-01T00:00:00Z" \
  git -C "$fetched" -c user.name=fixture -c user.email=fixture@example.invalid -c commit.gpgsign=false commit --quiet --message fixture
git -C "$fetched" -c tag.gpgsign=false tag 1.0.0
depends() { # <product of the fetched package>: Reread of the copy depends on it from here on
  echo "package.targets.first { \$0.name == \"Reread\" }?.dependencies.append(.product(name: \"$1\", package: \"lint-fetched\"))" >>"$copy/Package.swift"
}
reread() { swift build --package-path "$copy" --scratch-path .build/lint-reread-build --target Reread 2>&1; }
refused() { # <what the build printed> <the line wanted>
  grep -qxF "$2" <<<"$1" || {
    grep -E 'error|warning' <<<"$1" | cut -c1-600 >&2
    echo "plugin: no line \"$2\" in the build of Reread of $copy, the fixture's copy" >&2
    exit 1
  }
}
echo "package.dependencies.append(.package(url: \"file://$PWD/$fetched\", from: \"1.0.0\"))" >>"$copy/Package.swift"
depends FetchedText
if ! built=$(reread); then
  grep -E 'error|warning' <<<"$built" | cut -c1-600 >&2
  echo "plugin: Reread of $copy, the fixture's copy, does not build, where Reread and Later hold no refusal, and FetchedText, a fetched target that does not take TypedHTML, is not read" >&2
  exit 1
fi
echo 'public let later = "cui-skip"' >"$copy/Sources/Later/Later.swift"
if built=$(reread); then
  echo "plugin: Reread of $copy built again after Later, which it depends on, came to hold \"cui-skip\": the files Plugins/CiderLint/plugin.swift lists of the targets depended on are to be the command's inputFiles too" >&2
  exit 1
fi
refused "$built" "$PWD/$copy/Sources/Later/Later.swift:1: error: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of Later and use GlobalNav in a target that depends on ciderui, as Later, which Reread depends on, does not"
depends FetchedClass
if built=$(reread); then
  echo "plugin: Reread of $copy built, where Later and FetchedClass, which it depends on, each hold \"cui-skip\"" >&2
  exit 1
fi
refused "$built" "$PWD/.build/lint-reread-build/checkouts/lint-fetched/Sources/FetchedClass/Skip.swift:4: error: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of FetchedClass and use GlobalNav in a target that depends on ciderui, as FetchedClass, which Reread depends on, does not; this file is SwiftPM's checkout of the package lint-fetched: change it in that package's own repository and take the version that has the change, or take away the dependency that brings FetchedClass to Reread"
echo "plugin: the fixture's build failed on Planted.swift's cui- class and slot utility, the cui- names of Shared and Names, which Shop depends on, Absent.swift's renamed class and Page's missing CiderLint alone; SiteTests built, Served linked with no Foundation, Reread's lint ran again on a change of Later alone, and of a fetched package it refused FetchedClass's cui- class and read nothing of FetchedText"
