import * as React from 'react';
import SvgDefault, {
  Circle as CircleWeb,
  Rect as RectWeb,
  Defs as DefsWeb,
  LinearGradient as LinearGradientWeb,
  RadialGradient as RadialGradientWeb,
  Stop as StopWeb,
  Path as PathWeb,
  Line as LineWeb,
  Polyline as PolylineWeb
} from 'react-native-svg/lib/module/elements.web.js';

export const Circle = CircleWeb;
export const Rect = RectWeb;
export const Defs = DefsWeb;
export const LinearGradient = LinearGradientWeb;
export const RadialGradient = RadialGradientWeb; // the weather scene's sun glow
export const Stop = StopWeb;
export const Path = PathWeb;
export const Line = LineWeb;
export const Polyline = PolylineWeb;

// Web stand-in for react-native-svg's SvgXml (used to render Stream Deck plugins' SVG tile images). The
// real component isn't in elements.web.js, so on the DOM we just render the markup as an <img>, encoding it
// into a data URI so any intrinsic sizing is overridden by our object-fit box.
export function SvgXml({ xml, width, height, style }) {
  if (!xml) return null;
  const uri = 'data:image/svg+xml;utf8,' + encodeURIComponent(xml);
  return React.createElement('img', {
    src: uri,
    draggable: false,
    style: { width, height, objectFit: 'contain', ...(style || {}) }
  });
}

export default SvgDefault;
