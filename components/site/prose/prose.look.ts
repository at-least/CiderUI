import { kit, look, record } from "../../../browser/harness/look.ts";
import { docc } from "../../../reference/apple.com/records/docc.ts";
import { newsroomArticle } from "../../../reference/apple.com/records/newsroom-article.ts";
import { storeTw } from "../../../reference/apple.com/records/store-tw.ts";
import { support } from "../../../reference/apple.com/records/support.ts";
import { supportProse } from "../../../reference/apple.com/records/support-prose.ts";

const prose = ".cui-prose";
const size = ["font-size", "line-height", "font-weight"];
const flow = ["margin-top", "margin-bottom"];
const list = [...flow, "padding-left", "margin-left", "list-style-type", "list-style-position"];
const cell = [
  ...size,
  "padding-top",
  "padding-left",
  "text-align",
  "vertical-align",
  "border-bottom-width",
  "border-bottom-style",
];
const outline = { "outline-style": "solid", "outline-width": "1px", "outline-offset": "-1px" };
const zh = ["font-size", "line-height", "letter-spacing"];

export const table = look(import.meta.dirname, [
  {
    name: "prose",
    example: "prose",
    widths: [1600, 1200, 900, 390],
    checks: [
      { target: `${prose} > p + p`, want: record(supportProse, "p", [...size, "color", ...flow]) },
      { target: `${prose} > h2`, want: record(supportProse, "h2", [...size, "color", ...flow]) },
      { target: `${prose} > h2 + p`, want: record(supportProse, "h2.next", flow) },
      { target: `${prose} > h3`, want: record(supportProse, "h3", [...size, "color", ...flow]) },
      { target: `${prose} > ul`, want: record(supportProse, "ul", list) },
      { target: `${prose} > ol`, want: record(supportProse, "ol", list) },
      { target: `${prose} > ul > li`, want: record(supportProse, "li", [...size, ...flow, "padding-left"]) },
      { target: `${prose} > ul > li + li`, want: record(supportProse, "li.next", flow) },
      { target: `${prose} > ol + h3`, want: record(supportProse, "h3", ["margin-top"]) },
      { target: `${prose} > ul + p`, want: record(supportProse, "list.next", flow) },
      { target: `${prose} b`, want: record(supportProse, "b", size) },
      { target: `${prose} a`, want: record(supportProse, "link", [...size, "color", "text-decoration-line"]) },
      {
        target: `${prose} > p:first-child`,
        want: kit("the first block flush with the container: the space above the text is the page's", {
          "margin-top": "0px",
        }),
      },
      {
        target: `${prose} > table`,
        want: kit(
          "a table 14px under the text before it, as Apple Support's wrapper (support:table.wrapper); it scrolls itself, markdown writing no wrapper",
          { "margin-top": "14px", "overflow-x": "auto", "border-collapse": "collapse" },
        ),
      },
      { target: `${prose} th`, want: record(support, "table.head", cell) },
      { target: `${prose} td`, want: record(support, "table.cell", cell) },
      {
        target: `${prose} td`,
        want: kit("the kit's divider, one rule color: Apple Support's #ddd is a gray of its own", {
          "border-bottom-color": "rgb(210, 210, 215)",
        }),
      },
    ],
  },
  {
    name: "prose code, quote and notes",
    example: "code",
    widths: [1600, 1200, 900, 390],
    checks: [
      { target: `${prose} p code`, want: record(docc, "code", [...size, "background-color", "padding-left"]) },
      {
        target: `${prose} > pre`,
        want: record(docc, "listing", ["margin-top", "border-top-left-radius", "background-color"]),
      },
      {
        target: `${prose} > pre`,
        want: record(docc, "listing.pre", ["padding-top", "padding-right", "padding-bottom", "padding-left"]),
      },
      { target: `${prose} > pre code`, want: record(docc, "listing.code", size) },
      {
        target: `${prose} > pre`,
        want: kit("a long line scrolls inside the box, tabs four wide: DocC's listing (docc:listing.scroller)", {
          "overflow-x": "auto",
          "tab-size": "4",
        }),
      },
      {
        target: `${prose} > blockquote`,
        want: record(docc, "note", [
          "margin-top",
          "border-top-left-radius",
          "background-color",
          "padding-top",
          "padding-left",
        ]),
      },
      {
        target: `${prose} > blockquote`,
        want: kit(
          "no edge: DocC's note edges its box in #696969, a gray of its own; the alternate ground alone sets it apart",
          { "border-top-width": "0px" },
        ),
      },
      {
        target: `${prose} > blockquote > p + p`,
        want: kit("a quote's paragraphs 14px apart, as the text's", { "margin-top": "14px" }),
      },
      {
        target: `${prose} > hr`,
        want: kit(
          "a rule in the kit's divider, 27.2px under the text as a listing is: no Apple article measured draws one",
          {
            "margin-top": "27.2px",
            "border-top-width": "1px",
            "border-top-style": "solid",
            "border-top-color": "rgb(210, 210, 215)",
          },
        ),
      },
      { target: `${prose} > .footnotes li`, want: record(newsroomArticle, "footnotes.li", [...size, "color"]) },
      {
        target: `${prose} > .footnotes ol`,
        want: record(newsroomArticle, "footnotes.ol", ["padding-left", "margin-left", "list-style-type"]),
      },
      { target: `${prose} > p + .footnotes`, want: record(newsroomArticle, "footnotes", ["margin-top"]) },
      { target: `${prose} > .footnotes li + li`, want: record(newsroomArticle, "footnotes.li", ["margin-top"]) },
    ],
  },
  {
    name: "prose with a part",
    example: "part",
    widths: [1200],
    checks: [
      {
        target: `${prose} .cui-pill-button`,
        want: kit(
          "a button in the text keeps its own white and no underline: the text's link rule leaves a part's link alone",
          { color: "rgb(255, 255, 255)", "text-decoration-line": "none" },
        ),
      },
    ],
  },
  {
    name: "prose picture",
    example: "picture",
    widths: [1200, 390],
    checks: [
      { target: `${prose} > img`, want: record(supportProse, "img", ["margin-top", "margin-bottom", "display"]) },
      {
        target: `${prose} > img`,
        want: kit(
          "a picture no wider than the text, its height kept: Apple Support's are 320px screenshots (min(100%, 320px)), a consumer's any size",
          { "box-width": "300px", "box-height": "150px" },
        ),
      },
    ],
  },
  {
    name: "prose headings",
    example: "headings",
    widths: [1600, 1200, 900, 390],
    checks: [
      { target: `${prose} > h1`, want: record(supportProse, "h2", [...size, "color", ...flow]) },
      { target: `${prose} > h4`, want: record(supportProse, "b", size) },
      { target: `${prose} > h4`, want: record(supportProse, "h3", flow, { at: { 1600: 900, 1200: 900 } }) },
    ],
  },
  {
    name: "prose zh-hant",
    example: "zh",
    lang: "zh-Hant",
    widths: [1200],
    checks: [
      { target: `${prose} > h2`, want: record(storeTw, "type.t-headline-reduced", zh) },
      { target: `${prose} > h3`, want: record(storeTw, "type.t-headline", zh, { at: { 1200: 390 } }) },
    ],
  },
  {
    name: "prose zh-hant tablet",
    example: "zh",
    lang: "zh-Hant",
    widths: [900],
    checks: [
      { target: `${prose} > h2`, want: record(storeTw, "type.t-headline", zh, { at: { 900: 390 } }) },
      { target: `${prose} > h3`, want: record(storeTw, "type.t-eyebrow-elevated", zh) },
    ],
  },
  {
    name: "prose zh-hant phone",
    example: "zh",
    lang: "zh-Hant",
    widths: [390],
    checks: [
      { target: `${prose} > h2`, want: record(storeTw, "type.t-headline-reduced", zh) },
      { target: `${prose} > h3`, want: record(storeTw, "type.t-eyebrow-super", zh) },
    ],
  },
  {
    name: "prose long word",
    example: "long",
    widths: [390],
    checks: [
      {
        target: `${prose} > p`,
        want: kit("a word or URL with no space breaks at the column's edge, as cui-console-prose", {
          "overflow-wrap": "break-word",
          "box-width": "200px",
        }),
      },
    ],
  },
  {
    name: "prose forced colors",
    example: "code",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: `${prose} > pre`,
        want: kit("in forced colors, which strip its alternate ground, an outline holds the listing's box", outline),
      },
      {
        target: `${prose} > blockquote`,
        want: kit("in forced colors, which strip its alternate ground, an outline holds the quote's box", outline),
      },
    ],
  },
]);
