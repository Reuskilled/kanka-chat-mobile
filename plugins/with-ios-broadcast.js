// iPhone ekran paylaşımı: ReplayKit yayın eklentisi (KankaYayin) hedefini Xcode projesine ekler.
// Kaynaklar plugins/yayin/*.swift. Uygulama ile eklenti App Group (group.com.kanka.chat) klasöründeki soketle konuşur.
// App Group developer.apple.com'da iki kimliğe de (com.kanka.chat ve com.kanka.chat.broadcast) atanmadıysa imza tutmaz;
// bu yüzden CI, profillerde grup yoksa KANKA_IOS_YAYIN=0 verir ve bu eklenti hiçbir şey yapmaz (uygulama eklentisiz derlenir).
const fs = require('fs');
const path = require('path');
const { withXcodeProject, withInfoPlist, withEntitlementsPlist, withDangerousMod } = require('expo/config-plugins');

const NAME = 'KankaYayin';
const GROUP = 'group.com.kanka.chat';
const SRC = ['SampleHandler.swift', 'SampleUploader.swift', 'SocketConnection.swift', 'DarwinObserver.swift'];

const plist = (cfg, bundle) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleDevelopmentRegion</key><string>tr</string>
  <key>CFBundleDisplayName</key><string>Kanka</string>
  <key>CFBundleExecutable</key><string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key><string>${bundle}</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundleName</key><string>$(PRODUCT_NAME)</string>
  <key>CFBundlePackageType</key><string>XPC!</string>
  <key>CFBundleShortVersionString</key><string>${cfg.version || '1.0.0'}</string>
  <key>CFBundleVersion</key><string>${cfg.ios?.buildNumber || '1'}</string>
  <key>NSExtension</key><dict>
    <key>NSExtensionPointIdentifier</key><string>com.apple.broadcast-services-upload</string>
    <key>NSExtensionPrincipalClass</key><string>$(PRODUCT_MODULE_NAME).SampleHandler</string>
    <key>RPBroadcastProcessMode</key><string>RPBroadcastProcessModeSampleBuffer</string>
  </dict>
</dict></plist>
`;
const ents = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>com.apple.security.application-groups</key><array><string>${GROUP}</string></array>
</dict></plist>
`;

module.exports = function withIosBroadcast(config) {
  if (process.env.KANKA_IOS_YAYIN === '0') return config;
  const bundle = `${config.ios?.bundleIdentifier || 'com.kanka.chat'}.broadcast`;

  config = withInfoPlist(config, cfg => {
    cfg.modResults.RTCAppGroupIdentifier = GROUP;
    cfg.modResults.RTCScreenSharingExtension = bundle;
    return cfg;
  });
  config = withEntitlementsPlist(config, cfg => {
    const k = 'com.apple.security.application-groups';
    const list = new Set([...(cfg.modResults[k] || []), GROUP]);
    cfg.modResults[k] = [...list];
    return cfg;
  });
  // Swift dosyaları, Info.plist ve yetki dosyası ios/KankaYayin/ altına
  config = withDangerousMod(config, ['ios', cfg => {
    const dir = path.join(cfg.modRequest.platformProjectRoot, NAME);
    fs.mkdirSync(dir, { recursive: true });
    for (const f of SRC) fs.copyFileSync(path.join(__dirname, 'yayin', f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, 'Info.plist'), plist(cfg, bundle));
    fs.writeFileSync(path.join(dir, `${NAME}.entitlements`), ents);
    return cfg;
  }]);

  return withXcodeProject(config, cfg => {
    const proj = cfg.modResults;
    if (proj.pbxTargetByName(NAME)) return cfg;
    const objs = proj.hash.project.objects;
    objs.PBXTargetDependency = objs.PBXTargetDependency || {};
    objs.PBXContainerItemProxy = objs.PBXContainerItemProxy || {};

    const grp = proj.addPbxGroup(SRC, NAME, NAME);
    proj.addToPbxGroup(grp.uuid, proj.getFirstProject().firstProject.mainGroup);

    const target = proj.addTarget(NAME, 'app_extension', NAME, bundle);
    proj.addBuildPhase(SRC, 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    proj.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);
    proj.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);

    const confs = proj.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(confs)) {
      const s = confs[key].buildSettings;
      if (!s || s.PRODUCT_NAME !== `"${NAME}"`) continue;
      Object.assign(s, {
        INFOPLIST_FILE: `${NAME}/Info.plist`,
        CODE_SIGN_ENTITLEMENTS: `${NAME}/${NAME}.entitlements`,
        PRODUCT_BUNDLE_IDENTIFIER: bundle,
        SWIFT_VERSION: '5.0',
        IPHONEOS_DEPLOYMENT_TARGET: '16.4',
        TARGETED_DEVICE_FAMILY: '"1"',
        APPLICATION_EXTENSION_API_ONLY: 'YES',
        CLANG_ENABLE_MODULES: 'YES',
        GENERATE_INFOPLIST_FILE: 'NO',
        MARKETING_VERSION: cfg.version || '1.0.0',
        CURRENT_PROJECT_VERSION: cfg.ios?.buildNumber || '1',
        SKIP_INSTALL: 'YES',
        CODE_SIGN_STYLE: 'Automatic',
      });
    }
    // Uygulamanın "Copy Files" adımı eklentiyi PlugIns klasörüne koyar; adı Xcode'daki gibi olsun
    const cp = objs.PBXCopyFilesBuildPhase || {};
    for (const k of Object.keys(cp)) if (typeof cp[k] === 'object' && cp[k].name === '"Copy Files"' && String(cp[k].dstSubfolderSpec) === '13') cp[k].name = '"Embed Foundation Extensions"';
    return cfg;
  });
};
