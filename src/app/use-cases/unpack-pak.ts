import { ValidationError } from '../../core/errors.js'
import type { PakAdapter } from '../../adapters/pak/pak-adapter.js'
import { unpackPak } from '../../modules/pak/pak-service.js'

export async function runUnpackPak(
  input: { source?: string; dest?: string },
  adapter?: PakAdapter
) {
  if (!input.source) {
    throw new ValidationError('missing required option: --source')
  }

  if (!input.dest) {
    throw new ValidationError('missing required option: --dest')
  }

  return unpackPak(input.source, input.dest, adapter)
}
