import CiderConsole
import CiderIcons
import CiderKit
import Foundation
@_spi(Raw) import TypedHTML

private func button(
  _ label: Words, variant: ConsoleButton.Variant? = nil, size: ConsoleButton.Size? = nil,
  destructive: Bool = false, disabled: Bool = false
) -> ConsoleButton {
  ConsoleButton(
    label: label, action: .button(disabled: disabled), variant: variant, size: size,
    destructive: destructive)
}

private func row(_ children: [any Flow]) -> Div {
  Div(class: ["flex", "flex-wrap", "items-center", "gap-3"], children: children)
}

private func sidebar(
  current: URLValue, footer: [any Flow], section: ConsoleSidebar.Section,
  otherSections: [ConsoleSidebar.Section] = []
) -> ConsoleSidebar {
  ConsoleSidebar(
    wordmark: "CrashCart", home: "#home", section: section, otherSections: otherSections,
    ariaLabel: "CrashCart", skipLabel: "Skip to Content", openAriaLabel: "Menu",
    closeAriaLabel: "Close", footer: footer, current: current)
}

private func message(_ words: String, isError: Bool = false) -> ConsoleMessage {
  ConsoleMessage(content: .line(words.isEmpty ? [] : [words]), isError: isError)
}

private func header(of part: any Flow, prefix before: String, suffix after: String) throws -> Raw {
  let got = part.render().html
  guard got.hasPrefix(before), got.hasSuffix(after) else {
    throw HeaderNotFound(got: got)
  }
  return Raw(
    reason: "markup the part rendered, cut to the header the example shows",
    html: String(got.dropFirst(before.count).dropLast(after.count)))
}

private struct HeaderNotFound: Error {
  let got: String
}

private func piece(of part: any Flow, tag: String, holding marker: String, inside: Bool = false)
  throws -> Raw
{
  let got = part.render().html
  let notFound = PieceNotFound(tag: tag, marker: marker, got: got)
  guard let at = got.range(of: marker),
    let start = got.range(
      of: "<\(tag) ", options: .backwards, range: got.startIndex..<at.lowerBound),
    !got[start.upperBound..<at.lowerBound].contains(">"),
    let startTagEnd = got.range(of: ">", range: at.upperBound..<got.endIndex),
    let end = got.range(of: "</\(tag)>", range: startTagEnd.upperBound..<got.endIndex)
  else {
    throw notFound
  }
  // the first end tag closes this element only when none of its kind opens inside it
  let content = got[startTagEnd.upperBound..<end.lowerBound]
  guard !content.contains("<\(tag) "), !content.contains("<\(tag)>") else { throw notFound }
  let html = inside ? content : got[start.lowerBound..<end.upperBound]
  return Raw(
    reason: "markup the part rendered, cut to the piece the example shows", html: String(html))
}

private struct PieceNotFound: Error {
  let tag: String
  let marker: String
  let got: String
}

private func crashCartSidebar() -> ConsoleSidebar {
  sidebar(
    current: "#issues",
    footer: [
      Form(
        action: "#sign-out", method: .post,
        children: [ConsoleButton(label: "Sign Out", action: .submit(), variant: .plain)])
    ],
    section: ConsoleSidebar.Section(
      item: ConsoleSidebar.Item(
        label: "All Projects", href: "#projects", icon: Lucide.layoutGrid()),
      otherItems: [ConsoleSidebar.Item(label: "All Issues", href: "#issues", icon: Lucide.bug())]),
    otherSections: [
      ConsoleSidebar.Section(
        title: "Projects", item: ConsoleSidebar.Item(label: "Shop", href: "#shop"),
        otherItems: [ConsoleSidebar.Item(label: "Demo Shop", href: "#demo")]),
      ConsoleSidebar.Section(
        item: ConsoleSidebar.Item(label: "Alerts", href: "#alerts", icon: Lucide.bell())),
    ])
}

private let contentBefore =
  #"<div class="cui-console-content"><main id="\#(MainLandmark.name)" class="cui-console-content-main" tabindex="-1">"#
private let contentAfter = "</main></div>"

private func prose(_ markdown: String) -> [any Flow] {
  [
    Div(
      class: [Kit.page, "max-w-xl"],
      children: [
        ConsoleProse(children: [Raw(reason: "a markdown renderer's HTML", html: markdown)])
      ])
  ]
}

