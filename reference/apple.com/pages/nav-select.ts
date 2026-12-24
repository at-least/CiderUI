import { at, type Page } from "../spec.ts";

// apple.com's stylesheet sets user-select: none on #globalnav and on #globalnav .globalnav-list
// (globalheader.css), nowhere else in the nav, its search's field not excepted: read as each element computes
// it. At 1600px "ma" is typed into the field (nothing sent): its placeholder is gone if the field took the
// keys.
export function navSelect(): Page {
  const userSelect = ["user-select"];
  const field = "#globalnav-submenu-search .globalnav-searchfield-input";

  // the search is opened at 1600px, inside the nav and its list, whose user-select no opening changes
  const opened = ["search.field"];

  return {
    url: "https://www.apple.com/",
    widths: [1600, 390],
    waitMs: 2500,
    probes: [
      { name: "nav", select: "#globalnav", props: userSelect, afterClickOf: opened },
      { name: "list", select: "#globalnav .globalnav-list", props: userSelect, afterClickOf: opened },
      { name: "logo", select: "#globalnav .globalnav-link-apple", props: userSelect },
      { name: "link", select: "#globalnav .globalnav-item-mac .globalnav-link", props: userSelect },
      { name: "link-text", select: "#globalnav .globalnav-item-mac .globalnav-link-text", props: userSelect },
      { name: "bag", select: "#globalnav .globalnav-link-bag", props: userSelect },
      { name: "menutrigger", select: "#globalnav .globalnav-menutrigger-button", props: userSelect, widths: [390] },
      { name: "flyout", select: "#globalnav-submenu-link-mac", props: userSelect },
      { name: "page", select: "main", props: userSelect },
      { name: "footer", select: "#ac-globalfooter", props: userSelect },
      {
        name: "search.field",
        click: "#globalnav-menubutton-link-search",
        pointer: at(200, 430),
        select: field,
        props: userSelect,
        widths: [1600],
      },
      {
        name: "search.typed",
        type: ["m", "a"],
        typedMs: 1500,
        select: field,
        props: userSelect,
        matches: [":placeholder-shown"],
        widths: [1600],
      },
      {
        name: "search.field-phone",
        click: "#globalnav-menubutton-link-search",
        pointer: at(200, 850),
        select: field,
        props: userSelect,
        widths: [390],
      },
    ],
  };
}
