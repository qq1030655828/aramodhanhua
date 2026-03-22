import { afterEach, describe, expect, test } from 'vitest'

import { createFontAdapterFromEnvironment } from '../../src/modules/font/external-font-adapter.js'

describe('external font adapter config', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  test('returns undefined without tool configuration', () => {
    delete process.env.OPENCODE_LOC_FONT_TOOL
    delete process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH

    expect(createFontAdapterFromEnvironment()).toBeUndefined()
  })

  test('creates unreal-editor adapter from explicit executable path', () => {
    process.env.OPENCODE_LOC_FONT_TOOL = 'unreal-editor'
    process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH = 'C:/Tools/UnrealEditor-Cmd.exe'
    process.env.OPENCODE_LOC_UNREAL_PROJECT = 'C:/Project/ASA.uproject'

    expect(createFontAdapterFromEnvironment()).toBeDefined()
  })

  test('rejects unsupported font tool type', () => {
    process.env.OPENCODE_LOC_FONT_TOOL = 'unknown-font-tool'

    expect(() => createFontAdapterFromEnvironment()).toThrow('unsupported font tool: unknown-font-tool')
  })
})
