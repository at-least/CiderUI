// What -Reread depends on that takes TypedHTML and has no Swift file: ciderui-lint refuses a dependency of which it is given
// none, and the build of -Reread is not to fail for it.
#include "Drawn.h"

int drawn(void) { return 1; }
