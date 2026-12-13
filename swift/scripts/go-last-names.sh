#!/usr/bin/env bash
# Writes swift/docs/go-last-names.txt: each word of the Go kit's code, in go-last and every commit before it (a line any
# of them added or removed), that a document swift/Tests/SourceRulesTests/DocTests.swift reads holds, one a line, which
# that test reads as the Go names a document may cite in a sentence that says they are gone (decision 100). Run after a
# document cites a Go name the file lacks; a misspelt name is in no Go and stays refused.
set -euo pipefail
cd "$(dirname "$0")/../.."
go=$(mktemp)
trap 'rm -f "$go"' EXIT
git log go-last --format= -p -- '*.go' | grep -E '^[-+]' | grep -vE '^(\+\+\+|---) ' |
  grep -oE '[A-Za-z0-9_]+' | sort -u >"$go"
cat DESIGN.md README.md AGENTS.md swift/docs/comparison.md .claude/rules/*.md |
  grep -oE '[A-Za-z0-9_]+' | sort -u | comm -12 "$go" - >swift/docs/go-last-names.txt
echo "go-last-names: $(wc -l <swift/docs/go-last-names.txt | tr -d ' ') names written to swift/docs/go-last-names.txt"
