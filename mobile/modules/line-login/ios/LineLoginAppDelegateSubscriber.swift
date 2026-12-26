import ExpoModulesCore
import LineSDK

public final class LineLoginAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    // The SDK fails the login in progress when it is given a link that is not its own, such as crewplay://.
    guard url.scheme?.lowercased().hasPrefix("line3rdp.") == true else { return false }
    return LoginManager.shared.application(app, open: url, options: options)
  }
}
