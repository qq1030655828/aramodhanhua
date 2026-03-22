import { access } from 'node:fs/promises'
import { mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'

import { FileSystemError, ValidationError } from '../../core/errors.js'
import { writeFileAtomic } from '../../core/file-write.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'

export type InitProjectInput = {
  project: string
  dir?: string
  cwd: string
}

export async function initProject(input: InitProjectInput): Promise<string> {
  if (!input.project) {
    throw new ValidationError('missing required option: --project')
  }

  if (input.dir) {
    ensureSafeCliPath(input.dir)
  }

  const projectRoot = join(input.dir ?? input.cwd, input.project)

  try {
    await access(projectRoot)
    throw new ValidationError(`target already exists: ${projectRoot}`)
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error
    }
  }

  try {
    await mkdir(join(projectRoot, 'workspace', 'Engine'), { recursive: true })
    await mkdir(join(projectRoot, 'workspace', 'ShooterGame'), { recursive: true })
    await mkdir(join(projectRoot, 'workspace', 'exports'), { recursive: true })
    await mkdir(join(projectRoot, 'workspace', 'fonts'), { recursive: true })

    await writeFileAtomic(join(projectRoot, 'README.md'), '# README\n')
    await writeFileAtomic(join(projectRoot, 'TASK.md'), '# TASK\n')
    await writeFileAtomic(join(projectRoot, 'SOLUTION.md'), '# SOLUTION\n')
    await writeFileAtomic(
      join(projectRoot, 'loc_config.json'),
      JSON.stringify(
        {
          project: input.project,
          plugin_target: 'cfcore_ui',
          plugin_paths: ['ShooterGame/Plugins/cfcore_ui/'],
          localization_lang: 'zh-Hans',
          workspace: './workspace'
        },
        null,
        2
      )
    )

    return projectRoot
  } catch (error) {
    await rm(projectRoot, { recursive: true, force: true }).catch(() => undefined)
    throw new FileSystemError(error instanceof Error ? error.message : 'failed to initialize project')
  }
}
