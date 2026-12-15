import { addClass, attr, focusProps, motionProps, noAttr, type Page, pick, setValue, typeProps } from "../spec.ts";
import { search } from "./search.ts";

interface SvgSize {
  readonly width: number;
  readonly height: number;
}

interface SuggestionRow {
  readonly href: string;
  readonly term: string;
  readonly rest: string;
}

// Nothing is typed and no suggestion asked for: the search is marked as apple.com's script marks it with
// suggestions (globalnav-search-with-results, `set`'s classList: no event), and in the quick links' place is
// a copy of what its script writes then (its _createAMLSearchTemplate in globalheader.umd.js), its icons
// empty SVGs of apple.com's images' sizes (9 by 16 and 13 by 25). The copy is outside the results' current
// box, so none of the script's motion runs on it. Read only.
export function searchSuggestions(): Page {
  const space = [
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "margin-top",
    "margin-right",
    "margin-bottom",
    "margin-left",
  ];
  const fly = "#globalnav-submenu-search";
  const wide = [1600, 1200, 900, 834];
  const phone = [833, 390];
  const input = fly + " .globalnav-searchfield-input";
  const sets = [setValue(input, "iph")];
  for (const b of [fly + " .globalnav-searchfield-reset", fly + " .globalnav-searchfield-submit"]) {
    sets.push(attr(b, "tabindex", "0"), noAttr(b, "disabled"), noAttr(b, "aria-hidden"));
  }
  sets.push(
    addClass("#globalnav .globalnav-search", "globalnav-search-with-results"),
    attr(fly + " .globalnav-searchresults-current", "hidden", ""),
  );
  const svg = ({ width, height }: SvgSize): string =>
    `<svg width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"></svg>`;
  const images = (regular: SvgSize, compact: SvgSize): string =>
    `<span class="globalnav-image-regular globalnav-link-image">${svg(regular)}</span><span class="globalnav-image-compact globalnav-link-image">${svg(compact)}</span>`;

  const row = (r: SuggestionRow): string => {
    return (
      '<li class="globalnav-searchresults-list-item" role="listitem"><a class="globalnav-searchresults-list-link" href="' +
      r.href +
      '"><span class="globalnav-searchresults-list-icon">' +
      images({ width: 9, height: 16 }, { width: 13, height: 25 }) +
      '</span><span class="globalnav-searchresults-list-text"><span class="globalnav-searchresults-list-text-highlight">' +
      r.term +
      "</span>" +
      r.rest +
      "</span></a></li>"
    );
  };
  const section = (title: string, ...rows: string[]): string =>
    '<div class="globalnav-searchresults-container"><h2 class="globalnav-searchresults-header">' +
    title +
    '</h2><ul class="globalnav-searchresults-list" role="list">' +
    rows.join("") +
    "</ul></div>";

  const suggestions =
    "<div>" +
    section(
      "Suggested Links",
      row({ href: "#iphone-18-pro", term: "iPh", rest: "one 18 Pro" }),
      row({ href: "#iphone-air", term: "iPh", rest: "one Air" }),
    ) +
    section(
      "Suggested Searches",
      row({ href: "#search-iphone", term: "iph", rest: "one" }),
      row({ href: "#search-iphone-case", term: "iph", rest: "one case" }),
    ) +
    "</div>";
  const into = fly + " .globalnav-searchresults";
  const links = ".globalnav-searchresults-container:first-child";
  const searches = ".globalnav-searchresults-container:last-child";
  const page = search();
  return {
    ...page,
    probes: [
      ...pick(page.probes, "nav", "nav.phone"),
      { name: "search", set: sets, select: "#globalnav .globalnav-search", props: ["display"] },
      { name: "current", select: fly + " .globalnav-searchresults-current", props: ["display"] },
      {
        name: "field",
        select: fly + " .globalnav-searchfield",
        props: [...space, "height"],
        box: true,
        position: true,
      },
      { name: "results", select: fly + " .globalnav-searchresults", props: space, box: true, position: true },
      { name: "links", inject: suggestions, into, select: links, props: space, box: true, position: true },
      {
        name: "searches",
        inject: suggestions,
        into,
        select: searches,
        props: space,
        box: true,
        position: true,
      },
      {
        name: "links.header",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-header",
        props: [...typeProps, ...space, "opacity"],
        box: true,
        position: true,
      },
      {
        name: "searches.header",
        inject: suggestions,
        into,
        select: searches + " .globalnav-searchresults-header",
        props: [...typeProps, ...space, "opacity"],
        box: true,
        position: true,
      },
      {
        name: "links.list",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list",
        props: [...space, "list-style-type"],
        box: true,
        position: true,
      },
      {
        name: "links.item",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-item:first-child",
        props: [...space, "display", "opacity"],
        box: true,
        position: true,
      },
      {
        name: "links.item2",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-item:last-child",
        props: space,
        box: true,
        position: true,
      },
      {
        name: "searches.item",
        inject: suggestions,
        into,
        select: searches + " .globalnav-searchresults-list-item:first-child",
        props: space,
        box: true,
        position: true,
      },
      {
        name: "searches.item2",
        inject: suggestions,
        into,
        select: searches + " .globalnav-searchresults-list-item:last-child",
        props: space,
        box: true,
        position: true,
      },
      {
        name: "link",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-link",
        props: [
          ...typeProps,
          ...space,
          "display",
          "align-items",
          "text-decoration-line",
          "background-color",
          "border-top-left-radius",
          ...motionProps,
        ],
        box: true,
        position: true,
      },
      {
        name: "text",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-text",
        props: typeProps,
        box: true,
        position: true,
      },
      {
        name: "highlight",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-text-highlight",
        props: [...typeProps, "background-color", "display", ...motionProps],
        box: true,
        position: true,
      },
      {
        name: "links.icon",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-icon",
        props: [...space, "display", "fill"],
        box: true,
        position: true,
      },
      {
        name: "searches.icon",
        inject: suggestions,
        into,
        select: searches + " .globalnav-searchresults-list-icon",
        props: [...space, "display", "fill"],
        box: true,
        position: true,
      },
      {
        name: "searches.image",
        inject: suggestions,
        into,
        select: searches + " .globalnav-image-regular svg",
        props: ["width", "height", "fill", "display"],
        box: true,
        position: true,
        widths: wide,
      },
      {
        name: "searches.image-compact",
        inject: suggestions,
        into,
        select: searches + " .globalnav-image-compact svg",
        props: ["width", "height", "fill", "display"],
        box: true,
        position: true,
        widths: phone,
      },
      {
        name: "link.states",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-link",
        props: ["color", "background-color", ...focusProps],
        states: ["hover", "focus-visible"],
      },
      {
        name: "highlight.states",
        inject: suggestions,
        into,
        select: links + " .globalnav-searchresults-list-text-highlight",
        stateOn: links + " .globalnav-searchresults-list-link",
        props: ["color"],
        states: ["hover", "focus-visible"],
      },
      {
        name: "searches.icon-states",
        inject: suggestions,
        into,
        select: searches + " .globalnav-searchresults-list-icon",
        stateOn: searches + " .globalnav-searchresults-list-link",
        props: ["fill"],
        states: ["hover", "focus-visible"],
      },
    ],
  };
}
