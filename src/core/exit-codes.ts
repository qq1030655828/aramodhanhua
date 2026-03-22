import {
  ExternalToolError,
  FileSystemError,
  NotImplementedError,
  ValidationError
} from './errors.js'

export function toExitCode(error: unknown): number {
  if (error instanceof ValidationError) {
    return 1
  }

  if (error instanceof NotImplementedError) {
    return 2
  }

  if (error instanceof ExternalToolError) {
    return 3
  }

  if (error instanceof FileSystemError) {
    return 4
  }

  return 1
}
