import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import {
  discoverRePakPath,
  discoverUnrealEditorPath,
  discoverUnrealPakPath
} from '../../src/core/tool-discovery.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('tool discovery', () => {
  let baseDir = ''
  const originalEnv = { ...process.env }

  afterEach(async () => {
    process.env = { ...originalEnv }

    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('discovers unrealpak from explicit env path', async () => {
    baseDir = await makeTempDir('tool-discovery-unrealpak')
    const exe = join(baseDir, 'UnrealPak.exe')
    writeFileSync(exe, 'x')
    process.env.OPENCODE_LOC_UNREALPAK_PATH = exe

    expect(await discoverUnrealPakPath()).toBe(exe)
  })

  test('discovers repak from explicit env path', async () => {
    baseDir = await makeTempDir('tool-discovery-repak')
    const exe = join(baseDir, 'repak.exe')
    writeFileSync(exe, 'x')
    process.env.OPENCODE_LOC_REPAK_PATH = exe

    expect(await discoverRePakPath()).toBe(exe)
  })

  test('discovers unreal editor from explicit env path', async () => {
    baseDir = await makeTempDir('tool-discovery-editor')
    const exe = join(baseDir, 'UnrealEditor-Cmd.exe')
    writeFileSync(exe, 'x')
    process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH = exe

    expect(await discoverUnrealEditorPath()).toBe(exe)
  })
})
