import CiderConsole
import CiderSite
import TypedHTML

// Decision 91: the program scripts/oldest-swift.sh builds beside README.md's examples (Tests/AcceptanceTests/Readme*Example.swift),
// with the oldest Swift the kit takes: each example's page on a line of its own, and before them a line for each refusal
// and for each served file of no body, of which there is to be none.

for refusal in page.document.check() + jobsPage.document.check() {
  print("refused: \(refusal)")
}
for file in servedFiles where response(path: file.path, acceptEncoding: nil)?.body.isEmpty ?? true {
  print("no body: \(file.path)")
}
print(html)
print(jobsHTML)
