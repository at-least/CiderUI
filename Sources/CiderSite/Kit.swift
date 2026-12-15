import CiderKit
public import TypedHTML

enum Kit {
  static let accordionItem: Class = "cui-accordion-item"
  static let accordionTitle: Class = "cui-accordion-title"
  static let accordionAnswer: Class = "cui-accordion-answer"
  static let pillButton: Class = "cui-pill-button"
  static let pillButtonFullWidth: Class = "cui-pill-button-full-width"
  static let descriptionList: Class = "cui-description-list"
  static let textField: Class = "cui-text-field"
  static let textFieldInput: Class = "cui-text-field-input"
  static let textFieldLabel: Class = "cui-text-field-label"
  static let textFieldPrefix: Class = "cui-text-field-prefix"
  static let textFieldHelp: Class = "cui-text-field-help"
  static let textFieldError: Class = "cui-text-field-error"
  static let globalFooter: Class = "cui-global-footer"
  static let globalFooterContent: Class = "cui-global-footer-content"
  static let globalFooterLegal: Class = "cui-global-footer-legal"
  static let globalFooterCopyright: Class = "cui-global-footer-copyright"
  static let globalNav: Class = "cui-global-nav"
  static let globalNavContent: Class = "cui-global-nav-content"
  static let globalNavList: Class = "cui-global-nav-list"
  static let globalNavWordmark: Class = "cui-global-nav-wordmark"
  static let globalNavClose: Class = "cui-global-nav-close"
  static let globalNavLink: Class = "cui-global-nav-link"
  static let globalNavOpen: Class = "cui-global-nav-open"
  static let textLink: Class = "cui-text-link"
  static let message: Class = "cui-message"
  static let optionGroup: Class = "cui-option-group"
  static let optionGroupInput: Class = "cui-option-group-input"
  static let optionGroupLabel: Class = "cui-option-group-label"
  static let optionGroupTitle: Class = "cui-option-group-title"
  static let optionGroupDetail: Class = "cui-option-group-detail"
  static let prose: Class = "cui-prose"
  static let ribbon: Class = "cui-ribbon"
  static let ribbonContent: Class = "cui-ribbon-content"
  static let skip: Class = "cui-skip"

  static let classes: [Class] = [
    accordionItem, accordionTitle, accordionAnswer, pillButton, pillButtonFullWidth,
    descriptionList, textField, textFieldInput,
    textFieldLabel,
    textFieldPrefix, textFieldHelp, textFieldError, globalFooter, globalFooterContent,
    globalFooterLegal, globalFooterCopyright,
    globalNav,
    globalNavContent, globalNavList, globalNavWordmark, globalNavClose, globalNavLink,
    globalNavOpen, textLink,
    message, optionGroup, optionGroupInput, optionGroupLabel, optionGroupTitle, optionGroupDetail,
    prose, ribbon,
    ribbonContent, skip,
  ]

  static func isKits(_ name: Class) -> Bool {
    name.name.hasPrefix("cui-") && !TypeStyle.allCases.contains { $0.class == name }
      && !Scheme.allCases.contains { $0.class == name }
  }

  static let globalNavMenu: ID = "cui-global-nav-menu"

  static func globalNavPostForm(number place: Int) -> ID {
    "cui-global-nav-post-\(place)"
  }
}

extension CallSite {
  func pageClasses(
    _ classes: [Class], named parameter: StaticString, refusing refused: inout [KitRefusal]
  ) -> [Class] {
    pageClasses(
      classes, named: parameter, isKits: Kit.isKits, vocabulary: "TypeStyle's or Scheme",
      refusing: &refused)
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
    switch self {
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
}

/// `light` inside a `dark` one lightens it again (rule 11).
public enum Scheme: CaseIterable, Sendable {
  case dark
  case light

  public var `class`: Class {
    switch self {
    case .dark: "cui-dark"
    case .light: "cui-light"
    }
  }
}
