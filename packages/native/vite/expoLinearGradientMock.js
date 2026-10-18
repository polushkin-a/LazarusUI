import React from 'react';

// Web stand-in for expo-linear-gradient. The real package drags in expo-modules-core, which reads
// `globalThis.expo.NativeModule` at load — a native global absent in a plain Vite/web build. We
// only use LinearGradient as a CSS overlay (the tile highlight), so a div with a CSS gradient is
// all it needs to be, and it keeps expo-modules-core out of the bundle entirely.

// expo's default direction is top -> bottom; start/end are {x,y} in 0..1. Convert to a CSS angle
// (CSS 0deg points up, so this maps {0.5,0}->{0.5,1} to 180deg = downward).
function angleDeg(start, end) {
  const s = start || { x: 0.5, y: 0 };
  const e = end || { x: 0.5, y: 1 };
  return (Math.atan2(e.x - s.x, -(e.y - s.y)) * 180) / Math.PI;
}

export function LinearGradient({ colors = [], locations, start, end, style, children, pointerEvents, ...rest }) {
  const stops = colors
    .map((c, i) => (locations && locations[i] != null ? `${c} ${Math.round(locations[i] * 100)}%` : c))
    .join(', ');
  const flat = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style || {};
  return React.createElement(
    'div',
    {
      ...rest,
      // A React Native View is a flex column by default; without this a plain div ignores the caller's
      // alignItems / justifyContent (e.g. an avatar's centred initial).
      style: {
        display: 'flex',
        flexDirection: 'column',
        ...flat,
        backgroundImage: `linear-gradient(${angleDeg(start, end)}deg, ${stops})`,
        pointerEvents: pointerEvents || flat.pointerEvents,
      },
    },
    children
  );
}

export default LinearGradient;
