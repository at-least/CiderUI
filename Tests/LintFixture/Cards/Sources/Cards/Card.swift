// A target that reaches the kit is not read by the lint of one that depends on it (decision 104): scripts/plugin.sh
// wants no refusal of the class below.
import CiderSite
public import TypedHTML

public let cardClass: Class = "cui-prose"
public let cardStyle = TypeStyle.headline.class
