// error: each of these that is given a String takes another type: each of start, end takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"; where a blank is a fault of the data, guard let words = Words(text) else { throw … } before the page is made, with an error of your own that names the text
import CiderConsole

let (first, last) = ("Oct 22", "Oct 28")
let axis = ConsoleChart.Axis(start: first, end: last)
