// A path's <app> and <team> are filled from ids.json, outside the repository. A record holds the digest of each probe's
// fields (its readBy), so a field changed here fails asc.test.ts until its page is read again.

import type { Pseudo } from "../apple.com/spec.ts";

export interface Probe {
  readonly name: string;
  // a host whose shadow root select reads in
  readonly shadow?: string;
  readonly select: string;
  // trimmed
  readonly text?: string;
  // from 0, counting only shown elements unless unseen
  readonly nth?: number;
  readonly unseen?: true;
  readonly up?: number;
  readonly pseudo?: Pseudo;
  readonly props: readonly string[];
  readonly box?: true;
}

interface Tokens {
  readonly prefixes: readonly string[];
  // regular expressions
  readonly exclude: readonly string[];
}

export type Spec = {
  readonly path: string;
  // what a hand does in the window before the page is read, as an instruction: nothing else puts it so
  readonly byHand?: string;
  readonly width: 1920 | 1069 | 1068 | 1025 | 1024 | 1023 | 736 | 735 | 641 | 640 | 390;
} & (
  | { readonly probes: readonly [Probe, ...Probe[]]; readonly tokens?: never }
  | { readonly tokens: Tokens; readonly probes?: never }
);

const type = ["font-family", "font-size", "line-height", "font-weight", "letter-spacing", "color"];
const box = [
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-bottom",
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-bottom-width",
  "border-bottom-style",
  "border-bottom-color",
  "border-top-left-radius",
  "background-color",
  "box-shadow",
  "min-width",
  "min-height",
  "max-width",
];
const link = ["text-decoration-line", "text-decoration-color", "text-underline-offset"];
const text = ["display", "text-align", "white-space", "text-decoration-line", "cursor", "vertical-align", "opacity"];
const flex = ["display", "flex-direction", "flex-wrap", "align-items", "justify-content", "row-gap", "column-gap"];

const overview = "/apps/<app>/analytics/overview";
const sources = "/apps/<app>/analytics/acquisition/sources";
const inflight = "/apps/<app>/distribution/ios/version/inflight";
const builds = "/teams/<team>/apps/<app>/testflight/ios";

