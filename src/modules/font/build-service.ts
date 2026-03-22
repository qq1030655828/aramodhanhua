import { basename, join } from 'node:path'

import { ValidationError } from '../../core/errors.js'
import { writeFileAtomic } from '../../core/file-write.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'

export async function buildFont(input: string, name: string, outDir: string): Promise<string> {
  ensureSafeCliPath(input)
  ensureSafeCliPath(outDir)

  if (!/\.(ttf|otf)$/i.test(input)) {
    throw new ValidationError('unsupported font extension')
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
