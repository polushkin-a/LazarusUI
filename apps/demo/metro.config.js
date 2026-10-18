const { getDefaultConfig } = require('expo/metro-config')
const path = require('node:path')

// Monorepo: watch the workspace so edits to packages/* hot-reload, and resolve from both node_modules.
const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)
config.watchFolders = [workspaceRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]
// Never crawl npm's transient install-staging dirs (Windows' fallback watcher can fs.watch one after npm removed
// it, which kills the bundler).
const npmStagingDirs = /[\\/]node_modules[\\/]\.[^\\/]+-[A-Za-z0-9]{6,}[\\/]/
config.resolver.blockList = config.resolver.blockList
  ? [].concat(config.resolver.blockList, npmStagingDirs)
  : npmStagingDirs

module.exports = config
