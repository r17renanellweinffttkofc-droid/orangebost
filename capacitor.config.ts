const config = {
  appId: 'com.orageboost.app',
  appName: 'ORAGE BOOST',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#0A0A0A',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#0A0A0A',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      backgroundColor: '#0A0A0A',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0A0A0A',
    },
  },
};

export default config;
