#!/usr/bin/env bash
# A failed swift test's output on stdin, the host's or the container's: every line but the passing tests' and XCTest's
# empty runs, so an issue keeps its ↳ lines (its comment and values) and a value's later lines.
set -euo pipefail
# grep's 1 is no line kept, which is no failure of the filter.
grep -vE "^(◇|✔)|^Test Suite 'All tests' |^	 Executed 0 tests" || [ $? -eq 1 ]
