const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// The messages and call rules are the ones the website and server use.
config.watchFolders = [path.resolve(__dirname, "../shared")];
// Files in there find their packages here.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];

module.exports = config;
