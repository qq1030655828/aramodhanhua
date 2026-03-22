export type CliSuccess = {
  exitCode: 0
  stdout: string
  stderr: ''
}

export type CliFailure = {
  exitCode: number
  stdout: ''
  stderr: string
}

export function ok(command: string, message: string): CliSuccess {
  return {
    exitCode: 0,
    stdout: `OK ${command} ${message}`,
    stderr: ''
  }
}

export function err(command: string, code: string, message: string, exitCode: number): CliFailure {
  return {
    exitCode,
    stdout: '',
    stderr: `ERR ${command} ${code} ${message}`
  }
}
