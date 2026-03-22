import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'

import { FileSystemError, NotImplementedError, ValidationError } from '../../core/errors.js'
import { writeFileAtomic } from '../../core/file-write.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'

type StubEntry = {
  key: string
  value: string
}

type StubLocmeta = {
  format?: string
  entries?: StubEntry[]
}

export async function exportStrings(target: string, out: string): Promise<string> {
  ensureSafeCliPath(target)
  ensureSafeCliPath(out)

  if (!target.endsWith('.locmeta.json')) {
    throw new NotImplementedError('locres binary parsing is not available')
  }

  const raw = await readFile(target, 'utf8').catch(() => {
    throw new ValidationError(`source file does not exist: ${target}`)
  })

  let parsed: StubLocmeta

  try {
    parsed = JSON.parse(raw) as StubLocmeta
  } catch {
    throw new ValidationError('invalid locmeta json')
  }

  if (!parsed.format || !('entries' in parsed)) {
    throw new ValidationError('locmeta must include format and entries')
  }

  if (parsed.format !== 'asa-opencode-locmeta@v1') {
    throw new ValidationError(`unsupported locmeta format: ${parsed.format}`)
  }

  if (!Array.isArray(parsed.entries)) {
    throw new ValidationError('locmeta entries must be an array')
  }

  const seen = new Set<string>()

  for (const entry of parsed.entries) {
    if (seen.has(entry.key)) {
      throw new ValidationError(`duplicate localization key: ${entry.key}`)
    }

    seen.add(entry.key)
  }

  try {
    await writeFileAtomic(
      out,
      JSON.stringify(
        {
          source: basename(target),
          format: 'asa-opencode-strings@v1',
          entries: parsed.entries
        },
        null,
        2
      )
    )
  } catch (error) {
    if (error instanceof ValidationError || error instanceof FileSystemError) {
      throw error
    }

    throw new FileSystemError(error instanceof Error ? error.message : 'failed to export strings')
  }

  return out
}
