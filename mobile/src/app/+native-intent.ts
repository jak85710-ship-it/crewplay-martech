/**
 * LINE returns to the app through `line3rdp.<bundle id>://`, which LINE's SDK handles. The router
 * gets the same link and would show its "not found" screen for it.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  if (path.startsWith("line3rdp.")) return initial ? "/" : null;
  return path;
}
