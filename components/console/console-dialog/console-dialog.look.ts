import { kit, look, tb } from "../../../browser/harness/look.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const dialog = ".cui-console-dialog";
// the page's button opens it, as a page's does (command="show-modal", no script)
const opened = [{ click: '[command="show-modal"]' }];

export const table = look(import.meta.dirname, [
  {
    name: "dialog",
    example: "dialog",
    inputs: opened,
    widths: [1200],
    checks: [
      { target: `${dialog}-actions`, want: kit("its actions in a row", { display: "flex" }) },
      {
        target: dialog,
        want: kit("centered: the kit's reset takes the browser's margin away", { "margin-left": "330px" }),
      },
      {
        target: dialog,
        want: tb(tokens, {
          "box-width": "component-Modal-variant-variant-modal-minWidth",
          "border-top-left-radius": "component-Modal-variant-variant-modal-borderRadius",
          "background-color": "component-Modal-backgroundColor",
          "border-top-color": "component-Modal-variant-variant-modal-stroke",
          "box-shadow": "component-Modal-variant-variant-modal-boxShadow",
          color: "component-Modal-color",
          "max-width": "component-Modal-variant-variant-modal-maxWidth",
        }),
      },
      {
        target: dialog,
        want: kit("ciderui's room inside, 24px (the toolkit's modal names none); a 1px edge", {
          "padding-top": "24px",
          "padding-left": "24px",
          "border-top-width": "1px",
        }),
      },
      {
        target: dialog,
        want: kit("the console's body, 13px on 18px", { "font-size": "13px", "line-height": "18px" }),
      },
      {
        target: `${dialog}-title`,
        want: kit("the console's h4 at 600, 12px over what follows", {
          "font-size": "18px",
          "line-height": "22px",
          "font-weight": "600",
          "margin-bottom": "12px",
        }),
      },
      {
        target: `${dialog}-actions`,
        want: kit("its buttons at its end, 9px apart (the banner's), 24px under what it asks", {
          "justify-content": "flex-end",
          "column-gap": "9px",
          "margin-top": "24px",
        }),
      },
      {
        target: dialog,
        pseudo: "::backdrop",
        want: kit("ciderui's scrim behind it (--cui-c-scrim): the toolkit names no backdrop", {
          "background-color": "rgba(0, 0, 0, 0.48)",
        }),
      },
    ],
  },
  {
    name: "dialog phone",
    example: "dialog",
    inputs: opened,
    widths: [390],
    checks: [
      {
        target: dialog,
        want: kit("never wider than the window less 22px, 11px at each side, as the sidebar's sheet", {
          "box-width": "368px",
        }),
      },
    ],
  },
  {
    name: "dialog dark",
    example: "dialog",
    dark: true,
    inputs: opened,
    widths: [1200],
    checks: [
      {
        target: dialog,
        want: kit("the dark side derived (tokens.css, decision 18)", {
          "background-color": "oklch(0 0 0)",
          "border-top-color": "oklch(0.402 0 0)",
          color: "oklch(1 0 0 / 0.85)",
        }),
      },
    ],
  },
]);
