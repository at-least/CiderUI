#!/usr/bin/env bash
# The version of TypedHTML that a Package.resolved pins, on stdout. scripts/plugin.sh compares the kit's with its
# fixture's by it.
# Usage: scripts/typedhtml-pin.sh <Package.resolved>
set -euo pipefail
if (($# != 1)); then
  echo "typedhtml-pin: given $# words: call scripts/typedhtml-pin.sh with one Package.resolved" >&2
  exit 2
fi
version=$(sed -n '/"identity" : "typed-html"/,/"version"/s/.*"version" : "\(.*\)".*/\1/p' "$1")
if [[ -z "$version" ]]; then
  # the "-" is for macOS, whose paste takes no call without a file
  pinned=$(sed -n 's/.*"identity" : "\(.*\)".*/\1/p' "$1" | paste -sd ' ' -)
  echo "typedhtml-pin: $1 pins no version of a package whose \"identity\" is typed-html (it pins: ${pinned:-none}): where one of those is TypedHTML, write that identity, as it stands there, in place of typed-html in the sed pattern of scripts/typedhtml-pin.sh; where none is, run swift package resolve --package-path $(dirname "$1")" >&2
  exit 1
fi
echo "$version"
