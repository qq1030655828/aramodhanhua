import { ValidationError } from '../../core/errors.js'
import type { PakAdapter } from '../../adapters/pak/pak-adapter.js'
import { packWorkspace } from '../../modules/pak/pak-service.js'

export async function runPackWorkspace(
  input: { source?: string; out?: string },
  adapter?: PakAdapter
) {
  if (!input.source) {
    throw new ValidationError('missing required option: --source')
  }

  if (!input.out) {
    throw new ValidationError('missing required option: --out')
  }

  return packWorkspace(input.source, input.out, adapter)
}
