import { toExitCode } from '../core/exit-codes.js'
import {
  ExternalToolError,
  FileSystemError,
  NotImplementedError,
  ValidationError
} from '../core/errors.js'
import { err } from '../core/output.js'
import type { PakAdapter } from '../adapters/pak/pak-adapter.js'
import { createCliDependencies } from './dependencies.js'
import { registeredCommands } from './command-registry.js'
import type { ParsedArgv } from './parse-argv'

export type CliResult = {
  exitCode: number
  stdout: string
  stderr: string
  keepAlive?: boolean
}

export async function runCli(
  input: ParsedArgv,
  dependencies: { pakAdapter?: PakAdapter } = {}
): Promise<CliResult> {
  const resolvedDependencies = await createCliDependencies(dependencies)
  const [command, ...rest] = input.argv

  if (command === '--version') {
    return { exitCode: 0, stdout: '0.1.0', stderr: '' }
  }

  if (command === '--help' || command === undefined) {
    return {
      exitCode: 0,
      stdout: ['Usage: opencode-loc <command> [options]', '', 'Commands:', ...registeredCommands.map((item) => `  ${item.name}`)].join('\n'),
      stderr: ''
    }
  }

  try {
    const registeredCommand = registeredCommands.find((item) => item.name === command)

    if (registeredCommand) {
      return await registeredCommand.run(rest, resolvedDependencies)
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
