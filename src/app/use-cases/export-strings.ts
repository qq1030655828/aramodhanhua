import { ValidationError } from '../../core/errors.js'
import { exportStrings } from '../../modules/localization/export-service.js'
import type { LocresAdapter } from '../../adapters/locres/locres-adapter.js'

export async function runExportStrings(
  input: { target?: string; out?: string },
  locresAdapter?: LocresAdapter
) {
  if (!input.target) {
    throw new ValidationError('missing required option: --target')
  }

  if (!input.out) {
    throw new ValidationError('missing required option: --out')
  }

  return exportStrings(input.target, input.out, locresAdapter)
}
