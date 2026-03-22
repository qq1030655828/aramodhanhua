import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'

import { FileSystemError, ValidationError } from '../../core/errors.js'
import { writeFileAtomic } from '../../core/file-write.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'
import type { LocresAdapter } from '../../adapters/locres/locres-adapter.js'
import { DefaultLocresAdapter } from '../../adapters/locres/default-locres-adapter.js'

type StubEntry = {
  key: string
  value: string
}

type StubLocmeta = {
  format?: string
  entries?: StubEntry[]
}

export async function exportStrings(
  target: string,
  out: string,
  locresAdapter: LocresAdapter = new DefaultLocresAdapter()
): Promise<string> {
  ensureSafeCliPath(target)
  ensureSafeCliPath(out)

  const raw = await readFile(target).catch(() => {
    throw new ValidationError(`source file does not exist: ${target}`)
  })

  const entries = target.endsWith('.locmeta.json')
    ? (() => {
        let parsed: StubLocmeta

        try {
          parsed = JSON.parse(raw.toString('utf8')) as StubLocmeta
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

        return parsed.entries
      })()
    : target.endsWith('.locres')
      ? locresAdapter.readEntries(raw)
      : (() => {
          throw new ValidationError(`unsupported input type: ${target}`)
        })()

  try {
    await writeFileAtomic(
      out,
      JSON.stringify(
        {
          source: basename(target),
          format: 'asa-opencode-strings@v1',
          entries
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
