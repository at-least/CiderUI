import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { playwrightDriver } from "./page.ts";
import type { Example } from "./parts.ts";
import { eachPass, openedParts, passName, sweepWidths } from "./passes.ts";
import type { Finding, Placed } from "./undecided.ts";

interface Audit {
  // what breaks a rule and what axe could not decide, which it lists apart: a text drawn in its ground's own color, a text
  // of one character that is too faint, an ARIA reference that names no element
  readonly findings: readonly Finding[];
  // the elements whose contrast axe answered for, whatever it said, but for a field it passes as hidden
  readonly contrastOf: readonly string[];
}

function text(data: unknown, key: string): string | undefined {
  const value: unknown =
    typeof data === "object" && data !== null ? Object.entries(data).find(([name]) => name === key)?.[1] : undefined;
  return typeof value === "string" ? value : undefined;
}

// `within` is a selector of what is read, the whole page without it
export async function audit(page: Page, rules: string[], within?: string): Promise<Audit> {
  // run whole in the page, which holds no frame, where axe would open a blank page beside it for each reading
  const axe = new AxeBuilder({ page }).withRules(rules).setLegacyMode();
  const { violations, incomplete, passes } = await (within === undefined ? axe : axe.include(within)).analyze();
  const findings = [
    ...violations.map((result) => ({ result, decided: true })),
    ...incomplete.map((result) => ({ result, decided: false })),
  ].flatMap(({ result, decided }) =>
    result.nodes.map((node): Finding => {
      const data = [...node.any, ...node.all, ...node.none].map((check): unknown => check.data);
      const [word] = data.flatMap((one) => text(one, "messageKey") ?? []);
      const [colors] = data.flatMap((one) => {
        const [fg, bg] = [text(one, "fgColor"), text(one, "bgColor")];
        return fg === undefined || bg === undefined ? [] : [{ fg, bg }];
      });
      return {
        rule: result.id,
        ...(decided ? {} : { undecided: word ?? "no word of axe's" }),
        target: node.target.join(" "),
        said: (node.failureSummary ?? "").replaceAll(/\s+/g, " "),
        ...(colors === undefined ? {} : { colors }),
      };
    }),
  );
  return {
    findings,
    contrastOf: [...violations, ...incomplete, ...passes]
      .filter(({ id }) => id.startsWith("color-contrast"))
      .flatMap(({ nodes }) => nodes)
      .filter(({ any }) => !any.some((check) => text(check.data, "messageKey") === "hidden"))
      .map((node) => node.target.join(" ")),
  };
}

interface Texts {
  readonly answered: string[];
  readonly markup: string;
  readonly within: string;
}

// the texts of the example, but for a disabled control's and its label's, which WCAG 2.2's 1.4.3 asks no contrast of: how
// many the markup holds, and each the page draws that axe answered nothing for
function textsBeside({ answered, markup, within }: Texts): { held: number; leftOut: string[] } {
  const off = ":disabled, [aria-disabled=true]";
  const texts = (body: HTMLElement): Element[] =>
    [...body.querySelectorAll("*")].filter(
      (e) =>
        [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && /\S/.test(n.textContent ?? "")) &&
        e.closest(off) === null &&
        e.closest("label")?.control?.matches(off) !== true,
    );
  const judged = new Set(answered.map((selector) => document.querySelector(selector)));
  return {
    held: texts(new DOMParser().parseFromString(markup, "text/html").body).length,
    // a skip link is clipped to a pixel until it has the focus
    leftOut: texts(document.body)
      .filter(
        (e) =>
          e.closest(within) !== null &&
          !judged.has(e) &&
          e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
          e.getBoundingClientRect().width > 1,
      )
      .map((e) => `${[e.tagName.toLowerCase(), ...e.classList].join(".")} "${e.textContent.trim().slice(0, 40)}"`),
  };
}

