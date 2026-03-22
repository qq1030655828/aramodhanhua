import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { writeFileAtomic } from '../../src/core/file-write.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('file write', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('writes file atomically', async () => {
    baseDir = await makeTempDir('file-write')
    const target = join(baseDir, 'out.txt')

    await writeFileAtomic(target, 'ok')

    expect(readFileSync(target, 'utf8')).toBe('ok')
  })

  test('does not overwrite existing file', async () => {
    baseDir = await makeTempDir('file-write-existing')
    const target = join(baseDir, 'out.txt')

    writeFileSync(target, 'old')

    await expect(writeFileAtomic(target, 'new')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR'
    })
    expect(readFileSync(target, 'utf8')).toBe('old')
  })
})
