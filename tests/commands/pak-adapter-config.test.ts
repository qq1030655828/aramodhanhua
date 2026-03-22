import { afterEach, describe, expect, test } from 'vitest'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { createPakAdapterFromEnvironment } from '../../src/modules/pak/external-pak-adapter.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('external pak adapter config', () => {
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
    delete process.env.OPENCODE_LOC_PAK_TOOL
    delete process.env.OPENCODE_LOC_UNREALPAK_PATH

    await expect(createPakAdapterFromEnvironment()).resolves.toBeUndefined()
  })

  test('creates unrealpak adapter from explicit executable path', async () => {
    baseDir = await makeTempDir('pak-config-unrealpak')
    withEmptyPath()
    process.env.OPENCODE_LOC_PAK_TOOL = 'unrealpak'
    process.env.OPENCODE_LOC_UNREALPAK_PATH = join(baseDir, 'UnrealPak.exe')
    writeFileSync(process.env.OPENCODE_LOC_UNREALPAK_PATH, 'x')

    const adapter = await createPakAdapterFromEnvironment()

    expect(adapter).toBeDefined()
  })

  test('creates repak adapter from explicit executable path', async () => {
    baseDir = await makeTempDir('pak-config-repak')
    withEmptyPath()
    process.env.OPENCODE_LOC_PAK_TOOL = 'repak'
    process.env.OPENCODE_LOC_REPAK_PATH = join(baseDir, 'repak.exe')
    writeFileSync(process.env.OPENCODE_LOC_REPAK_PATH, 'x')

    const adapter = await createPakAdapterFromEnvironment()

    expect(adapter).toBeDefined()
  })

  test('rejects unsupported tool type', async () => {
    withEmptyPath()
    process.env.OPENCODE_LOC_PAK_TOOL = 'unknown-tool'

    await expect(createPakAdapterFromEnvironment()).rejects.toThrow('unsupported pak tool: unknown-tool')
  })
})
