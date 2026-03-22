import { normalize } from 'node:path'

import { ValidationError } from './errors.js'

export function ensureSafeCliPath(target: string): string {
  const normalized = normalize(target)
  const parts = normalized.split(/[/\\]+/)

  if (parts.includes('..')) {
    throw new ValidationError('path escapes base directory')
  }

  return normalized
}
