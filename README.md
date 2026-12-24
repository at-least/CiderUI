# ciderui

Agents write ciderui entirely, and it is fully optimized for agent vibe coding and debugging. This README is the only file written for people; every other document, comment and line of code is written for the agents that read and change them. What is decided, and why, is in [DESIGN.md](DESIGN.md).

## What it is

apple.com's look for websites, as one dependency: a small contract of CSS variables (`--cui-*`) — the colors, the type, the focus ring, the shadows —, the type as classes, apple.com's parts as classes (`cui-pill-button`, `cui-global-nav`, `cui-text-field`, …), Inter where the system font is not SF, and a Swift package that writes the parts' markup, each part a typed value on [TypedHTML](https://github.com/at-least/typed-html), carries the stylesheets and fonts, and draws every [Lucide](https://lucide.dev) icon; and a [Zola](https://www.getzola.org) theme in the same look. No part needs JavaScript: behavior comes from HTML's own elements. The one script it ships fills the console's confirm dialog, and a console page loads it only when it has that dialog. Its values are measured on Apple's own pages; where one departs, its test says why.

## How it fits together

```
apple.com, measured (reference/: each value's probe, page, browser, date)
        │
        ▼
styles/ (tokens.css · theme.css · base.css · type.css) · components/<set>/<part>/
        │
        │  npm run dist builds each set
        ▼
dist/site.css, dist/console.css — generated into the Swift package
        │  Page, ConsolePage link them; the site serves each set's and Font's servedFiles;
        │  CiderSite, CiderConsole write the markup, CiderIcons the icons
        ▼
a site: its pages in Swift (Sources/), or a Zola site on zola/; no script of ciderui's but
        │  the console's confirm dialog's, ConsoleConfirmScript.servedFiles
        │
        ▼
one-gate test: every part, in headless Chromium, WebKit and Firefox, against reference/'s values;
              the Swift parts against the same examples, on the Mac and in Linux
```

## Use it

