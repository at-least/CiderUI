// error: a banner's actions are its buttons: actions: [ConsoleButton(label:action:)], a link's action .link("/path"); a link among words goes in body:
import CiderConsole

let banner = ConsoleBanner(
  color: .info, title: "New", actions: [ConsoleLink(href: "/new", children: ["Read More"])])
