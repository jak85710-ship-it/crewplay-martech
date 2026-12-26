import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";

export const MY_BOOKINGS_URL = "https://crewplay.tw/my/bookings";

/** Opens a page of the official site over the app. On the web it opens a new tab. */
export function openOfficial(url: string) {
  WebBrowser.openBrowserAsync(url).catch(() => Linking.openURL(url).catch(() => undefined));
}
