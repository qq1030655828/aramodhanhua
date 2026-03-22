import { describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'

describe('version', () => {
  test('prints single-line version', async () => {
    const result = await executeCli(['--version'])

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toMatch(/^\d+\.\d+\.\d+$/)
    expect(result.stderr).toBe('')
  })
})
