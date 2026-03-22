import { writeFileSync } from 'node:fs'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { createFailingPakAdapter, createFakePakAdapter } from '../../src/modules/pak/pak-service.js'
import { executeCli } from '../helpers/run-cli.js'
import { executeCliWithPakAdapter } from '../helpers/injected-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('unpack', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('fails without pak adapter', async () => {
    baseDir = await makeTempDir('unpack-no-adapter')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')

    const result = await executeCli(['unpack', '--source', sourcePak, '--dest', dest])

    expect(result.exitCode).toBe(2)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR unpack NOT_IMPLEMENTED no pak adapter configured')
  })

  test('succeeds with fake pak adapter', async () => {
    baseDir = await makeTempDir('unpack-success')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', sourcePak, '--dest', dest],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK unpack unpacked ${dest}`)
    expect(result.stderr).toBe('')
  })

  test('fails when required parameter is missing', async () => {
    baseDir = await makeTempDir('unpack-missing-dest')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')

    writeFileSync(sourcePak, 'pak')

    const result = await executeCli(['unpack', '--source', sourcePak])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR unpack VALIDATION_ERROR missing required option: --dest')
  })

  test('fails on invalid source extension before checking file existence', async () => {
    baseDir = await makeTempDir('unpack-bad-ext')
    const badSource = join(baseDir, 'invalid.txt')
    const dest = join(baseDir, 'workspace')

    writeFileSync(badSource, 'x')

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', badSource, '--dest', dest],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR unpack VALIDATION_ERROR source must be a .pak file')
  })

  test('fails when source pak does not exist', async () => {
    baseDir = await makeTempDir('unpack-missing-source')
    const missingPak = join(baseDir, 'Missing.pak')
    const dest = join(baseDir, 'workspace')

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', missingPak, '--dest', dest],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe(`ERR unpack VALIDATION_ERROR source file does not exist: ${missingPak}`)
  })

  test('fails when dest directory is non-empty', async () => {
    baseDir = await makeTempDir('unpack-non-empty-dest')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')
    mkdirSync(dest, { recursive: true })
    writeFileSync(join(dest, 'occupied.txt'), 'busy')

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', sourcePak, '--dest', dest],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe(`ERR unpack VALIDATION_ERROR dest directory must be empty: ${dest}`)
  })

  test('allows existing empty dest directory', async () => {
    baseDir = await makeTempDir('unpack-empty-dest')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')
    mkdirSync(dest, { recursive: true })

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', sourcePak, '--dest', dest],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK unpack unpacked ${dest}`)
    expect(result.stderr).toBe('')
  })

  test('cleans temp content when adapter fails', async () => {
    baseDir = await makeTempDir('unpack-clean-temp')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', sourcePak, '--dest', dest],
      createFailingPakAdapter()
    )

    expect(result.exitCode).toBe(3)
    expect(existsSync(dest)).toBe(false)
    expect(existsSync(`${dest}.tmp`)).toBe(false)
    expect(result.stderr).toBe('ERR unpack EXTERNAL_TOOL_ERROR pak unpack failed')
  })

  test('keeps existing empty dest directory empty when adapter fails', async () => {
    baseDir = await makeTempDir('unpack-empty-dest-fail')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')
    const dest = join(baseDir, 'workspace')

    writeFileSync(sourcePak, 'pak')
    mkdirSync(dest, { recursive: true })

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', sourcePak, '--dest', dest],
      createFailingPakAdapter()
    )

    expect(result.exitCode).toBe(3)
    expect(existsSync(dest)).toBe(true)
    expect(readdirSync(dest)).toEqual([])
    expect(result.stderr).toBe('ERR unpack EXTERNAL_TOOL_ERROR pak unpack failed')
  })

  test('rejects unsafe dest path', async () => {
    baseDir = await makeTempDir('unpack-unsafe-dest')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')

    writeFileSync(sourcePak, 'pak')

    const result = await executeCliWithPakAdapter(
      ['unpack', '--source', sourcePak, '--dest', '../escape'],
      createFakePakAdapter()
    )

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR unpack VALIDATION_ERROR path escapes base directory')
  })
})