const analytics = ((): Spec => {
  const icon = ["width", "height", "fill", "color"];
  const item = [
    "height",
    "background-color",
    "border-top-left-radius",
    "padding-left",
    "padding-right",
    "column-gap",
    "color",
  ];
  const label = `span[class*="rt-Text--trim--cap-alphabetic"]`;
  const step = [
    "height",
    "background-color",
    "color",
    "border-top-left-radius",
    "border-top-right-radius",
    "border-bottom-left-radius",
    "border-bottom-right-radius",
    "padding-left",
    "padding-right",
    "margin-left",
    "border-left-width",
    "border-left-style",
    "border-left-color",
  ];
  const stop = ["stop-color", "stop-opacity"];
  return {
    path: overview,
    width: 1920,
    probes: [
      { name: "menu.current", select: `nav[class*="rt-DisplayList"] a[class*="rt-Item"]`, props: item, box: true },
      {
        name: "menu.current.label",
        select: `nav[class*="rt-DisplayList"] a[class*="rt-Item"] > div > div`,
        props: type,
        box: true,
      },
      { name: "menu.item", select: `nav[class*="rt-DisplayList"] a[class*="rt-Item"]`, nth: 1, props: item, box: true },
      {
        name: "menu.item.label",
        select: `nav[class*="rt-DisplayList"] a[class*="rt-Item"] > div > div`,
        nth: 1,
        props: type,
        box: true,
      },
      { name: "menu.icon", select: `nav[class*="rt-DisplayList"] a[class*="rt-Item"] svg`, props: icon, box: true },
      {
        name: "menu.rule",
        select: `nav[class*="rt-DisplayList"] hr`,
        props: [
          "height",
          "background-color",
          "border-top-style",
          "margin-top",
          "margin-bottom",
          "margin-left",
          "margin-right",
        ],
        box: true,
      },
      { name: "date.previous", select: `button:has(+ button > ${label})`, props: step, box: true },
      { name: "date.period", select: `button:has(> ${label})`, props: step, box: true },
      { name: "date.period.label", select: `button > ${label}`, props: type, box: true },
      { name: "date.next", select: `button:has(> ${label}) + button`, props: step, box: true },
      { name: "date.chevron", select: `button:has(+ button > ${label}) svg`, props: icon, box: true },
      { name: "card.title", select: `p[class*="rt-Text--textStyle--$bodyEmph"]`, props: type, box: true },
      {
        name: "card.info",
        select: `button[class*="rt-InfoSystemButton"]`,
        props: ["width", "height", "color", "background-color", "border-top-left-radius"],
        box: true,
      },
      { name: "card.info.icon", select: `button[class*="rt-InfoSystemButton"] svg`, props: icon, box: true },
      {
        name: "card.value",
        select: `h2[class*="rt-Text--textStyle--$h1PlusEmph"]`,
        props: [...type, "font-variant-numeric"],
        box: true,
      },
      { name: "card.change", select: `span[class*="rt-Text--textStyle--$h4Medium"]`, props: type, box: true },
      {
        name: "spark.area",
        select: "svg g.group.path path",
        props: ["fill", "fill-opacity", "opacity", "stroke"],
        box: true,
      },
      {
        name: "spark.line",
        select: "svg g.group.path path",
        nth: 1,
        props: ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity"],
        box: true,
      },
      { name: "spark.top", select: `linearGradient[id^="linear_"] stop`, unseen: true, props: stop },
      { name: "spark.bottom", select: `linearGradient[id^="linear_"] stop`, nth: 1, unseen: true, props: stop },
      {
        name: "chart.grid",
        select: "svg g > line",
        props: ["stroke", "stroke-width", "stroke-dasharray", "opacity"],
        box: true,
      },
      { name: "chart.y", select: "svg g.axis.y text", props: [...type, "fill", "text-anchor"], box: true },
      { name: "chart.x", select: "svg g.axis.x text", props: [...type, "fill", "text-anchor"], box: true },
      { name: "chart.bar", select: `svg path[fill*="lg_"]`, props: ["fill", "stroke", "opacity"], box: true },
      { name: "chart.bar.top", select: `linearGradient[id^="lg_"] stop`, unseen: true, props: stop },
      { name: "chart.bar.bottom", select: `linearGradient[id^="lg_"] stop`, nth: 1, unseen: true, props: stop },
      {
        name: "table.row",
        select: `table[class*="rt-Table"] tr`,
        props: ["height", "background-color", "border-bottom-width", "border-bottom-style", "border-bottom-color"],
        box: true,
      },
      {
        name: "table.cell",
        select: `table[class*="rt-Table"] td`,
        props: [
          "padding-top",
          "padding-right",
          "padding-bottom",
          "padding-left",
          "vertical-align",
          "text-align",
          "border-bottom-width",
          "border-bottom-style",
          "border-bottom-color",
        ],
        box: true,
      },
      { name: "table.text", select: `table[class*="rt-Table"] td p`, props: [...type, "text-align"], box: true },
      {
        name: "table.figure",
        select: `table[class*="rt-Table"] td p`,
        nth: 1,
        props: [...type, "text-align", "font-variant-numeric"],
        box: true,
      },
    ],
  };
})();

