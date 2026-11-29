const path = require("path");
const fs = require("fs");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const workspaceNodeModules = path.resolve(projectRoot, "../node_modules");
const config = getDefaultConfig(projectRoot);

// The Replit workspace may store pnpm's virtual store one directory above this
// checkout; include it only when it exists so standalone installs still work.
const hasWorkspaceNodeModules = fs.existsSync(workspaceNodeModules);
if (hasWorkspaceNodeModules) {
  config.watchFolders = [...config.watchFolders, workspaceNodeModules];
}
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  ...(hasWorkspaceNodeModules ? [workspaceNodeModules] : []),
];
config.resolver.unstable_enableSymlinks = true;

module.exports = config;

// HARNESS ONLY (not committed): stub native-only modules for the web preview
const origResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (ctx, name, platform) => {
  if (platform === "web" && /^react-native-agora/.test(name)) return { type: "sourceFile", filePath: require("path").join(__dirname, "harness", "empty.js") };
  return (origResolve || ctx.resolveRequest)(ctx, name, platform);
};
