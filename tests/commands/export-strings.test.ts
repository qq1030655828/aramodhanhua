import { readFileSync, writeFileSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('export-strings', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('exports locmeta json to strings json', async () => {
    baseDir = await makeTempDir('export-strings-success')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(
      target,
      JSON.stringify({
        format: 'asa-opencode-locmeta@v1',
        entries: [
          { key: 'a', value: 'A' },
          { key: 'b', value: 'B' }
        ]
      })
    )

    const result = await executeCli(['export-strings', '--target', target, '--out', out])
    const body = JSON.parse(readFileSync(out, 'utf8')) as {
      source: string
      format: string
      entries: Array<{ key: string }>
    }

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK export-strings exported ${out}`)
    expect(result.stderr).toBe('')
    expect(body.source).toBe('ShooterGame.locmeta.json')
    expect(body.format).toBe('asa-opencode-strings@v1')
    expect(body.entries.map((entry) => entry.key)).toEqual(['a', 'b'])
  })

  test('fails on binary locres input', async () => {
    baseDir = await makeTempDir('export-strings-binary')
    const target = join(baseDir, 'ShooterGame.locres')
    const out = join(baseDir, 'translations.json')

    writeFileSync(target, 'binary')

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(2)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings NOT_IMPLEMENTED locres binary parsing is not available')
  })

  test('fails on invalid locmeta json', async () => {
    baseDir = await makeTempDir('export-strings-invalid-json')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(target, '{not-json')

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR invalid locmeta json')
  })

  test('fails when locmeta file misses format', async () => {
    baseDir = await makeTempDir('export-strings-missing-format')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(target, JSON.stringify({ entries: [{ key: 'a', value: 'A' }] }))

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR locmeta must include format and entries')
  })

  test('fails when locmeta file misses entries', async () => {
    baseDir = await makeTempDir('export-strings-missing-entries')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(target, JSON.stringify({ format: 'asa-opencode-locmeta@v1' }))

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR locmeta must include format and entries')
  })

  test('fails when locmeta format value is unsupported', async () => {
    baseDir = await makeTempDir('export-strings-unsupported-format')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(
      target,
      JSON.stringify({
        format: 'unsupported@v1',
        entries: [{ key: 'a', value: 'A' }]
      })
    )

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR unsupported locmeta format: unsupported@v1')
  })

  test('fails on duplicate keys', async () => {
    baseDir = await makeTempDir('export-strings-duplicate')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(
      target,
      JSON.stringify({
        format: 'asa-opencode-locmeta@v1',
        entries: [
          { key: 'dup', value: 'A' },
          { key: 'dup', value: 'B' }
        ]
      })
    )

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR duplicate localization key: dup')
  })

  test('fails when required parameter is missing', async () => {
    baseDir = await makeTempDir('export-strings-missing-out')
    const target = join(baseDir, 'ShooterGame.locmeta.json')

    writeFileSync(target, JSON.stringify({ format: 'asa-opencode-locmeta@v1', entries: [] }))

    const result = await executeCli(['export-strings', '--target', target])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR missing required option: --out')
  })

  test('fails when output file already exists and keeps original content', async () => {
    baseDir = await makeTempDir('export-strings-existing-out')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(target, JSON.stringify({ format: 'asa-opencode-locmeta@v1', entries: [] }))
    writeFileSync(out, 'original')

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe(`ERR export-strings VALIDATION_ERROR target already exists: ${out}`)
    expect(readFileSync(out, 'utf8')).toBe('original')
  })

  test('does not leave output file on invalid input failure', async () => {
    baseDir = await makeTempDir('export-strings-no-output-on-failure')
    const target = join(baseDir, 'ShooterGame.locmeta.json')
    const out = join(baseDir, 'translations.json')

    writeFileSync(target, '{not-json')

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(existsSync(out)).toBe(false)
  })

  test('rejects unsafe output path', async () => {
    baseDir = await makeTempDir('export-strings-unsafe-path')
    const target = join(baseDir, 'ShooterGame.locmeta.json')

    writeFileSync(target, JSON.stringify({ format: 'asa-opencode-locmeta@v1', entries: [] }))

    const result = await executeCli(['export-strings', '--target', target, '--out', '../escape.json'])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR path escapes base directory')
  })
})
