import { readFileSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

import { makeTempDir, cleanupTempDir } from '../helpers/temp-dir.js'
import { executeCli } from '../helpers/run-cli.js'

describe('init', () => {
  let baseDir = ''

  afterEach(async () => {
    if (baseDir) {
      await cleanupTempDir(baseDir)
      baseDir = ''
    }
  })

  test('creates a new project root under dir/project', async () => {
    baseDir = await makeTempDir('init-command')
    const projectRoot = join(baseDir, 'ASA_Chinese_Mod')

    const result = await executeCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe(`OK init created ${projectRoot}`)
    expect(result.stderr).toBe('')
    expect(existsSync(join(projectRoot, 'README.md'))).toBe(true)
    expect(existsSync(join(projectRoot, 'TASK.md'))).toBe(true)
    expect(existsSync(join(projectRoot, 'SOLUTION.md'))).toBe(true)
    expect(existsSync(join(projectRoot, 'workspace', 'Engine'))).toBe(true)
    expect(existsSync(join(projectRoot, 'workspace', 'ShooterGame'))).toBe(true)
    expect(existsSync(join(projectRoot, 'workspace', 'exports'))).toBe(true)
    expect(existsSync(join(projectRoot, 'workspace', 'fonts'))).toBe(true)
  })

  test('writes default loc_config.json values', async () => {
    baseDir = await makeTempDir('init-config')
    const projectRoot = join(baseDir, 'ASA_Chinese_Mod')

    await executeCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])

    const config = JSON.parse(readFileSync(join(projectRoot, 'loc_config.json'), 'utf8')) as {
      plugin_target: string
      plugin_paths: string[]
      localization_lang: string
      workspace: string
    }

    expect(config.plugin_target).toBe('cfcore_ui')
    expect(config.plugin_paths).toEqual(['ShooterGame/Plugins/cfcore_ui/'])
    expect(config.localization_lang).toBe('zh-Hans')
    expect(config.workspace).toBe('./workspace')
  })

  test('fails when project root already exists', async () => {
    baseDir = await makeTempDir('init-exists')
    const projectRoot = join(baseDir, 'ASA_Chinese_Mod')

    await executeCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])
    const result = await executeCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', baseDir])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe(`ERR init VALIDATION_ERROR target already exists: ${projectRoot}`)
  })

  test('fails when required parameter is missing', async () => {
    baseDir = await makeTempDir('init-missing-project')

    const result = await executeCli(['init', '--dir', baseDir])

    expect(result.exitCode).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('ERR init VALIDATION_ERROR missing required option: --project')
  })

  test('rejects unsafe init directory path', async () => {
    const result = await executeCli(['init', '--project', 'ASA_Chinese_Mod', '--dir', '../escape'])

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toBe('ERR init VALIDATION_ERROR path escapes base directory')
  })
})
