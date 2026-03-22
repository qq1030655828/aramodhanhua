import { afterEach, describe, expect, test } from 'vitest'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { createFontAdapterFromEnvironment } from '../../src/modules/font/external-font-adapter.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('external font adapter config', () => {
  const originalEnv = { ...process.env }
  let baseDir = ''

  function withEmptyPath() {
    process.env.PATH = ''
  }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('returns undefined without tool configuration', async () => {
    withEmptyPath()
    delete process.env.OPENCODE_LOC_FONT_TOOL
    delete process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH

    await expect(createFontAdapterFromEnvironment()).resolves.toBeUndefined()
  })

  test('creates unreal-editor adapter from explicit executable path', async () => {
    baseDir = await makeTempDir('font-config-editor')
    withEmptyPath()
    process.env.OPENCODE_LOC_FONT_TOOL = 'unreal-editor'
    process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH = join(baseDir, 'UnrealEditor-Cmd.exe')
    writeFileSync(process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH, 'x')
    process.env.OPENCODE_LOC_UNREAL_PROJECT = 'C:/Project/ASA.uproject'

    await expect(createFontAdapterFromEnvironment()).resolves.toBeDefined()
  })

  test('rejects unsupported font tool type', async () => {
    withEmptyPath()
    process.env.OPENCODE_LOC_FONT_TOOL = 'unknown-font-tool'

    await expect(createFontAdapterFromEnvironment()).rejects.toThrow('unsupported font tool: unknown-font-tool')
  })
})
