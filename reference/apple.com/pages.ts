import { airpods } from "./pages/airpods.ts";
import { appstoreRatingsDark } from "./pages/appstore-ratings-dark.ts";
import { appstoreRatings } from "./pages/appstore-ratings.ts";
import { bagAccordion } from "./pages/bag-accordion.ts";
import { bagFlyoutDark } from "./pages/bag-flyout-dark.ts";
import { bagFlyout } from "./pages/bag-flyout.ts";
import { bag } from "./pages/bag.ts";
import { breakpoints } from "./pages/breakpoints.ts";
import { buyTw } from "./pages/buy-tw.ts";
import { buy } from "./pages/buy.ts";
import { doccLines } from "./pages/docc-lines.ts";
import { docc } from "./pages/docc.ts";
import { feedbackStates } from "./pages/feedback-states.ts";
import { feedback } from "./pages/feedback.ts";
import { flyoutDark } from "./pages/flyout-dark.ts";
import { flyoutPhone } from "./pages/flyout-phone.ts";
import { flyout } from "./pages/flyout.ts";
import { forumsList } from "./pages/forums-list.ts";
import { forumsPager } from "./pages/forums-pager.ts";
import { forumsTag } from "./pages/forums-tag.ts";
import { giftcard } from "./pages/giftcard.ts";
import { homeFooter } from "./pages/home-footer.ts";
import { homeTw } from "./pages/home-tw.ts";
import { home } from "./pages/home.ts";
import { iphone } from "./pages/iphone.ts";
import { localnavDark } from "./pages/localnav-dark.ts";
import { localnav } from "./pages/localnav.ts";
import { navSelect } from "./pages/nav-select.ts";
import { newsroomArchive } from "./pages/newsroom-archive.ts";
import { newsroomArticle } from "./pages/newsroom-article.ts";
import { newsroomIndex } from "./pages/newsroom-index.ts";
import { newsroom } from "./pages/newsroom.ts";
import { overlay } from "./pages/overlay.ts";
import { product } from "./pages/product.ts";
import { releases } from "./pages/releases.ts";
import { retailDark } from "./pages/retail-dark.ts";
import { retail } from "./pages/retail.ts";
import { ribbon } from "./pages/ribbon.ts";
import { ricmodalDark } from "./pages/ricmodal-dark.ts";
import { ricmodal } from "./pages/ricmodal.ts";
import { searchDark } from "./pages/search-dark.ts";
import { searchNull } from "./pages/search-null.ts";
import { searchSerp } from "./pages/search-serp.ts";
import { searchSuggestionsDark } from "./pages/search-suggestions-dark.ts";
import { searchSuggestions } from "./pages/search-suggestions.ts";
import { searchText } from "./pages/search-text.ts";
import { searchTyped } from "./pages/search-typed.ts";
import { search } from "./pages/search.ts";
import { signin } from "./pages/signin.ts";
import { storeTw } from "./pages/store-tw.ts";
import { store } from "./pages/store.ts";
import { supportDark } from "./pages/support-dark.ts";
import { supportProse } from "./pages/support-prose.ts";
import { support } from "./pages/support.ts";
import { systemStatusKinds } from "./pages/system-status-kinds.ts";
import { systemStatus } from "./pages/system-status.ts";
import { tapBag } from "./pages/tap-bag.ts";
import { tapFlyout } from "./pages/tap-flyout.ts";
import { tapHome } from "./pages/tap-home.ts";
import { tapIphone } from "./pages/tap-iphone.ts";
import { touchBagAccordion } from "./pages/touch-bag-accordion.ts";
import { touchHome } from "./pages/touch-home.ts";
import { touchIphone } from "./pages/touch-iphone.ts";
import { touchLocalnav } from "./pages/touch-localnav.ts";
import { touchOverlay } from "./pages/touch-overlay.ts";
import { touchRicmodal } from "./pages/touch-ricmodal.ts";
import { touchSearch } from "./pages/touch-search.ts";
import { touchStore } from "./pages/touch-store.ts";
import { tradein } from "./pages/tradein.ts";
import { tvPlayerMenu } from "./pages/tv-player-menu.ts";
import { tvPlayerPlaying } from "./pages/tv-player-playing.ts";
import { tvPlayerPlaylist } from "./pages/tv-player-playlist.ts";
import { tvPlayer } from "./pages/tv-player.ts";
import type { Page } from "./spec.ts";

export const specs: Readonly<Record<string, () => Page>> = {
  airpods,
  "appstore-ratings": appstoreRatings,
  "appstore-ratings-dark": appstoreRatingsDark,
  bag,
  "bag-accordion": bagAccordion,
  "bag-flyout": bagFlyout,
  "bag-flyout-dark": bagFlyoutDark,
  breakpoints,
  buy,
  "buy-tw": buyTw,
  docc,
  "docc-lines": doccLines,
  feedback,
  "feedback-states": feedbackStates,
  flyout,
  "flyout-dark": flyoutDark,
  "flyout-phone": flyoutPhone,
  "forums-list": forumsList,
  "forums-pager": forumsPager,
  "forums-tag": forumsTag,
  giftcard,
  home,
  "home-footer": homeFooter,
  "home-tw": homeTw,
  iphone,
  localnav,
  "localnav-dark": localnavDark,
  "nav-select": navSelect,
  newsroom,
  "newsroom-archive": newsroomArchive,
  "newsroom-article": newsroomArticle,
  "newsroom-index": newsroomIndex,
  overlay,
  product,
  releases,
  retail,
  "retail-dark": retailDark,
  ribbon,
  ricmodal,
  "ricmodal-dark": ricmodalDark,
  search,
  "search-dark": searchDark,
  "search-null": searchNull,
  "search-serp": searchSerp,
  "search-suggestions": searchSuggestions,
  "search-suggestions-dark": searchSuggestionsDark,
  "search-text": searchText,
  "search-typed": searchTyped,
  signin,
  store,
  "store-tw": storeTw,
  support,
  "support-dark": supportDark,
  "support-prose": supportProse,
  "system-status": systemStatus,
  "system-status-kinds": systemStatusKinds,
  "tap-bag": tapBag,
  "tap-flyout": tapFlyout,
  "tap-home": tapHome,
  "tap-iphone": tapIphone,
  "touch-bag-accordion": touchBagAccordion,
  "touch-home": touchHome,
  "touch-iphone": touchIphone,
  "touch-localnav": touchLocalnav,
  "touch-overlay": touchOverlay,
  "touch-ricmodal": touchRicmodal,
  "touch-search": touchSearch,
  "touch-store": touchStore,
  tradein,
  "tv-player": tvPlayer,
  "tv-player-menu": tvPlayerMenu,
  "tv-player-playing": tvPlayerPlaying,
  "tv-player-playlist": tvPlayerPlaylist,
};
