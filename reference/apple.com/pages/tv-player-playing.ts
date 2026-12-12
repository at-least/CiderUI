import type { Page } from "../spec.ts";
import { at, motionProps } from "../spec.ts";
import { tvPlayerOpen, tvPlayerURL } from "./tv-player.ts";

// The pointer still, its script hides the controls 4s on (`video-player-scrim--hidden`). At 1600px alone: a
// resize, and the time it takes, would move both.
export function tvPlayerPlaying(): Page {
  const shown = ["opacity", "visibility", "pointer-events", ...motionProps];
  return {
    url: tvPlayerURL,
    browser: "chrome",
    waitMs: 2000,
    widths: [1600],
    probes: [
      ...tvPlayerOpen(),
      {
        name: "pause",
        select: "button.playback-play__pause",
        props: [...shown, "color", "width", "height"],
        box: true,
      },
      {
        name: "pause.icon",
        select: 'button.playback-play__pause amp-icon[slot="pause"]',
        props: ["color", "width", "height"],
        box: true,
      },
      { name: "play.hidden", select: "button.playback-play__play", props: shown },
      { name: "hidden", select: ".scrim__gradient", props: shown, box: true, hoverAt: at(1599, 200), hoveredMs: 6000 },
      {
        name: "hidden.scrim",
        select: ".video-player-scrim",
        props: [...shown, "cursor"],
        matches: [".video-player-scrim--hidden"],
      },
      { name: "hidden.header", select: ".scrim__header", props: [...shown, "transform"] },
      { name: "hidden.body", select: ".scrim__body", props: [...shown, "transform"] },
      { name: "hidden.footer", select: ".scrim__footer", props: [...shown, "transform"] },
    ],
  };
}
