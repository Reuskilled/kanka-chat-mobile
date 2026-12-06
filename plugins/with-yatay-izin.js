// iPhone'da büyük görüntüde (yayın izlerken) yan çevirebilmek için Info.plist yatay yönleri de içermeli.
// Uygulama yine dik açılır (expo-screen-orientation initialOrientation: PORTRAIT_UP) ve dik kilitli kalır;
// sadece tam ekran yayın/kamera açıkken kilit kalkar. Android'de manifest dik kalır, kilit çalışırken değişir.
const { withInfoPlist } = require('expo/config-plugins');

module.exports = function withYatayIzin(config) {
  return withInfoPlist(config, cfg => {
    const all = ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'];
    cfg.modResults.UISupportedInterfaceOrientations = all;
    cfg.modResults['UISupportedInterfaceOrientations~ipad'] = [...all, 'UIInterfaceOrientationPortraitUpsideDown'];
    return cfg;
  });
};
