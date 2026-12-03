import type {} from 'vitest/jsdom'
import '@testing-library/jest-dom/vitest'

// Use jsdom's per-window storage even when Node exposes its own Web Storage globals.
for (const key of ['localStorage', 'sessionStorage'] as const) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    get: () => jsdom.window[key],
  })
}
