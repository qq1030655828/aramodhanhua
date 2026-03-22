import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('merge-strings', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('merges latest keys while preserving existing translation values', async () => {
    baseDir = await makeTempDir('merge-strings')
    const base = join(baseDir, 'base.json')
    const latest = join(baseDir, 'latest.json')
    const out = join(baseDir, 'merged.json')

    writeFileSync(
      base,
      JSON.stringify({
        format: 'asa-opencode-strings@v1',
        entries: [
          { namespace: 'UI', key: 'Play', value: '开始' },
          { namespace: 'UI', key: 'Quit', value: '退出' }
        ]
      })
    )

    writeFileSync(
      latest,
      JSON.stringify({
        format: 'asa-opencode-strings@v1',
        entries: [
          { namespace: 'UI', key: 'Play', value: 'Play' },
          { namespace: 'UI', key: 'Settings', value: 'Settings' }
        ]
      })
    )

    const result = await executeCli([
      'merge-strings',
      '--base',
      base,
      '--latest',
      latest,
      '--out',
      out
    ])

    const merged = JSON.parse(readFileSync(out, 'utf8')) as {
      merge: { strategy: string; stats: { kept: number; added: number; removed: number } }
      entries: Array<{ namespace: string; key: string; value: string; status: string }>
    }

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK merge-strings merged ${out}`)
    expect(merged.merge).toEqual({
      strategy: 'conservative-exact-v1',
      stats: { kept: 1, added: 1, removed: 1 }
    })
    expect(merged.entries).toEqual([
      { namespace: 'UI', key: 'Play', value: '开始', status: 'kept' },
      { namespace: 'UI', key: 'Settings', value: 'Settings', status: 'added' },
      { namespace: 'UI', key: 'Quit', value: '退出', status: 'removed' }
    ])
  })

  test('fails when required option is missing', async () => {
    baseDir = await makeTempDir('merge-strings-missing')
    const result = await executeCli(['merge-strings', '--base', 'a.json', '--latest', 'b.json'])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR merge-strings VALIDATION_ERROR missing required option: --out')
  })
})
