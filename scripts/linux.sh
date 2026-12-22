#!/usr/bin/env bash
# The products cross-compiled with the Static Linux SDK of this machine's Swift, for x86_64 and aarch64 musl. The gate
# runs it on Linux alone, where the Swift steps already built and tested the kit with the
# machine's own Swift.
set -euo pipefail
if (($# > 0)); then
  echo "linux: no word $1 is known: call scripts/linux.sh with none, and it cross-compiles every product for x86_64 and aarch64" >&2
  exit 2
fi
cd "$(dirname "$0")/.."
version=$(swift --version 2>&1 | sed -n 's/.*Swift version \([0-9][0-9.]*\).*/\1/p' | head -n 1)
# each Swift's SDK by its artifact bundle's sha256, as swift sdk install checks it
case $version in
  6.4.3) checksum=529e6982974de78793c8348c1459105a772f54b464a51edf074e5b9c4bfe7c73 ;;
  *)
    echo "linux: no Static Linux SDK is pinned for Swift ${version:-(none found by swift --version)}: add its artifact bundle's sha256 here, from https://www.swift.org/install/linux/" >&2
    exit 1
    ;;
esac
sdk=swift-$version-RELEASE_static-linux-0.1.0
installed=$(swift sdk list)
if ! grep -qx "$sdk" <<<"$installed"; then
  echo "linux: installing the Static Linux SDK $sdk"
  swift sdk install "https://download.swift.org/swift-$version-release/static-sdk/swift-$version-RELEASE/$sdk.artifactbundle.tar.gz" --checksum "$checksum"
fi
for arch in x86_64 aarch64; do
  for product in CiderSite CiderConsole CiderIcons CiderFonts; do
    # apart from .build, which holds the machine's own build
    swift build --swift-sdk "$arch-swift-linux-musl" --scratch-path .build/static-linux --product "$product" --quiet
  done
  echo "linux: CiderSite, CiderConsole, CiderIcons and CiderFonts build for $arch-swift-linux-musl with Swift $version"
done
