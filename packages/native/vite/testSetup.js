// The `native` test suite's setup (vitest.config.ts).
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Testing Library unmounts after each test only with vitest globals on; they're off here.
afterEach(cleanup)
