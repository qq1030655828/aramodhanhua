import { describe, expect, test } from 'vitest'
import { createServer } from 'node:http'

import { executeCli } from '../helpers/run-cli.js'
import { parseArgv } from '../../src/cli/parse-argv.js'
import { runCli } from '../../src/cli/run-cli.js'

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

  test('marks ui command as keepAlive', async () => {
    const result = await runCli(parseArgv(['ui', '--port', '4175']))

    expect(result.exitCode).toBe(0)
    expect(result.keepAlive).toBe(true)
  })

  test('fails when ui port is already in use', async () => {
    const blocker = createServer((_req, res) => res.end('ok'))

    await new Promise<void>((resolvePromise) => blocker.listen(4180, '127.0.0.1', () => resolvePromise()))

    try {
      const result = await executeCli(['ui', '--port', '4180'])

      expect(result.exitCode).toBe(1)
      expect(result.stderr).toBe('ERR ui VALIDATION_ERROR ui port is already in use: 4180')
    } finally {
      await new Promise<void>((resolvePromise, reject) =>
        blocker.close((error) => (error ? reject(error) : resolvePromise()))
      )
    }
  })
})
