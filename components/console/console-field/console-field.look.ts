import { kit, look, record, tb } from "../../../browser/harness/look.ts";
import { home } from "../../../reference/apple.com/records/home.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const name = "#project";
const bad = "#url";
const off = "#dsn";
const fitted = "fitted (tokens.css, decision 21)";
const ring = record(home, "button", ["outline-style", "outline-color", "outline-width", "outline-offset"], {
  state: "focus-visible",
  at: { 641: 900 },
});

export const table = look(import.meta.dirname, [
  {
    name: "fields",
    example: "fields",
    widths: [1200, 641],
    checks: [
      {
        target: name,
        state: "focus",
        want: ring,
      },
      {
        target: name,
        want: tb(tokens, {
          "box-height": "component-TextInput-variant-controlSize-md-blockSize",
          "padding-left": "component-TextInput-variant-controlShape-roundedRect-controlSize-md-paddingInlineStart",
          "padding-right": "component-TextInput-variant-controlShape-roundedRect-controlSize-md-paddingInlineEnd",
          "border-top-left-radius": "component-TextInput-variant-controlShape-roundedRect-controlSize-md-borderRadius",
          "font-size": "component-TextInput-variant-controlSize-md-textStyle-fontSize",
          "line-height": "component-TextInput-variant-controlSize-md-textStyle-lineHeight",
          "font-weight": "component-TextInput-variant-controlSize-md-textStyle-fontWeight",
        }),
      },
      {
        target: name,
        want: tb(tokens, {
          "background-color": "component-TextInput-variant-colorRole-neutral-variant-stroked-backgroundColor",
          "border-top-width": "component-TextInput-variant-colorRole-neutral-focus-off-variant-stroked-border-width",
          "border-top-style": "component-TextInput-variant-colorRole-neutral-focus-off-variant-stroked-border-style",
          color: "component-TextInput-anatomy-input-variant-effect-default-color",
        }),
      },
      {
        target: name,
        want: kit(`the edge coolGray-800 at 0.58, 3:1 on white: the toolkit's 0.18 is 1.4:1, ${fitted}`, {
          "border-top-color": "oklch(0.359 0.012 285.8 / 0.58)",
        }),
      },
      {
        target: name,
        state: "focus",
        want: tb(tokens, {
          "border-top-color": "component-TextInput-variant-colorRole-neutral-focus-on-variant-stroked-border-color",
        }),
      },
      {
        target: bad,
        want: tb(tokens, {
          "background-color": "component-TextInput-variant-colorRole-error-focus-off-variant-stroked-backgroundColor",
          "border-top-width": "component-TextInput-variant-colorRole-error-effect-default-variant-stroked-border-width",
        }),
      },
      {
        target: bad,
        want: kit(`the red edge the red label, red-700: ${fitted}`, { "border-top-color": "oklch(0.495 0.19 31.5)" }),
      },
      {
        target: bad,
        state: "focus",
        want: tb(tokens, {
          "background-color": "component-TextInput-variant-colorRole-error-focus-on-variant-stroked-backgroundColor",
        }),
      },
      {
        target: bad,
        state: "focus",
        want: kit("focused, its edge the red it has at rest", { "border-top-color": "oklch(0.495 0.19 31.5)" }),
      },
      {
        target: bad,
        state: "focus",
        want: ring,
      },
      {
        target: off,
        want: tb(tokens, {
          "background-color": "component-TextInput-variant-effect-disabled-variant-stroked-backgroundColor",
          color: "component-TextInput-anatomy-input-variant-effect-disabled-color",
        }),
      },
      {
        target: "#search",
        pseudo: "::placeholder",
        want: kit(`the placeholder the secondary label at 0.76: the toolkit's, at 0.39, is 2.1:1 on white, ${fitted}`, {
          color: "oklch(0.359 0.012 285.8 / 0.76)",
        }),
      },
      {
        target: ".cui-console-field-label",
        want: tb(tokens, {
          "font-size": "component-Label-variant-controlSize-md-inline-off-textStyle-fontSize",
          "line-height": "component-Label-variant-controlSize-md-inline-off-textStyle-lineHeight",
          "font-weight": "component-Label-variant-controlSize-md-inline-off-textStyle-fontWeight",
          color: "component-Label-color",
          "margin-bottom": "component-FormField-anatomy-label-variant-controlSize-md-marginBlockEnd",
        }),
      },
      {
        target: ".cui-console-field-error",
        want: tb(tokens, {
          "font-size": "component-InputError-variant-controlSize-md-textStyle-fontSize",
          "line-height": "component-InputError-variant-controlSize-md-textStyle-lineHeight",
          "font-weight": "component-InputError-variant-controlSize-md-textStyle-fontWeight",
          "margin-top": "component-FormField-anatomy-field-variant-controlSize-md-marginBlockEnd",
        }),
      },
      {
        target: ".cui-console-field-error",
        want: kit(`red-700, the red label: the toolkit's red is 3.6:1 on white, ${fitted}`, {
          color: "oklch(0.495 0.19 31.5)",
        }),
      },
      {
        target: "#note",
        want: kit(
          "a multi-line field: its height its 3 rows' and its padding, not the 30px field's, 6px above and below, taller by its handle",
          { "padding-top": "6px", "padding-bottom": "6px", resize: "vertical", "box-height": "68px" },
        ),
      },
      { target: name, want: kit("as wide as its box, the example's 320px column", { "box-width": "320px" }) },
      {
        target: ".cui-console-field",
        want: kit("its label, field and lines in a column", { display: "flex", "flex-direction": "column" }),
      },
    ],
  },
  {
    name: "disabled with an error",
    example: "disabled-error",
    widths: [1200],
    checks: [
      {
        target: bad,
        want: tb(tokens, {
          "background-color": "component-TextInput-variant-effect-disabled-variant-stroked-backgroundColor",
          color: "component-TextInput-anatomy-input-variant-effect-disabled-color",
        }),
      },
      {
        target: bad,
        want: kit("the edge of a disabled field, which is every field's at rest", {
          "border-top-color": "oklch(0.359 0.012 285.8 / 0.58)",
        }),
      },
      { target: ".cui-console-field-label", want: tb(tokens, { color: "component-Label-color" }) },
      {
        target: ".cui-console-field-error",
        want: kit("its words the red they have under an enabled field", { color: "oklch(0.495 0.19 31.5)" }),
      },
    ],
  },
  {
    name: "disabled with an error, dark",
    example: "disabled-error",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: bad,
        want: kit("the dark side derived, a disabled field's (tokens.css, decision 18)", {
          "border-top-color": "oklch(0.879 0.015 286.1 / 0.42)",
          "background-color": "oklch(0.71 0.019 285.9 / 0.03)",
          color: "oklch(0.879 0.015 286.1 / 0.39)",
        }),
      },
      {
        target: ".cui-console-field-error",
        want: kit("its words the red they have under an enabled field", { color: "oklch(0.706 0.184 29.4)" }),
      },
    ],
  },
  {
    name: "fields phone",
    example: "fields",
    widths: [640, 390],
    checks: [
      {
        target: name,
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyMobileRegular-fontSize",
          "line-height": "typography-textStyle-bodyMobileRegular-lineHeight",
          "box-height": "component-TextInput-variant-controlSize-md-blockSize",
        }),
      },
    ],
  },
  {
    name: "fields touch",
    example: "fields",
    touch: true,
    widths: [390],
    checks: [
      {
        target: name,
        want: kit("a field 44px tall on a touch screen, the HIG's 44pt (Accessibility, Mobility)", {
          "box-height": "44px",
        }),
      },
    ],
  },
  {
    name: "select",
    example: "select",
    widths: [1200],
    checks: [
      {
        target: "select",
        want: tb(tokens, {
          "box-height": "component-TextInput-variant-controlSize-md-blockSize",
          "padding-left": "component-TextInput-variant-controlShape-roundedRect-controlSize-md-paddingInlineStart",
          "border-top-left-radius": "component-TextInput-variant-controlShape-roundedRect-controlSize-md-borderRadius",
          "font-size": "component-TextInput-variant-controlSize-md-textStyle-fontSize",
          "line-height": "component-TextInput-variant-controlSize-md-textStyle-lineHeight",
          "font-weight": "component-TextInput-variant-controlSize-md-textStyle-fontWeight",
        }),
      },
      { target: "select", want: kit("room for its chevron at its end", { "padding-right": "28px" }) },
      {
        target: ".cui-console-select-chevron",
        want: kit("its chevron, Lucide's chevrons-up-down, 13px, 8px in, the secondary label", {
          "box-width": "13px",
          "box-height": "13px",
          "box-right": "1192px",
          color: "oklch(0.359 0.012 285.8 / 0.76)",
        }),
      },
      {
        target: ".cui-console-select-chevron",
        want: kit("its chevron on the select's middle, 8.5px of the 30px above it and below", { "box-y": "8.5px" }),
      },
    ],
  },
  {
    name: "select of the page's width",
    example: "select-width",
    widths: [1200, 390],
    checks: [
      { target: "select", want: kit("the width the page's class gives it", { "box-width": "192px" }) },
      {
        target: ".cui-console-select-chevron",
        want: kit("its chevron 8px in from the select's end, whatever width the page gives the select", {
          "box-left": "171px",
          "box-width": "13px",
        }),
      },
    ],
  },
  {
    name: "fields dark",
    example: "fields",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: name,
        want: kit("the dark side derived; its edge fitted to 3:1 on black at 0.42 (tokens.css, decisions 18, 21)", {
          "background-color": "oklch(0 0 0)",
          "border-top-color": "oklch(0.879 0.015 286.1 / 0.42)",
          color: "oklch(1 0 0 / 0.85)",
        }),
      },
      {
        target: bad,
        want: kit("the dark side derived (tokens.css, decision 18)", {
          "border-top-color": "oklch(0.706 0.184 29.4)",
          "background-color": "oklch(0.654 0.232 28.8 / 0.12)",
        }),
      },
    ],
  },
]);
