// The `native` test suite's setup (vitest.config.ts).
import Module from 'node:module'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// styled-components/native reaches React Native with a plain `require('react-native')` (even in its ESM build), which
// Node resolves — past Vite's alias — to React Native's own Flow sources (a SyntaxError). Send that require to
// react-native-web, as the alias does for imports.
const resolve = Module._resolveFilename
Module._resolveFilename = function (request, ...rest) {
  return resolve.call(this, request === 'react-native' ? 'react-native-web' : request, ...rest)
}

// Testing Library unmounts after each test only with vitest globals on; they're off here.
afterEach(cleanup)
