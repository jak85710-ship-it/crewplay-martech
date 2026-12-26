import { requireOptionalNativeModule } from "expo";

export interface LineCredential {
  idToken: string;
  /** Goes to the server with the ID token, which must contain the same value. */
  nonce: string;
}

interface LineLoginModule {
  /**
   * Opens the LINE app, or a web page inside the app when LINE is not installed. Rejects with code
   * `ERR_REQUEST_CANCELED` when the user cancels and `ERR_LINE_<number>` when LINE's SDK fails.
   */
  login(channelId: string): Promise<LineCredential>;
}

/** Null where the module is not built in: Android, the web and Expo Go. */
export default requireOptionalNativeModule<LineLoginModule>("CrewplayLineLogin");
