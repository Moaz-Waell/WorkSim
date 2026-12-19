export const THEME_KEY = "worksim.theme";
export const REDUCE_MOTION_KEY = "worksim.reduce-motion";

/**
 * Runs in <head> before the first paint, so it is plain text without imports. It must
 * set the same classes and attributes as `applyTheme` in theme.ts.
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
  root.setAttribute("data-reduce-motion", motion === "on" || motion === "off" ? motion : "system");
})();`;
