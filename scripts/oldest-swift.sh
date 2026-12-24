#!/usr/bin/env bash
# Decision 91. A site that takes the last commit of this checkout, as a site takes a released version, is built and run
# with the oldest Swift the kit takes: the four products, both lints' plugins with the tools they run, and README.md's
# example pages. The version is the one that Package.swift's first line names, read there, and a test holds README.md to
# it (readmePromisesTheOldestSwiftThatPackageSwiftNames). The checkout itself does not build with that Swift, as the
# warning group ExplicitSendable of its settings is of a later one, and SwiftPM leaves the warning settings of a package
# taken by its address out, so no such site meets that.
# It starts a container of swift:<that version>-noble by Docker and removes the container at the end; the image stays, so
# that a later run downloads nothing, and docker rmi removes it. Nothing is written in the checkout.
# .github/workflows/oldest-swift.yml runs it on each push to main, as the gate's container has no Docker to start one with.
set -euo pipefail
if (($# > 0)); then
  echo "oldest-swift: no word $1 is known: call scripts/oldest-swift.sh with none, and it builds a site on the last commit with the Swift that Package.swift's first line names" >&2
  exit 2
fi
cd "$(dirname "$0")/.."
folder=$(mktemp -d)
container=
trap 'rm -rf "$folder"; [[ -z $container ]] || docker rm -f "$container" >/dev/null' EXIT
changed=$(git status --porcelain)
[[ -z $changed ]] ||
  printf 'oldest-swift: not committed, so not in what is built:\n%s\n' "$changed"
revision=$(git rev-parse HEAD)
# All that the site is made of is read here, from the commit, as the kit it takes is.
committed=$folder/committed
mkdir "$committed"
git archive "$revision" Package.swift Tests/OldestSwift Tests/AcceptanceTests | tar -x -C "$committed"
first=$(head -n 1 "$committed/Package.swift")
[[ $first =~ ^//\ swift-tools-version:\ ([0-9]+\.[0-9]+)$ ]] || {
  echo "oldest-swift: the first line of Package.swift is \"$first\", not \"// swift-tools-version: <major>.<minor>\", which says the oldest Swift the kit takes: write it so" >&2
  exit 1
}
image=swift:${BASH_REMATCH[1]}-noble
typedhtml=$(grep -E '^ *\.package\(url: "[^"]*/typed-html\.git", ' "$committed/Package.swift") || {
  echo "oldest-swift: no line of Package.swift begins with .package(url: \"…/typed-html.git\", so the site cannot take the TypedHTML that the kit takes: write that dependency on a line of its own, or mend the pattern in this script" >&2
  exit 1
}
typedhtml=${typedhtml%,}
# a clone, as the .git of a worktree names a folder that the container has not
git clone --quiet --bare . "$folder/cider-ui"
site=$folder/site
mkdir -p "$site/Sources/Site"
cp "$committed"/Tests/OldestSwift/main.swift "$committed"/Tests/AcceptanceTests/Readme*Example.swift "$site/Sources/Site/"
files=("$site"/Sources/Site/*.swift)
# A target of one name of the kit's, which CiderLint is to refuse: its refusal is its own words in every Swift, where a
# line that says a lint ran is SwiftPM's, which one version writes and another does not. TypedHTML's lint is given the
# target as one of no stylesheet, as it would refuse the class for that, and a build may stop at either lint's refusal.
mkdir "$site/Sources/Planted"
printf 'import TypedHTML\n\nlet planted: Class = "cui-pill-button"\n' >"$site/Sources/Planted/Planted.swift"
echo '--unstyled Planted: never drawn, as CiderLint refuses its one class' >"$site/typedhtml-lint.txt"
refusal='/Planted.swift:3: error: "cui-pill-button": '"ciderui's class or id, written by its parts alone: use PillButton"
cat >"$site/Package.swift" <<MANIFEST
$first
import PackageDescription

let lints: [Target.PluginUsage] = [
  .plugin(name: "TypedHTMLLint", package: "typed-html"),
  .plugin(name: "CiderLint", package: "cider-ui"),
]

let package = Package(
  name: "site",
  platforms: [.macOS(.v15)],
  dependencies: [
    .package(url: "file:///given/cider-ui", revision: "$revision"),
$typedhtml,
  ],
  targets: [
    .executableTarget(
      name: "Site",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "CiderConsole", package: "cider-ui"),
        .product(name: "CiderIcons", package: "cider-ui"),
        .product(name: "CiderFonts", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: [.treatAllWarnings(as: .error)],
      plugins: lints),
    .target(
      name: "Planted",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: [.treatAllWarnings(as: .error)],
      plugins: lints),
  ]
)
MANIFEST
SECONDS=0
# git reads another user's repository, as the clone is to the container's root, only where a config names it safe, and the
# git that serves a clone reads that of a file alone
printf '[safe]\n\tdirectory = *\n' >"$folder/gitconfig"
container=$(docker run --detach --rm --init --volume "$folder:/given:ro" \
  --env GIT_CONFIG_GLOBAL=/given/gitconfig "$image" sleep 3600) || {
    echo "oldest-swift: docker run $image failed, as it says above: is Docker running, and is there an image of that Swift?" >&2
    exit 1
  }
echo "oldest-swift: $image started (${SECONDS}s, its download included where this machine had none)"
SECONDS=0
version=$(docker exec "$container" swift --version 2>&1) || {
  echo "oldest-swift: swift --version in $image failed saying \"$version\": mend what it says, or look at whether the container still runs (docker ps)" >&2
  exit 1
}
swift=$(grep -m 1 'Swift version' <<<"$version") || {
  echo "oldest-swift: swift --version in $image says \"$version\", which names no \"Swift version\": look at the image" >&2
  exit 1
}
echo "oldest-swift: building a site of README.md's examples with $swift, on the kit at $revision"
docker exec "$container" cp -R /given/site /site
# Both streams, as SwiftPM writes what the compiler refused on either, and at once, as the build takes its time.
docker exec "$container" swift build --package-path /site --product Site 2>&1 | tee "$folder/said" || {
  echo "oldest-swift: the site does not build with $swift (${SECONDS}s): mend the first error above; one in a file of the kit is in this checkout too, under the same path after checkouts/cider-ui/" >&2
  exit 1
}
# The lint's own summary, which names the target, as the kit's targets have one each too.
summary="^typedhtml-lint: ${#files[@]} files,.*; target Site builds"
grep -qE "$summary" "$folder/said" || {
  echo "oldest-swift: the site was built and no line of its build matches \"$summary\", so TypedHTML's lint did not read the site's ${#files[@]} files: look at TypedHTML's plugin, and at what the build says of it above" >&2
  exit 1
}
echo "oldest-swift: building the site's target Planted, which CiderLint is to refuse"
if docker exec "$container" swift build --package-path /site --target Planted >"$folder/refused" 2>&1; then
  cat "$folder/refused" >&2
  echo "oldest-swift: the site's target Planted was built, whose one class is the kit's cui-pill-button, so CiderLint did not read it with $swift: look at Plugins/CiderLint/plugin.swift" >&2
  exit 1
fi
told=$(grep -m 1 -F "$refusal" "$folder/refused") || {
  cat "$folder/refused" >&2
  echo "oldest-swift: the site's target Planted failed, as above, and not with \"$refusal\": mend the first error above, or, where CiderLint's words changed, write them in refusal= in this script" >&2
  exit 1
}
echo "oldest-swift: refused, in CiderLint's words: $told"
bin=$(docker exec "$container" swift build --package-path /site --show-bin-path)
got=$(docker exec "$container" "$bin/Site") || {
  code=$?
  echo "$got" >&2
  echo "oldest-swift: the site was built with $swift and its program exited $code: mend what it printed above" >&2
  exit 1
}
page='<!DOCTYPE html><html [^'$'\n'']*</html>'
[[ $got =~ ^$page$'\n'$page$ ]] || {
  echo "oldest-swift: the site built with $swift is to print its two pages, a line each, and printed:" >&2
  echo "$got" >&2
  echo "oldest-swift: mend what the line before the pages names, or Tests/OldestSwift/main.swift" >&2
  exit 1
}
# A part of each set, as a page of none is a page too.
for part in 'class="cui-text-field-input"' 'class="cui-console-table"'; do
  grep -qF "$part" <<<"$got" || {
    echo "oldest-swift: the pages built with $swift hold no $part, a part that README.md's examples write: mend the part, or name another here where the examples write it no more. They are:" >&2
    echo "$got" >&2
    exit 1
  }
done
echo "oldest-swift: a site that takes the kit builds with both lints, and runs, with $swift (${SECONDS}s)"
