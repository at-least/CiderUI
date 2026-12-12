import CiderKit
import TypedHTML

enum Kit {
  static let accordionItem: Class = "cui-accordion-item"
  static let accordionTitle: Class = "cui-accordion-title"
  static let accordionAnswer: Class = "cui-accordion-answer"
  static let btn: Class = "cui-btn"
  static let btnFullWidth: Class = "cui-btn-full-width"
  static let dl: Class = "cui-dl"
  static let field: Class = "cui-field"
  static let fieldInput: Class = "cui-field-input"
  static let fieldLabel: Class = "cui-field-label"
  static let fieldPrefix: Class = "cui-field-prefix"
  static let fieldHelp: Class = "cui-field-help"
  static let fieldError: Class = "cui-field-error"
  static let footer: Class = "cui-footer"
  static let footerContent: Class = "cui-footer-content"
  static let footerLegal: Class = "cui-footer-legal"
  static let footerCopyright: Class = "cui-footer-copyright"
  static let globalNav: Class = "cui-globalnav"
  static let globalNavContent: Class = "cui-globalnav-content"
  static let globalNavList: Class = "cui-globalnav-list"
  static let globalNavWordmark: Class = "cui-globalnav-wordmark"
  static let globalNavClose: Class = "cui-globalnav-close"
  static let globalNavLink: Class = "cui-globalnav-link"
  static let globalNavOpen: Class = "cui-globalnav-open"
  static let link: Class = "cui-link"
  static let message: Class = "cui-message"
  static let option: Class = "cui-option"
  static let optionInput: Class = "cui-option-input"
  static let optionLabel: Class = "cui-option-label"
  static let optionTitle: Class = "cui-option-title"
  static let optionDetail: Class = "cui-option-detail"
  static let prose: Class = "cui-prose"
  static let ribbon: Class = "cui-ribbon"
  static let ribbonContent: Class = "cui-ribbon-content"
  static let skip: Class = "cui-skip"

  static let classes: [Class] = [
    accordionItem, accordionTitle, accordionAnswer, btn, btnFullWidth, dl, field, fieldInput,
    fieldLabel,
    fieldPrefix, fieldHelp, fieldError, footer, footerContent, footerLegal, footerCopyright,
    globalNav,
    globalNavContent, globalNavList, globalNavWordmark, globalNavClose, globalNavLink,
    globalNavOpen, link,
    message, option, optionInput, optionLabel, optionTitle, optionDetail, prose, ribbon,
    ribbonContent, skip,
  ]

  static func isKits(_ name: Class) -> Bool {
    name.name.hasPrefix("cui-") && !TypeStyle.allCases.map(\.class).contains(name)
      && !Scheme.allCases.map(\.class).contains(name)
  }

  static let globalNavMenu: ID = "cui-globalnav-menu"

  static func globalNavPostForm(number place: Int) -> ID {
    "cui-globalnav-post-\(place)"
  }

  static func typeClass(_ style: TypeStyle) -> Class {
    switch style {
    case .headlineElevated: "cui-headline-elevated"
    case .headline: "cui-headline"
    case .headlineReduced: "cui-headline-reduced"
    case .eyebrowElevated: "cui-eyebrow-elevated"
    case .eyebrow: "cui-eyebrow"
    case .eyebrowReduced: "cui-eyebrow-reduced"
    case .callout: "cui-callout"
    case .label: "cui-label"
    case .quote: "cui-quote"
    case .quoteReduced: "cui-quote-reduced"
    case .manifesto: "cui-manifesto"
    case .introElevated: "cui-intro-elevated"
    case .intro: "cui-intro"
    case .tout: "cui-tout"
    case .body: "cui-body"
    case .bodyTight: "cui-body-tight"
    case .bodyReduced: "cui-body-reduced"
    case .bodyReducedTight: "cui-body-reduced-tight"
    case .caption: "cui-caption"
    }
  }

  static func schemeClass(_ scheme: Scheme) -> Class {
    switch scheme {
    case .dark: "cui-dark"
    case .light: "cui-light"
    }
  }
}

extension CallSite {
  func requirePageClasses(_ classes: [Class], named parameter: String) {
    requirePageClasses(
      classes, named: parameter, isKits: Kit.isKits, vocabulary: "TypeStyle's or Scheme")
  }
}

public enum TypeStyle: CaseIterable, Sendable {
  case headlineElevated
  case headline
  case headlineReduced
  case eyebrowElevated
  case eyebrow
  case eyebrowReduced
  case callout
  case label
  case quote
  case quoteReduced
  case manifesto
  case introElevated
  case intro
  case tout
  case body
  case bodyTight
  case bodyReduced
  case bodyReducedTight
  case caption

  public var `class`: Class {
    Kit.typeClass(self)
  }
}

/// `light` inside a `dark` one lightens it again (rule 11).
public enum Scheme: CaseIterable, Sendable {
  case dark
  case light

  public var `class`: Class {
    Kit.schemeClass(self)
  }
}
