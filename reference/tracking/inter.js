// Inter is added from its bytes.
globalThis.inter = async function inter(scale, tracking, weights, sample, fontBase64) {
  const bytes = Uint8Array.from(atob(fontBase64), (c) => c.charCodeAt(0));
  const face = new FontFace("cui-probe-inter", bytes.buffer, { weight: "100 900", style: "normal" });
  await face.load();
  if (face.status !== "loaded") {
    throw new Error(`Inter not loaded: ${face.status}`);
  }
  document.fonts.add(face);
  const { width, close } = await globalThis.openWidths(Object.keys(scale), weights, sample);
  const rows = [];
  for (const [size, [cut, ls]] of Object.entries(scale)) {
    for (const weight of weights) {
      rows.push({
        size: Number(size),
        weight,
        web: width(`"SF Pro ${cut}"`, size, weight, ls),
        web0: width(`"SF Pro ${cut}"`, size, weight, 0),
        inter: width("cui-probe-inter", size, weight, tracking[size]),
        inter0: width("cui-probe-inter", size, weight, 0),
      });
    }
  }
  close();
  return { ua: navigator.userAgent, rows };
};