The package is this repository (`Package.swift` at its root, its sources in `Sources/`, its plugin in `Plugins/`, its tests in `Tests/`): `CiderSite` for apple.com's look, `CiderConsole` for the console's, `CiderIcons` for Lucide, `CiderFonts` for the faces the stylesheets name, on TypedHTML, with Swift 6.2 and the standard library alone, on macOS and Linux. A site takes it by its URL and version, `.package(url: "https://github.com/at-least/cider-ui.git", from: "0.17.0")` in its manifest (one that took it by its old address changes what "From the old addresses" lists), a target's product `.product(name: "CiderSite", package: "cider-ui")`; TypedHTML comes with it, by its own URL. Each part's markup is its examples, in the directory named as its class without `cui-`: `components/site/pill-button/examples/*.html`, `components/console/console-banner/examples/*.html`, each written by its fixture in `Sources/examples`. Every target that depends on the package, tests included, takes `plugins: [.plugin(name: "CiderLint", package: "cider-ui")]` beside TypedHTML's lint plugin. In the manifest, give at least one target TypedHTML's lint, which then refuses each target that leaves CiderLint out (it reads the package's `typedhtml-kit.txt`). To have a target checked, write its `name:` as a literal or a `let` of one, and its list of plugins as one written out, a `let` or a `+` of them. Write at least one target that takes TypedHTML's lint so, as no target is refused where the lint can read none that takes it. What it does not follow (a function's result, a variable, a `?:` whose ways differ, a target under `#if`) it refuses in no build. The lint of the first target it reads as taking TypedHTML's lint (a test target only where no other does), or of every target where it reads none so, says it in its summary: the line of the build that begins `typedhtml-lint:`, which names the target, the reason and, for what was not followed, the line of the manifest. A target's build then fails on a `cui-` class or a theme slot's utility (`text-(--cui-c-text)`) in its sources, or in those of a target it depends on that takes TypedHTML and not this package, in the same package or in one named by path (one that does not take TypedHTML is not read: it names no `Class`, and only a generic of its own gives one), each error naming the part, the style or the utility to write instead, and, where that other target cannot write it, that it goes to a target that depends on `CiderSite` or `CiderConsole`. Of the `cui-` names in a test target's sources only one the kit does not write is refused, so a test compares the kit's markup with `"cui-pill-button"` and fails at its build once a class it names is renamed, the error naming the new one, and a name planted on purpose ends its line with `// ciderui-lint: planted`.

```swift
import CiderIcons
import CiderSite
import TypedHTML

let page = Page(
  lang: "en", title: "Sign In",
  beforeMain: [
    GlobalNav(
      wordmark: "Cider", home: "/", link: GlobalNav.Link(label: "Store", action: .link("/store")),
      ariaLabel: "Global", skipLabel: "Skip to Content", openAriaLabel: "Menu",
      closeAriaLabel: "Close")
  ],
  main: [
    Form(
      action: "/sign-in", method: .post,
      children: [
        TextField(
          id: "email", type: .email, label: "Email", autocomplete: .field(.email),
          validity: .error("Please enter a valid email address.")),
        PillButton(label: "Continue", action: .submit(), icon: Lucide.arrowRight()),
      ])
  ])

let html = page.document.render().html
```

The page writes the `<main id="main">` the global nav's skip link goes to, around `main:`, between `beforeMain:` and `afterMain:`. A part writes its own classes, ids and ARIA, so a page cannot misspell one: the field's input is `id="email"`, its error line `id="email-error"`, wired by `aria-describedby`, and the field takes no `aria:` to undo it. A pill is a link or a button by its `action`, so `.link("/store", disabled: true)` does not compile; a nav with no link, or a field given a `name:` apart from its `id:`, does not either. Words a part requires (a label, an accessible name) are TypedHTML's `Words`: a literal, or `Words(text) ?? "…"` for text made at run time, which is `nil` when the text is blank. A mistake the compiler cannot see (blank words, an id that is not one token, a blank URL where a part draws a way to another page) never stops the server, but for a number field's range whose lower bound is above its upper (`.number(9...1)`), at which Swift itself stops it. After any other the page is still written, and `page.document.render().refusals` lists each refusal at the line where the part was written, for the server to log: a refusal's description (`"\(refusal)"`) holds no value it refused, which a row of data may have given (a name, an email), and `refusal.value` holds that value apart, for a log that keeps it elsewhere or not at all; `refusal.withValue` writes it in place, for a test. A site's test calls `page.document.check()`, which returns the same refusals and the page's own rules.

### Serving the stylesheets, fonts and the confirm script

The page links its set's stylesheet itself, at `SiteStylesheet.path` (or `ConsoleStylesheet.path`), which changes with the stylesheet. The site serves the files: each set's `servedFiles`, `CiderFonts`'s `Font.servedFiles`, the faces the stylesheets name, and, on a console that asks before a request, `ConsoleConfirmScript.servedFiles`, the script of its confirm dialog. A served file is the `path` to route and a `response` function. The function takes the request's `Accept-Encoding` header, or `nil` when the request has none, and gives everything to send: the headers, in order, and the body. A route sends them as they are.

```swift
import CiderConsole
import CiderFonts
import CiderSite

let servedFiles =
  SiteStylesheet.servedFiles + ConsoleStylesheet.servedFiles + ConsoleConfirmScript.servedFiles
  + Font.servedFiles

func response(path: String, acceptEncoding: String?) -> (
  headers: [(name: String, value: String)], body: [UInt8]
)? {
  servedFiles.first { $0.path == path }?.response(acceptEncoding)
}
```

Call `response(path:acceptEncoding:)` from your server's handler, or register one route per file in a loop over `servedFiles`; leave out the set your site does not use. A stylesheet's or the script's response is gzip when the request accepts it and plain otherwise, cached for a year because its path carries a hash, and it always says `Vary: Accept-Encoding`. A font's response is cached for a day, because its path carries no hash.

### A console page

A console page is written the same way, with `CiderConsole`. The page takes one `ConsoleContent`. The content takes the sidebar, the page's title, and the parts that go under the title as its `children:`.

```swift
import CiderConsole
import TypedHTML

let jobsPage = ConsolePage(
  lang: "en",
  content: ConsoleContent(
    sidebar: ConsoleSidebar(
      wordmark: "Acme", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Console", skipLabel: "Skip to Content", openAriaLabel: "Menu",
      closeAriaLabel: "Close"),
    title: "Jobs",
    children: [
      ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["Backup", "Report"])
    ]))

let jobsHTML = jobsPage.document.render().html
```

The content writes the sidebar first, then the `<main id="main">` that the sidebar's skip link goes to, with the title as its heading and the table under it. The page's `<title>` is the content's title followed by the sidebar's wordmark. The page links `ConsoleStylesheet.path` itself, and the site serves `ConsoleStylesheet.servedFiles`, as above.

A button or a form that asks before it sends its request takes a `ConsoleConfirm`, the question and the words of the page's confirm dialog: `ConsoleButton(label: "Delete", action: .button(), hx: Hx(request: .post("/jobs/12/delete")), confirm: ask)`, or `ConsoleForm(hx:confirm:id:class:children:)` around the form's fields. Both write the question for htmx and the dialog's words together, so neither can be left out. The page's confirm dialog is the kit's: `ConsolePage(lang: "en", content: jobs, confirmDialog: ConsoleConfirmDialog(cancel: "Cancel"))` writes it after the content and, in the head, the `<script defer>` of ciderui's script, which fills the dialog from the asking element and sends the request only when its action is chosen; the site serves `ConsoleConfirmScript.servedFiles`, as above, and loads htmx itself. Which version of htmx to serve, and what the older ones get wrong, TypedHTML's README says where it tells what `Hx` writes: read the one in `.build/checkouts/typed-html`, which is of the version your build takes. A site that wrote its own confirm script and dialog deletes both and serves the kit's.

### Your own utilities

A set's stylesheet ships the utilities its examples write and no other: any other utility a page writes needs a second stylesheet, linked in the page's `head:` after the kit's. Build it with Tailwind 4.3.3's CLI (npm's `@tailwindcss/cli` and `tailwindcss`, installed at your package's root, above SwiftPM's checkout of the kit) from an entry at that root of one import, the kit's `styles/utilities.css`, and the sources your classes are written in:

```css
@import "./.build/checkouts/cider-ui/styles/utilities.css";
@source "./Sources";
```

TypedHTML's lint refuses a class that no stylesheet of its target defines, so a target that writes classes names the stylesheet that has them in `typedhtml-lint.txt`, beside your `Package.swift`. For this second stylesheet, which holds every utility your `Sources` write, the line ends with the command that builds it:

```
--stylesheet Site: public/utilities.css, built by npx @tailwindcss/cli -i utilities.css -o public/utilities.css --minify
```

A target whose pages write only utilities the kit's stylesheet ships names the one those pages load, by its path alone: `--stylesheet Site: .build/checkouts/cider-ui/dist/site.css` for `CiderSite`'s `Page`, `--stylesheet Site: .build/checkouts/cider-ui/dist/console.css` for `CiderConsole`'s `ConsolePage`. `.build/checkouts` is where a plain `swift build` has the kit; Xcode and `--scratch-path` have it elsewhere, and the lint's refusal of a target with no line gives the folder of the build it ran in. A target whose classes no stylesheet defines, as a test's own, is named `--unstyled SiteTests: <why>`. One that writes no class has no line: the lint refuses either line for it.

### From the old addresses

The addresses changed with 0.16.0: up to 0.15.0 this repository was `github.com/at-least/CiderUI`, and TypedHTML's was `github.com/at-least/TypedHTML`. GitHub sends the old addresses on, but SwiftPM knows a package by the last part of its address, and from 0.16.0 on the kit takes TypedHTML by its new one. A site that still names TypedHTML's old address then has TypedHTML twice, which SwiftPM refuses (`multiple packages (…) declare products with a conflicting name`), and one that still names the kit's has it under its old name, in a folder other than the one this README writes. So a site that still names an old address changes both in the change by which it takes 0.16.0 or a later version, in this order:

1. In `Package.swift`, the kit's address to `https://github.com/at-least/cider-ui.git`, from 0.17.0, and TypedHTML's, where your `Package.swift` names it, to `https://github.com/at-least/typed-html.git`, at 0.19.0 or a later patch of it (the kit takes no other minor version); and in every `.product` and `.plugin`, `package: "cider-ui"` for the kit and `package: "typed-html"` for TypedHTML. The modules, products and plugins keep their names. A package of your own that the site depends on and that names either address changes with it.
2. Run `swift package resolve`. It writes the new pins into `Package.resolved` and puts the checkouts in `.build/checkouts/cider-ui` and `.build/checkouts/typed-html` in place of the old ones; nothing is deleted by hand.
3. The kit's folder is `.build/checkouts/cider-ui` now, where its last part was CiderUI, or ciderui, as your `Package.swift` wrote the old address: change it in the `--stylesheet` lines of `typedhtml-lint.txt`, in the `@import` of your own stylesheet's entry, and in any script that names it. Then search the rest of your package, in any letter case, for CiderUI and TypedHTML as the name of a package (`git grep -niE 'ciderui|typedhtml'`): a check, a script or a test of yours that finds either in `Package.swift` or `Package.resolved` by its address, its `package:` or its `"identity"` matches nothing from now on and says so nowhere, so change what it looks for to `cider-ui` or `typed-html`. A hit that names a module, a product, a plugin or a file stays as it is: `import TypedHTML`, `name: "TypedHTML"`, `typedhtml-lint.txt`, `// ciderui-lint: planted`.
4. Read what else each version after 0.15.0 asks of a site, in the message of its tag: `git -C .build/checkouts/cider-ui cat-file -p 0.16.0`, and the same for each later one up to the one you take; the addresses and the versions to write are those of step 1, whatever an older message names. Change what they ask, build your own stylesheet again, if you have one, then run `swift build`.

A Zola site's submodule keeps working by the old address; `git submodule set-url themes/ciderui https://github.com/at-least/cider-ui` moves it.

## A Zola site

The theme in `zola/` draws a [Zola](https://www.getzola.org) site (0.23.6 or later) in the same look: the global nav, the footer, its pages as a list, the markdown in apple.com's article type. It needs nothing but Zola. Add ciderui as a submodule and name the theme:

```sh
git submodule add https://github.com/at-least/cider-ui themes/ciderui
```

```toml
theme = "ciderui/zola"

[extra]
nav = [{ label = "News", href = "/news/" }, { label = "Products", href = "/products/" }]
copyright = { label = "Copyright © 2026 Example Inc.", href = "/about/" }
```

| setting | what |
| --- | --- |
| `nav` | the global nav's links, `[{ label, href }]`, beside the site's `title`; `[]` for no global nav |
| `copyright` | the footer's line, a link when `href` is set; `label = ""` for no footer; with a `directory` the label is needed |
| `directory` | the footer's link columns, `[{ title, links = [{ label, href }] }]`, folded under their titles on a phone; `[]` for none |
| `words` | what the theme writes (Skip to Content, Menu, the date's format, …), in English; a site in another language sets the ones it changes. `zola/theme.toml` lists them all |

`index.html` is the home and `section.html` a section: its title, description and markdown, then its pages as rows (with `[extra] heading`, a heading over them). `page.html` is a page, and `404.html` a headline with a link home. A value given to one of the theme's components (`cui_list_row`, `cui_footer`, …, in `zola/templates/cui.html`) is given unescaped, from a page's Markdown too (`title="Q & A"`), as the component escapes it; markup is given with `| safe` (`title={"<em>New</em>" | safe}`), but in an address, which is always escaped. A page or a section with no description of its own takes the site's `description` for its meta tag. Where the theme refuses a setting, a front matter or an address, the build stops and the error names it. There is no pager.

## Developing

Node.js 26 or later (then `npm ci`), Docker, and on the Mac Xcode are the tools to install. One gate, OneGate's `one-gate test` (`one-gate.json` describes it; `one-gate` is installed once on each machine, as OneGate's README says): it holds the Swift, TypeScript, JavaScript and CSS to OneGate's standard (`one-gate format` lays them out), tests the Zola theme with its pinned Zola, tests the Swift package on the Mac and in Linux, and checks each part in headless Chromium and WebKit against apple.com's measured values, in Playwright's image; `npm run pw -- --part=<name>` runs one part's. The gate runs them in Firefox too; at integration they run in Safari on the Mac and the iOS simulator (`npm run safari`), on an unlocked screen. Before a push that changes the CSS or an example, `npm run pictures` takes a picture of every example at every width at what the push changes and at HEAD, and fails unless the messages of the commits pushed name, in `Pictures-changed:` lines, exactly the pictures that changed. The checks on the host need the network (npm's packages and the pinned Zola on a first run, and npm's vulnerability database on every run). The browser's tests run in Playwright's Docker image, pinned by digest, and read this tree alone. The probes, which read apple.com and App Store Connect live, run apart from the gate, by hand: apple.com's pages are read again by `node reference/apple.com/probe.ts <page>` in Playwright's image. The last Go kit (a Go module of the same parts on thtml) is the tag `go-last`.

## License

MIT (`LICENSE`). Inter, in `fonts/`, is the Inter Project Authors', under the SIL Open Font License 1.1 (`LICENSE-Inter`). Lucide's icons, in `Sources/CiderIcons/Lucide.generated.swift`, are Lucide Icons and Contributors', under the ISC License, those derived from Feather also Cole Bemis's, under the MIT License (`LICENSE-Lucide`).

## Apple

What ciderui takes from apple.com is measured on its pages and recorded in `reference/`; no Apple stylesheet, font, image or logo is in this repository. Apple's names appear where they say where a value was read. Apple, iPhone and Mac are trademarks of Apple Inc. ciderui is not affiliated with Apple, and Apple does not endorse it.
