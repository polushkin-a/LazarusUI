// Web stand-in for react-native-gesture-handler in a plain Vite/DOM app. The real web build reaches into
// react-native internals Vite can't pre-bundle. A DOM app renders the native tiles as previews (its own
// mouse grid does the dragging), so their gestures are inert: GestureDetector passes its child through
// and every Gesture builder method just chains.
const chain = new Proxy({}, { get: (_, key) => (key === 'then' ? undefined : () => chain) })

export const Gesture = new Proxy({}, { get: () => () => chain })
export const GestureDetector = ({ children }) => children

export default { Gesture, GestureDetector }
