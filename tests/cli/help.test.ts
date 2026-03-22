import { describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'

describe('help', () => {
  test('prints help for --help', async () => {
    const result = await executeCli(['--help'])

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('Usage:')
    expect(result.stderr).toBe('')
  })
})
