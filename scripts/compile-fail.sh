#!/usr/bin/env bash
# Decision 107. Each snippet's first error holds the text its first line names (an unavailable init's message is named
# without the init's labels, which every new parameter changes), and each snippet is a row of
# docs/compile-errors.md. Warnings are errors, as in a site's target that takes TypedHTML's lint plugin.
# Each unavailable declaration of the kit that is written by hand is the one that some fixture's first error comes from, as
# the compiler's note beside the error gives its file and line: a call that another declaration refuses in the same words
# shows nothing of this one. Those of *.generated.swift are left out: `swift run generate` writes each kind of them in one
# place, for every part that has such a parameter (Sources/generate/Refusals.swift) or every served text (servedTextSource,
# in Sources/generate/Stylesheet.swift), and each kind has a fixture, of one part or one text.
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
  # the note of the first error, where a declaration of the kit's own refused the call: reached <file>:<line>
  awk '/^[^ ].*:[0-9]+:[0-9]+: error: / && errors++ { exit } { print }' <<<"$got" |
    sed -nE 's|^/.*/(Sources/Cider[^:]*:[0-9]+):[0-9]+: note: .* has been explicitly marked unavailable here$|reached \1|p'
  if ! grep -qF -- "$want" <<<"$first"; then
    # one line, one write: the checks run side by side and their lines are sorted
    echo "$snippet: want first error: $want; got: $first"
  fi
}
export -f check
export modules
if [[ -n "$only" ]]; then
  said=$(check "Tests/CompileFail/$only.swift")
  failure=$(sed '/^reached /d' <<<"$said")
  reached=$(sed -n 's/^reached //p' <<<"$said")
  if [[ -n "$failure" ]]; then
    echo "$failure" >&2
    exit 1
  fi
  echo "compile-fail: $only held${reached:+, refused by $reached}"
  exit 0
fi
fixtures=(Tests/CompileFail/*.swift)
# the online processors, as macOS and Linux both answer it
cpus=$(getconf _NPROCESSORS_ONLN)
said=$(printf '%s\0' "${fixtures[@]}" | xargs -0 -P "$cpus" -I {} bash -c 'check "$1"' _ {} | sort)
failures=$(sed '/^reached /d' <<<"$said")
found=$(find Sources/Cider* -name '*.swift' ! -name '*.generated.swift' | sort)
sources=()
while IFS= read -r source; do
  sources+=("$source")
done <<<"$found"
reached=$(sed -n 's/^reached //p' <<<"$said")
# A declaration begins on the line after its attribute's last, which ends with the attribute's parenthesis, and holds the
# lines up to the next one's: the note names the member where the attribute is its extension's.
declarations=$(awk '
  function end() { if (place != "") print (hit ? "reached" : "unreached"), place ": `" text "`"; place = "" }
  NR == FNR { reached[$0]; next }
  FNR == 1 { end(); attribute = 0; begins = 0 }
  begins { end(); place = FILENAME ":" FNR; text = $0; sub(/^ +/, "", text); hit = 0; begins = 0 }
  /\*, unavailable/ { attribute = 1 }
  attribute && /\)$/ { attribute = 0; begins = 1 }
  (FILENAME ":" FNR) in reached { hit = 1 }
  END { end() }
' - "${sources[@]}" <<<"$reached")
unreached=$(sed -n 's/^unreached //p' <<<"$declarations")
while IFS= read -r declaration; do
  [[ -z "$declaration" ]] || failures+=$'\n'"$declaration: no fixture's first error comes from this declaration: add Tests/CompileFail/<mistake>.swift, a call that it refuses under the first line // error: <its message>, and the row | <mistake> | <first error before, or same> | no → yes | to docs/compile-errors.md; where each call that it refuses has its first error, in the same words, from another declaration, delete this one's @available"
done <<<"$unreached"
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
written=$(wc -l <<<"$declarations")
echo "compile-fail: ${#fixtures[@]} refusals held, $named of them naming the fix, the others' reasons in $table; each of the $((written)) unavailable declarations written by hand is reached by one"
