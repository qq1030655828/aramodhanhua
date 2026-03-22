import { ValidationError } from '../../core/errors.js'
import { buildFont } from '../../modules/font/build-service.js'

export async function runBuildFont(input: { input?: string; name?: string; out?: string }) {
  if (!input.input) {
    throw new ValidationError('missing required option: --input')
  }

  if (!input.name) {
    throw new ValidationError('missing required option: --name')
  }

  if (!input.out) {
    throw new ValidationError('missing required option: --out')
  }

  return buildFont(input.input, input.name, input.out)
}
