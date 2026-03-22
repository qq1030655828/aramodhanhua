import { writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { runExportStrings } from '../../src/app/use-cases/export-strings.js'
import { runImportStrings } from '../../src/app/use-cases/import-strings.js'
import type { LocresAdapter } from '../../src/adapters/locres/locres-adapter.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('locres adapter boundary', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('export-strings delegates locres parsing to adapter', async () => {
    baseDir = await makeTempDir('locres-adapter-export')
    const target = join(baseDir, 'ShooterGame.locres')
    const out = join(baseDir, 'translations.json')
    writeFileSync(target, 'ignored')

    const adapter: LocresAdapter = {
      readEntries() {
        return [{ namespace: 'UI', key: 'Play', value: '开始' }]
      },
      writeEntries() {
        return Buffer.alloc(0)
      }
    }

    await runExportStrings({ target, out }, adapter)

    const payload = JSON.parse(readFileSync(out, 'utf8')) as {
      entries: Array<{ namespace: string; key: string; value: string }>
    }

    expect(payload.entries).toEqual([{ namespace: 'UI', key: 'Play', value: '开始' }])
  })

  test('import-strings delegates locres writing to adapter', async () => {
    baseDir = await makeTempDir('locres-adapter-import')
    const input = join(baseDir, 'translations.json')
    const target = join(baseDir, 'ShooterGame.locres')

    writeFileSync(
      input,
      JSON.stringify({
        format: 'asa-opencode-strings@v1',
        entries: [{ namespace: 'UI', key: 'Play', value: '开始' }]
      })
    )

    const adapter: LocresAdapter = {
      readEntries() {
        return []
      },
      writeEntries(entries) {
        expect(entries).toEqual([{ namespace: 'UI', key: 'Play', value: '开始' }])
        return Buffer.from('adapter-output')
      }
    }

    await runImportStrings({ input, target, locresVersion: '3' }, adapter)

    expect(readFileSync(target).toString('utf8')).toBe('adapter-output')
  })
})
