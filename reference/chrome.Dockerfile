# Playwright's image (scripts/pw.ts's, by digest) with Google Chrome beside its Chromium, for apple.com's probe of the
# pages Playwright's Chromium cannot play (tv.apple.com's trailers: Widevine; browser: "chrome" in the tv-player specs of
# reference/apple.com/pages/). Google's own package for the machine's architecture, dpkg's name for it amd64 or arm64, as
# Playwright's installer has no Chrome for Linux arm64. Chrome is the stable Google serves the day of the build, not
# pinned: a record names the one it read in. No context is read:
#
#	docker build -t ciderui-chrome - <reference/chrome.Dockerfile
#	docker run --rm --ipc=host -v "$PWD:/src/ciderui" -w /src/ciderui ciderui-chrome node reference/apple.com/probe.ts <page>
FROM mcr.microsoft.com/playwright:v1.62.1-noble@sha256:dcc5531e97840b9b5e794f2814476b21571c5124a3fca2267d73041f56e7580e
RUN wget -q -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_$(dpkg --print-architecture).deb \
    && apt-get update && apt-get install -y --no-install-recommends /tmp/chrome.deb && rm /tmp/chrome.deb
