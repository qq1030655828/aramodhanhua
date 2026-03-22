import { ValidationError } from '../../core/errors.js'
import { importStrings } from '../../modules/localization/import-service.js'
import type { LocresAdapter } from '../../adapters/locres/locres-adapter.js'

export async function runImportStrings(input: {
  input?: string
  target?: string
  locresVersion?: string
}, locresAdapter?: LocresAdapter) {
  if (!input.input) {
    throw new ValidationError('missing required option: --input')
  }

  if (!input.target) {
    throw new ValidationError('missing required option: --target')
  }

  const version = input.locresVersion ? Number(input.locresVersion) : 0

  if (!Number.isInteger(version) || version < 0 || version > 3) {
    throw new ValidationError(`unsupported locres version: ${input.locresVersion}`)
  }

  return importStrings(input.input, input.target, version as 0 | 1 | 2 | 3, locresAdapter)
}
