import CiderKit
public import TypedHTML

package enum Kit {
  static let badge: Class = "cui-console-badge"
  static let banner: Class = "cui-console-banner"
  static let bannerTitle: Class = "cui-console-banner-title"
  static let bannerBody: Class = "cui-console-banner-body"
  static let bannerActions: Class = "cui-console-banner-actions"
  static let bannerIcon: Class = "cui-console-banner-icon"
  package static let button: Class = "cui-console-button"
  package static let buttonIcon: Class = "cui-console-button-icon"
  static let sidebarSkip: Class = "cui-console-sidebar-skip"
  static let card: Class = "cui-console-card"
  static let cardTitle: Class = "cui-console-card-title"
  static let cardHeader: Class = "cui-console-card-header"
  static let chart: Class = "cui-console-chart"
  static let chartGrid: Class = "cui-console-chart-grid"
  static let chartScale: Class = "cui-console-chart-scale"
  static let chartEmpty: Class = "cui-console-chart-empty"
  static let chartSVG: Class = "cui-console-chart-svg"
  static let chartMark: Class = "cui-console-chart-mark"
  static let chartBar: Class = "cui-console-chart-bar"
  static let chartPlot: Class = "cui-console-chart-plot"
  static let chartAxis: Class = "cui-console-chart-axis"
  static let checkbox: Class = "cui-console-checkbox"
  static let checkboxInput: Class = "cui-console-checkbox-input"
  static let checkboxBox: Class = "cui-console-checkbox-box"
  static let code: Class = "cui-console-code"
  static let link: Class = "cui-console-link"
  static let linkBack: Class = "cui-console-link-back"
  static let content: Class = "cui-console-content"
  static let contentMain: Class = "cui-console-content-main"
  static let dialog: Class = "cui-console-dialog"
  static let dialogTitle: Class = "cui-console-dialog-title"
  static let dialogActions: Class = "cui-console-dialog-actions"
  static let disclosure: Class = "cui-console-disclosure"
  static let disclosureSummary: Class = "cui-console-disclosure-summary"
  static let disclosureChevron: Class = "cui-console-disclosure-chevron"
  static let descriptionList: Class = "cui-console-description-list"
  static let emptyState: Class = "cui-console-empty-state"
  static let emptyStateIcon: Class = "cui-console-empty-state-icon"
  static let emptyStateTitle: Class = "cui-console-empty-state-title"
  static let emptyStateDetail: Class = "cui-console-empty-state-detail"
  static let field: Class = "cui-console-field"
  static let fieldLabel: Class = "cui-console-field-label"
  static let fieldInput: Class = "cui-console-field-input"
  static let fieldError: Class = "cui-console-field-error"
  static let select: Class = "cui-console-select"
  static let selectChevron: Class = "cui-console-select-chevron"
  static let header: Class = "cui-console-header"
  static let headerDetail: Class = "cui-console-header-detail"
  static let list: Class = "cui-console-list"
  static let listRow: Class = "cui-console-list-row"
  static let listTitle: Class = "cui-console-list-title"
  static let listDetail: Class = "cui-console-list-detail"
  static let message: Class = "cui-console-message"
  package static let page: Class = "cui-console-page"
  static let prose: Class = "cui-console-prose"
  static let section: Class = "cui-console-section"
  static let sidebar: Class = "cui-console-sidebar"
  static let sidebarHeader: Class = "cui-console-sidebar-header"
  static let sidebarWordmark: Class = "cui-console-sidebar-wordmark"
  static let sidebarClose: Class = "cui-console-sidebar-close"
  static let sidebarBody: Class = "cui-console-sidebar-body"
  static let sidebarFooter: Class = "cui-console-sidebar-footer"
  static let sidebarOpen: Class = "cui-console-sidebar-open"
  package static let sidebarMenu: Class = "cui-console-sidebar-menu"
  static let sidebarMenuTitle: Class = "cui-console-sidebar-menu-title"
  static let sidebarMenuRule: Class = "cui-console-sidebar-menu-rule"
  static let sidebarMenuItem: Class = "cui-console-sidebar-menu-item"
  static let sidebarMenuLabel: Class = "cui-console-sidebar-menu-label"
  static let status: Class = "cui-console-status"
  static let statusMark: Class = "cui-console-status-mark"
  static let statusDetail: Class = "cui-console-status-detail"
  static let table: Class = "cui-console-table"
  static let tableLink: Class = "cui-console-table-link"
  static let tableDetail: Class = "cui-console-table-detail"
  static let tableFigure: Class = "cui-console-table-figure"
  static let tabs: Class = "cui-console-tabs"
  static let tab: Class = "cui-console-tab"

  static let classes: [Class] = [
    badge, banner, bannerTitle, bannerBody, bannerActions, bannerIcon, button, buttonIcon,
    sidebarSkip, card,
    cardTitle, cardHeader, chart, chartGrid, chartScale, chartEmpty, chartSVG, chartMark, chartBar,
    chartPlot, chartAxis, checkbox, checkboxInput, checkboxBox, code, link, linkBack, content,
    contentMain, dialog, dialogTitle, dialogActions, disclosure, disclosureSummary,
    disclosureChevron, descriptionList, emptyState, emptyStateIcon, emptyStateTitle,
    emptyStateDetail, field, fieldLabel, fieldInput,
    fieldError, select, selectChevron, header, headerDetail, list, listRow, listTitle, listDetail,
    message, page, prose, section, sidebar, sidebarHeader, sidebarWordmark, sidebarClose,
    sidebarBody, sidebarFooter, sidebarOpen, sidebarMenu, sidebarMenuTitle, sidebarMenuRule,
    sidebarMenuItem,
    sidebarMenuLabel, status, statusMark, statusDetail, table, tableLink, tableDetail, tableFigure,
    tabs,
    tab,
  ]

  static let sidebarID: ID = "cui-console-sidebar"
  /// Decision 135: the page's one confirm dialog and what the kit's script fills in it.
  package static let confirm = "cui-console-confirm"
  package static let confirmDetail = "cui-console-confirm-detail"
  package static let confirmAction = "cui-console-confirm-action"

  static func isKits(_ name: Class) -> Bool {
    name.name.hasPrefix("cui-") && !ConsoleTypeStyle.allCases.contains { $0.class == name }
  }
}

