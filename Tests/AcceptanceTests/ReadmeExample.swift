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
