import { ValidationError } from '../../core/errors.js'
import { mergeStrings } from '../../modules/localization/merge-service.js'

export async function runMergeStrings(input: { base?: string; latest?: string; out?: string }) {
  if (!input.base) {
    throw new ValidationError('missing required option: --base')
  }

  if (!input.latest) {
    throw new ValidationError('missing required option: --latest')
  }

  if (!input.out) {
    throw new ValidationError('missing required option: --out')
  }

  return mergeStrings(input.base, input.latest, input.out)
}
