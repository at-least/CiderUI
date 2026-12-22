globalThis.verify = async function verify(scale, tracking, weights, sample, families) {
  const { width, close } = await globalThis.openWidths(Object.keys(scale), weights, sample);
  const rows = [];
  for (const [size, [cut, ls]] of Object.entries(scale)) {
    for (const weight of weights) {
      const fams = {};
      for (const family of families) {
        fams[family] = width(family, size, weight, tracking[size]);
      }
      rows.push({ size: Number(size), weight, web: width(`"SF Pro ${cut}"`, size, weight, ls), fams });
    }
  }
  close();
  return { ua: navigator.userAgent, rows };
};
