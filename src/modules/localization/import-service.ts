import { readFile } from 'node:fs/promises'

import { ValidationError } from '../../core/errors.js'
import { writeFileAtomic } from '../../core/file-write.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'
import type { LocresAdapter } from '../../adapters/locres/locres-adapter.js'
import { DefaultLocresAdapter } from '../../adapters/locres/default-locres-adapter.js'

type ImportEntry = {
  namespace?: string
  key?: string
  value?: string
}

type ImportPayload = {
  format?: string
  entries?: ImportEntry[]
}

export async function importStrings(
  input: string,
  target: string,
  locresVersion: 0 | 1 | 2 | 3 = 0,
  locresAdapter: LocresAdapter = new DefaultLocresAdapter()
): Promise<string> {
  ensureSafeCliPath(input)
  ensureSafeCliPath(target)

  const raw = await readFile(input, 'utf8').catch(() => {
    throw new ValidationError(`source file does not exist: ${input}`)
  })

  let payload: ImportPayload

  try {
    payload = JSON.parse(raw) as ImportPayload
  } catch {
    throw new ValidationError('invalid strings json')
  }

  if (payload.format !== 'asa-opencode-strings@v1') {
    throw new ValidationError(`unsupported strings format: ${payload.format ?? 'undefined'}`)
  }

  if (!Array.isArray(payload.entries)) {
    throw new ValidationError('strings entries must be an array')
  }

  const entries = payload.entries.map((entry) => {
    if (typeof entry.namespace !== 'string' || typeof entry.key !== 'string' || typeof entry.value !== 'string') {
      throw new ValidationError('strings entries must include namespace, key and value')
    }

    return {
      namespace: entry.namespace,
      key: entry.key,
      value: entry.value
    }
  })

  await writeFileAtomic(target, locresAdapter.writeEntries(entries, locresVersion))
  return target
}
