import React from 'react'

// Web stand-in for expo-blur. The real package pulls in expo-modules-core (needs a native global absent
// in a plain Vite/web build). On web we get the same frosted look for free from CSS `backdrop-filter`, so
// BlurView is just a div that blurs what's behind it — keeping expo-modules-core out of the bundle.
export function BlurView({ intensity = 50, tint = 'default', style, children, pointerEvents, ...rest }) {
  const flat = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style || {}
  // Match the design's backdrop-filter: intensity 100 ≈ blur(42px) panel, ~50 ≈ blur(22px) scrim; the
  // heavier (panel) blur gets the stronger saturate(190%), the lighter (scrim) saturate(130%).
  const px = Math.round((intensity / 100) * 42)
  const sat = intensity >= 80 ? 1.9 : 1.3
  const filter = `blur(${px}px) saturate(${sat})`
  const dark = /dark/i.test(tint)
  const light = /light/i.test(tint)
  const tintBg = dark ? 'rgba(10,12,18,0.4)' : light ? 'rgba(255,255,255,0.4)' : 'rgba(127,127,127,0.18)'
  return React.createElement(
    'div',
    {
      ...rest,
      style: {
        ...flat,
        backgroundColor: flat.backgroundColor || tintBg,
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        pointerEvents: pointerEvents || flat.pointerEvents,
      },
    },
    children,
  )
}

export default { BlurView }
