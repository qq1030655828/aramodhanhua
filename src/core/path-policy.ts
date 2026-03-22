import { ValidationError } from './errors.js'

export function ensureSafeCliPath(target: string): string {
  const parts = target.split(/[/\\]+/)

  if (parts.includes('..')) {
    throw new ValidationError('path escapes base directory')
  }

  return target
}
