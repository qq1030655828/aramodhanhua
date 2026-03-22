import { basename, join } from 'node:path'

import { ExternalToolError, ValidationError } from '../../core/errors.js'
import { writeFileAtomic } from '../../core/file-write.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'
import type { FontAdapter } from './external-font-adapter.js'

export async function buildFont(
  input: string,
  name: string,
  outDir: string,
  adapter?: FontAdapter
): Promise<string> {
  ensureSafeCliPath(input)
  ensureSafeCliPath(outDir)

  if (!/\.(ttf|otf)$/i.test(input)) {
    throw new ValidationError('unsupported font extension')
  }

  if (adapter) {
    try {
      return await adapter.build(input, name, outDir)
    } catch (error) {
      if (error instanceof ExternalToolError || error instanceof ValidationError) {
        throw error
      }

      throw new ExternalToolError(error instanceof Error ? error.message : 'font build failed')
    }
  }

  const manifestPath = join(outDir, `${name}.ufont.manifest.json`)

  await writeFileAtomic(
    manifestPath,
    JSON.stringify(
      {
        format: 'asa-opencode-font-manifest@v1',
        name,
        source: basename(input),
        status: 'placeholder',
        target: 'ShooterGame/Content/PrimalEarth/UI/Fonts/'
      },
      null,
      2
    )
  )

  return manifestPath
}
