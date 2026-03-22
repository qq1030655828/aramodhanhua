import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { readLocresEntries } from '../../src/modules/localization/locres-reader.js'
import { executeCli } from '../helpers/run-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('import-strings', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('imports json into legacy locres target', async () => {
    baseDir = await makeTempDir('import-legacy')
    const input = join(baseDir, 'translations.json')
    const target = join(baseDir, 'Legacy.locres')

    writeFileSync(
      input,
      JSON.stringify({
        format: 'asa-opencode-strings@v1',
        entries: [{ namespace: 'Menu', key: 'Start', value: '开始游戏' }]
      })
    )

    const result = await executeCli(['import-strings', '--input', input, '--target', target])
    const entries = readLocresEntries(readFileSync(target))

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK import-strings imported ${target}`)
    expect(entries).toEqual([{ namespace: 'Menu', key: 'Start', value: '开始游戏' }])
  })

  test('imports json into v3 locres target when version specified', async () => {
    baseDir = await makeTempDir('import-v3')
    const input = join(baseDir, 'translations.json')
    const target = join(baseDir, 'ShooterGame.locres')

    writeFileSync(
      input,
      JSON.stringify({
        format: 'asa-opencode-strings@v1',
        entries: [
          { namespace: 'UI', key: 'Play', value: '开始' },
          { namespace: 'UI', key: 'Quit', value: '退出' }
        ]
      })
    )

    const result = await executeCli([
      'import-strings',
      '--input',
      input,
      '--target',
      target,
      '--locres-version',
      '3'
    ])

    const entries = readLocresEntries(readFileSync(target))

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK import-strings imported ${target}`)
    expect(entries).toEqual([
      { namespace: 'UI', key: 'Play', value: '开始' },
      { namespace: 'UI', key: 'Quit', value: '退出' }
    ])
  })

  test('fails on unsupported import json format', async () => {
    baseDir = await makeTempDir('import-bad-format')
    const input = join(baseDir, 'translations.json')
    const target = join(baseDir, 'ShooterGame.locres')

    writeFileSync(input, JSON.stringify({ format: 'bad@v1', entries: [] }))

    const result = await executeCli(['import-strings', '--input', input, '--target', target])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR import-strings VALIDATION_ERROR unsupported strings format: bad@v1')
  })

  test('fails on unsupported locres version option', async () => {
    baseDir = await makeTempDir('import-bad-version')
    const input = join(baseDir, 'translations.json')
    const target = join(baseDir, 'ShooterGame.locres')

    writeFileSync(input, JSON.stringify({ format: 'asa-opencode-strings@v1', entries: [] }))

    const result = await executeCli([
      'import-strings',
      '--input',
      input,
      '--target',
      target,
      '--locres-version',
      '7'
    ])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR import-strings VALIDATION_ERROR unsupported locres version: 7')
  })

  test('fails when required parameter is missing', async () => {
    baseDir = await makeTempDir('import-missing-target')
    const input = join(baseDir, 'translations.json')

    writeFileSync(input, JSON.stringify({ format: 'asa-opencode-strings@v1', entries: [] }))

    const result = await executeCli(['import-strings', '--input', input])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR import-strings VALIDATION_ERROR missing required option: --target')
  })

  test('rejects unsafe import target path', async () => {
    baseDir = await makeTempDir('import-unsafe-path')
    const input = join(baseDir, 'translations.json')

    writeFileSync(
      input,
      JSON.stringify({
        format: 'asa-opencode-strings@v1',
        entries: [{ namespace: 'UI', key: 'Play', value: '开始' }]
      })
    )

    const result = await executeCli(['import-strings', '--input', input, '--target', '../escape.locres'])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR import-strings VALIDATION_ERROR path escapes base directory')
  })
})
