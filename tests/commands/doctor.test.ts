import { describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'

describe('doctor', () => {
  test('returns tool diagnostic json', async () => {
    const result = await executeCli(['doctor'])

    expect(result.exitCode).toBe(0)
    expect(result.stderr).toBe('')

    const body = JSON.parse(result.stdout) as {
      tools: Array<{ name: string; found: boolean; path?: string }>
      suggestions: string[]
    }

    expect(Array.isArray(body.tools)).toBe(true)
    expect(Array.isArray(body.suggestions)).toBe(true)
    expect(body.tools.some((tool) => tool.name === 'UnrealPak')).toBe(true)
    expect(body.tools.some((tool) => tool.name === 'repak')).toBe(true)
    expect(body.tools.some((tool) => tool.name === 'UnrealEditor-Cmd')).toBe(true)
  })
})