// axe cuts what is opened at each element round it of overflow: hidden, a card or the root, where the browser's top layer
// is cut by nothing: of the global nav's opened menu it read one link, and of a card's opened dialog none. And it asks
// that a ground hold its text's whole content box, which stands out of a line lower than the face. An <svg> that draws
// nothing (a chart's with no bar) is to axe a ground it cannot see through, over the words behind it, so one that
// markEmpty marked is hidden
const readable =
  ":has(:popover-open){overflow:visible!important}*{line-height:normal!important}[data-cui-empty]{visibility:hidden!important}";

// each <svg> that holds nothing and has no ground of its own, which would cover the words
function markEmpty(): void {
  for (const svg of document.querySelectorAll("svg:empty")) {
    const { backgroundColor, backgroundImage } = getComputedStyle(svg);
    svg.toggleAttribute("data-cui-empty", backgroundColor === "rgba(0, 0, 0, 0)" && backgroundImage === "none");
  }
}

// axe answers nothing for a text of marks alone ("—", "↩") and leaves a faint one of one character undecided, so each is
// read as two letters in its place, drawn in its color
function spellMarks(): void {
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode() !== null) {
    const { currentNode } = texts;
    const said = (currentNode.textContent ?? "").trim();
    if (said.length === 1 || (said !== "" && !/[\p{L}\p{N}]/u.test(said))) {
      currentNode.textContent = "Aa";
    }
  }
}

// axe reads a field's own color and none of its placeholder's, so a placeholder drawn is written as the field's value in
// its color: at each width, which may give it another
function spellPlaceholders(): void {
  for (const field of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")) {
    if (field.hasAttribute("data-cui-spelt")) {
      field.value = "";
      field.style.removeProperty("color");
    }
    if (field.value === "" && field.placeholder.trim() !== "") {
      const { color } = getComputedStyle(field, "::placeholder");
      field.value = field.placeholder;
      field.style.color = color;
      field.setAttribute("data-cui-spelt", "");
    }
  }
}

export interface TextAudit {
  readonly found: readonly Placed[];
  // a text drawn that axe did not answer for, and an example whose every text it passed over: a sweep that reads nothing
  // finds nothing
  readonly unread: readonly string[];
}

// the example in each frame (a surface's name and its markup) at a desktop's width and a phone's, as it comes, then what
// is opened in it, whose sheet lies over the rest
export async function auditTexts(
  page: Page,
  example: Example,
  frames: readonly { readonly name: string; readonly markup: string }[],
  rules: string[],
): Promise<TextAudit> {
  const driver = playwrightDriver(page);
  const found: Placed[] = [];
  const unread: string[] = [];
  await page.addStyleTag({ content: readable });
  for (const { name, markup } of frames) {
    let answers = 0;
    let texts = 0;
    await page.evaluate((shown) => {
      document.body.innerHTML = shown;
    }, markup);
    await eachPass(driver, sweepWidths, async (pass) => {
      const at = `${name} at ${passName(pass)}`;
      const within = pass.opened ? openedParts : "body";
      // in each pass, as the kit's script writes the confirm dialog's texts when it is opened
      await page.evaluate(spellMarks);
      await page.evaluate(spellPlaceholders);
      // at each width, which may give it a ground or take it
      await page.evaluate(markEmpty);
      const { findings, contrastOf } = await audit(page, rules, within);
      const beside = { answered: [...contrastOf], markup: example.markup, within };
      const { held, leftOut } = await page.evaluate(textsBeside, beside);
      answers += contrastOf.length;
      texts = held;
      found.push(...findings.map((finding) => ({ at, finding })));
      unread.push(
        ...leftOut.map(
          (one) =>
            `on the ${at}: axe answered nothing for ${one}: draw it as a text that axe reads (of a size, on the page, clipped by nothing), or leave it out in browser/harness/audit.ts's textsBeside with the reason`,
        ),
      );
    });
    if (texts > 0 && answers === 0) {
      unread.push(
        `on the ${name}: axe answered for none of the example's ${String(texts)} texts: draw them (look at what hides them all: display, visibility, a size of 0), or leave them out in browser/harness/audit.ts's textsBeside with the reason`,
      );
    }
  }
  return { found, unread };
}
