import { router } from "expo-router";

/**
 * Back to the tabs that are already open under the login screens, on the tab the user came from.
 * `replace("/")` would open a second copy of them, because guests start on the tabs and login is
 * pushed on top. Without tabs underneath (opened from a link), open `path`.
 */
export function goHome(path: "/" | "/profile" = "/") {
  if (router.canDismiss()) router.dismissAll();
  else router.replace(path);
}
