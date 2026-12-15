package import CiderKit
package import TypedHTML

package struct Skip: PhrasingPart {
  package let content: [any Phrasing]

  package init(label: Words, site: CallSite) {
    content = [
      A(
        href: MainLandmark.href, class: [Kit.pillButton, Kit.skip], children: [label],
        fileID: site.fileID,
        line: site.line)
    ]
  }
}
