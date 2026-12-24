import {
  at,
  boxProps,
  flexProps,
  focusProps,
  motionProps,
  type Page,
  type Probe,
  type State,
  typeProps,
} from "../spec.ts";

export const tvPlayerURL =
  "https://tv.apple.com/us/collection/trailers/uts.col.Trailers.umc.cmc.vtoh0mn0xn7t3c643xqonfzy";

// `inDialog` and `inScrim` name the probes after these two that click in the dialog and in its scrim, for a spec that
// reads both at a width after those clicks
export function tvPlayerOpen(inDialog: readonly string[] = [], inScrim: readonly string[] = []): Probe[] {
  return [
    {
      name: "dialog",
      click: "a.lockup",
      afterClickMs: 6000,
      select: "dialog.playback-view",
      props: ["background-color", "color", "padding-top", "padding-left"],
      box: true,
      afterClickOf: inDialog,
    },
    {
      name: "scrim",
      clickAt: at(700, 400),
      afterClickMs: 1000,
      select: ".video-player-scrim",
      props: [
        ...flexProps,
        "grid-template-rows",
        "grid-template-columns",
        "padding-top",
        "padding-left",
        "padding-right",
        "padding-bottom",
        "opacity",
        ...motionProps,
      ],
      box: true,
      afterClickOf: inScrim,
    },
  ];
}

// The video is clicked at a point: over it lies the trailers' carousel, which takes a click on an element.
// Read in Google Chrome (`browser`): Playwright's Chromium opens the player and never plays (its <video>
// never made).
export function tvPlayer(): Page {
  const states: readonly State[] = ["hover", "active", "focus-visible"];
  const control = [
    ...boxProps,
    "color",
    "opacity",
    "cursor",
    "width",
    "height",
    "transform",
    ...focusProps,
    ...motionProps,
  ];
  // read on the input: getComputedStyle with ::-webkit-slider-thumb gave the input's own
  const progressProps = [
    "--progress-track-height",
    "--progress-track-max-height",
    "--progress-track-color",
    "--progress-track-color-elapsed",
    "--progress-track-color-elapsed-active",
    "--progress-thumb-height",
    "--progress-thumb-width",
    "--progress-thumb-color",
    "--progress-thumb-color-active",
    "--progress-thumb-multiplier",
    "--progress-thumb-multiplier-active",
    "--progress-thumb-border-radius",
    "--progress-thumb-box-shadow",
    "--progress-thumb-outline-active",
    "--volume-thumb-box-shadow",
  ];

  return {
    url: tvPlayerURL,
    browser: "chrome",
    waitMs: 2000,
    widths: [1600, 1200],
    probes: [
      ...tvPlayerOpen(["scrim", "play"], ["play"]),
      {
        name: "play",
        click: "button.playback-play__pause",
        afterClickMs: 1500,
        pointer: at(800, 200),
        select: "button.playback-play__play",
        props: control,
        box: true,
        states,
      },
      {
        name: "play.icon",
        select: 'button.playback-play__play amp-icon[slot="play"]',
        props: ["color", "width", "height"],
        box: true,
      },
      {
        name: "pause.hidden",
        select: "button.playback-play__pause",
        props: ["opacity", "visibility", "pointer-events", ...motionProps],
      },
      {
        name: "scrim.gradient",
        select: ".scrim__gradient",
        props: ["background-image", "background-color", "opacity", ...motionProps],
        box: true,
        position: true,
      },
      {
        name: "scrim.header",
        select: ".scrim__header",
        props: ["opacity", ...motionProps],
        box: true,
        position: true,
      },
      {
        name: "scrim.footer",
        select: ".scrim__footer",
        props: ["opacity", "padding-left", "padding-right", "padding-bottom", ...motionProps],
        box: true,
        position: true,
      },
      {
        name: "header",
        select: ".video-player__header",
        props: [...flexProps, "grid-template-columns", "padding-left", "padding-right", "padding-top"],
        box: true,
        position: true,
      },
      {
        name: "footer",
        select: ".video-player__footer",
        props: [
          ...flexProps,
          "grid-template-columns",
          "grid-template-rows",
          "grid-template-areas",
          "padding-left",
          "padding-right",
          "padding-bottom",
        ],
        box: true,
        position: true,
      },
      { name: "title", select: ".video-player__metadata .title", props: typeProps, box: true, position: true },
      {
        name: "progress",
        select: ".video-player__progress",
        props: ["padding-top", "padding-bottom", "margin-top"],
        box: true,
        position: true,
      },
      {
        name: "progress.bar",
        select: "amp-playback-controls-progress",
        props: [...flexProps, "grid-template-columns", "grid-template-rows", "grid-template-areas"],
        box: true,
        position: true,
      },
      {
        name: "elapsed",
        select: "amp-playback-controls-progress >>> time.elapsed",
        props: [...typeProps, "font-variant-numeric", "font-feature-settings", "text-align", "grid-area"],
        box: true,
        position: true,
      },
      {
        name: "remaining",
        select: "amp-playback-controls-progress >>> time.remaining",
        props: [...typeProps, "font-variant-numeric", "font-feature-settings", "text-align", "grid-area"],
        box: true,
        position: true,
      },
      {
        name: "scrubber",
        select: 'amp-playback-controls-progress >>> input[type="range"]',
        props: ["height", "cursor", "background-color", "color", ...focusProps],
        vars: progressProps,
        box: true,
        position: true,
        states,
      },
      {
        name: "volume",
        select: ".video-player__volume",
        props: [...flexProps, "grid-template-columns"],
        box: true,
        position: true,
      },
      {
        name: "volume.range",
        select: 'amp-volume-control >>> input[type="range"]',
        props: ["height", "width", "cursor", "color", ...focusProps],
        vars: progressProps,
        box: true,
        position: true,
        states,
      },
      {
        name: "volume.button",
        select: "button.volume-unified__indicator",
        props: control,
        box: true,
        position: true,
        states,
      },
      {
        name: "volume.icon",
        select: "button.volume-unified__indicator svg",
        props: ["color", "fill", "width", "height"],
        box: true,
      },
      {
        name: "controls",
        select: ".video-player__controls",
        props: [...flexProps, "grid-area"],
        box: true,
        position: true,
      },
      {
        name: "subtitles",
        select: "amp-captions-control >>> button.contextual-menu__trigger",
        props: [...control, "backdrop-filter"],
        box: true,
        position: true,
        states,
      },
      {
        name: "subtitles.icon",
        select: "amp-captions-control >>> amp-icon",
        props: ["color", "width", "height"],
        box: true,
      },
      {
        name: "audio",
        select: "amp-audio-tracks-control >>> label",
        props: control,
        box: true,
        position: true,
        states: ["hover"],
      },
      {
        name: "audio.select",
        select: "amp-audio-tracks-control >>> select",
        props: ["opacity", "color", "appearance", "cursor", "position", "width", "height", ...focusProps],
        box: true,
        states: ["hover", "focus-visible"],
      },
      {
        name: "fullscreen",
        select: "amp-playback-controls-full-screen >>> button",
        props: control,
        box: true,
        position: true,
        states,
      },
      {
        name: "fullscreen.icon",
        select: "amp-playback-controls-full-screen >>> amp-icon",
        props: ["color", "width", "height"],
        box: true,
      },
    ],
  };
}
