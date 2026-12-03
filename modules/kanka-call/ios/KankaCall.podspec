Pod::Spec.new do |s|
  s.name           = 'KankaCall'
  s.version        = '1.0.0'
  s.summary        = 'Kanka Chat: CallKit arama ekranı ve PushKit VoIP bildirimi'
  s.description    = s.summary
  s.license        = 'MIT'
  s.author         = 'Kanka Chat'
  s.homepage       = 'https://kankahq.com'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: 'https://github.com/Reuskilled/kanka-chat-mobile.git' }
  s.static_framework = true
  s.swift_version  = '5.9'
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'PushKit', 'CallKit', 'AVFoundation'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files   = "**/*.{h,m,swift}"
end
