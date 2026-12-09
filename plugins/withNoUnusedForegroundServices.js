/**
 * Removes foreground services the app never runs, and that would otherwise sit in the merged
 * manifest declaring a foregroundServiceType without the matching permission:
 *
 *  - io.agora.rtc2.extensions.MediaProjectionMgr$LocalScreenSharingService (mediaProjection)
 *    react-native-agora declares it for screen sharing. The app does screen sharing only on the
 *    web, and android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION is blocked.
 *  - expo.modules.location.services.LocationTaskService (location)
 *    expo-location declares it for background location updates. The app only reads the location
 *    while in use, and has no android.permission.FOREGROUND_SERVICE_LOCATION.
 *
 * `tools:node="remove"` deletes the library's element at manifest merge time. Nothing in
 * node_modules is touched.
 */
const { withAndroidManifest } = require('expo/config-plugins');

const UNUSED_SERVICES = [
  'io.agora.rtc2.extensions.MediaProjectionMgr$LocalScreenSharingService',
  'expo.modules.location.services.LocationTaskService',
];

module.exports = function withNoUnusedForegroundServices(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    if (!manifest.$) manifest.$ = {};
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }
    const application = manifest.application && manifest.application[0];
    if (!application) return config;

    if (!application.service) application.service = [];
    for (const name of UNUSED_SERVICES) {
      const existing = application.service.find(
        (service) => service.$ && service.$['android:name'] === name
      );
      if (existing) {
        existing.$['tools:node'] = 'remove';
      } else {
        application.service.push({ $: { 'android:name': name, 'tools:node': 'remove' } });
      }
    }
    return config;
  });
};
