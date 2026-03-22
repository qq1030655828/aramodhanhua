import { writeFileSync } from 'node:fs'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { createFailingPakAdapter, createFakePakAdapter } from '../../src/modules/pak/pak-service.js'
import { executeCli } from '../helpers/run-cli.js'
import { executeCliWithPakAdapter } from '../helpers/injected-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('pack', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('fails without pak adapter', async () => {
    baseDir = await makeTempDir('pack-no-adapter')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })

    const result = await executeCli(['pack', '--source', workspace, '--out', outPak])

    expect(result.exitCode).toBe(2)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR pack NOT_IMPLEMENTED no pak adapter configured')
  })

  test('packs workspace with fake adapter', async () => {
    baseDir = await makeTempDir('pack-success')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })

    const result = await executeCliWithPakAdapter(
      ['pack', '--source', workspace, '--out', outPak],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK pack packed ${outPak}`)
    expect(result.stderr).toBe('')
    expect(existsSync(outPak)).toBe(true)
  })

  test('fails when required parameter is missing', async () => {
    baseDir = await makeTempDir('pack-missing-out')
    const workspace = join(baseDir, 'workspace')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })

    const result = await executeCli(['pack', '--source', workspace])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR pack VALIDATION_ERROR missing required option: --out')
  })

  test('fails on invalid workspace without Engine and ShooterGame', async () => {
    baseDir = await makeTempDir('pack-invalid-workspace')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')

    mkdirSync(workspace, { recursive: true })

    const result = await executeCliWithPakAdapter(
      ['pack', '--source', workspace, '--out', outPak],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR pack VALIDATION_ERROR workspace must include Engine or ShooterGame')
  })

  test('accepts upper-case pak extension', async () => {
    baseDir = await makeTempDir('pack-uppercase-ext')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.PAK')

    mkdirSync(join(workspace, 'ShooterGame'), { recursive: true })

    const result = await executeCliWithPakAdapter(
      ['pack', '--source', workspace, '--out', outPak],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(0)
  })

  test('cleans target file when adapter fails', async () => {
    baseDir = await makeTempDir('pack-clean-on-fail')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })

    const result = await executeCliWithPakAdapter(
      ['pack', '--source', workspace, '--out', outPak],
      createFailingPakAdapter()
    )

    expect(result.exitCode).toBe(3)
    expect(existsSync(outPak)).toBe(false)
    expect(result.stderr).toBe('ERR pack EXTERNAL_TOOL_ERROR pak pack failed')
  })

  test('fails when output pak already exists and keeps original file', async () => {
    baseDir = await makeTempDir('pack-existing-out')
    const workspace = join(baseDir, 'workspace')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })
    writeFileSync(outPak, 'original')

    const result = await executeCliWithPakAdapter(
      ['pack', '--source', workspace, '--out', outPak],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe(`ERR pack VALIDATION_ERROR target already exists: ${outPak}`)
  })

  test('rejects unsafe output path by extension rule', async () => {
    baseDir = await makeTempDir('pack-bad-ext')
    const workspace = join(baseDir, 'workspace')

    mkdirSync(join(workspace, 'Engine'), { recursive: true })

    const result = await executeCliWithPakAdapter(
      ['pack', '--source', workspace, '--out', '../escape.txt'],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR pack VALIDATION_ERROR path escapes base directory')
  })
})
