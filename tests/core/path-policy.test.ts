import { describe, expect, test } from 'vitest'

import { ensureSafeCliPath } from '../../src/core/path-policy.js'

describe('path policy', () => {
  test('accepts normal absolute path', () => {
    expect(ensureSafeCliPath('C:/temp/output/file.json')).toBe('C:/temp/output/file.json')
  })

  test('rejects path traversal', () => {
    expect(() => ensureSafeCliPath('../escape/file.json')).toThrow('path escapes base directory')
  })
})
