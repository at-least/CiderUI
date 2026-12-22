globalThis.reader = async function reader(probes, handBack) {
  const name = (e) => {
    const cls = [...e.classList].slice(0, 3).join(" ");
    const role = e.getAttribute("role");
    return `${e.tagName.toLowerCase()}${cls ? ` {${cls}}` : ""}${role ? `[role=${role}]` : ""}`;
  };
  const find = (p) => {
    const root = p.shadow ? document.querySelector(p.shadow)?.shadowRoot : document;
    if (!root) {
      return null;
    }
    let all = [...root.querySelectorAll(p.select)].filter((e) => p.unseen === true || e.getClientRects().length > 0);
    if (p.text !== undefined) {
      all = all.filter((e) => e.textContent.trim() === p.text);
    }
    let el = all[p.nth ?? 0] ?? null;
    for (let i = 0; el && i < (p.up ?? 0); i++) {
      el = el.parentElement;
    }
    return el;
  };
  const read = {};
  for (const p of probes) {
    const el = find(p);
    if (!el) {
      read[p.name] = null;
      continue;
    }
    const cs = getComputedStyle(el, p.pseudo ?? null);
    const styles = {};
    for (const k of p.props) {
      styles[k] = cs.getPropertyValue(k);
    }
    const r = el.getBoundingClientRect();
    read[p.name] = {
      html: name(el),
      styles,
      ...(p.box ? { box: { width: Number(r.width.toFixed(3)), height: Number(r.height.toFixed(3)) } } : {}),
    };
  }
  return await handBack("probes", read, probes, reader);
};
