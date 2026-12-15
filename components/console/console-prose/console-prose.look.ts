import { kit, look } from "../../../browser/harness/look.ts";

const prose = ".cui-console-prose";

export const table = look(import.meta.dirname, [
  {
    name: "console prose",
    example: "prose",
    widths: [1200, 641, 640, 390],
    checks: [
      {
        target: `${prose} > p + p`,
        want: kit(
          "the console's body (cui-console-body, 16px on a phone as the page's), blocks cui-prose's 14px on 25px apart in the console's line",
          {
            "font-size": { 1200: "13px", 641: "13px", 640: "16px", 390: "16px" },
            "line-height": { 1200: "18px", 641: "18px", 640: "21px", 390: "21px" },
            "font-weight": "400",
            color: "oklch(0 0 0 / 0.85)",
            "margin-top": { 1200: "10px", 641: "10px", 640: "12px", 390: "12px" },
          },
        ),
      },
      {
        target: `${prose} > p:first-child`,
        want: kit("the first block flush with the container: the room above is the section's", { "margin-top": "0px" }),
      },
      {
        target: `${prose} > h2`,
        want: kit(
          "one rung under the section's title (cui-console-h5-emph), 20px under the text as the section's blocks",
          {
            "font-size": { 1200: "15px", 641: "15px", 640: "18px", 390: "18px" },
            "line-height": { 1200: "20px", 641: "20px", 640: "22px", 390: "22px" },
            "font-weight": "600",
            "margin-top": "20px",
          },
        ),
      },
      {
        target: `${prose} > h3`,
        want: kit("the body's size at 600", {
          "font-size": { 1200: "13px", 641: "13px", 640: "16px", 390: "16px" },
          "line-height": { 1200: "18px", 641: "18px", 640: "21px", 390: "21px" },
          "font-weight": "600",
          "margin-top": "20px",
        }),
      },
      {
        target: `${prose} > ul`,
        want: kit("a list 20px in, its marks outside, as cui-prose's", {
          "margin-left": "20px",
          "padding-left": "0px",
          "list-style-type": "disc",
          "list-style-position": "outside",
        }),
      },
      { target: `${prose} > ol`, want: kit("numbered", { "list-style-type": "decimal" }) },
      {
        target: `${prose} > ul > li + li`,
        want: kit("items 0.4em apart, as cui-prose's", {
          "margin-top": { 1200: "5.2px", 641: "5.2px", 640: "6.4px", 390: "6.4px" },
        }),
      },
      { target: `${prose} b`, want: kit("bold at 600, the console's emphasis", { "font-weight": "600" }) },
      {
        target: `${prose} a`,
        want: kit("the console link's blue, underlined in running text (WCAG 1.4.1), as the banner's links", {
          color: "oklch(0.542 0.162 251.9)",
          "text-decoration-line": "underline",
        }),
      },
      {
        target: `${prose} p code`,
        want: kit("the console's mono face at the text's size", {
          "font-family": 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
        }),
      },
      {
        target: `${prose} > table`,
        want: kit("markdown writes no wrapper: the table scrolls itself", { display: "block", "overflow-x": "auto" }),
      },
      {
        target: `${prose} th`,
        want: kit("cui-console-table's column label, flush at the table's start", {
          "font-size": { 1200: "12px", 641: "12px", 640: "15px", 390: "15px" },
          "line-height": { 1200: "16px", 641: "16px", 640: "20px", 390: "20px" },
          "font-weight": { 1200: "600", 641: "600", 640: "500", 390: "500" },
          color: "oklch(0.359 0.012 285.8 / 0.76)",
          "padding-top": "9px",
          "padding-left": "0px",
          "text-align": "left",
        }),
      },
      {
        target: `${prose} td:last-child`,
        want: kit("cui-console-table's cell over its divider, flush at the table's end, its lines at the top", {
          "padding-top": "15px",
          "padding-left": "8px",
          "padding-right": "0px",
          "border-bottom-width": "1px",
          "border-bottom-color": "oklch(0.359 0.012 285.8 / 0.13)",
          "vertical-align": "top",
        }),
      },
    ],
  },
  {
    name: "console prose code, quote and rule",
    example: "code",
    widths: [1200, 641, 640, 390],
    checks: [
      {
        target: `${prose} > pre`,
        want: kit("DocC's listing at the console's size: a long line scrolls inside the box", {
          "font-size": "13px",
          "line-height": "22px",
          "font-weight": "400",
          "border-top-left-radius": "15px",
          "padding-top": "8px",
          "padding-left": "14px",
          "background-color": "oklch(0.968 0.001 286.4)",
          "overflow-x": "auto",
        }),
      },
      { target: `${prose} > pre code`, want: kit("the listing's 13px, not the code's own", { "font-size": "13px" }) },
      {
        target: `${prose} > blockquote`,
        want: kit("the listing's box with no edge, the text's size", {
          "border-top-left-radius": "15px",
          "padding-top": "8px",
          "padding-left": "14px",
          "background-color": "oklch(0.968 0.001 286.4)",
          "border-top-width": "0px",
        }),
      },
      {
        target: `${prose} > blockquote > p + p`,
        want: kit("a quote's paragraphs as far apart as the text's", {
          "margin-top": { 1200: "10px", 641: "10px", 640: "12px", 390: "12px" },
        }),
      },
      {
        target: `${prose} > hr`,
        want: kit("the console's divider", {
          "border-top-width": "1px",
          "border-top-style": "solid",
          "border-top-color": "oklch(0.359 0.012 285.8 / 0.13)",
        }),
      },
    ],
  },
  {
    name: "console prose long word",
    example: "long",
    widths: [390],
    checks: [
      {
        target: `${prose} li`,
        want: kit("a word with no space breaks at the column's edge, so the page never scrolls sideways", {
          "overflow-wrap": "break-word",
          "box-width": "180px",
        }),
      },
    ],
  },
  {
    name: "console prose in a card",
    example: "card",
    widths: [1200],
    checks: [
      {
        target: `${prose} > pre`,
        want: kit("in a card, whose gray is its own, the page's white", { "background-color": "oklch(1 0 0)" }),
      },
    ],
  },
  {
    name: "console prose with a part",
    example: "part",
    widths: [1200],
    checks: [
      {
        target: `${prose} .cui-console-link`,
        want: kit("a part's link keeps its own look: the text's link rule leaves it alone", {
          "text-decoration-line": "none",
        }),
      },
    ],
  },
  {
    name: "console prose forced colors",
    example: "code",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: `${prose} > pre`,
        want: kit("in forced colors, which strip its alternate ground, an outline holds the listing's box", {
          "outline-style": "solid",
          "outline-width": "1px",
          "outline-offset": "-1px",
        }),
      },
      {
        target: `${prose} > blockquote`,
        want: kit("in forced colors, which strip its alternate ground, an outline holds the quote's box", {
          "outline-style": "solid",
          "outline-width": "1px",
          "outline-offset": "-1px",
        }),
      },
    ],
  },
  {
    name: "console prose dark",
    example: "prose",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: `${prose} > p + p`,
        want: kit("the dark side derived (tokens.css, decision 18)", { color: "oklch(1 0 0 / 0.85)" }),
      },
      {
        target: `${prose} td:last-child`,
        want: kit("the dark divider", { "border-bottom-color": "oklch(0.879 0.015 286.1 / 0.13)" }),
      },
    ],
  },
]);
