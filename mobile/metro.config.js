const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '..', 'src')];
// src/useSystemStore.js is shared with the desktop app and imports react;
// src/ sits outside this project root, so resolve react from here.
config.resolver.extraNodeModules = {
  react: path.resolve(__dirname, 'node_modules/react'),
};

module.exports = config;
