// Web stand-in for @react-native/assets-registry/registry. react-native-svg 15.15+ imports getAssetByID
// here from resolveAssetUri (for `require()`-based native image assets). The web bundle never resolves
// native asset ids — our SVGs are inline markup — so a no-op registry keeps that native-only path out of
// the web build (it otherwise fails to resolve under Rollup).
export function getAssetByID() {
  return undefined
}
export function registerAsset() {
  return 0
}
export default { getAssetByID, registerAsset }
