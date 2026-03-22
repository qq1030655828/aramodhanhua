import { writeFileSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('mvp workflow', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('runs mvp workflow with default cli behavior', async () => {
    baseDir = await makeTempDir('mvp-e2e')
    const projectRoot = join(baseDir, 'ASA_Chinese_Mod')
    const locmetaPath = join(baseDir, 'ShooterGame.locmeta.json')
    const fontInput = join(baseDir, 'NotoSansSC-Bold.ttf')
    const outJson = join(projectRoot, 'workspace', 'exports', 'translations.json')
    const manifestPath = join(projectRoot, 'workspace', 'fonts', 'NotoSansSC-Bold-zhHans.ufont.manifest.json')
    const outPak = join(baseDir, 'ShooterGame-Windows_zh_Mod.pak')
    const unpackDest = join(projectRoot, 'workspace')
    const sourcePak = join(baseDir, 'ShooterGame-Windows_2.pak')

    const initResult = await executeCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])

    writeFileSync(
      locmetaPath,
      JSON.stringify({
        format: 'asa-opencode-locmeta@v1',
        entries: [{ key: 'menu.play', value: 'Play' }]
      })
    )
    writeFileSync(fontInput, 'font')
    writeFileSync(sourcePak, 'pak')

    const exportResult = await executeCli(['export-strings', '--target', locmetaPath, '--out', outJson])
    const fontResult = await executeCli([
      'build-font',
      '--input',
      fontInput,
      '--name',
      'NotoSansSC-Bold-zhHans',
      '--out',
      join(projectRoot, 'workspace', 'fonts')
    ])
    const unpackResult = await executeCli(['unpack', '--source', sourcePak, '--dest', unpackDest])
    const packResult = await executeCli(['pack', '--source', join(projectRoot, 'workspace'), '--out', outPak])

    expect(initResult.exitCode).toBe(0)
    expect(initResult.stdout).toBe(`OK init created ${projectRoot}`)
    expect(exportResult.exitCode).toBe(0)
    expect(exportResult.stdout).toBe(`OK export-strings exported ${outJson}`)
    expect(fontResult.exitCode).toBe(0)
    expect(fontResult.stdout).toBe(`OK build-font generated ${manifestPath}`)
    expect(unpackResult.exitCode).toBe(2)
    expect(unpackResult.stdout).toBe('')
    expect(unpackResult.stderr).toBe('ERR unpack NOT_IMPLEMENTED no pak adapter configured')
    expect(packResult.exitCode).toBe(2)
    expect(packResult.stdout).toBe('')
    expect(packResult.stderr).toBe('ERR pack NOT_IMPLEMENTED no pak adapter configured')
    expect(existsSync(outJson)).toBe(true)
    expect(existsSync(manifestPath)).toBe(true)
    expect(existsSync(outPak)).toBe(false)
  })
})
