import { readFileSync, writeFileSync } from 'node:fs'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { executeCli } from '../helpers/run-cli.js'
import { cleanupTempDir, makeTempDir } from '../helpers/temp-dir.js'

describe('build-font', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('creates placeholder manifest for ttf input', async () => {
    baseDir = await makeTempDir('build-font-success')
    const input = join(baseDir, 'NotoSansSC-Bold.ttf')
    const outDir = join(baseDir, 'fonts')
    const manifestPath = join(outDir, 'NotoSansSC-Bold-zhHans.ufont.manifest.json')

    writeFileSync(input, 'font')

    const result = await executeCli([
      'build-font',
      '--input',
      input,
      '--name',
      'NotoSansSC-Bold-zhHans',
      '--out',
      outDir
    ])

    const body = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      format: string
      status: string
      source: string
      target: string
    }

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK build-font generated ${manifestPath}`)
    expect(result.stderr).toBe('')
    expect(body.format).toBe('asa-opencode-font-manifest@v1')
    expect(body.status).toBe('placeholder')
    expect(body.source).toBe('NotoSansSC-Bold.ttf')
    expect(body.target).toBe('ShooterGame/Content/PrimalEarth/UI/Fonts/')
  })

  test('fails on unsupported font extension', async () => {
    baseDir = await makeTempDir('build-font-bad-ext')
    const input = join(baseDir, 'bad.txt')
    const outDir = join(baseDir, 'fonts')

    writeFileSync(input, 'font')

    const result = await executeCli(['build-font', '--input', input, '--name', 'font', '--out', outDir])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR build-font VALIDATION_ERROR unsupported font extension')
  })

  test('fails when target manifest already exists and keeps original file', async () => {
    baseDir = await makeTempDir('build-font-existing')
    const input = join(baseDir, 'NotoSansSC-Bold.ttf')
    const outDir = join(baseDir, 'fonts')
    const manifestPath = join(outDir, 'NotoSansSC-Bold-zhHans.ufont.manifest.json')

    writeFileSync(input, 'font')
    mkdirSync(outDir, { recursive: true })
    writeFileSync(manifestPath, 'original')

    const result = await executeCli([
      'build-font',
      '--input',
      input,
      '--name',
      'NotoSansSC-Bold-zhHans',
      '--out',
      outDir
    ])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe(`ERR build-font VALIDATION_ERROR target already exists: ${manifestPath}`)
    expect(readFileSync(manifestPath, 'utf8')).toBe('original')
  })

  test('fails when required parameter is missing', async () => {
    baseDir = await makeTempDir('build-font-missing-out')
    const input = join(baseDir, 'NotoSansSC-Bold.ttf')

    writeFileSync(input, 'font')

    const result = await executeCli(['build-font', '--input', input, '--name', 'font'])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR build-font VALIDATION_ERROR missing required option: --out')
  })

  test('does not create manifest on invalid input failure', async () => {
    baseDir = await makeTempDir('build-font-no-manifest-on-failure')
    const input = join(baseDir, 'bad.txt')
    const outDir = join(baseDir, 'fonts')
    const manifestPath = join(outDir, 'font.ufont.manifest.json')

    writeFileSync(input, 'font')

    const result = await executeCli(['build-font', '--input', input, '--name', 'font', '--out', outDir])

    expect(result.exitCode).toBe(1)
    expect(existsSync(manifestPath)).toBe(false)
  })

  test('rejects unsafe output path', async () => {
    baseDir = await makeTempDir('build-font-unsafe-out')
    const input = join(baseDir, 'NotoSansSC-Bold.ttf')

    writeFileSync(input, 'font')

    const result = await executeCli(['build-font', '--input', input, '--name', 'font', '--out', '../fonts'])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR build-font VALIDATION_ERROR path escapes base directory')
  })
})
