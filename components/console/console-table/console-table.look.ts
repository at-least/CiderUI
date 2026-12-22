import { asc, kit, look, tb } from "../../../browser/harness/look.ts";
import { analytics } from "../../../reference/asc/records/analytics.ts";
import { hoverRow } from "../../../reference/asc/records/hover-row.ts";
import { testflight735 } from "../../../reference/asc/records/testflight-735.ts";
import { testflight736 } from "../../../reference/asc/records/testflight-736.ts";
import { testflightNarrow } from "../../../reference/asc/records/testflight-narrow.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

export const table = look(import.meta.dirname, [
  {
    name: "table",
    example: "table",
    widths: [1600, 1200, 736],
    checks: [
      {
        target: "thead th",
        want: tb(tokens, {
          "box-height": "component-Table-anatomy-TH-height",
          "padding-top": "component-Table-anatomy-TH-paddingY",
          "padding-bottom": "component-Table-anatomy-TH-paddingY",
          "padding-right": "component-Table-anatomy-TH-paddingX",
          "font-size": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-fontSize",
          "line-height": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-lineHeight",
          "font-weight": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-fontWeight",
        }),
      },
      {
        target: "thead th",
        want: kit(
          "the secondary label fitted to 0.76 (tokens.css, decision 21): the toolkit's 0.60 is 3.4:1 on white",
          { color: "oklch(0.359 0.012 285.8 / 0.76)" },
        ),
      },
      {
        target: "thead th.cui-console-table-figure",
        want: kit("a figure's header at the header's weight, at its end", {
          "font-weight": "600",
          "text-align": "right",
        }),
      },
      {
        target: "thead th",
        want: kit("no rule under the header: the toolkit's tokens name none for its header row", {
          "border-bottom-width": "0px",
        }),
      },
      {
        target: "tbody td:nth-child(2)",
        want: tb(tokens, {
          "padding-top": "component-Table-anatomy-TD-variant-size-md-paddingTop",
          "padding-bottom": "component-Table-anatomy-TD-variant-size-md-paddingBottom",
          "padding-left": "component-Table-anatomy-TD-paddingX",
          "padding-right": "component-Table-anatomy-TD-paddingX",
        }),
      },
      {
        target: ".cui-console-table",
        want: tb(tokens, {
          color: "component-Table-color",
          "font-size": "component-Table-variant-pageScale-desktop-textStyle-fontSize",
          "line-height": "component-Table-variant-pageScale-desktop-textStyle-lineHeight",
          "font-weight": "component-Table-variant-pageScale-desktop-textStyle-fontWeight",
        }),
      },
      {
        target: "tbody tr:first-child td:last-child",
        want: kit("the last cell flush at its end, as the analytics table's first is at its start", {
          "padding-right": "0px",
        }),
      },
      { target: "tbody tr:first-child", state: "hover", want: asc(hoverRow, "table.row", ["background-color"]) },
      {
        target: ".cui-console-table-figure:not(th)",
        want: asc(analytics, "table.figure", [
          "font-size",
          "line-height",
          "font-weight",
          "letter-spacing",
          "color",
          "text-align",
          "font-variant-numeric",
        ]),
      },
      {
        target: "tbody td:nth-child(2)",
        want: asc(analytics, "table.cell", [
          "vertical-align",
          "border-bottom-width",
          "border-bottom-style",
          "border-bottom-color",
        ]),
      },
      {
        target: "tbody td:nth-child(2)",
        want: asc(analytics, "table.text", [
          "font-size",
          "line-height",
          "font-weight",
          "letter-spacing",
          "color",
          "text-align",
        ]),
      },
      {
        target: ".cui-console-table-detail",
        want: kit(
          "a line under a cell's text, 12px on 16px, the secondary label: the toolkit's display list's subtitle at the table's small size",
          {
            "font-size": "12px",
            "line-height": "16px",
            "font-weight": "400",
            color: "oklch(0.359 0.012 285.8 / 0.76)",
            display: "block",
          },
        ),
      },
      { target: "tbody tr:first-child", want: kit("a row that is a link, all of it", { cursor: "pointer" }) },
      {
        target: ".cui-console-table",
        want: kit("the full width of its place", { "box-width": { 1600: "1600px", 1200: "1200px", 736: "736px" } }),
      },
      {
        target: "tbody tr:first-child td:first-child",
        want: kit("the pointer finds the row's link anywhere in its first cell", {
          hit: "a.cui-console-table-link a.cui-console-table-link a.cui-console-table-link a.cui-console-table-link a.cui-console-table-link",
        }),
      },
    ],
  },
  {
    name: "table phone",
    example: "table",
    widths: [640, 390],
    checks: [
      {
        target: "thead th",
        want: tb(tokens, {
          "font-size": "component-Table-anatomy-TH-variant-pageScale-mobile-textStyle-fontSize",
          "line-height": "component-Table-anatomy-TH-variant-pageScale-mobile-textStyle-lineHeight",
          "font-weight": "component-Table-anatomy-TH-variant-pageScale-mobile-textStyle-fontWeight",
        }),
      },
      {
        target: ".cui-console-table",
        want: tb(tokens, {
          "font-size": "component-Table-variant-pageScale-mobile-textStyle-fontSize",
          "line-height": "component-Table-variant-pageScale-mobile-textStyle-lineHeight",
          "font-weight": "component-Table-variant-pageScale-mobile-textStyle-fontWeight",
        }),
      },
    ],
  },
  {
    name: "table selected",
    example: "selected",
    widths: [1200, 390],
    checks: [
      {
        target: "tbody tr:first-child",
        want: kit(
          "a row whose checkbox is checked is selected: the brand's fill at 0.08, the toolkit's selected row's (--tb-component-Table-anatomy-TR-\u2026-selected-fill), square: its 12px corners set out 12px are no table row's",
          { "background-color": "oklch(0.542 0.162 251.9 / 0.08)" },
        ),
      },
      {
        target: "tbody tr:first-child",
        state: "hover",
        want: kit(
          "a selected row that is a link keeps its selected fill under the pointer: the hovered row's gray in its place read as a row not selected (App Store Connect's hovered selected row not read)",
          { "background-color": "oklch(0.542 0.162 251.9 / 0.08)" },
        ),
      },
      {
        target: "tbody tr:first-child > :first-child",
        want: kit(
          "a selected row no bar, its first cell flush as another's: its checkbox's check, a shape, says it is selected beside the fill (the HIG's Color: not by color alone), the toolkit's selected row a fill alone",
          { "border-left-width": "0px", "padding-left": "0px" },
        ),
      },
      {
        target: "tbody tr:first-child .cui-console-checkbox-input",
        want: kit(
          "the pointer finds a linked row's checkbox, not the row's link: the link's ::after covers the row and comes later in it, and took the checkbox's click",
          {
            hit: "input.cui-console-checkbox-input input.cui-console-checkbox-input input.cui-console-checkbox-input input.cui-console-checkbox-input input.cui-console-checkbox-input",
          },
        ),
      },
      {
        target: "tbody tr:first-child td:nth-child(3)",
        want: kit("elsewhere in the row the pointer still finds its link", {
          hit: "a.cui-console-table-link a.cui-console-table-link a.cui-console-table-link a.cui-console-table-link a.cui-console-table-link",
        }),
      },
    ],
  },
  {
    name: "table checkbox in a cell's dialog",
    example: "controls",
    widths: [1200],
    checks: [
      {
        target: "tbody tr:first-child",
        want: kit("a checkbox inside a cell's dialog is that control's, not the row's: no fill", {
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
      {
        target: "tbody tr:last-child",
        want: kit("a checkbox that is the cell's own control selects its row: the brand's fill at 0.08", {
          "background-color": "oklch(0.542 0.162 251.9 / 0.08)",
        }),
      },
    ],
  },
  {
    name: "table row controls",
    example: "linked",
    widths: [1200],
    checks: [
      {
        target: "tbody button",
        want: kit("the pointer finds a linked row's button, not the row's link", {
          hit: "button.cui-console-button button.cui-console-button button.cui-console-button button.cui-console-button button.cui-console-button",
        }),
      },
      {
        target: 'a[href="#docs"]',
        want: kit("and another link in the row", {
          hit: "a.cui-console-link a.cui-console-link a.cui-console-link a.cui-console-link a.cui-console-link",
        }),
      },
    ],
  },
  {
    name: "table row fields",
    example: "fields",
    widths: [1200, 390],
    checks: [
      {
        target: "#level",
        want: kit("the pointer finds a linked row's select, in a column before the link's, not the row's link", {
          hit: "select.cui-console-field-input select.cui-console-field-input select.cui-console-field-input select.cui-console-field-input select.cui-console-field-input",
        }),
      },
      {
        target: "#owner",
        want: kit("and an input in a column after it", {
          hit: "input.cui-console-field-input input.cui-console-field-input input.cui-console-field-input input.cui-console-field-input input.cui-console-field-input",
        }),
      },
      {
        target: "#note",
        want: kit("and a textarea", {
          hit: "textarea.cui-console-field-input textarea.cui-console-field-input textarea.cui-console-field-input textarea.cui-console-field-input textarea.cui-console-field-input",
        }),
      },
      {
        target: "td .cui-console-field-label",
        want: kit("and a field's label, which focuses its control", {
          hit: "label.cui-console-field-label label.cui-console-field-label label.cui-console-field-label label.cui-console-field-label label.cui-console-field-label",
        }),
      },
      {
        target: "summary",
        want: kit("and a disclosure's summary, its words long enough that no point falls on its chevron", {
          hit: "summary.cui-console-disclosure-summary summary.cui-console-disclosure-summary summary.cui-console-disclosure-summary summary.cui-console-disclosure-summary summary.cui-console-disclosure-summary",
        }),
      },
    ],
  },
  {
    name: "table text in a cell",
    example: "text",
    widths: [1200, 390],
    checks: [
      {
        target: ".cui-console-prose a",
        want: kit("a link in a cell's running text underlined, as outside a table (WCAG 1.4.1)", {
          "text-decoration-line": "underline",
        }),
      },
      {
        target: ".cui-console-banner .cui-console-link",
        want: kit("a link in a cell's banner underlined, as outside a table (WCAG 1.4.1)", {
          "text-decoration-line": "underline",
        }),
      },
      {
        target: "td > .cui-console-link",
        want: kit("a link that is the cell's whole words not underlined, as outside a table", {
          "text-decoration-line": "none",
        }),
      },
    ],
  },
  {
    name: "table checkbox touch",
    example: "selected",
    widths: [390],
    touch: true,
    checks: [
      {
        target: "tbody tr:first-child .cui-console-checkbox",
        want: kit("on a touch screen too a tap on a linked row's checkbox finds the checkbox, not the row's link", {
          hit: "input.cui-console-checkbox-input input.cui-console-checkbox-input input.cui-console-checkbox-input input.cui-console-checkbox-input input.cui-console-checkbox-input",
        }),
      },
      {
        target: "tbody tr:first-child > td:first-child",
        want: kit("a cell with a checkbox 14.5px in each way on a touch screen, room for its input's 44px", {
          "padding-left": "14.5px",
          "padding-right": "14.5px",
        }),
      },
    ],
  },
  {
    name: "table stacked",
    example: "stack",
    widths: [640, 390],
    checks: [
      {
        target: "tbody tr:first-child",
        want: asc(testflightNarrow, "row", [
          "padding-top",
          "padding-bottom",
          "border-top-width",
          "border-top-style",
          "border-bottom-width",
          "border-bottom-style",
        ]),
      },
      {
        target: "tbody tr:first-child",
        want: kit(
          "to 640px a row is a block of two columns, the labels' as wide as the widest of them (App Store Connect's builds at 390px: no table, each build a list of its columns' labels and values beside them)",
          { display: "grid" },
        ),
      },
      {
        target: "tbody tr:first-child",
        chromiumAlone: "the labels' column as wide as the widest label, which WebKit shapes in Inter a fraction wider",
        want: kit(
          "to 640px a row is a block of two columns, the labels' as wide as the widest of them (App Store Connect's builds at 390px: no table, each build a list of its columns' labels and values beside them)",
          { "grid-template-columns": { 640: "87.625px 537.375px", 390: "87.625px 287.375px" } },
        ),
      },
      { target: "tbody tr:first-child", want: asc(testflightNarrow, "list", ["column-gap", "row-gap"]) },
      {
        target: "tbody tr:first-child",
        want: tb(tokens, { "border-bottom-color": "color-role-neutral-fill-quaternary" }),
      },
      {
        target: "tbody tr:last-child",
        want: kit(
          "one band between two rows, the one under the first: a row's top band is the first row's alone, as App Store Connect's",
          { "border-top-width": "0px" },
        ),
      },
      { target: "thead", want: kit("the header hidden: each value says its own label", { display: "none" }) },
      { target: ".cui-console-table", want: kit("the table a block, its rows the grids", { display: "block" }) },
      { target: "tbody", want: kit("its body a block, its rows the grids", { display: "block" }) },
      {
        target: "tbody tr:first-child td:nth-child(2)",
        want: kit(
          "a labeled cell a line of the row's two columns, its label in the first, its value in the second, on one baseline",
          { display: "grid", "grid-template-columns": "subgrid [] [] []", "align-items": "baseline" },
        ),
      },
      {
        target: "tbody tr:first-child td:nth-child(2)",
        want: kit("a cell no padding or hairline of its own: the row's gaps and bands part the lines", {
          "padding-top": "0px",
          "padding-bottom": "0px",
          "border-bottom-width": "0px",
        }),
      },
      { target: "tbody tr:first-child td:nth-child(2)", want: asc(testflightNarrow, "value", ["text-align"]) },
      {
        target: "tbody tr:first-child td:nth-child(2)",
        pseudo: "::before",
        want: kit("its label the cell's data-label in the header's color", {
          content: '"Schedule"',
          color: "oklch(0.359 0.012 285.8 / 0.76)",
        }),
      },
      {
        target: "tbody tr:first-child td:nth-child(2)",
        pseudo: "::before",
        want: tb(tokens, {
          "font-size": "component-Table-anatomy-TH-variant-pageScale-mobile-textStyle-fontSize",
          "line-height": "component-Table-anatomy-TH-variant-pageScale-mobile-textStyle-lineHeight",
          "font-weight": "component-Table-anatomy-TH-variant-pageScale-mobile-textStyle-fontWeight",
        }),
      },
      {
        target: "tbody tr:first-child td:nth-child(2)",
        pseudo: "::before",
        want: asc(testflightNarrow, "label", ["text-transform"]),
      },
      {
        target: "tbody tr:first-child td.cui-console-table-figure",
        want: asc(testflightNarrow, "value", ["text-align"]),
      },
      {
        target: "tbody tr:first-child td.cui-console-table-figure",
        want: asc(testflightNarrow, "value.text", ["font-weight"]),
      },
      {
        target: "tbody tr:first-child td:first-child",
        pseudo: "::before",
        want: kit("a cell with no data-label, its value alone", { content: "none" }),
      },
      { target: "tbody tr:first-child td:first-child", want: asc(testflightNarrow, "title", ["font-weight"]) },
      {
        target: "tbody tr:first-child td:first-child",
        want: kit(
          "a cell with no label is the row's title, a block over a 1px rule, 19px under it and 20px over the list (the row's 15px gap and 5px), App Store Connect's title.rule and title's margin",
          {
            display: "block",
            "padding-bottom": "19px",
            "border-bottom-width": "1px",
            "border-bottom-style": "solid",
            "margin-bottom": "5px",
          },
        ),
      },
      {
        target: "tbody tr:first-child td:first-child",
        want: tb(tokens, { "border-bottom-color": "color-role-neutral-border-tertiary" }),
      },
      {
        target: "tbody tr:first-child td:last-child",
        want: kit("a cell of nothing keeps its line, its label and its dash, as App Store Connect lists every column", {
          display: "grid",
        }),
      },
    ],
  },
  {
    name: "table stacked details",
    example: "selected",
    widths: [390],
    checks: [
      {
        target: "tbody tr:first-child",
        want: kit("a selected or hovered row's fill inside its bands, which stay the page's", {
          "background-clip": "padding-box",
        }),
      },
      {
        target: "tbody tr:first-child td:first-child",
        want: kit(
          "a selection column's cell, the first and of no label, is the row's title as any first cell is: its box over the rule, the row's name a labeled line under it",
          { display: "block", "border-bottom-width": "1px" },
        ),
      },
      {
        target: "tbody tr:first-child td:nth-child(2) .cui-console-table-detail",
        want: kit(
          "a labeled cell's detail a line of its own under its value, in the value's column, at its start: App Store Connect writes a build's detail as a labeled line of its own, which a detail of no label cannot be",
          { display: "block", "grid-column-start": "2", "text-align": "start" },
        ),
      },
    ],
  },
  {
    name: "table stacked title",
    example: "table",
    widths: [390],
    checks: [
      {
        target: "tbody tr:first-child td:first-child",
        want: kit("a cell with no label is the row's title, a block: its detail under it, as on a desktop", {
          display: "block",
        }),
      },
      {
        target: "tbody tr:first-child td:first-child .cui-console-table-detail",
        want: kit("the title's detail at its start, as on a desktop", { "text-align": "start" }),
      },
    ],
  },
  {
    name: "table stacked controls",
    example: "linked",
    widths: [390],
    checks: [
      {
        target: "tbody button",
        want: kit(
          "a stacked row's control at its value column's start, as App Store Connect's value holds its contents at its start: a grid's stretched item would be the column's width, its words centered in it",
          { "justify-self": "start" },
        ),
      },
      {
        target: "tbody button",
        chromiumAlone: "a button as wide as its words, a text's box, which WebKit draws in Inter a fraction wider",
        want: kit("a stacked row's control as wide as its words, as on a desktop: not the value column's width", {
          "box-width": "35.421875px",
        }),
      },
    ],
  },
  {
    name: "table stacked forced colors",
    example: "stack",
    forcedColors: true,
    widths: [390],
    checks: [
      {
        target: "tbody tr:first-child",
        want: kit(
          "forced colors draw no band, which would be a 20px bar in the text's color: the room alone parts the rows, each title over its rule",
          { "border-bottom-color": "rgb(255, 255, 255)", "border-top-color": "rgb(255, 255, 255)" },
        ),
      },
    ],
  },
  {
    name: "table stacked past the phone's step",
    example: "stack",
    widths: [735, 641],
    checks: [
      {
        target: "tbody tr:first-child",
        want: kit("to 735px a row is a block of two columns, as App Store Connect's builds stack from 735px down", {
          display: "grid",
        }),
      },
      {
        target: "tbody tr:first-child td:nth-child(2)",
        pseudo: "::before",
        want: tb(tokens, {
          "font-size": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-fontSize",
          "line-height": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-lineHeight",
          "font-weight": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-fontWeight",
        }),
      },
      {
        target: "thead th",
        want: tb(tokens, {
          "font-size": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-fontSize",
          "line-height": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-lineHeight",
          "font-weight": "component-Table-anatomy-TH-variant-pageScale-desktop-textStyle-fontWeight",
        }),
      },
      {
        target: ".cui-console-table",
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyRegular-fontSize",
          "line-height": "typography-textStyle-bodyRegular-lineHeight",
        }),
      },
    ],
  },
  {
    name: "table stacked at its step",
    example: "stack",
    widths: [735],
    checks: [
      { target: ".cui-console-table", want: asc(testflight735, "grid", ["display"]) },
      { target: "tbody tr:first-child", want: asc(testflight735, "row", ["padding-top", "padding-bottom"]) },
    ],
  },
  {
    name: "table past its stacking step",
    example: "stack",
    widths: [736],
    checks: [{ target: ".cui-console-table", want: asc(testflight736, "grid", ["display"]) }],
  },
  {
    name: "table stacked desktop",
    example: "stack",
    widths: [1200, 736],
    checks: [
      {
        target: "tbody tr:first-child td:nth-child(2)",
        want: kit("from 736px a stacking table is a table, as App Store Connect's builds are", {
          display: "table-cell",
        }),
      },
    ],
  },
  {
    name: "table forced colors",
    example: "selected",
    widths: [1200, 390],
    forcedColors: true,
    checks: [
      {
        target: "tbody tr:first-child > :first-child",
        want: kit(
          "a selected row its leading edge, 3px of the theme's Highlight on its first cell, its text 8px in as a cell's: forced colors drop the fill, and the row read as the others",
          {
            "border-left-width": "3px",
            "border-left-style": "solid",
            "border-left-color": "rgba(5, 0, 73, 0.8)",
            "padding-left": "5px",
          },
        ),
      },
      {
        target: "tbody tr:last-child > :first-child",
        want: kit("another row no edge", { "border-left-width": "0px" }),
      },
    ],
  },
  {
    name: "table dark",
    example: "selected",
    widths: [1200],
    dark: true,
    checks: [
      {
        target: "tbody td:nth-child(2)",
        want: kit("the dark side derived (tokens.css, decision 18)", {
          "border-bottom-color": "oklch(0.879 0.015 286.1 / 0.13)",
          color: "oklch(1 0 0 / 0.85)",
        }),
      },
      {
        target: "tbody tr:first-child",
        want: kit(
          "the dark side derived: the brand blue, no step of the palette, takes the blue ramp's step nearest its lightness (tokens.css, decision 18)",
          { "background-color": "oklch(0.683 0.167 256.6 / 0.08)" },
        ),
      },
    ],
  },
]);
