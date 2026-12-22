#!/usr/bin/env bash
# Writes docs/go-last-names.txt: each word of the Go kit's code, in go-last and every commit before it (a line any
# of them added or removed), that a document Tests/SourceRulesTests/DocTests.swift reads holds, one a line, which
# that test reads as the Go names a document may cite in a sentence that says they are gone (decision 100). Run after a
# document cites a Go name the file lacks; a misspelt name is in no Go and stays refused.
set -euo pipefail
if (($# > 0)); then
  echo "go-last-names: no word $1 is known: call scripts/go-last-names.sh with none, and it writes docs/go-last-names.txt" >&2
  exit 2
fi
# one byte order on every machine: comm needs its two inputs sorted alike, and boss's and the mini's sort order
# words apart in their own locales (min_version and mini)
export LC_ALL=C
cd "$(dirname "$0")/.."
go=$(mktemp)
trap 'rm -f "$go"' EXIT
git log go-last --format= -p -- '*.go' | grep -E '^[-+]' | grep -vE '^(\+\+\+|---) ' |
  grep -oE '[A-Za-z0-9_]+' | sort -u >"$go"
cat DESIGN.md README.md AGENTS.md docs/comparison.md .claude/rules/*.md |
  grep -oE '[A-Za-z0-9_]+' | sort -u | comm -12 "$go" - >docs/go-last-names.txt
names=$(wc -l <docs/go-last-names.txt)
echo "go-last-names: $((names)) names written to docs/go-last-names.txt"
