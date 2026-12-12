#!/usr/bin/env bash
# Generated files are skipped: the generator's test compares them byte for byte with what it writes.
set -euo pipefail
cd "$(dirname "$0")/../.."
mode=${1:-}
files=()
while IFS= read -r f; do
  # a tracked file deleted on disk is still listed
  [ -e "$f" ] || continue
  case $f in *.generated.swift) ;; *) files+=("$f") ;; esac
done < <(git ls-files --cached --others --exclude-standard '*.swift')
case $mode in
  lint) xcrun swift-format lint --strict --parallel "${files[@]}" ;;
  format) xcrun swift-format format --in-place --parallel "${files[@]}" ;;
  *) echo "usage: swift/scripts/swift-format.sh lint|format" >&2; exit 2 ;;
esac
