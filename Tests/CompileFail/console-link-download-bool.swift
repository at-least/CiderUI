// error: download takes the file's name, as "report.txt", or "" for the name the URL gives
import CiderConsole

let link = ConsoleLink(href: "/batches/B1", download: true, children: ["Download"])
