// Runs inside https://www.apple.com/ before each mode's script, where apple.com's own "SF Pro Text" and "SF Pro
// Display" webfonts are already declared: they are loaded at each size and weight, then `width` sets the sample in a
// font and gives its width.
globalThis.openWidths = async function openWidths(sizes, weights, sample) {
  // not document.fonts.ready: on apple.com it never settles in Safari 27 (some
  // of its icon faces stay loading); each face measured is loaded explicitly
  const faces = {};
  for (const family of ["SF Pro Text", "SF Pro Display"]) {
    for (const weight of weights) {
      for (const size of sizes) {
        const loaded = await document.fonts.load(`${weight} ${size}px "${family}"`, sample);
        if (!loaded.length || loaded.some((f) => f.status !== "loaded")) {
          throw new Error(`webfont not loaded: ${weight} ${size}px "${family}" gave ${loaded.length} faces`);
        }
        faces[`${family} ${weight}`] = loaded.map((f) => `${f.family} ${f.weight} ${f.status}`).join(", ");
      }
    }
  }
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:0;top:0;visibility:hidden";
  document.body.append(box);
  const width = (family, size, weight, ls) => {
    const span = document.createElement("span");
    span.textContent = sample;
    span.style.cssText =
      `font-family:${family};font-size:${size}px;font-weight:${weight};font-style:normal;` +
      `letter-spacing:${ls}em;word-spacing:0;white-space:nowrap;text-transform:none;font-variant:normal;` +
      "font-optical-sizing:auto;font-kerning:auto;font-feature-settings:normal;" +
      "font-variation-settings:normal;text-rendering:auto;font-synthesis:none";
    box.append(span);
    const w = span.getBoundingClientRect().width;
    span.remove();
    return w;
  };
  const close = () => {
    box.remove();
  };
  return { faces, width, close };
};
