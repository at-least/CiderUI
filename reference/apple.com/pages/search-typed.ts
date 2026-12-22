import { at, type Page, type Probe, pick } from "../spec.ts";
import { search } from "./search.ts";

// One key at a time (`type`), nothing sent: "i" (one character: the quick links), "p" (its service asked: one
// section), "h" (two sections), "o"; Backspace back to the field empty; "x" and "q" (two characters no name
// of its starts with); the clear button. An animation first seen within 20ms of the key is still held from a
// step before, a filled one staying among the document's. At 1600px alone: the rules of this motion have no
// width of their own (globalheader.css), its slide's distance aside. Read only.
export function searchTyped(): Page {
  const fly = "#globalnav-submenu-search";
  const steps: Pick<Probe, "name" | "type" | "click" | "pointer">[] = [
    { name: "i", type: ["i"] },
    { name: "ip", type: ["p"] },
    { name: "iph", type: ["h"] },
    { name: "ipho", type: ["o"] },
    { name: "iph.back", type: ["Backspace"] },
    { name: "ip.back", type: ["Backspace"] },
    { name: "i.back", type: ["Backspace"] },
    { name: "empty", type: ["Backspace"] },
    { name: "x", type: ["x"] },
    { name: "xq", type: ["q"] },
    { name: "cleared", click: fly + " .globalnav-searchfield-reset", pointer: at(200, 430) },
  ];
  const probes: Probe[] = pick(search().probes, "nav");
  for (const act of steps) {
    const name = act.name;
    probes.push(
      { ...act, animations: "#globalnav", select: "#globalnav .globalnav-search", props: ["display"] },
      {
        name: name + ".flyout",
        select: fly,
        props: ["height"],
        vars: ["--r-globalnav-flyout-height", "--r-globalnav-suggested-links-height"],
        box: true,
      },
      {
        name: name + ".results",
        select: fly + " .globalnav-searchresults",
        props: ["height"],
        sections: [".globalnav-searchresults-container", "data-analytics-region", ".globalnav-searchresults-list-item"],
        box: true,
      },
    );
    // no row to read where nothing may be suggested
    if (name !== "xq") {
      probes.push({
        name: name + ".row",
        select: fly + " .globalnav-searchresults-current .globalnav-searchresults-list-item",
        props: ["opacity", "transform", "animation-name"],
        keyframes: true,
      });
    }
  }
  return { ...search(), widths: [1600], probes };
}
