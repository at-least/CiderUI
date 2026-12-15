#!/usr/bin/env bash
# Drops only passing tests' and empty runs' lines, so a failed issue keeps its ↳ lines and a value's later lines.
set -euo pipefail
# grep's 1 is no line kept, which is no failure of the filter.
grep -vE "^(◇|✔)|^Test Suite 'All tests' |^	 Executed 0 tests" || [[ $? -eq 1 ]]
