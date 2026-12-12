import type { Page } from "../spec.ts";
import { at, typeProps, boxProps, blurProps, flexProps } from "../spec.ts";
import { tvPlayerOpen, tvPlayerURL } from "./tv-player.ts";

// At 1600px alone: a resize closes the menu.
export function tvPlayerMenu(): Page {
  const menu = "amp-contextual-menu .contextual-menu--subtitles";
  const item = [...typeProps, ...boxProps, ...flexProps, "height", "cursor"];
  return {
    url: tvPlayerURL,
    browser: "chrome",
    waitMs: 2000,
    widths: [1600],
    probes: [
      ...tvPlayerOpen(),
      {
        name: "paused",
        click: "button.playback-play__pause",
        afterClickMs: 1500,
        pointer: at(800, 200),
        select: "button.playback-play__play",
        props: ["opacity"],
      },
      {
        name: "menu",
        click: 'button[aria-label="Subtitles"]',
        afterClickMs: 1000,
        pointer: at(800, 200),
        select: menu,
        props: [...boxProps, ...blurProps, "overflow-x", "overflow-y", "width", "z-index"],
        box: true,
        position: true,
      },
      {
        name: "menu.before",
        select: menu,
        pseudo: "::before",
        props: [...boxProps, ...blurProps, "content", "position", "inset"],
      },
      {
        name: "menu.overlay",
        select: "amp-contextual-menu .contextual-menu__overlay",
        props: [...boxProps, ...blurProps, "position"],
        box: true,
      },
      {
        name: "menu.list",
        select: menu + " .contextual-menu__list",
        props: [...boxProps, ...blurProps, "list-style-type"],
        box: true,
      },
      { name: "group", select: menu + " .contextual-menu__group", props: boxProps, box: true },
      {
        name: "group.next",
        select: menu + " .contextual-menu__group + .contextual-menu__group",
        props: boxProps,
        box: true,
      },
      {
        name: "group.title",
        select: menu + " .contextual-menu__group-title",
        props: [...typeProps, ...boxProps, "text-transform"],
        box: true,
      },
      {
        name: "item",
        select: menu + ' .contextual-menu-item button[title="On"]',
        props: item,
        box: true,
        states: ["hover", "focus-visible", "active"],
      },
      {
        name: "item.row",
        select: menu + ' .contextual-menu-item:has(button[title="On"])',
        props: boxProps,
        box: true,
        states: ["hover"],
      },
      {
        name: "item.text",
        select: menu + ' button[title="On"] .contextual-menu-item__option-text',
        props: typeProps,
        box: true,
        position: true,
      },
      { name: "chosen", select: menu + ' .contextual-menu-item button[title="Off"]', props: item, box: true },
      {
        name: "chosen.check",
        select: menu + ' button[title="Off"] .contextual-menu-item__icon-container',
        props: ["color", "width", "height"],
        box: true,
        position: true,
      },
      { name: "sub", select: menu + " .contextual-menu-item--use-html-select label", props: item, box: true },
      { name: "sub.subtext", select: menu + " .contextual-menu-item__subtext", props: typeProps, box: true },
      {
        name: "sub.chevron",
        select: menu + " .contextual-menu-item--use-html-select .contextual-menu-item__icon-container",
        props: ["color", "width", "height"],
        box: true,
        position: true,
      },
    ],
  };
}
