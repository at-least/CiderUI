# What the gate's whole run on Linux runs in: Playwright's image, which scripts/pw.ts names by the same digest, so that
# the browsers step reads in the browsers and the fonts npm run pw does by hand, with Swift and node beside them.
FROM mcr.microsoft.com/playwright:v1.62.1-noble@sha256:dcc5531e97840b9b5e794f2814476b21571c5124a3fca2267d73041f56e7580e
# the container has no Docker, so npm run pw starts the browsers where it runs
ENV CIDERUI_IN_IMAGE=1
# what swift's own image for Ubuntu 24.04 installs beside the toolchain, then xz-utils for node's archive
RUN apt-get update -q && DEBIAN_FRONTEND=noninteractive apt-get install -qy --no-install-recommends \
    binutils ca-certificates curl git gnupg2 libc6-dev libcurl4-openssl-dev libedit2 libgcc-13-dev libncurses-dev \
    libpython3-dev libsqlite3-0 libstdc++-13-dev libxml2-dev libz3-dev pkg-config tzdata unzip xz-utils zlib1g-dev \
    && rm -rf /var/lib/apt/lists/*
# the gate's run of node's tests needs node 26, and the image's own is 24
RUN set -eu; \
    get() { curl -fsSL "$1" -o /tmp/got; echo "$2  /tmp/got" | sha256sum --check --quiet; }; \
    get https://download.swift.org/swift-6.4.3-release/ubuntu2404/swift-6.4.3-RELEASE/swift-6.4.3-RELEASE-ubuntu24.04.tar.gz \
      9456e95bcbf73849dde44c90e94c6e4f747f72b35f70891eb7ea8562a2aea202; \
    tar -xzf /tmp/got -C / --strip-components 1; \
    chmod -R o+r /usr/lib/swift; \
    get https://nodejs.org/dist/v26.13.0/node-v26.13.0-linux-x64.tar.xz \
      d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997; \
    tar -xJf /tmp/got -C /usr/local --strip-components 1 --exclude='*/*.md' --exclude='*/LICENSE'; \
    rm /tmp/got
