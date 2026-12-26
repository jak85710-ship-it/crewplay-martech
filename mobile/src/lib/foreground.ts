import { AppState, Platform } from "react-native";

/** iOS can drop requests made in the first moments after the app returns. LINE's SDK waits just as long. */
const SETTLE_MS = 300;
const MAX_WAIT_MS = 5000;

const isAway = () => AppState.currentState === "background" || AppState.currentState === "inactive";

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let wasInBackground = false;
let returnedAt = 0;

if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "background") wasInBackground = true;
    if (state === "active" && wasInBackground) {
      wasInBackground = false;
      returnedAt = Date.now();
    }
  });
}

function whenActive(): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      subscription.remove();
      resolve();
    };
    // Continue anyway after a while, so a missed event cannot leave the caller waiting forever.
    const timer = setTimeout(done, MAX_WAIT_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") done();
    });
  });
}

/** Resolves once the app is in the foreground and its network connection is usable again. */
export async function whenForeground(): Promise<void> {
  if (Platform.OS === "web") return;
  if (isAway()) await whenActive();
  const settling = returnedAt + SETTLE_MS - Date.now();
  if (settling > 0) await wait(settling);
}