const analyticsPage = ((): Spec => {
  const item = [
    "height",
    "background-color",
    "border-top-left-radius",
    "padding-left",
    "padding-right",
    "column-gap",
    "color",
    "opacity",
    "cursor",
  ];
  const label = "> div > div";
  const open = `[class*="rt-DisclosureGroup--state--open"] > a[class*="rt-Item--effect--default"]`;
  return {
    path: overview,
    width: 1920,
    probes: [
      {
        name: "card",
        select: `a:has(p[class*="rt-Text--textStyle--$bodyEmph"])`,
        props: [...box, "overflow"],
        box: true,
      },
      {
        name: "section.heading",
        select: `p[class*="rt-Text--textStyle--$h4Emph"]`,
        props: [...type, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "section.link",
        select: `a[class*="rt-Link--variant--inline"]`,
        props: [...type, ...link, "cursor"],
        box: true,
      },
      {
        name: "menu",
        select: `nav[class*="rt-DisplayList--variant--menu"]`,
        props: [...box, "row-gap", "display"],
        box: true,
      },
      { name: "group.button", select: `button[class*="rt-Item"]`, props: item, box: true },
      { name: "group.button.label", select: `button[class*="rt-Item"] ${label}`, props: type, box: true },
      {
        name: "group.chevron",
        select: `button[class*="rt-Item"] svg`,
        props: ["width", "height", "color", "fill", "transform"],
        box: true,
      },
      { name: "group.item", select: open, props: item, box: true },
      {
        name: "group.item.label",
        select: `${open} ${label}`,
        props: [...type, "margin-left", "padding-left"],
        box: true,
      },
      { name: "item.disabled", select: `a[class*="rt-Item--effect--disabled"]`, props: item, box: true },
      { name: "item.disabled.label", select: `a[class*="rt-Item--effect--disabled"] ${label}`, props: type, box: true },
    ],
  };
})();

const apps = ((): Spec => {
  const bar = [
    "height",
    "position",
    "top",
    "z-index",
    "background-color",
    "border-bottom-width",
    "border-bottom-style",
    "border-bottom-color",
    "box-shadow",
    "backdrop-filter",
  ];
  const icon = ["width", "height", "fill", "color"];
  const banner = `div:has(> button[class*="Banner__DismissButtonWrapper"])`;
  const navLink = [...type, ...link, "padding-bottom", "border-bottom-width", "border-bottom-color"];
  return {
    path: "/apps",
    width: 1920,
    probes: [
      { name: "page", select: "html", props: ["background-color", "color-scheme"] },
      {
        name: "nav",
        shadow: "amp-nav",
        select: "header.primary-header",
        props: [...bar, "padding-left", "padding-right"],
        box: true,
      },
      {
        name: "nav.content",
        shadow: "amp-nav",
        select: ".primary-header-content",
        props: ["max-width", "padding-left", "padding-right", "display", "align-items", "justify-content"],
        box: true,
      },
      { name: "nav.logo", shadow: "amp-nav", select: ".logo", props: ["width", "height", "color"], box: true },
      { name: "nav.link", shadow: "amp-nav", select: ".primary-nav a", nth: 1, props: navLink, box: true },
      { name: "nav.current", shadow: "amp-nav", select: ".primary-nav a.active-item", props: navLink, box: true },
      {
        name: "header",
        select: `[class*="Sticky__StickyWrapper"]`,
        props: ["position", "top", "z-index", "background-color", "padding-top", "padding-bottom"],
        box: true,
      },
      {
        name: "title",
        select: `[class*="Sticky__StickyWrapper"] h2`,
        props: [...type, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "add.icon",
        select: `[class*="Sticky__StickyWrapper"] button[class*="Link-sc"] svg`,
        props: icon,
        box: true,
      },
      {
        name: "filter",
        select: `button[class*="Link-sc"]`,
        text: "All Statuses",
        props: [...type, ...link, "padding-top", "padding-right", "padding-bottom", "padding-left", "cursor"],
        box: true,
      },
      {
        name: "rule",
        select: `[class*="Sticky__StickyWrapper"] hr`,
        props: [
          "height",
          "border-top-width",
          "border-top-style",
          "border-top-color",
          "background-color",
          "margin-top",
          "margin-bottom",
        ],
        box: true,
      },
      { name: "banner", select: banner, props: [...box, "display", "align-items", "column-gap"], box: true },
      { name: "banner.icon", select: `${banner} svg.glyph-box`, props: icon, box: true },
      { name: "banner.title", select: `${banner} p`, props: [...type, "margin-top", "margin-bottom"], box: true },
      {
        name: "banner.text",
        select: `${banner} p`,
        nth: 1,
        props: [...type, "margin-top", "margin-bottom"],
        box: true,
      },
      { name: "banner.link", select: `${banner} p a`, props: [...type, ...link] },
      {
        name: "banner.dismiss",
        select: `button[class*="Banner__DismissButtonWrapper"]`,
        props: ["position", "top", "right", "width", "height", "cursor"],
        box: true,
      },
      {
        name: "banner.dismiss.icon",
        select: `button[class*="Banner__DismissButtonWrapper"] svg`,
        props: icon,
        box: true,
      },
      {
        name: "banner.info",
        select: banner,
        nth: 1,
        props: [...box, "display", "align-items", "column-gap"],
        box: true,
      },
      { name: "banner.info.icon", select: `${banner} > svg`, props: icon, box: true },
      {
        name: "banner.info.dismiss.icon",
        select: `button[class*="Banner__DismissButtonWrapper"] svg`,
        nth: 1,
        props: icon,
      },
      {
        name: "app.icon",
        select: `[role=grid] a[class*="Link-sc"]`,
        props: ["width", "height", "border-top-left-radius", "box-shadow", "overflow"],
        box: true,
      },
      {
        name: "app.name",
        select: `[role=grid] p[class*="Text__BaseText"]`,
        props: [...type, "margin-top", "margin-bottom"],
        box: true,
      },
      { name: "app.status", select: `[role=grid] ul[class*="List__BaseList"] a`, props: [...type, ...link], box: true },
      {
        name: "app.status.icon",
        select: `[role=grid] ul[class*="List__BaseList"] svg`,
        props: [...icon, "margin-right", "vertical-align"],
        box: true,
      },
    ],
  };
})();

const button: Spec = {
  path: sources,
  width: 1920,
  probes: [
    {
      name: "button",
      select: `button[class*="rt-Button--variant--gray"]`,
      props: [
        ...type,
        ...box,
        ...text,
        "height",
        "column-gap",
        "border-top-right-radius",
        "border-bottom-left-radius",
        "outline-style",
        "transition-property",
        "transition-duration",
      ],
      box: true,
    },
  ],
};

// read off the root as the page computes it: the tokens spec names no ControlRow
const controlrow: Spec = {
  path: overview,
  width: 1920,
  probes: [
    {
      name: "root",
      select: "html",
      props: ["sm", "md", "lg", "xl"].flatMap((size) => [
        `--tb-component-ControlRow-anatomy-Button-variant-controlSize-${size}-marginRight`,
        `--tb-component-ControlRow-anatomy-Button-variant-controlSize-${size}-plainBackedMarginRight`,
        `--tb-component-ControlRow-anatomy-Section-variant-controlSize-${size}-marginRight`,
      ]),
    },
  ],
};

const cell = [
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "vertical-align",
  "text-align",
  "background-color",
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-bottom-width",
  "border-bottom-style",
  "border-bottom-color",
];
const tableRow = [
  "height",
  "background-color",
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-bottom-width",
  "border-bottom-style",
  "border-bottom-color",
];

const crashes: Spec = {
  path: "/teams/<team>/apps/<app>/testflight/crashes",
  width: 1920,
  probes: [
    { name: "head.cell", select: "thead th", props: [...cell, "height"], box: true },
    {
      name: "head.label",
      select: `thead th span[class*="Text__BaseText"]`,
      props: [...type, "text-transform"],
      box: true,
    },
    { name: "row", select: "tbody tr", props: tableRow, box: true },
    { name: "empty.cell", select: "tbody td", props: [...cell, "height"], box: true },
    {
      name: "empty",
      select: "tbody td > div",
      props: ["padding-top", "padding-right", "padding-bottom", "padding-left", "text-align", "background-color"],
      box: true,
    },
    { name: "empty.text", select: "tbody td p", props: [...type, "text-align"], box: true },
  ],
};

// the app's icon is a div drawn by its background image, inside a box of its size
const head = ((): Spec => {
  const room = [...box, "height", "margin-left", "margin-right"];
  return {
    path: overview,
    width: 1920,
    probes: [
      { name: "head", select: "nav.sub-nav-container", up: 2, props: [...room, ...flex], box: true },
      { name: "head.wrap", select: "nav.sub-nav-container", up: 3, props: [...room, ...flex], box: true },
      { name: "head.wrap.outer", select: "nav.sub-nav-container", up: 4, props: [...room, ...flex], box: true },
      { name: "head.name", select: "div.dd-container", props: [...room, ...flex], box: true },
      {
        name: "head.name.button",
        select: "div.dd-container [role=button]",
        props: [...room, ...flex, "cursor"],
        box: true,
      },
      {
        name: "head.name.text",
        select: "div.dd-container [role=button] span",
        props: [...type, "margin-left", "margin-right", "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "head.name.icon",
        select: `div.dd-container [role=button] div[class*="Box-sc"]`,
        nth: 1,
        props: ["width", "height", "border-top-left-radius", "margin-left", "margin-right"],
        box: true,
      },
      {
        name: "head.name.chevron",
        select: "div.dd-container svg",
        props: ["width", "height", "color", "fill", "margin-left", "margin-right"],
        box: true,
      },
      { name: "head.tabs", select: "nav.sub-nav-container", props: [...room, ...flex], box: true },
      { name: "head.tab", select: "ul.sub-nav-links > li", props: room, box: true },
      { name: "head.tab.link", select: "ul.sub-nav-links a", props: [...type, ...room], box: true },
      { name: "head.tab.current", select: "ul.sub-nav-links a", nth: 1, props: [...type, ...room], box: true },
      { name: "content", select: `article[class*="rt-Content"]`, props: room, box: true },
      {
        name: "section.head",
        select: `div:has(> p[class*="rt-Text--textStyle--$h4Emph"])`,
        props: [...room, ...flex],
        box: true,
      },
      {
        name: "section.title",
        select: `p[class*="rt-Text--textStyle--$h4Emph"]`,
        props: [...type, "margin-top", "margin-bottom"],
        box: true,
      },
    ],
  };
})();

const hoverButton: Spec = {
  path: sources,
  byHand: "rest the pointer on a gray button",
  width: 1920,
  probes: [
    {
      name: "button",
      select: `button[class*="rt-Button--variant--gray"]:hover`,
      props: ["background-color", "color", "cursor", "opacity"],
      box: true,
    },
  ],
};

const hoverDate: Spec = {
  path: overview,
  byHand: "rest the pointer on the date control",
  width: 1920,
  probes: [
    {
      name: "date.period",
      select: `button:hover:has(> span[class*="rt-Text--trim--cap-alphabetic"])`,
      props: ["background-color", "color", "opacity", "cursor", "filter"],
      box: true,
    },
  ],
};

const hoverLink: Spec = {
  path: overview,
  byHand: "rest the pointer on a section's See All link",
  width: 1920,
  probes: [
    {
      name: "section.link",
      select: `a[class*="rt-Link--variant--inline"]:hover`,
      props: ["color", ...link, "opacity", "cursor"],
      box: true,
    },
  ],
};

const hoverMenu: Spec = {
  path: overview,
  byHand: "rest the pointer on an item of the side menu that is not the current one",
  width: 1920,
  probes: [
    {
      name: "menu.item",
      select: `nav[class*="rt-DisplayList"] a[class*="rt-Item--effect--hover"]`,
      props: [
        "height",
        "background-color",
        "border-top-left-radius",
        "padding-left",
        "padding-right",
        "color",
        "cursor",
      ],
      box: true,
    },
    {
      name: "menu.item.label",
      select: `nav[class*="rt-DisplayList"] a[class*="rt-Item--effect--hover"] > div > div`,
      props: ["color", "font-weight"],
      box: true,
    },
  ],
};

const hoverRow: Spec = {
  path: overview,
  byHand: "rest the pointer on a row of the table",
  width: 1920,
  probes: [
    {
      name: "table.row",
      select: `table[class*="rt-Table"] tr:hover`,
      props: ["background-color", "border-bottom-color", "cursor"],
      box: true,
    },
    {
      name: "table.cell",
      select: `table[class*="rt-Table"] tr:hover td`,
      props: ["background-color", "color", "border-bottom-color"],
      box: true,
    },
  ],
};

const media = ((): Spec => {
  const thumb = [
    "border-top-left-radius",
    "border-top-width",
    "border-top-style",
    "background-color",
    "object-fit",
    "cursor",
    "box-shadow",
  ];
  return {
    path: inflight,
    byHand: "click the App Previews and Screenshots tab",
    width: 1920,
    probes: [
      { name: "thumb.img", select: `img[class*="Img-sc"]`, props: thumb, box: true },
      { name: "thumb.frame", select: `img[class*="Img-sc"]`, up: 1, props: thumb, box: true },
      {
        name: "thumb.item",
        select: `img[class*="Img-sc"]`,
        up: 3,
        props: ["margin-left", "margin-right", "cursor"],
        box: true,
      },
      { name: "thumb.row", select: `img[class*="Img-sc"]`, up: 5, props: ["display", "margin-top", "gap"] },
    ],
  };
})();

const testflight = ((): Spec => {
  const icon = ["width", "height", "fill", "color"];
  const tab = [
    ...type,
    ...link,
    "padding-left",
    "padding-right",
    "border-bottom-width",
    "border-bottom-style",
    "border-bottom-color",
  ];
  const sideLink = [...type, ...link, "padding-left", "padding-right", "height"];
  const sideRow = ["background-color", "border-top-left-radius", "height", "margin-bottom"];
  return {
    path: builds,
    width: 1920,
    probes: [
      {
        name: "tabs",
        select: "nav.sub-nav-container",
        props: ["height", "border-bottom-width", "border-bottom-style", "border-bottom-color"],
        box: true,
      },
      { name: "tabs.link", select: "nav.sub-nav-container a", props: tab, box: true },
      { name: "tabs.current", select: "nav.sub-nav-container a", nth: 2, props: tab, box: true },
      { name: "sidebar", select: "[role=navigation]", props: ["width", "padding-right"], box: true },
      { name: "sidebar.heading", select: "[role=navigation] h2 span", props: type, box: true },
      { name: "sidebar.link", select: "[role=navigation] a:not([aria-current])", props: sideLink, box: true },
      {
        name: "sidebar.link.row",
        select: "[role=navigation] li:has(> a:not([aria-current]))",
        props: sideRow,
        box: true,
      },
      { name: "sidebar.current", select: "[role=navigation] a[aria-current]", props: sideLink, box: true },
      { name: "sidebar.current.row", select: "[role=navigation] li:has(> a[aria-current])", props: sideRow, box: true },
      {
        name: "sidebar.rule",
        select: "[role=navigation] hr",
        props: ["height", "background-color", "border-top-style", "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "title",
        select: "h2:not([role=navigation] h2)",
        props: [...type, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "group",
        select: "button[type=button][aria-expanded=true]",
        props: [...box, "height", "display", "align-items", "column-gap"],
        box: true,
      },
      {
        name: "group.chevron",
        select: "button[type=button][aria-expanded=true] svg",
        props: [...icon, "transform"],
        box: true,
      },
      {
        name: "group.title",
        select: "button[type=button][aria-expanded=true] h3",
        props: [...type, "margin-left"],
        box: true,
      },
      {
        name: "table",
        select: "table[role=grid]",
        props: ["border-collapse", "background-color", "margin-top", "margin-left", ...type],
        box: true,
      },
      { name: "head", select: "thead tr", props: tableRow, box: true },
      { name: "head.cell", select: "thead th", props: [...cell, "height"], box: true },
      {
        name: "head.label",
        select: `thead th span[class*="Text__BaseText"]`,
        props: [...type, "text-transform"],
        box: true,
      },
      { name: "row", select: "tbody tr", props: tableRow, box: true },
      { name: "cell", select: "tbody td[role=gridcell]", props: [...cell, ...type], box: true },
      { name: "cell.first", select: "tbody td[role=rowheader]", props: [...cell, ...type], box: true },
      { name: "build.link", select: `tbody td[role=rowheader] span[class*="Link-sc"]`, props: [...type, ...link] },
      {
        name: "status.icon",
        select: `tbody td[role=gridcell] svg[class*="SvgIcon"]`,
        props: [...icon, "margin-right", "vertical-align"],
        box: true,
      },
      {
        name: "status.word",
        select: `tbody td[role=gridcell] svg[class*="SvgIcon"] + span`,
        props: [...type, "margin-left"],
        box: true,
      },
      {
        name: "status.line",
        select: `tbody td[role=gridcell] span[class*="Text__BaseText"]`,
        nth: 1,
        props: [...type, "display", "margin-top"],
        box: true,
      },
      { name: "count", select: "tbody tr td:nth-child(5) p", props: [...type, "text-align"], box: true },
      { name: "info.icon", select: `tbody button[class*="Link-sc"] svg`, props: icon, box: true },
    ],
  };
})();

// the builds page at a phone's width, where App Store Connect writes no table: each build is a row of its own (role
// row) holding its title over a rule and a description list of the columns' labels and values
const testflightNarrow = ((): Spec => {
  const row = "[role=grid] [role=row]";
  const edges = [
    "border-top-width",
    "border-top-style",
    "border-top-color",
    "border-bottom-width",
    "border-bottom-style",
    "border-bottom-color",
  ];
  return {
    path: builds,
    width: 390,
    probes: [
      { name: "grid", select: "[role=grid]", props: ["display"], box: true },
      {
        name: "row",
        select: row,
        props: [
          "display",
          "padding-top",
          "padding-right",
          "padding-bottom",
          "padding-left",
          "background-color",
          ...edges,
        ],
        box: true,
      },
      { name: "title", select: `${row} h5`, props: [...type, "margin-bottom"], box: true },
      {
        name: "title.rule",
        select: `${row} h5`,
        pseudo: "::after",
        props: ["content", "display", "height", "margin-top", "background-color"],
      },
      { name: "title.link", select: `${row} h5 span[class*="Link-sc"]`, props: [...type, ...link] },
      {
        name: "list",
        select: `${row} dl`,
        props: ["display", "grid-template-columns", "column-gap", "row-gap", "align-items"],
        box: true,
      },
      { name: "label", select: `${row} dt`, props: [...type, "text-transform", "text-align", "margin-top"], box: true },
      { name: "value", select: `${row} dd`, props: [...type, "text-align", "margin-top"], box: true },
      { name: "value.text", select: `${row} dd p`, props: [...type, "text-align"], box: true },
    ],
  };
})();

// the analytics page each side of the toolkit's steps and of the older look's (735px, 1068px), each read in a window of
// its width loaded at it (its Content takes its step once, at load): its page's room (Content's padding: sm to 640px,
// md to 1024px, lg past), its sidebar (beside the page from 1024px; below, its column hidden, display none one up, and
// the page's title a menu) and the page scale's text (a crash list's version, the toolkit's mobile body to 640px)
function overviewAt(width: 1069 | 1068 | 1025 | 1024 | 1023 | 736 | 735 | 641 | 640): Spec {
  const sidebar = `nav[class*="rt-DisplayList"]`;
  return {
    path: overview,
    width,
    probes: [
      { name: "content", select: `article[class*="rt-Content"]`, props: ["padding-left", "padding-right"], box: true },
      { name: "sidebar", select: sidebar, unseen: true, props: ["display"], box: true },
      { name: "sidebar.column", select: sidebar, unseen: true, up: 1, props: ["display"], box: true },
      { name: "text", select: `p[class*="rt-Text"].primaryTarget`, props: type, box: true },
    ],
  };
}

// the builds page each side of its stacking: a table from 736px, a block of rows to 735px (testflight-narrow's)
function testflightAt(width: 736 | 735): Spec {
  return {
    path: builds,
    width,
    probes: [
      { name: "grid", select: "[role=grid]", props: ["display"], box: true },
      { name: "row", select: "[role=grid] [role=row]", props: ["display", "padding-top", "padding-bottom"], box: true },
    ],
  };
}

// the toolkit loads on an app's analytics pages alone. The dark side of a console color is its light role's step of
// the dark palette, so the light palette names the step and the dark one gives the value. Radio and Alert are read
// for the choice and the toast, which decision 36 removed.
const tokens: Spec = {
  path: overview,
  width: 1920,
  tokens: {
    prefixes: [
      "--tb-meta-",
      "--tb-typography-",
      "--tb-fontSize-",
      "--tb-fontWeight-",
      "--tb-fontFamily-",
      "--tb-lineHeights-",
      "--tb-space-",
      "--tb-size-",
      "--tb-radius-",
      "--tb-border-",
      "--tb-boxShadow-",
      "--tb-timingFunctions-",
      "--tb-breakpoint-",
      "--tb-color-role-",
      "--tb-color-palette-",
      "--tb-color-system-",
      "--tb-color-effect-",
      "--tb-color-v2-",
      "--tb-color-black",
      "--tb-color-white",
      "--tb-color-transparent",
      ...[
        "Sidebar",
        "DisplayList",
        "Content",
        "Table",
        "Badge",
        "Banner",
        "Tabs",
        "EmptyState",
        "Popover",
        "Modal",
        "Button",
        "InfoSystemButton",
        "TextInput",
        "Select",
        "TextArea",
        "FileUpload",
        "Checkbox",
        "Toggle",
        "Label",
        "HelpText",
        "InputError",
        "FormField",
        "Chip",
        "DL",
        "Progress",
        "Text",
        "Link",
        "Radio",
        "Alert",
      ].map((part) => `--tb-component-${part}-`),
    ],
    exclude: [
      "^--tb-component-DisplayList-.*-(grouped|groupedGray|plain)-",
      "^--tb-component-Tabs-.*-(elevatedPlain|filledPlain|tintedPlain|grayPlain)-",
    ],
  },
};

const version = ((): Spec => {
  const tab = ["height", "padding-bottom", "border-bottom-width", "border-bottom-style", "border-bottom-color"];
  const buttonProps = [...type, ...box, "height", "cursor", "opacity"];
  const choice = [
    "width",
    "height",
    "appearance",
    "accent-color",
    "margin-top",
    "margin-right",
    "margin-left",
    "vertical-align",
  ];
  return {
    path: inflight,
    width: 1920,
    probes: [
      {
        name: "tab.current",
        select: "[role=tablist] a[role=tab][aria-selected=true]",
        props: [...type, ...link, ...tab],
        box: true,
      },
      {
        name: "tab",
        select: "[role=tablist] a[role=tab][aria-selected=false]",
        props: [...type, ...link, ...tab],
        box: true,
      },
      {
        name: "tab.button.current",
        select: "[role=tablist] button[role=tab][aria-selected=true]",
        props: tab,
        box: true,
      },
      {
        name: "tab.button.current.text",
        select: "[role=tablist] button[role=tab][aria-selected=true] > div",
        props: type,
        box: true,
      },
      { name: "tab.button", select: "[role=tablist] button[role=tab][aria-selected=false]", props: tab, box: true },
      {
        name: "tab.button.text",
        select: "[role=tablist] button[role=tab][aria-selected=false] > div",
        props: type,
        box: true,
      },
      { name: "button.primary", select: `button:not([type])[class*="Text__BaseText"]`, props: buttonProps, box: true },
      {
        name: "button.neutral",
        select: `button:not([type])[class*="Text__BaseText"]`,
        nth: 1,
        props: buttonProps,
        box: true,
      },
      {
        name: "button.disabled",
        select: `button[type=button][class*="Text__BaseText"]:disabled`,
        props: buttonProps,
        box: true,
      },
      {
        name: "help",
        select: `button[role=button][type=button][class*="Text__BaseText"]`,
        props: [...type, "width", "height", "background-color", "border-top-left-radius"],
        box: true,
      },
      {
        name: "field",
        select: `input[class*="Input__BaseInput"]:not([type]):enabled`,
        props: [...type, ...box, "height"],
        box: true,
      },
      {
        name: "field.disabled",
        select: `input[class*="Input__BaseInput"]:disabled`,
        props: [...type, ...box, "height"],
        box: true,
      },
      {
        name: "field.label",
        select: `label[class*="Text__BaseText"]`,
        props: [...type, "display", "margin-bottom"],
        box: true,
      },
      {
        name: "textarea",
        select: `textarea[class*="Input__BaseInput"]`,
        props: [...type, ...box, "height", "resize"],
        box: true,
      },
      { name: "field.count", select: "p[role=status]", props: [...type, "margin-top", "text-align"], box: true },
      { name: "checkbox", select: "input[type=checkbox]", props: choice, box: true },
      { name: "radio", select: "input[type=radio]", props: choice, box: true },
    ],
  };
})();

export const specs: Readonly<Record<string, Spec>> = {
  analytics,
  "analytics-page": analyticsPage,
  apps,
  button,
  controlrow,
  crashes,
  head,
  "hover-button": hoverButton,
  "hover-date": hoverDate,
  "hover-link": hoverLink,
  "hover-menu": hoverMenu,
  "hover-row": hoverRow,
  media,
  "overview-640": overviewAt(640),
  "overview-641": overviewAt(641),
  "overview-1023": overviewAt(1023),
  "overview-1024": overviewAt(1024),
  "overview-1025": overviewAt(1025),
  "overview-1068": overviewAt(1068),
  "overview-1069": overviewAt(1069),
  "overview-735": overviewAt(735),
  "overview-736": overviewAt(736),
  testflight,
  "testflight-735": testflightAt(735),
  "testflight-736": testflightAt(736),
  "testflight-narrow": testflightNarrow,
  tokens,
  version,
};

// the command that reads a spec's page again, with what a hand does meanwhile
export function ascReadAgain(name: string): string {
  const byHand = specs[name]?.byHand;
  return `node reference/asc/probe.ts --run ${name}${byHand === undefined ? "" : ` (while it waits, ${byHand})`}`;
}
