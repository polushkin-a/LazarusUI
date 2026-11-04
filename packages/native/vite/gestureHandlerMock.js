// Web stand-in for react-native-gesture-handler in a plain Vite/DOM app. The real web build reaches into
// react-native internals Vite can't pre-bundle. A DOM app renders the native tiles as previews (its own
// mouse grid does the dragging), so their gestures are inert: GestureDetector passes its child through
// and every Gesture builder method just chains.
import { createElement } from 'react'
import { View } from 'react-native'

const chain = new Proxy({}, { get: (_, key) => (key === 'then' ? undefined : () => chain) })

export const Gesture = new Proxy({}, { get: () => () => chain })
export const GestureDetector = ({ children }) => children
// A sheet's Modal wraps its content in one (Wave Link); here it's a plain View (its style lays the sheet out).
export const GestureHandlerRootView = (props) => createElement(View, props)

export default { Gesture, GestureDetector, GestureHandlerRootView }
