import CiderIcons
import CiderKit
import CiderSite
@_spi(Raw) import TypedHTML

private func buy(variant: PillButton.Variant? = nil, size: PillButton.Size? = nil) -> PillButton {
  PillButton(label: "Buy", action: .link("#buy"), variant: variant, size: size)
}

private func nav(_ last: GlobalNav.Link) -> GlobalNav {
  GlobalNav(
    wordmark: "Cider", home: "/", link: GlobalNav.Link(label: "Store", action: .link("/store")),
    otherLinks: [
      GlobalNav.Link(label: "Laptops", action: .link("/laptops")),
      GlobalNav.Link(label: "Tablets", action: .link("/tablets")), last,
    ], ariaLabel: "Global", skipLabel: "Skip to Content", openAriaLabel: "Menu",
    closeAriaLabel: "Close")
}

private func prose(_ markdown: String) -> [any Flow] {
  [Prose(children: [Raw(reason: "a markdown renderer's HTML", html: markdown)])]
}

let siteExamples: [Example] = [
  Example(site: "accordion", id: "accordion") {
    [
      Accordion(items: [
        Accordion.Item(
          title: "How long does delivery take?",
          children: [P(children: ["Add your address at checkout to see a delivery date."])]),
        Accordion.Item(
          title: "Can I collect my order in person?",
          children: [P(children: ["Yes. Pick a store when you check out."])]),
      ])
    ]
  },
  Example(site: "pill-button", id: "default") { [buy()] },
  Example(site: "pill-button", id: "full-width") {
    [PillButton(label: "Buy", action: .link("#buy"), fullWidth: true)]
  },
  Example(site: "pill-button", id: "full-width-button") {
    [PillButton(label: "Buy", action: .button(), fullWidth: true)]
  },
  Example(site: "pill-button", id: "icon") {
    [PillButton(label: "Added", action: .button(), icon: Lucide.check())]
  },
  Example(site: "pill-button", id: "sizes") { [buy(), buy(size: .large)] },
  Example(site: "pill-button", id: "variants") {
    [buy(), buy(variant: .secondary), buy(variant: .secondaryNeutral)]
  },
  Example(site: "pill-button", id: "disabled") {
    [
      PillButton(label: "Buy", action: .button(disabled: true)),
      PillButton(label: "Buy", action: .button(disabled: true), variant: .secondary),
    ]
  },
  Example(site: "pill-button", id: "dark") {
    [
      Section(
        class: [Scheme.dark.class],
        children: [
          PillButton(label: "Learn more", action: .link("#learn"), size: .large), " ",
          buy(variant: .secondary, size: .large),
        ])
    ]
  },
  Example(site: "pill-button", id: "dark-neutral") {
    [Section(class: [Scheme.dark.class], children: [buy(variant: .secondaryNeutral)])]
  },
  Example(site: "text-field", id: "field") {
    [TextField(id: "email", type: .email, label: "Email", autocomplete: .field(.email))]
  },
  Example(site: "text-field", id: "long") {
    [
      TextField(
        id: "email", type: .email,
        label: "A label far longer than the field it names on a phone, and longer still",
        autocomplete: .field(.email))
    ]
  },
  Example(site: "text-field", id: "filled") {
    [
      TextField(
        id: "zip", label: "ZIP Code", value: "10001", autocomplete: .field(.postalCode))
    ]
  },
  Example(site: "text-field", id: "error") {
    [
      TextField(
        id: "recipient", type: .email, label: "Recipient Email Address",
        autocomplete: .field(.email),
        validity: .error("Please enter a valid email address."))
    ]
  },
  Example(site: "text-field", id: "disabled") {
    [
      TextField(
        id: "sender", label: "Sender Name", autocomplete: .field(.name), disabled: true)
    ]
  },
  Example(site: "text-field", id: "disabled-error") {
    [
      TextField(
        id: "sender", label: "Sender Name", value: "Ann", autocomplete: .field(.name),
        validity: .error("Enter your full name."), disabled: true)
    ]
  },
  Example(site: "text-field", id: "prefix") {
    [TextField(id: "amount", label: "Other Amount", prefix: "$")]
  },
  Example(site: "text-field", id: "prefix-words") {
    [
      Div(
        class: ["grid", "gap-4"],
        children: [
          TextField(id: "price", label: "Price", value: "1,290", prefix: "NT$"),
          TextField(
            id: "mobile", type: .tel, label: "Mobile Number", value: "912 345 678", prefix: "+886"),
        ])
    ]
  },
  Example(site: "text-field", id: "help") {
    [
      TextField(
        id: "account", type: .email, label: "Account Email", autocomplete: .field(.email),
        help: "The same one you use in the app.")
    ]
  },
  Example(site: "global-footer", id: "footer") {
    [GlobalFooter(copyright: "Example Inc.", href: "/company/")]
  },
  Example(site: "global-nav", id: "globalnav") {
    [nav(GlobalNav.Link(label: "Support", action: .link("/support")))]
  },
  Example(site: "global-nav", id: "post") {
    [nav(GlobalNav.Link(label: "Sign Out", action: .post("/signout")))]
  },
  Example(site: "global-nav", id: "after") {
    [
      nav(GlobalNav.Link(label: "Support", action: .link("/support"))),
      A(href: "#after", class: ["after", "inline-block", "p-3"], children: ["After"]),
    ]
  },
  Example(site: "global-nav", id: "scrolled") {
    [
      nav(GlobalNav.Link(label: "Support", action: .link("/support"))),
      Div(class: ["h-[2000px]"], children: []),
      P(id: "target", children: ["Target"]),
      Div(class: ["h-[2000px]"], children: []),
      A(href: "#target", class: ["to", "inline-block", "min-w-11", "p-3"], children: ["To"]),
    ]
  },
  Example(site: "option-group", id: "option") {
    [
      OptionGroup(
        name: "storage", value: nil, options: [OptionGroup.Option(value: "256", title: "256GB")])
    ]
  },
  Example(site: "option-group", id: "checked") {
    [
      OptionGroup(
        name: "model", value: "pro",
        options: [
          OptionGroup.Option(value: "pro", title: "Cider Phone 3", detail: "6.3-inch display")
        ])
    ]
  },
  Example(site: "option-group", id: "disabled") {
    [
      OptionGroup(
        name: "storage", value: nil, options: [OptionGroup.Option(value: "256", title: "256GB")],
        disabled: true)
    ]
  },
  Example(site: "option-group", id: "disabled-checked") {
    [
      OptionGroup(
        name: "model", value: "pro",
        options: [
          OptionGroup.Option(value: "pro", title: "Cider Phone 3", detail: "6.3-inch display")
        ], disabled: true)
    ]
  },
  Example(site: "text-link", id: "inline") {
    [
      P(children: [
        "Read the ", TextLink(href: "#guide", children: ["guide"]), " first.",
      ])
    ]
  },
  Example(site: "message", id: "message") {
    [
      Div(
        class: ["max-w-[460px]"],
        children: [
          Message(content: .line(["We sent a code to 0912 345 678."])),
          Message(content: .line(["That code has expired. Ask for a new one."]), isError: true),
          Message(content: .line([])),
        ])
    ]
  },
  Example(site: "message", id: "gap") {
    [
      Div(
        class: ["flex", "flex-col", "gap-4"],
        children: [
          P(children: ["We sent a code."]),
          Message(content: .line([]), class: ["mt-4"]),
          P(children: ["Enter it below."]),
        ])
    ]
  },
  Example(site: "description-list", id: "dl") {
    [
      DescriptionList(
        items: [
          DescriptionList.Item(term: "Order", details: ["W123456789"]),
          DescriptionList.Item(term: "Placed", details: ["12 November 2026"]),
          DescriptionList.Item(term: "Paid With", details: ["Visa ending in 4242"]),
          DescriptionList.Item(term: "Receipt", details: ["receipts@example.com"]),
        ], class: ["max-w-[692px]"])
    ]
  },
  Example(site: "prose", id: "prose") {
    prose(
      """
      <p>Choose a <b>Legacy Contact</b> to access your account after you die. <a href="#">Learn more</a>.</p>
      <p>A Legacy Contact needs the access key you share with them.</p>
      <h2>Add a Legacy Contact</h2>
      <p>You can add more than one Legacy Contact.</p>
      <ol><li>Open Settings.</li><li>Tap your name, then tap Sign-In &amp; Security.</li><li>Tap Legacy Contact.</li></ol>
      <h3>What they can see</h3>
      <ul><li>Photos</li><li>Notes</li></ul>
      <p>Your passwords and payment information are not shared.</p>
      <table><thead><tr><th>Data</th><th>Shared</th></tr></thead><tbody><tr><td>Photos</td><td>Yes</td></tr><tr><td>Keychain</td><td>No</td></tr></tbody></table>
      """)
  },
  Example(site: "prose", id: "code") {
    prose(
      """
      <p>Run <code>go test ./...</code> before you push.</p>
      <pre><code>func main() {
      \tfmt.Println("hello")
      }</code></pre>
      <blockquote><p>Build it once, ship it everywhere.</p><p>Then measure.</p></blockquote>
      <hr>
      <p>The end.<sup class="footnote-reference" id="fr-1-1"><a href="#fn-1">[1]</a></sup></p>
      <section class="footnotes"><ol class="footnotes-list"><li id="fn-1"><p>A footnote. <a href="#fr-1-1">↩</a></p></li><li id="fn-2"><p>Another. <a href="#fr-2-1">↩</a></p></li></ol></section>
      """)
  },
  Example(site: "prose", id: "part") {
    [
      Prose(children: [
        P(children: ["Ready?"]), P(children: [PillButton(label: "Buy", action: .link("#buy"))]),
      ])
    ]
  },
  Example(site: "prose", id: "picture") {
    [
      Div(
        class: ["w-[300px]"],
        children: prose(
          """
          <p>Step one.</p>
          <img src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22640%22 height=%22320%22/%3E" alt="">
          <p>Step two.</p>
          """))
    ]
  },
  Example(site: "prose", id: "headings") {
    prose("<p>Intro.</p>\n<h1>Heading</h1>\n<p>Body.</p>\n<h4>Subhead</h4>")
  },
  Example(site: "prose", id: "zh") {
    prose("<h2>標題</h2>\n<h3>小標</h3>")
  },
  Example(site: "prose", id: "long") {
    [
      Div(
        class: ["w-[200px]"],
        children: prose(
          "<p>https://totality-of-life.com/very/long/unspaced/article/path/that/would/overflow/a/phone</p>"
        ))
    ]
  },
  Example(site: "skip", id: "skip") {
    [
      Skip(label: "Skip to Content", site: CallSite(fileID: #fileID, line: #line)),
      Main(id: MainLandmark.id, tabindex: -1, children: ["The page"]),
    ]
  },
  Example(site: "ribbon", id: "ribbon") {
    [
      Ribbon(children: [
        "Pre-order Cider Phone Fold now. Already have one saved for pre-order? ",
        TextLink(href: "#checkout", children: ["Check out now"]),
      ])
    ]
  },
]
