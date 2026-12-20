export const THEME_KEY = "worksim.theme";
export const REDUCE_MOTION_KEY = "worksim.reduce-motion";
export const NAV_RAIL_KEY = "worksim.nav-rail";

/**
 * Runs in <head> before the first paint, so it is plain text without imports. It must
 * set the same classes and attributes as `applyTheme` in theme.ts. It also renames the
 * reduce-motion values "on" and "off", saved before the setting had two options. The width
 * of the navigation rail is here for the same reason as the theme: the page must not jump.
 */
export const themeScript = `(function () {
  var root = document.documentElement;
  function stored(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }
  var choice = stored("${THEME_KEY}");
  var chosen = choice === "light" || choice === "dark";
  var dark = chosen ? choice === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.classList.remove("light", "dark");
  root.classList.add(dark ? "dark" : "light");
  root.setAttribute("data-theme-source", chosen ? "account" : "system");
  var motion = stored("${REDUCE_MOTION_KEY}");
  var renamed = motion === "on" ? "always" : motion === "off" ? "system" : null;
  if (renamed) {
    motion = renamed;
    try { localStorage.setItem("${REDUCE_MOTION_KEY}", motion); } catch (error) {}
  }
  root.setAttribute("data-reduce-motion", motion === "always" ? "always" : "system");
  root.setAttribute("data-nav-rail", stored("${NAV_RAIL_KEY}") === "collapsed" ? "collapsed" : "expanded");
})();`;
