// app.json plus, for a build served from a sub-path (GitHub Pages: /<repo>/demo), the URL prefix of every script
// and asset: `DEMO_BASE_URL=/LazarusUI/demo expo export …`. Unset (dev server, local export): served from the root.
module.exports = ({ config }) => {
  const baseUrl = process.env.DEMO_BASE_URL
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config
}
