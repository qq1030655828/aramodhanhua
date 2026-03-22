import { writeFileSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('real font adapter wiring', () => {
  let baseDir = ''
  const originalEnv = { ...process.env }

  afterEach(async () => {
    process.env = { ...originalEnv }

    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('falls back to external tool failure when unreal editor path is missing', async () => {
    baseDir = await makeTempDir('real-font-adapter-fail')
    const input = join(baseDir, 'NotoSansSC-Bold.ttf')
    const outDir = join(baseDir, 'fonts')
    const manifestPath = join(outDir, 'NotoSansSC-Bold-zhHans.ufont.manifest.json')

    writeFileSync(input, 'font')

    process.env.PATH = ''
    process.env.OPENCODE_LOC_FONT_TOOL = 'unreal-editor'
    process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH = join(baseDir, 'MissingUnrealEditor-Cmd.exe')
    writeFileSync(process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH, 'fake')
    process.env.OPENCODE_LOC_UNREAL_PROJECT = 'C:/Project/ASA.uproject'

    const result = await executeCli([
      'build-font',
      '--input',
      input,
      '--name',
      'NotoSansSC-Bold-zhHans',
      '--out',
      outDir
    ])

    expect(result.exitCode).toBe(3)
    expect(result.stderr).toBe('ERR build-font EXTERNAL_TOOL_ERROR font build failed')
    expect(existsSync(manifestPath)).toBe(false)
  })
})
