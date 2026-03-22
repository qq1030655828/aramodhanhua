import { writeFileSync } from 'node:fs'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { createPakAdapterFromEnvironment } from '../../src/modules/pak/external-pak-adapter.js'
import { executeCliWithPakAdapter } from '../helpers/injected-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('real pak adapter wiring', () => {
  let baseDir = ''
  const originalEnv = { ...process.env }

  afterEach(async () => {
    process.env = { ...originalEnv }

    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('surfaces external tool failure from unrealpak unpack', async () => {
    process.env.PATH = ''
    baseDir = await makeTempDir('real-unrealpak-unpack-fail')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')

    process.env.OPENCODE_LOC_PAK_TOOL = 'unrealpak'
    process.env.OPENCODE_LOC_UNREALPAK_PATH = join(baseDir, 'MissingUnrealPak.exe')
    writeFileSync(process.env.OPENCODE_LOC_UNREALPAK_PATH, 'fake')

    const adapter = await createPakAdapterFromEnvironment()
    const result = await executeCliWithPakAdapter(['unpack', '--source', sourcePak, '--dest', dest], adapter!)

    expect(result.exitCode).toBe(3)
    expect(result.stderr).toBe('ERR unpack EXTERNAL_TOOL_ERROR pak unpack failed')
    expect(existsSync(dest)).toBe(false)
  })

  test('surfaces external tool failure from unrealpak pack', async () => {
    process.env.PATH = ''
    baseDir = await makeTempDir('real-unrealpak-pack-fail')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })

    process.env.OPENCODE_LOC_PAK_TOOL = 'unrealpak'
    process.env.OPENCODE_LOC_UNREALPAK_PATH = join(baseDir, 'MissingUnrealPak.exe')
    writeFileSync(process.env.OPENCODE_LOC_UNREALPAK_PATH, 'fake')

    const adapter = await createPakAdapterFromEnvironment()
    const result = await executeCliWithPakAdapter(['pack', '--source', workspace, '--out', outPak], adapter!)

    expect(result.exitCode).toBe(3)
    expect(result.stderr).toBe('ERR pack EXTERNAL_TOOL_ERROR pak pack failed')
    expect(existsSync(outPak)).toBe(false)
  })

  test('surfaces external tool failure from repak unpack', async () => {
    process.env.PATH = ''
    baseDir = await makeTempDir('real-repak-unpack-fail')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')

    process.env.OPENCODE_LOC_PAK_TOOL = 'repak'
    process.env.OPENCODE_LOC_REPAK_PATH = join(baseDir, 'MissingRepak.exe')
    writeFileSync(process.env.OPENCODE_LOC_REPAK_PATH, 'fake')

    const adapter = await createPakAdapterFromEnvironment()
    const result = await executeCliWithPakAdapter(['unpack', '--source', sourcePak, '--dest', dest], adapter!)

    expect(result.exitCode).toBe(3)
    expect(result.stderr).toBe('ERR unpack EXTERNAL_TOOL_ERROR pak unpack failed')
    expect(existsSync(dest)).toBe(false)
  })

  test('surfaces external tool failure from repak pack', async () => {
    process.env.PATH = ''
    baseDir = await makeTempDir('real-repak-pack-fail')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })

    process.env.OPENCODE_LOC_PAK_TOOL = 'repak'
    process.env.OPENCODE_LOC_REPAK_PATH = join(baseDir, 'MissingRepak.exe')
    writeFileSync(process.env.OPENCODE_LOC_REPAK_PATH, 'fake')

    const adapter = await createPakAdapterFromEnvironment()
    const result = await executeCliWithPakAdapter(['pack', '--source', workspace, '--out', outPak], adapter!)

    expect(result.exitCode).toBe(3)
    expect(result.stderr).toBe('ERR pack EXTERNAL_TOOL_ERROR pak pack failed')
    expect(existsSync(outPak)).toBe(false)
  })
})
