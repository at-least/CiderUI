globalThis.measure = async function measure(sizes, weights, sample) {
  const { faces, width, close } = await globalThis.openWidths(sizes, weights, sample);
  const rows = [];
  for (const size of sizes) {
    for (const weight of weights) {
      rows.push({
        size,
        weight,
        text: width('"SF Pro Text"', size, weight, 0),
        display: width('"SF Pro Display"', size, weight, 0),
        sys: width("system-ui", size, weight, 0),
      });
    }
  }
  close();
  return { ua: navigator.userAgent, faces, rows };
};