extension CallSite {
  func pageClasses(
    _ classes: [Class], named parameter: StaticString, refusing refused: inout [KitRefusal]
  ) -> [Class] {
    pageClasses(
      classes, named: parameter, isKits: Kit.isKits, vocabulary: "ConsoleTypeStyle",
      refusing: &refused)
  }
}

public enum ConsoleTypeStyle: CaseIterable, Sendable {
  case h1Plus
  case h1PlusEmph
  case h1
  case h1Emph
  case h2
  case h3
  case h3Emph
  case h4
  case h4Emph
  case h5
  case h5Emph
  case h6
  case h6Emph
  case body
  case bodyEmph
  case small
  case smallEmph
  case xs
  case xsEmph
  case mono

  public var `class`: Class {
    switch self {
    case .h1Plus: "cui-console-h1-plus"
    case .h1PlusEmph: "cui-console-h1-plus-emph"
    case .h1: "cui-console-h1"
    case .h1Emph: "cui-console-h1-emph"
    case .h2: "cui-console-h2"
    case .h3: "cui-console-h3"
    case .h3Emph: "cui-console-h3-emph"
    case .h4: "cui-console-h4"
    case .h4Emph: "cui-console-h4-emph"
    case .h5: "cui-console-h5"
    case .h5Emph: "cui-console-h5-emph"
    case .h6: "cui-console-h6"
    case .h6Emph: "cui-console-h6-emph"
    case .body: "cui-console-body"
    case .bodyEmph: "cui-console-body-emph"
    case .small: "cui-console-small"
    case .smallEmph: "cui-console-small-emph"
    case .xs: "cui-console-xs"
    case .xsEmph: "cui-console-xs-emph"
    case .mono: "cui-console-mono"
    }
  }
}

/// nil follows the system's appearance (decision 35).
public enum ConsoleScheme: CaseIterable, Sendable {
  case light

  var `class`: Class {
    switch self {
    case .light: "cui-light"
    }
  }
}
