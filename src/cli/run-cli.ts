import { toExitCode } from '../core/exit-codes.js'
import {
  ExternalToolError,
  FileSystemError,
  NotImplementedError,
  ValidationError
} from '../core/errors.js'
import { err, ok } from '../core/output.js'
import { runExportStrings } from '../app/use-cases/export-strings.js'
import { runInitProject } from '../app/use-cases/init-project.js'
import { runBuildFont } from '../app/use-cases/build-font.js'
import type { PakAdapter } from '../adapters/pak/pak-adapter.js'
import { runPackWorkspace } from '../app/use-cases/pack-workspace.js'
import { runUnpackPak } from '../app/use-cases/unpack-pak.js'
import type { ParsedArgv } from './parse-argv'

export type CliResult = {
  exitCode: number
  stdout: string
  stderr: string
}

export async function runCli(
  input: ParsedArgv,
  dependencies: { pakAdapter?: PakAdapter } = {}
): Promise<CliResult> {
  const [command, ...rest] = input.argv

  if (command === '--version') {
    return { exitCode: 0, stdout: '0.1.0', stderr: '' }
  }

  if (command === '--help' || command === undefined) {
    return {
      exitCode: 0,
      stdout: ['Usage: opencode-loc <command> [options]', '', 'Commands:', '  init', '  unpack', '  export-strings', '  build-font', '  pack'].join('\n'),
      stderr: ''
    }
  }

  try {
    if (command === 'init') {
      const projectIndex = rest.indexOf('--project')
      const dirIndex = rest.indexOf('--dir')
      const project = projectIndex >= 0 ? rest[projectIndex + 1] : undefined
      const dir = dirIndex >= 0 ? rest[dirIndex + 1] : undefined

      if (!project) {
        throw new ValidationError('missing required option: --project')
      }

      const projectRoot = await runInitProject({
        project,
        dir,
        cwd: process.cwd()
      })

      return ok('init', `created ${projectRoot}`)
    }

    if (command === 'export-strings') {
      const targetIndex = rest.indexOf('--target')
      const outIndex = rest.indexOf('--out')
      const target = targetIndex >= 0 ? rest[targetIndex + 1] : undefined
      const out = outIndex >= 0 ? rest[outIndex + 1] : undefined

      if (!target) {
        throw new ValidationError('missing required option: --target')
      }

      if (!out) {
        throw new ValidationError('missing required option: --out')
      }

      const output = await runExportStrings({ target, out })

      return ok('export-strings', `exported ${output}`)
    }

    if (command === 'build-font') {
      const inputIndex = rest.indexOf('--input')
      const nameIndex = rest.indexOf('--name')
      const outIndex = rest.indexOf('--out')
      const fontInput = inputIndex >= 0 ? rest[inputIndex + 1] : undefined
      const name = nameIndex >= 0 ? rest[nameIndex + 1] : undefined
      const out = outIndex >= 0 ? rest[outIndex + 1] : undefined

      const manifestPath = await runBuildFont({
        input: fontInput,
        name,
        out
      })

      return ok('build-font', `generated ${manifestPath}`)
    }

    if (command === 'unpack') {
      const sourceIndex = rest.indexOf('--source')
      const destIndex = rest.indexOf('--dest')
      const source = sourceIndex >= 0 ? rest[sourceIndex + 1] : undefined
      const dest = destIndex >= 0 ? rest[destIndex + 1] : undefined

      const unpacked = await runUnpackPak({ source, dest }, dependencies.pakAdapter)

      return ok('unpack', `unpacked ${unpacked}`)
    }

    if (command === 'pack') {
      const sourceIndex = rest.indexOf('--source')
      const outIndex = rest.indexOf('--out')
      const source = sourceIndex >= 0 ? rest[sourceIndex + 1] : undefined
      const out = outIndex >= 0 ? rest[outIndex + 1] : undefined

      const packed = await runPackWorkspace({ source, out }, dependencies.pakAdapter)

      return ok('pack', `packed ${packed}`)
    }

    throw new ValidationError(`unknown command: ${command}`)
  } catch (error) {
    const appError =
      error instanceof ValidationError ||
      error instanceof NotImplementedError ||
      error instanceof ExternalToolError ||
      error instanceof FileSystemError
        ? error
        : new ValidationError('unknown error')

    return err(command, appError.code, appError.message, toExitCode(appError))
  }
}
