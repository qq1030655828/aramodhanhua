import { afterEach, describe, expect, test } from 'vitest'

import { createPakAdapterFromEnvironment } from '../../src/modules/pak/external-pak-adapter.js'

describe('external pak adapter config', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  test('returns undefined without tool configuration', () => {
    delete process.env.OPENCODE_LOC_PAK_TOOL
    delete process.env.OPENCODE_LOC_UNREALPAK_PATH

    expect(createPakAdapterFromEnvironment()).toBeUndefined()
  })

  test('creates unrealpak adapter from explicit executable path', () => {
    process.env.OPENCODE_LOC_PAK_TOOL = 'unrealpak'
    process.env.OPENCODE_LOC_UNREALPAK_PATH = 'C:/Tools/UnrealPak.exe'

    const adapter = createPakAdapterFromEnvironment()

    expect(adapter).toBeDefined()
  })

  test('creates repak adapter from explicit executable path', () => {
    process.env.OPENCODE_LOC_PAK_TOOL = 'repak'
    process.env.OPENCODE_LOC_REPAK_PATH = 'C:/Tools/repak.exe'

    const adapter = createPakAdapterFromEnvironment()

    expect(adapter).toBeDefined()
  })

  test('rejects unsupported tool type', () => {
    process.env.OPENCODE_LOC_PAK_TOOL = 'unknown-tool'

    expect(() => createPakAdapterFromEnvironment()).toThrow('unsupported pak tool: unknown-tool')
  })
})
