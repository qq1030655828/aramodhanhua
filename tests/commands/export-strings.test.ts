import { readFileSync, writeFileSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { readLocresEntries } from '../../src/modules/localization/locres-reader.js'
import { executeCli } from '../helpers/run-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

const LOCRES_MAGIC = Buffer.from([
  0x0e, 0x14, 0x74, 0x75, 0x67, 0x4a, 0x03, 0xfc, 0x4a, 0x15, 0x90, 0x9d, 0xc3, 0x37, 0x7f, 0x1b
])

function encodeUnrealString(value: string) {
  if (value === '') {
    const buffer = Buffer.alloc(4)
    buffer.writeInt32LE(0, 0)
    return buffer
  }

  const encoded = Buffer.from(`${value}\0`, 'utf16le')
  const header = Buffer.alloc(4)
  header.writeInt32LE(-((encoded.length / 2) | 0), 0)
  return Buffer.concat([header, encoded])
}

function createLocresV3(entries: Array<{ namespace: string; key: string; value: string }>) {
  const uniqueStrings = [...new Set(entries.map((entry) => entry.value))]
  const stringIndex = new Map(uniqueStrings.map((value, index) => [value, index]))
  const namespaces = new Map<string, Array<{ key: string; value: string }>>()

  for (const entry of entries) {
    const list = namespaces.get(entry.namespace) ?? []
    list.push({ key: entry.key, value: entry.value })
    namespaces.set(entry.namespace, list)
  }

  const parts: Buffer[] = [LOCRES_MAGIC, Buffer.from([3]), Buffer.alloc(8)]
  const entriesCount = Buffer.alloc(4)
  entriesCount.writeInt32LE(entries.length, 0)
  parts.push(entriesCount)

  const namespaceCount = Buffer.alloc(4)
  namespaceCount.writeInt32LE(namespaces.size, 0)
  parts.push(namespaceCount)

  for (const [namespace, values] of namespaces) {
    const namespaceHash = Buffer.alloc(4)
    namespaceHash.writeUInt32LE(0, 0)
    parts.push(namespaceHash)
    parts.push(encodeUnrealString(namespace))

    const keyCount = Buffer.alloc(4)
    keyCount.writeInt32LE(values.length, 0)
    parts.push(keyCount)

    for (const value of values) {
      const keyHash = Buffer.alloc(4)
      keyHash.writeUInt32LE(0, 0)
      parts.push(keyHash)
      parts.push(encodeUnrealString(value.key))

      const sourceHash = Buffer.alloc(4)
      sourceHash.writeUInt32LE(0, 0)
      parts.push(sourceHash)

      const stringIndexBuffer = Buffer.alloc(4)
      stringIndexBuffer.writeInt32LE(stringIndex.get(value.value) ?? -1, 0)
      parts.push(stringIndexBuffer)
    }
  }

  const beforeStringTable = Buffer.concat(parts)
  const stringTableOffset = beforeStringTable.length
  const stringCount = Buffer.alloc(4)
  stringCount.writeInt32LE(uniqueStrings.length, 0)
  parts.push(stringCount)

  for (const value of uniqueStrings) {
    parts.push(encodeUnrealString(value))
    const refCount = Buffer.alloc(4)
    refCount.writeInt32LE(entries.filter((entry) => entry.value === value).length, 0)
    parts.push(refCount)
  }

  const result = Buffer.concat(parts)
  result.writeBigInt64LE(BigInt(stringTableOffset), 17)
  return result
}

function createLegacyLocres(entries: Array<{ namespace: string; key: string; value: string }>) {
  const namespaces = new Map<string, Array<{ key: string; value: string }>>()

  for (const entry of entries) {
    const list = namespaces.get(entry.namespace) ?? []
    list.push({ key: entry.key, value: entry.value })
    namespaces.set(entry.namespace, list)
  }

  const parts: Buffer[] = []
  const namespaceCount = Buffer.alloc(4)
  namespaceCount.writeInt32LE(namespaces.size, 0)
  parts.push(namespaceCount)

  for (const [namespace, values] of namespaces) {
    parts.push(encodeUnrealString(namespace))
    const keyCount = Buffer.alloc(4)
    keyCount.writeInt32LE(values.length, 0)
    parts.push(keyCount)

    for (const value of values) {
      parts.push(encodeUnrealString(value.key))
      const sourceHash = Buffer.alloc(4)
      sourceHash.writeUInt32LE(0, 0)
      parts.push(sourceHash)
      parts.push(encodeUnrealString(value.value))
    }
  }

  return Buffer.concat(parts)
}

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

  test('exports real locres v3 to strings json', async () => {
    baseDir = await makeTempDir('export-strings-locres-v3')
    const target = join(baseDir, 'ShooterGame.locres')
    const out = join(baseDir, 'translations.json')

    writeFileSync(
      target,
      createLocresV3([
        { namespace: 'UI', key: 'Play', value: '开始' },
        { namespace: 'UI', key: 'Quit', value: '退出' }
      ])
    )

    const result = await executeCli(['export-strings', '--target', target, '--out', out])
    const body = JSON.parse(readFileSync(out, 'utf8')) as {
      source: string
      format: string
      entries: Array<{ namespace: string; key: string; value: string }>
    }

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK export-strings exported ${out}`)
    expect(body.source).toBe('ShooterGame.locres')
    expect(body.format).toBe('asa-opencode-strings@v1')
    expect(body.entries).toEqual([
      { namespace: 'UI', key: 'Play', value: '开始' },
      { namespace: 'UI', key: 'Quit', value: '退出' }
    ])
  })

  test('exports legacy locres to strings json', async () => {
    baseDir = await makeTempDir('export-strings-locres-legacy')
    const target = join(baseDir, 'Legacy.locres')
    const out = join(baseDir, 'translations.json')

    writeFileSync(
      target,
      createLegacyLocres([{ namespace: 'Menu', key: 'Start', value: '开始游戏' }])
    )

    const result = await executeCli(['export-strings', '--target', target, '--out', out])
    const body = JSON.parse(readFileSync(out, 'utf8')) as {
      entries: Array<{ namespace: string; key: string; value: string }>
    }

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK export-strings exported ${out}`)
    expect(body.entries).toEqual([{ namespace: 'Menu', key: 'Start', value: '开始游戏' }])
  })

  test('fails on unsupported locres version', async () => {
    baseDir = await makeTempDir('export-strings-locres-bad-version')
    const target = join(baseDir, 'ShooterGame.locres')
    const out = join(baseDir, 'translations.json')
    const binary = Buffer.concat([LOCRES_MAGIC, Buffer.from([4]), Buffer.alloc(8)])

    writeFileSync(target, binary)

    const result = await executeCli(['export-strings', '--target', target, '--out', out])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR export-strings VALIDATION_ERROR unsupported locres version: 4')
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

  test('parses locres reader directly for v3 sample', () => {
    const entries = readLocresEntries(
      createLocresV3([{ namespace: 'UI', key: 'Settings', value: '设置' }])
    )

    expect(entries).toEqual([{ namespace: 'UI', key: 'Settings', value: '设置' }])
  })
})
