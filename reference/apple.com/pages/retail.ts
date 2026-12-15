import { boxProps, focusProps, motionProps, type Page, type Probe, typeProps } from "../spec.ts";

interface RetailField {
  readonly id: string;
  readonly labelClass: string;
  readonly inputClass: string;
}

interface RetailArea {
  readonly class: string;
  readonly box: string;
  readonly label: string;
}

interface RetailDropdown {
  readonly class: string;
  readonly attrs: string;
}

export function retailProbes(): Probe[] {
  const field = (f: RetailField): string => {
    return (
      '<div class="form-textbox"><input type="text" class="form-textbox-input' +
      f.inputClass +
      '" id="' +
      f.id +
      '" required value=""><label class="form-textbox-label' +
      f.labelClass +
      '" for="' +
      f.id +
      '">Email</label></div>'
    );
  };
  // the markup the gift card's page gives an empty required field the focus has left (giftcard:error*)
  const errorMarkup =
    '<div class="form-textbox is-error"><input type="text" class="form-textbox-input" id="cui-error" aria-invalid="true" value=""><label class="form-textbox-label" for="cui-error">Email</label><div><div class="is-error"><div class="form-message-wrapper" id="cui-error-message"><span class="form-message">Please enter a valid email.</span></div></div></div></div>';
  const disabledMarkup =
    '<div class="form-textbox"><input type="text" class="form-textbox-input" id="cui-disabled" disabled value=""><label class="form-textbox-label" for="cui-disabled">Email</label></div>';
  // the feedback form's markup (feedback:textarea*) with the classes apple.com's script sets, read here
  // under the store's stylesheet
  const area = (a: RetailArea): string => {
    return (
      '<div class="form-textbox' +
      a.class +
      '"><div class="form-textarea' +
      a.box +
      '"><textarea id="cui-area" aria-labelledby="cui-area-label"></textarea></div><span class="form-textbox-label' +
      a.label +
      '" id="cui-area-label">Comments</span></div>'
    );
  };
  // the trade-in's markup (tradein:dropdown*), nothing chosen, with the class apple.com's script sets
  const dropdown = (d: RetailDropdown): string => {
    return (
      '<div class="form-dropdown' +
      d.class +
      '"><label class="form-dropdown-label form-dropdown-label-placeholder" for="cui-dd">Choose your model</label><select id="cui-dd" class="form-dropdown-select form-dropdown-selectnone"' +
      d.attrs +
      '><option value="">Select</option></select><span class="form-dropdown-chevron" aria-hidden="true"></span></div>'
    );
  };
  const plainField = field({ id: "cui-text-field", labelClass: "", inputClass: "" });
  const floatedField = field({
    id: "cui-text-field",
    labelClass: " form-textbox-eyebrow-label",
    inputClass: " form-textbox-entered",
  });
  const plainArea = area({ class: "", box: "", label: "" });
  const focusedArea = area({ class: "", box: " focused", label: " form-textbox-eyebrow-label" });
  const errorArea = area({ class: " is-error", box: "", label: "" });
  const disabledArea = area({ class: "", box: " disabled", label: "" });
  const errorDropdown = dropdown({ class: " is-error", attrs: "" });
  const disabledDropdown = dropdown({ class: "", attrs: " disabled" });
  return [
    {
      name: "field.search",
      select: "#store-search-input",
      props: ["padding-top", "padding-right", "padding-bottom", "padding-left", "height"],
      box: true,
    },
    { name: "field", inject: plainField, into: "main", props: ["position", "height"], box: true },
    {
      name: "field.input",
      inject: plainField,
      into: "main",
      select: "input",
      props: [...typeProps, ...boxProps, "height", "box-sizing", ...focusProps, ...motionProps],
      box: true,
      states: ["hover", "focus", "focus-visible", "focus+focus-visible"],
    },
    {
      name: "field.label",
      inject: plainField,
      into: "main",
      select: "label",
      props: [...typeProps, "position", "top", "left", "transform", "pointer-events", "white-space", ...motionProps],
    },
    {
      name: "field.label-floated",
      inject: floatedField,
      into: "main",
      select: "label",
      props: [...typeProps, "position", "top", "left"],
    },
    {
      name: "field.error",
      inject: errorMarkup,
      into: "main",
      select: "input",
      props: ["color", "background-color", "border-top-color", "border-top-width"],
    },
    { name: "field.error-label", inject: errorMarkup, into: "main", select: "label", props: ["color"] },
    { name: "field.error-message", inject: errorMarkup, into: "main", select: ".form-message", props: typeProps },
    {
      name: "field.error-icon",
      inject: errorMarkup,
      into: "main",
      select: ".form-message-wrapper",
      pseudo: "::before",
      props: ["content", "font-family", "font-size", "line-height", "color", "padding-right", "display"],
    },
    {
      name: "field.disabled",
      inject: disabledMarkup,
      into: "main",
      select: "input",
      props: ["color", "background-color", "border-top-color", "opacity", "cursor"],
    },
    {
      name: "field.disabled-label",
      inject: disabledMarkup,
      into: "main",
      select: "label",
      props: ["color", "opacity"],
    },
    {
      name: "textarea",
      inject: plainArea,
      into: "main",
      select: ".form-textarea",
      props: [
        ...typeProps,
        ...boxProps,
        "height",
        "box-sizing",
        "display",
        "border-top-width",
        "border-top-style",
        "border-top-color",
        "border-top-left-radius",
        "outline-style",
        ...motionProps,
      ],
      box: true,
    },
    {
      name: "textarea.input",
      inject: plainArea,
      into: "main",
      select: "textarea",
      props: [
        ...typeProps,
        ...boxProps,
        "height",
        "min-height",
        "box-sizing",
        "resize",
        "outline-style",
        "border-top-width",
        "border-top-style",
      ],
      box: true,
    },
    {
      name: "textarea.label",
      inject: plainArea,
      into: "main",
      select: ".form-textbox-label",
      props: [...typeProps, "position", "top", "left", "pointer-events", "white-space", ...motionProps],
    },
    {
      name: "textarea.focused",
      inject: focusedArea,
      into: "main",
      select: ".form-textarea",
      props: [...boxProps, "height", "border-top-width", "border-top-color", "outline-style"],
      box: true,
    },
    {
      name: "textarea.label-floated",
      inject: focusedArea,
      into: "main",
      select: ".form-textbox-label",
      props: [...typeProps, "top", "left"],
    },
    {
      name: "textarea.error",
      inject: errorArea,
      into: "main",
      select: ".form-textarea",
      props: ["color", "background-color", "border-top-color", "border-top-width"],
    },
    { name: "textarea.error-label", inject: errorArea, into: "main", select: ".form-textbox-label", props: ["color"] },
    {
      name: "textarea.disabled",
      inject: disabledArea,
      into: "main",
      select: ".form-textarea",
      props: ["color", "background-color", "border-top-color"],
    },
    {
      name: "textarea.disabled-input",
      inject: disabledArea,
      into: "main",
      select: "textarea",
      props: ["color", "-webkit-text-fill-color"],
    },
    {
      name: "dropdown.error",
      inject: errorDropdown,
      into: "main",
      select: "select",
      props: ["background-color", "border-top-color", "border-top-width", "cursor"],
      states: ["focus"],
    },
    { name: "dropdown.error-label", inject: errorDropdown, into: "main", select: "label", props: ["color"] },
    {
      name: "dropdown.disabled",
      inject: disabledDropdown,
      into: "main",
      select: "select",
      props: ["color", "background-color", "border-top-color", "cursor", "opacity"],
    },
    { name: "dropdown.disabled-label", inject: disabledDropdown, into: "main", select: "label", props: ["color"] },
    {
      name: "dropdown.disabled-chevron",
      inject: disabledDropdown,
      into: "main",
      select: ".form-dropdown-chevron",
      props: ["opacity"],
    },
    {
      name: "field.input-filled",
      inject: floatedField,
      into: "main",
      select: "input",
      props: [...typeProps, ...boxProps],
    },
  ];
}

export function retail(): Page {
  return {
    url: "https://www.apple.com/retail/",
    probes: retailProbes(),
  };
}
