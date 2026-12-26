Pod::Spec.new do |s|
  s.name           = 'CrewplayLineLogin'
  s.version        = '1.0.0'
  s.summary        = 'LINE native login for the CrewPlay app'
  s.description    = 'Small Expo module around the LINE SDK for iOS.'
  s.license        = 'UNLICENSED'
  s.author         = 'CrewPlay'
  s.homepage       = 'https://www.crewplay.tw'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # Exact version: ios/ is generated on every build, so there is no Podfile.lock to pin it.
  s.dependency 'LineSDKSwift', '5.16.1'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
