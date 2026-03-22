export class ValidationError extends Error {
  readonly code = 'VALIDATION_ERROR'
}

export class NotImplementedError extends Error {
  readonly code = 'NOT_IMPLEMENTED'
}

export class ExternalToolError extends Error {
  readonly code = 'EXTERNAL_TOOL_ERROR'
}

export class FileSystemError extends Error {
  readonly code = 'FILESYSTEM_ERROR'
}

export type AppError =
  | ValidationError
  | NotImplementedError
  | ExternalToolError
  | FileSystemError
