import { ValidationError } from '../../core/errors.js'
import { exportStrings } from '../../modules/localization/export-service.js'

export async function runExportStrings(input: { target?: string; out?: string }) {
  if (!input.target) {
    throw new ValidationError('missing required option: --target')
  }

  if (!input.out) {
    throw new ValidationError('missing required option: --out')
  }

  return exportStrings(input.target, input.out)
}
