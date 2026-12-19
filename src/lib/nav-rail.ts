import {
  createPreferenceStore,
  localStoragePersistence,
} from "./theme/preference-store";
import { NAV_RAIL_KEY } from "./theme/theme-script";

export type NavRail = "expanded" | "collapsed";

/** UI-07. The inline script in the layout puts the stored value on <html> before the paint. */
export const navRailStore = createPreferenceStore<NavRail>(
  localStoragePersistence<NavRail>(NAV_RAIL_KEY, ["expanded", "collapsed"]),
);
