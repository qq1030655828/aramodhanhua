import { describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'

describe('ui', () => {
  test('starts ui server command', async () => {
    const result = await executeCli(['ui', '--port', '4174'])

    expect(result.exitCode).toBe(0)
    expect(result.stderr).toBe('')
    expect(result.stdout).toBe('OK ui started http://127.0.0.1:4174')
  })

  test('fails on invalid port', async () => {
    const result = await executeCli(['ui', '--port', '0'])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR ui VALIDATION_ERROR invalid ui port: 0')
  })
})
