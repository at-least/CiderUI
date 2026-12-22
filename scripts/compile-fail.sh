#!/usr/bin/env bash
# Decision 107. Each snippet's first error holds the text its first line names (an unavailable init's message is named
# without the init's labels, which every new parameter changes), and each snippet is a row of
# docs/compile-errors.md. Warnings are errors, as in a site's target that takes TypedHTML's lint plugin.
# Usage: scripts/compile-fail.sh [<fixture>]: every fixture, or the one of Tests/CompileFail/<fixture>.swift
# alone (its first error, the table's rows left unread).
set -euo pipefail
if (($# > 1)); then
  echo "compile-fail: ${*:2} after $1: call scripts/compile-fail.sh with one fixture's name, or with none for every fixture" >&2
  exit 2
fi
cd "$(dirname "$0")/.."
only=${1:-}
if [[ -n "$only" && ! -f "Tests/CompileFail/$only.swift" ]]; then
  echo "compile-fail: no fixture Tests/CompileFail/$only.swift: name a file of Tests/CompileFail without .swift" >&2
  exit 2
fi
for product in CiderSite CiderIcons CiderConsole CiderFonts; do
  if ! out=$(swift build --product "$product" 2>&1); then
    echo "$out" >&2
    echo "compile-fail: swift build --product $product failed: the kit does not build, its errors are above" >&2
    exit 1
  fi
done
bin=$(swift build --show-bin-path)
modules=$bin/Modules
[[ -d "$modules" ]] || modules=$bin
check() {
  snippet=$1
  want=$(head -n 1 "$snippet" | sed -n 's|^// error: ||p')
  if [[ -z "$want" ]]; then
    echo "$snippet: first line is not // error: <text>"
    return
  fi
  if got=$(swiftc -swift-version 6 -warnings-as-errors -typecheck -I "$modules" "$snippet" 2>&1); then
    echo "$snippet: compiled, want error: $want"
    return
  fi
  first=$(grep -m 1 'error: ' <<<"$got" || true)
  if ! grep -qF -- "$want" <<<"$first"; then
    # one line, one write: the checks run side by side and their lines are sorted
    echo "$snippet: want first error: $want; got: $first"
  fi
}
export -f check
export modules
if [[ -n "$only" ]]; then
  failure=$(check "Tests/CompileFail/$only.swift")
  if [[ -n "$failure" ]]; then
    echo "$failure" >&2
    exit 1
  fi
  echo "compile-fail: $only held"
  exit 0
fi
fixtures=(Tests/CompileFail/*.swift)
# the online processors, as macOS and Linux both answer it
cpus=$(getconf _NPROCESSORS_ONLN)
failures=$(printf '%s\0' "${fixtures[@]}" | xargs -0 -P "$cpus" -I {} bash -c 'check "$1"' _ {} | sort)
table=docs/compile-errors.md
# the first table's rows: | mistake | before | named |, where named is yes or no, before and now, a no now with its reason
rows=$(sed -n '/^| Mistake | Before | Named |$/,/^$/p' "$table" | tail -n +3)
for snippet in "${fixtures[@]}"; do
  name=$(basename "$snippet" .swift)
  grep -qE "^\| $name \| .+ \| ((yes|no) → yes|no → no: .+) \|$" <<<"$rows" ||
    failures+=$'\n'"$snippet: $table has no row | $name | <first error before, or same> | <yes or no> → <yes, or no: why it cannot> |"
done
names=$(awk -F ' [|] ' '{ sub(/^[|] /, "", $1); print $1 }' <<<"$rows")
while read -r name; do
  [[ -e "Tests/CompileFail/$name.swift" ]] || failures+=$'\n'"$table: row $name has no fixture"
done <<<"$names"
failures=${failures#$'\n'}
if [[ -n "$failures" ]]; then
  echo "$failures" >&2
  exit 1
fi
named=$(grep -c ' → yes |$' <<<"$rows")
echo "compile-fail: ${#fixtures[@]} refusals held, $named of them naming the fix, the others' reasons in $table"
