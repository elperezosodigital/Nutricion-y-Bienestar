/** App de NutriDúo para Apple Watch (SwiftUI). Se genera con `npx expo prebuild`. */
/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'watch',
  name: 'NutriDuoReloj',
  displayName: 'NutriDúo',
  bundleIdentifier: '.watchkitapp',
  deploymentTarget: '10.0',
  icon: '../../assets/icon.png',
  colors: { $accent: '#4D8DF7' },
  frameworks: ['SwiftUI', 'HealthKit', 'CoreLocation', 'AppIntents', 'WatchKit'],
  entitlements: { 'com.apple.developer.healthkit': true },
};
