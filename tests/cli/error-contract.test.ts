import { describe, expect, test } from 'vitest'

import {
  ExternalToolError,
  FileSystemError,
  NotImplementedError,
  ValidationError
} from '../../src/core/errors.js'
import { toExitCode } from '../../src/core/exit-codes.js'
import { executeCli } from '../helpers/run-cli.js'

describe('cli contracts', () => {
  test('prints multi-line help for --help', async () => {
    const result = await executeCli(['--help'])

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('Usage:')
    expect(result.stderr).toBe('')
  })

  test('maps validation errors to exit code 1', async () => {
    const result = await executeCli(['unknown'])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR unknown VALIDATION_ERROR unknown command: unknown')
  })

  test('maps not implemented errors to exit code 2', () => {
    expect(toExitCode(new NotImplementedError('x'))).toBe(2)
  })

  test('maps external tool errors to exit code 3', () => {
    expect(toExitCode(new ExternalToolError('x'))).toBe(3)
  })

  test('maps filesystem errors to exit code 4', () => {
    expect(toExitCode(new FileSystemError('x'))).toBe(4)
  })
})
