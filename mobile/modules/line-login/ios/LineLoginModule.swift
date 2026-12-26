import ExpoModulesCore
import LineSDK

public final class LineLoginModule: Module {
  @MainActor private static var configuredChannelId: String?

  public func definition() -> ModuleDefinition {
    Name("CrewplayLineLogin")

    AsyncFunction("login") { (channelId: String, promise: Promise) in
      MainActor.assumeIsolated {
        Self.login(channelId: channelId, promise: promise)
      }
    }
    .runOnQueue(.main)
  }

  @MainActor private static func login(channelId: String, promise: Promise) {
    let manager = LoginManager.shared
    // The SDK never calls back for a login that starts while another one is running.
    guard !manager.isAuthorizing else {
      promise.reject(canceled("A LINE login is already in progress"))
      return
    }
    if configuredChannelId != channelId {
      if manager.isSetupFinished {
        manager.reset()
      }
      manager.setup(channelID: channelId, universalLinkURL: nil)
      configuredChannelId = channelId
    }

    // The SDK can report a cancellation and then a second failure for the same login.
    var settled = false
    manager.login(permissions: [.profile, .openID]) { result in
      DispatchQueue.main.async {
        guard !settled else { return }
        settled = true

        switch result {
        case .success(let login):
          guard let idToken = login.accessToken.IDTokenRaw, let nonce = login.IDTokenNonce else {
            promise.reject(failed("no-id-token", "LINE returned no ID token"))
            return
          }
          promise.resolve(["idToken": idToken, "nonce": nonce])
        case .failure(let error):
          promise.reject(error.isUserCancelled ? canceled("The user canceled") : failed(error.shortCode, error.localizedDescription))
        }
      }
    }
  }
}

private func canceled(_ description: String) -> Exception {
  Exception(name: "LineLoginCanceledException", description: description, code: "ERR_REQUEST_CANCELED")
}

private func failed(_ shortCode: String, _ description: String) -> Exception {
  Exception(name: "LineLoginFailedException", description: description, code: "ERR_LINE_\(shortCode)")
}

private extension LineSDKError {
  /// The SDK's error number, followed by the iOS network error number when there is one, such as "2001/-1005".
  var shortCode: String {
    if case .responseFailed(reason: .URLSessionError(let error)) = self {
      return "\(errorCode)/\((error as NSError).code)"
    }
    return "\(errorCode)"
  }
}
