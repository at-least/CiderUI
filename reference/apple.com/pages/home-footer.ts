import { linkProps, type Page, typeProps } from "../spec.ts";

export function homeFooter(): Page {
  const section = "#ac-globalfooter .ac-gf-directory-column-section";
  return {
    url: "https://www.apple.com/",
    widths: [390],
    probes: [
      {
        name: "section.open",
        click: section + " .ac-gf-directory-column-section-title-button",
        select: section,
        props: ["padding-bottom"],
        box: true,
      },
      {
        name: "list.open",
        select: section + " .ac-gf-directory-column-section-list",
        props: [
          "visibility",
          "padding-top",
          "padding-bottom",
          "transition-property",
          "transition-duration",
          "transition-timing-function",
        ],
        box: true,
      },
      {
        name: "item.open",
        select: section + " .ac-gf-directory-column-section-item",
        props: ["margin-bottom", "padding-top"],
        box: true,
      },
      {
        name: "link.open",
        select: section + " .ac-gf-directory-column-section-link",
        props: [
          ...typeProps,
          ...linkProps,
          "display",
          "padding-top",
          "padding-right",
          "padding-bottom",
          "padding-left",
        ],
        box: true,
      },
      {
        name: "icon.open",
        select: section + " .ac-gf-directory-column-section-title-icon",
        props: ["color", "transform"],
      },
    ],
  };
}
