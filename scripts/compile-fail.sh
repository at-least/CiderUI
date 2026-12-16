#!/usr/bin/env bash
# Decision 107. Each snippet's first error holds the text its first line names (an unavailable init's message is named
# without the init's labels, which every new parameter changes), and each snippet is a row of
# docs/compile-errors.md. Warnings are errors, as in a site's target that takes TypedHTML's lint plugin.
# Usage: scripts/compile-fail.sh [<fixture>]: every fixture, or the one of Tests/CompileFail/<fixture>.swift
# alone (its first error, the table's rows left unread).
set -euo pipefail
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
  if got=$(xcrun swiftc -swift-version 6 -warnings-as-errors -typecheck -I "$modules" "$snippet" 2>&1); then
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
# the first table's rows: | mistake | code | before | now | named |
rows=$(sed -n '/^| Mistake | Code | Before | Now | Named |$/,/^$/p' "$table" | tail -n +3)
for snippet in "${fixtures[@]}"; do
  name=$(basename "$snippet" .swift)
  row=$(grep "^| $name |" <<<"$rows" || true)
  want=$(head -n 1 "$snippet" | sed -n 's|^// error: ||p')
  if [[ -z "$row" ]]; then
    failures+=$'\n'"$snippet: no row in $table"
    continue
  fi
  now=$(awk -F ' [|] ' '{ print ($4 == "same" ? $3 : $4) }' <<<"$row")
  grep -qF -- "$want" <<<"$now" || failures+=$'\n'"$table: $name's Now does not hold its fixture's error: $want"
done
names=$(awk -F ' [|] ' '{ sub(/^[|] /, "", $1); print $1 }' <<<"$rows")
while read -r name; do
  [[ -e "Tests/CompileFail/$name.swift" ]] || failures+=$'\n'"$table: row $name has no fixture"
done <<<"$names"
lines=$(wc -l <<<"$rows")
total=$((lines))
before=$(grep -c '| yes → ' <<<"$rows" || true)
after=$(grep -c ' → yes' <<<"$rows" || true)
grep -qF "Named the fix: $before of $total before, $after of $total now. The $((total - after)) left" "$table" ||
  failures+=$'\n'"$table: its counts are not its rows': write Named the fix: $before of $total before, $after of $total now. The $((total - after)) left"
failures=${failures#$'\n'}
if [[ -n "$failures" ]]; then
  echo "$failures" >&2
  exit 1
fi
echo "compile-fail: ${#fixtures[@]} refusals held"