private struct ControlRow: Sendable {
  let id: String
  let name: String
  let isOwn: Bool
}

let consoleExamples: [Example] = [
  Example(console: "badge", id: "badges") {
    [
      P(
        class: ["flex", "flex-wrap", "gap-2"],
        children: [
          ConsoleBadge(label: "Unhandled"), ConsoleBadge(label: "Info", color: .info),
          ConsoleBadge(label: "Resolved", color: .success),
          ConsoleBadge(label: "Warning", color: .warning),
          ConsoleBadge(label: "Fatal", color: .error),
        ])
    ]
  },
  Example(console: "banner", id: "banner") {
    [
      ConsoleBanner(
        color: .warning, title: "Symbols are missing",
        body: [
          "Upload a dSYM in ", ConsoleLink(href: "#settings", children: ["Settings"]),
          " to see function names in this crash.",
        ],
        actions: [ConsoleButton(label: "Upload dSYM", action: .link("#upload"), size: .small)])
    ]
  },
  Example(console: "banner", id: "colors") {
    let banners:
      [(color: ConsoleColor, before: String, href: URLValue, link: String, after: String)] =
        [
          (
            .info, "A new version of the SDK is out. Read the ", "#release-notes", "release notes",
            "."
          ),
          (.success, "The alert channel works. See the ", "#delivery-log", "delivery log", "."),
          (.error, "The upload failed. ", "#retry", "Try again", " or check your connection."),
        ]
    return [
      Div(
        class: ["grid", "gap-3"],
        children: banners.map { banner in
          ConsoleBanner(
            color: banner.color,
            body: [
              banner.before, ConsoleLink(href: banner.href, children: [banner.link]), banner.after,
            ])
        })
    ]
  },
  Example(console: "banner", id: "actions") {
    [
      ConsoleBanner(
        color: .info, actions: [ConsoleButton(label: "Try Again", action: .button(), size: .small)])
    ]
  },
  Example(console: "button", id: "variants") {
    [
      row([
        button("Compare"), button("Resolve", variant: .filled), button("See All", variant: .plain),
        button("Delete", destructive: true),
        button("Delete Project", variant: .filled, destructive: true),
        button("Remove", variant: .plain, destructive: true),
      ])
    ]
  },
  Example(console: "button", id: "sizes") {
    [row([button("Small", size: .small), button("Medium"), button("Large", size: .large)])]
  },
  Example(console: "button", id: "disabled") {
    [
      row([
        button("Compare", disabled: true), button("Resolve", variant: .filled, disabled: true),
        button("See All", variant: .plain, disabled: true),
        button("Delete", destructive: true, disabled: true),
      ])
    ]
  },
  // an icon button is the kit's classes on a button (decision 55), which only the kit can write
  Example(console: "button", id: "icon") {
    [
      Button(
        type: .button, class: [Kit.button, Kit.buttonIcon], aria: ARIA(label: "Copy"),
        children: [Lucide.copy()])
    ]
  },
  Example(console: "button", id: "alone") {
    [P(children: [button("Compare")])]
  },
  Example(console: "button", id: "row") {
    [
      Div(
        class: ["flex", "w-[300px]"],
        children: [
          Input(type: .text, class: ["flex-1"], aria: ARIA(label: "Prompt")),
          button("Generate Again"),
        ])
    ]
  },
  Example(console: "button", id: "aria-disabled") {
    [
      ConsoleButton(
        label: "See All", action: .link("#all"), aria: ARIA(disabled: true))
    ]
  },
  Example(console: "button", id: "icon-sizes") {
    [
      Div(
        class: ["flex", "gap-3"],
        children: [
          Button(
            type: .button, class: [Kit.button, Kit.buttonIcon], aria: ARIA(label: "Copy"),
            dataset: [DataAttribute(name: "size", value: "sm")], children: [Lucide.copy()]),
          Button(
            type: .button, class: [Kit.button, Kit.buttonIcon], aria: ARIA(label: "Copy"),
            dataset: [DataAttribute(name: "size", value: "lg")], children: [Lucide.copy()]),
        ])
    ]
  },
  Example(console: "card", id: "list") {
    [
      ConsoleCard(
        title: ["Crashes by App Version"],
        actions: [ConsoleButton(label: "See All", action: .link("#all"), variant: .plain)],
        children: [
          ConsoleTable(
            column: ConsoleTableColumn(label: "Version") { (version: Version) in
              ConsoleTableCell(label: version.name, href: version.href)
            },
            otherColumns: [ConsoleTableColumn(label: "Crashes", isFigure: true) { $0.crashes }],
            rows: [
              Version(href: "#v1", name: "2025.10.16 (iOS)", crashes: "86"),
              Version(href: "#v2", name: "2026.04.24 (iOS)", crashes: "18"),
            ])
        ])
    ]
  },
  Example(console: "chart", id: "chart") {
    [
      Div(
        class: [Kit.page, "max-w-xl"],
        children: [
          ConsoleChart(
            ariaLabel: "Events: 46, peak 24 in one day",
            peakLabel: { "peak \($0) · Oct 27" },
            axis: ConsoleChart.Axis(start: "Oct 22", end: "Oct 28"),
            bars: [
              ConsoleChart.Bar(title: "Oct 22: 8", value: 8),
              ConsoleChart.Bar(title: "Oct 24: 14", value: 14),
              ConsoleChart.Bar(title: "Oct 27: 24", value: 24),
            ])
        ])
    ]
  },
  Example(console: "chart", id: "card") {
    [
      Div(
        class: [Kit.page, "max-w-xl"],
        children: [
          ConsoleCard(children: [
            ConsoleChart(
              ariaLabel: "Events: 46, peak 24 in one day",
              peakLabel: { "peak \($0) · Oct 27" },
              axis: ConsoleChart.Axis(start: "Oct 22", end: "Oct 28"),
              bars: [
                ConsoleChart.Bar(title: "Oct 22: 8", value: 8),
                ConsoleChart.Bar(title: "Oct 24: 14", value: 14),
                ConsoleChart.Bar(title: "Oct 27: 24", value: 24),
              ])
          ])
        ])
    ]
  },
  Example(console: "chart", id: "empty") {
    [
      Div(
        class: [Kit.page, "max-w-xl"],
        children: [
          ConsoleChart(
            ariaLabel: "Events: 0", empty: "No unhandled errors in this window",
            axis: ConsoleChart.Axis(start: "Oct 22", end: "Oct 28"), bars: [])
        ])
    ]
  },
  Example(console: "checkbox", id: "checkbox") {
    [
      Div(
        class: ["grid", "gap-3"],
        children: [
          ConsoleCheckbox(label: "Mute this issue", name: "mute"),
          ConsoleCheckbox(label: "Notify me when it comes back", name: "notify", checked: true),
          ConsoleCheckbox(label: "Share with every project", name: "share", disabled: true),
        ])
    ]
  },
  Example(console: "code", id: "code") {
    [
      Div(
        class: [Kit.page, "grid", "gap-3"],
        children: [
          P(children: ["Type ", ConsoleCode(children: ["shop"]), " to confirm."]),
          P(children: [
            ConsoleCode(class: ["break-all"], children: ["cc_pub_7f3a9e2b41d0c8e6"])
          ]),
        ])
    ]
  },
  Example(console: "content", id: "content") {
    [
      Div(
        class: [Kit.page],
        children: [
          ConsoleContent(
            sidebar: sidebar(
              current: "#projects", footer: [],
              section: ConsoleSidebar.Section(
                item: ConsoleSidebar.Item(label: "All Projects", href: "#projects"),
                otherItems: [ConsoleSidebar.Item(label: "All Issues", href: "#issues")])),
            title: "All Projects",
            detail: "Every project you can see, the ones that need you first.")
        ])
    ]
  },
  Example(console: "content", id: "rhythm") {
    [
      Div(
        class: [Kit.page],
        children: [
          ConsoleContent(
            title: "Findings",
            children: [
              ConsoleSection(
                title: "Needs You",
                children: [P(children: ["A section’s first block."]), P(children: ["Its second."])]),
              ConsoleSection(
                title: "Closed", children: [P(children: ["The next section’s block."])]),
            ])
        ])
    ]
  },
  Example(console: "dialog", id: "dialog") {
    [
      ConsoleButton(label: "Ignore…", action: .command(.showModal, for: "ignore")),
      ConsoleDialog(
        id: "ignore", title: "Ignore 3 issues?",
        children: [P(children: ["Ignored issues come back when the condition you choose is met."])],
        action: ConsoleButton(label: "Cancel", action: .submit()),
        otherActions: [ConsoleButton(label: "Ignore", action: .submit(), variant: .filled)]),
    ]
  },
  // decision 135: each asks through the page's confirm dialog, which the kit's script fills from the asking
  // element's data: a destructive button with a detail, a plain one without, and a form
  Example(console: "dialog", id: "confirm") {
    [
      Div(
        class: ["flex", "gap-3"],
        children: [
          ConsoleButton(
            label: "Delete job 12", action: .button(), destructive: true,
            hx: Hx(request: .post("/jobs/12/delete")),
            confirm: ConsoleConfirm(
              question: "Delete job 12?", action: "Delete", detail: "Its runs go too.",
              destructive: true)),
          ConsoleButton(
            label: "Run job 12", action: .button(), hx: Hx(request: .post("/jobs/12/run")),
            confirm: ConsoleConfirm(question: "Run job 12 now?", action: "Run")),
          ConsoleForm(
            hx: Hx(request: .post("/jobs/12/archive")),
            confirm: ConsoleConfirm(question: "Archive job 12?", action: "Archive"),
            children: [ConsoleButton(label: "Archive job 12", action: .submit())]),
        ])
    ] + ConsoleConfirmDialog(cancel: "Cancel").content
  },
  Example(console: "disclosure", id: "disclosure") {
    [
      Div(
        class: [Kit.page, "grid", "gap-3"],
        children: [
          ConsoleDisclosure(
            title: "12 system frames",
            children: [P(children: ["libsystem_kernel.dylib __pthread_kill + 8"])]),
          ConsoleDisclosure(
            title: "Source", children: [P(children: ["let total = items.reduce(0, +)"])]),
        ])
    ]
  },
  Example(console: "description-list", id: "dl") {
    [
      ConsoleDescriptionList(items: [
        ConsoleDescriptionList.Item(term: "Release", details: ["2.4.1"]),
        ConsoleDescriptionList.Item(term: "Environment", details: ["production"]),
        ConsoleDescriptionList.Item(term: "Device", details: ["iPhone 16 Pro"]),
        ConsoleDescriptionList.Item(
          term: "Event ID", details: ["9f3c2a1e6b7d4c8fa0e5d1b2c3a49f87"]),
      ])
    ]
  },
  Example(console: "empty-state", id: "small") {
    [
      ConsoleEmptyState(
        size: .small, title: "No Data", detail: "Nothing was reported in this period.")
    ]
  },
  Example(console: "empty-state", id: "large") {
    [
      ConsoleEmptyState(
        size: .large, title: "No Projects", detail: "Create a project to get a DSN for your app.")
    ]
  },
  Example(console: "field", id: "fields") {
    [
      Div(
        class: ["grid", "max-w-80", "gap-4"],
        children: [
          ConsoleField(label: "Project Name", id: "project", control: .input(value: "Shop")),
          ConsoleField(
            label: "Search", id: "search",
            control: .input(placeholder: "is:unresolved level:error")),
          ConsoleField(
            label: "Webhook URL", error: "Enter a URL that starts with https://.", id: "url",
            control: .input(value: "htp:/example")),
          ConsoleField(
            label: "DSN", id: "dsn", control: .input(value: "https://key@crashcart.test/1"),
            disabled: true),
          ConsoleField(
            label: "Note", id: "note",
            control: .textarea(placeholder: "What did you decide?", rows: 3)),
        ])
    ]
  },
  Example(console: "field", id: "select") {
    [
      ConsoleField(
        label: "Level", id: "level",
        control: .select(options: [
          Option(text: "Any Level"), Option(text: "Fatal"), Option(text: "Error"),
        ]))
    ]
  },
  Example(console: "field", id: "select-width") {
    [
      ConsoleField(
        label: "Level", id: "level",
        control: .select(options: [Option(text: "Any Level"), Option(text: "Fatal")]),
        class: ["w-48"])
    ]
  },
  Example(console: "header", id: "page") {
    [
      Div(
        class: [Kit.page, "max-w-4xl"],
        children: [
          try header(
            of: ConsoleContent(
              title: "Issues", detail: "New and regressed issues in this project."),
            prefix: contentBefore, suffix: contentAfter),
          P(children: ["The page’s content."]),
        ])
    ]
  },
  Example(console: "header", id: "section") {
    [
      Div(
        class: [Kit.page, "max-w-4xl"],
        children: [
          try header(
            of: ConsoleSection(
              title: "Alerts", detail: "Who hears about a new issue, and how.", children: []),
            prefix: #"<section class="cui-console-section">"#, suffix: "</section>"),
          P(children: ["The section’s content."]),
        ])
    ]
  },
  Example(console: "header", id: "back") {
    [
      Div(
        class: [Kit.page, "max-w-4xl"],
        children: [
          try header(
            of: ConsoleContent(
              back: ConsoleContent.Back(label: "Needs You", href: "#needs-you"),
              title: "Checkout times out"), prefix: contentBefore, suffix: contentAfter)
        ])
    ]
  },
  Example(console: "link", id: "link") {
    [
      Div(
        class: [Kit.page],
        children: [P(children: [ConsoleLink(href: "#all", children: ["See All"])])])
    ]
  },
  Example(console: "list", id: "list") {
    [
      Div(
        class: ["max-w-md"],
        children: [
          ConsoleList(rows: [
            ConsoleList.Row(title: "Shop App", detail: "8 open issues · crash-free 99.2%"),
            ConsoleList.Row(title: "Orders API", detail: "2 open issues"),
            ConsoleList.Row(title: "nightly-backup", detail: "Last run 4 hours ago"),
          ])
        ])
    ]
  },
  Example(console: "list", id: "content") {
    [
      Div(
        class: ["max-w-md"],
        children: [
          ConsoleList(rows: [
            ConsoleList.Row(
              title: "nightly-backup", detail: "Last run 4 hours ago",
              children: [P(class: ["mt-2"], children: [button("Pause")])])
          ])
        ])
    ]
  },
  Example(console: "list", id: "parts") {
    [
      Div(
        class: ["max-w-md"],
        children: [
          ConsoleList(rows: [
            ConsoleList.Row(
              title: "nightly-backup",
              children: [
                ConsoleProse(children: [
                  Raw(
                    reason: "a markdown renderer's HTML",
                    html:
                      "<pre><code>exit 1</code></pre><blockquote><p>The disk is full.</p></blockquote>"
                  )
                ])
              ]),
            ConsoleList.Row(
              title: "Events",
              children: [
                ConsoleChart(
                  ariaLabel: "Events: 22, peak 14 in one day", peakLabel: { "peak \($0)" },
                  axis: ConsoleChart.Axis(start: "Oct 22", end: "Oct 24"),
                  bars: [
                    ConsoleChart.Bar(title: "Oct 22: 8", value: 8),
                    ConsoleChart.Bar(title: "Oct 24: 14", value: 14),
                  ])
              ]),
          ])
        ])
    ]
  },
  Example(console: "sidebar", id: "menu") {
    [
      Div(
        class: [Kit.sidebarMenu],
        children: [
          try piece(
            of: crashCartSidebar(), tag: "div", holding: "cui-console-sidebar-body", inside: true)
        ]
      )
    ]
  },
  Example(console: "sidebar", id: "long") {
    [
      Div(
        class: ["w-48"],
        children: [
          Div(
            class: [Kit.sidebarMenu],
            children: [
              try piece(
                of: ConsoleSidebar(
                  wordmark: "CrashCart", home: "#home",
                  section: ConsoleSidebar.Section(
                    item: ConsoleSidebar.Item(
                      label: "App Store Product Page Optimization", href: "#a")),
                  ariaLabel: "CrashCart", skipLabel: "Skip to Content", openAriaLabel: "Menu",
                  closeAriaLabel: "Close"),
                tag: "div", holding: "cui-console-sidebar-body", inside: true)
            ])
        ])
    ]
  },
  Example(console: "message", id: "message") {
    [
      Div(
        class: [Kit.page, "max-w-md"],
        children: [
          message("Saved."), message("The batch could not be saved. Try again.", isError: true),
          message(""),
        ])
    ]
  },
  Example(console: "page", id: "page") {
    [
      Div(
        class: [Kit.page, "grid", "gap-2", "p-6"],
        children: [
          H2(class: [ConsoleTypeStyle.h4Emph.class], children: ["Acquisition"]),
          P(children: ["First-time downloads fell 44% over the last 90 days."]),
        ])
    ]
  },
  Example(console: "page", id: "composes") {
    [
      Div(
        class: [Kit.page],
        children: [
          P(
            id: "variant", class: [ConsoleTypeStyle.body.class, "md:cui-console-h1"],
            children: ["v"]),
          P(id: "plain", class: [ConsoleTypeStyle.h1.class, "text-[20px]"], children: ["p"]),
        ])
    ]
  },
  Example(console: "page", id: "type") {
    [
      Div(
        class: [Kit.page],
        children: ConsoleTypeStyle.allCases.map { rung in
          P(
            class: [rung.class],
            children: [String(rung.class.name.dropFirst("cui-console-".count))])
        })
    ]
  },
  Example(console: "prose", id: "long") {
    [
      Div(
        class: [Kit.page, "w-[200px]"],
        children: [
          ConsoleProse(children: [
            Raw(
              reason: "a markdown renderer's HTML",
              html:
                "<ul><li>claude: at com.example.store.backup.BackupScheduler$RetryingUploader.uploadSnapshotToColdStorage(BackupScheduler.kt:412)</li></ul>"
            )
          ])
        ])
    ]
  },
  Example(console: "prose", id: "card") {
    [
      Div(
        class: [Kit.page],
        children: [
          ConsoleCard(children: [
            ConsoleProse(children: [
              Raw(reason: "a markdown renderer's HTML", html: "<pre><code>x</code></pre>")
            ])
          ])
        ])
    ]
  },
  Example(console: "prose", id: "part") {
    [
      Div(
        class: [Kit.page],
        children: [
          ConsoleProse(children: [P(children: [ConsoleLink(href: "#", children: ["Open"])])])
        ])
    ]
  },
  Example(console: "prose", id: "prose") {
    prose(
      """
      <p>Deploy 41 of <b>shop</b> 2.4.0 (commit 9f3c2a1) at 2026-11-16 09:12 UTC. <a href="#">Open the deploy</a>.</p>
      <p>Compared with the previous release 2.3.2 over the hour before the deploy.</p>
      <h2>Verdict</h2>
      <p>The crash in <code>Cart.total()</code> started with this release.</p>
      <ul><li>412 users met it.</li><li>iOS 18.2 holds most of it.</li></ul>
      <h3>Operations judged together</h3>
      <ol><li>Open the cart.</li><li>Check out.</li></ol>
      <table><thead><tr><th>Operation</th><th>Before</th><th>After</th></tr></thead><tbody><tr><td>GET /cart</td><td>120 ms</td><td>480 ms</td></tr><tr><td>POST /checkout</td><td>210 ms</td><td>230 ms</td></tr></tbody></table>
      """)
  },
  Example(console: "prose", id: "code") {
    prose(
      """
      <p>The deploy brought <code>git log 4e1a0b2..9f3c2a1</code>.</p>
      <pre><code>Thread 0 Crashed:
      0   Shop                 0x0000000100a4c2f8 Cart.total() + 120 (Cart.swift:42)
      1   Shop                 0x0000000100a4b1d0 CheckoutView.body.getter + 88 (CheckoutView.swift:17)</code></pre>
      <blockquote><p>Text a client sent, as it came.</p><p>Read it as data.</p></blockquote>
      <hr>
      <p>The rest is left out.</p>
      """)
  },
  Example(console: "section", id: "section") {
    [
      Div(
        class: [Kit.page, "max-w-4xl"],
        children: [
          ConsoleSection(
            title: "Alerts", detail: "Who hears about a new issue, and how.",
            children: [P(children: ["A section’s first block."]), P(children: ["Its second."])])
        ])
    ]
  },
  Example(console: "sidebar", id: "open") {
    [
      Div(
        class: [Kit.page],
        children: [
          try piece(
            of: ConsoleContent(sidebar: crashCartSidebar(), title: "Issues"), tag: "button",
            holding: "cui-console-sidebar-open"),
          crashCartSidebar(),
        ])
    ]
  },
  Example(console: "sidebar", id: "sidebar") {
    [Div(class: [Kit.page], children: [crashCartSidebar()])]
  },
  Example(console: "sidebar", id: "skip") {
    [
      try piece(of: crashCartSidebar(), tag: "a", holding: "cui-console-sidebar-skip"),
      Div(
        class: [Kit.page],
        children: [Main(id: MainLandmark.id, tabindex: -1, children: ["The page"])]),
    ]
  },
  Example(console: "status", id: "status") {
    [Div(class: [Kit.page], children: [ConsoleStatus(label: "No response", color: .warning)])]
  },
  Example(console: "status", id: "detail") {
    [
      Div(
        class: [Kit.page],
        children: [ConsoleStatus(label: "No response", detail: "Timed out · 10 s", color: .warning)]
      )
    ]
  },
  Example(console: "status", id: "colors") {
    [
      Div(
        class: [Kit.page, "flex", "flex-col", "gap-3"],
        children: [
          ConsoleStatus(label: "Plenty left", color: .success),
          ConsoleStatus(label: "Under half", color: .warning),
          ConsoleStatus(label: "Under a quarter", color: .error),
          ConsoleStatus(label: "Not yet used", color: .info),
        ])
    ]
  },
  Example(console: "table", id: "controls") {
    [
      Div(
        class: [Kit.page],
        children: [
          ConsoleTable(
            column: ConsoleTableColumn(label: "Select") { (row: ControlRow) in
              row.isOwn
                ? ConsoleCheckbox(
                  label: "", name: "project", value: row.id, checked: true,
                  aria: ARIA(label: "Select \(Words(row.name) ?? "the project")")) : nil
            },
            otherColumns: [
              ConsoleTableColumn(label: "Project") { $0.name },
              ConsoleTableColumn(label: "Actions") { (row: ControlRow) in
                row.isOwn
                  ? nil
                  : Div(children: [
                    ConsoleButton(
                      label: "Edit…", action: .command(.showModal, for: "edit-\(row.id)"),
                      variant: .plain),
                    ConsoleDialog(
                      id: "edit-\(row.id)", title: "Edit \(Words(row.name) ?? "the project")",
                      children: [
                        ConsoleCheckbox(label: "ops", name: "team", value: "ops", checked: true)
                      ], action: ConsoleButton(label: "Save", action: .submit(), variant: .filled)),
                  ])
              },
            ],
            rows: [
              ControlRow(id: "shop", name: "Shop App", isOwn: false),
              ControlRow(id: "orders", name: "Orders API", isOwn: true),
            ])
        ])
    ]
  },
  Example(console: "table", id: "linked") {
    [
      ConsoleTable(
        column: ConsoleTableColumn(label: "Project") { (_: Int) in
          ConsoleTableCell(label: "Shop App", href: "#shop")
        },
        otherColumns: [
          ConsoleTableColumn(label: "Actions") { _ in
            ConsoleButton(label: "Edit…", action: .button(), variant: .plain)
          },
          ConsoleTableColumn(label: "Docs") { _ in ConsoleLink(href: "#docs", children: ["Docs"]) },
        ],
        rows: [0])
    ]
  },
  Example(console: "table", id: "text") {
    [
      ConsoleTable(
        column: ConsoleTableColumn(label: "Release") { (_: Int) in "2.4.0" },
        otherColumns: [
          ConsoleTableColumn(label: "Notes") { _ in
            ConsoleProse(children: [
              Raw(
                reason: "a markdown renderer's HTML",
                html: ##"<p>Read <a href="#notes">the notes</a> first.</p>"##)
            ])
          },
          ConsoleTableColumn(label: "Symbols") { _ in
            ConsoleBanner(
              color: .info,
              body: [
                "Upload a dSYM in ", ConsoleLink(href: "#settings", children: ["Settings"]), ".",
              ])
          },
          ConsoleTableColumn(label: "Crashes") { _ in
            ConsoleLink(href: "#crashes", children: ["See All"])
          },
        ],
        rows: [0])
    ]
  },
  Example(console: "table", id: "fields") {
    [
      ConsoleTable(
        column: ConsoleTableColumn(label: "Level") { (_: Int) in
          ConsoleField(
            label: "Level", id: "level",
            control: .select(options: [Option(text: "Fatal"), Option(text: "Error")]))
        },
        otherColumns: [
          ConsoleTableColumn(label: "Project") { _ in
            ConsoleTableCell(label: "Shop App", href: "#shop")
          },
          ConsoleTableColumn(label: "Owner") { _ in
            ConsoleField(label: "Owner", id: "owner", control: .input(value: "ops"))
          },
          ConsoleTableColumn(label: "Note") { _ in
            ConsoleField(label: "Note", id: "note", control: .textarea(text: "Ask first", rows: 2))
          },
          ConsoleTableColumn(label: "Frames") { _ in
            ConsoleDisclosure(
              title: "12 frames of the thread that crashed",
              children: [P(children: ["__pthread_kill + 8"])])
          },
        ],
        rows: [0])
    ]
  },
  Example(console: "table", id: "stack") { [jobsTable()] },
  Example(console: "table", id: "table") {
    [
      ConsoleTable(
        column: ConsoleTableColumn(label: "Version") { (release: Release) in
          ConsoleTableCell(label: release.version, href: release.href, detail: release.platform)
        },
        otherColumns: [
          ConsoleTableColumn(label: "Released") { $0.released },
          ConsoleTableColumn(label: "Crashes", isFigure: true) { $0.crashes },
        ],
        rows: [
          Release(
            href: "#v1", version: "2025.10.16", platform: "iOS", released: "Oct 16", crashes: "86"),
          Release(
            href: "#v2", version: "2026.04.24", platform: "iOS", released: "Apr 24", crashes: "18"),
          Release(href: nil, version: "2.12", platform: "iOS", released: "Jan 3", crashes: "11"),
        ])
    ]
  },
  Example(console: "table", id: "selected") {
    [
      ConsoleTable(
        column: ConsoleTableColumn(label: "Select") { (issue: Issue) in
          ConsoleCheckbox(
            label: "", name: "issue", value: issue.value, checked: issue.isSelected,
            aria: ARIA(label: "Select \(Words(issue.name) ?? "the issue")"))
        },
        otherColumns: [
          ConsoleTableColumn(label: "Issue") {
            ConsoleTableCell(label: $0.name, href: $0.href, detail: $0.place)
          },
          ConsoleTableColumn(label: "Events", isFigure: true) { $0.events },
          ConsoleTableColumn(label: "Last Seen", isFigure: true) { $0.lastSeen },
        ],
        rows: [
          Issue(
            value: "npe", href: "#npe", name: "NullPointerException",
            place: "CartFragment in renderItems", events: "348", lastSeen: "3h ago",
            isSelected: true),
          Issue(
            value: "abrt", href: "#abrt", name: "SIGABRT",
            place: "CheckoutViewController.total.getter", events: "281", lastSeen: "3h ago",
            isSelected: false),
        ])
    ]
  },
  Example(console: "tabs", id: "many") {
    [
      ConsoleTabs(
        ariaLabel: "Project", tab: ConsoleTabs.Tab(label: "Overview", href: "#overview"),
        otherTabs: [
          ConsoleTabs.Tab(label: "Issues", href: "#issues"),
          ConsoleTabs.Tab(label: "Timeline", href: "#timeline"),
          ConsoleTabs.Tab(label: "Releases", href: "#releases"),
          ConsoleTabs.Tab(label: "Jobs", href: "#jobs"),
          ConsoleTabs.Tab(label: "Settings", href: "#settings"),
        ], current: "#overview")
    ]
  },
  Example(console: "tabs", id: "tabs") {
    [
      ConsoleTabs(
        ariaLabel: "Project", tab: ConsoleTabs.Tab(label: "Overview", href: "#overview"),
        otherTabs: [
          ConsoleTabs.Tab(label: "Issues", href: "#issues"),
          ConsoleTabs.Tab(label: "Releases", href: "#releases"),
        ], current: "#overview")
    ]
  },
]

struct Version {
  let href: URLValue
  let name: String
  let crashes: String
}

struct Release {
  let href: URLValue?
  let version: String
  let platform: String
  let released: String
  let crashes: String
}

struct Issue {
  let value: String
  let href: URLValue
  let name: String
  let place: String
  let events: String
  let lastSeen: String
  let isSelected: Bool
}

struct Job {
  let href: URLValue
  let name: String
  let schedule: String
  let runs: String
  let pausedUntil: String?
}

let jobs = [
  Job(
    href: "#backup", name: "nightly-backup", schedule: "every 5 minutes", runs: "142",
    pausedUntil: nil),
  Job(
    href: "#mailer", name: "report-mailer", schedule: "17 3 * * *", runs: "9", pausedUntil: "Nov 2"),
]

func jobsTable() -> ConsoleTable<Job> {
  ConsoleTable(
    column: ConsoleTableColumn(label: "Job") { ConsoleTableCell(label: $0.name, href: $0.href) },
    otherColumns: [
      ConsoleTableColumn(label: "Schedule") { $0.schedule },
      ConsoleTableColumn(label: "Runs", isFigure: true) { $0.runs },
      ConsoleTableColumn(label: "Paused until") { $0.pausedUntil },
    ],
    rows: jobs)
}
