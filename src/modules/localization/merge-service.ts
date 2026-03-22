import { readFile } from 'node:fs/promises'

import { ValidationError } from '../../core/errors.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'
import { writeFileAtomic } from '../../core/file-write.js'

type Entry = {
  namespace?: string
  key?: string
  value?: string
}

type StringsFile = {
  format?: string
  entries?: Entry[]
}

function entryId(entry: { namespace: string; key: string }) {
  return `${entry.namespace}::${entry.key}`
}

async function readStringsFile(path: string): Promise<Array<{ namespace: string; key: string; value: string }>> {
  const raw = await readFile(path, 'utf8').catch(() => {
    throw new ValidationError(`source file does not exist: ${path}`)
  })

  let parsed: StringsFile

  try {
    parsed = JSON.parse(raw) as StringsFile
  } catch {
    throw new ValidationError('invalid strings json')
  }

  if (parsed.format !== 'asa-opencode-strings@v1') {
    throw new ValidationError(`unsupported strings format: ${parsed.format ?? 'undefined'}`)
  }

  if (!Array.isArray(parsed.entries)) {
    throw new ValidationError('strings entries must be an array')
  }

  return parsed.entries.map((entry) => {
    if (typeof entry.namespace !== 'string' || typeof entry.key !== 'string' || typeof entry.value !== 'string') {
      throw new ValidationError('strings entries must include namespace, key and value')
    }

    return {
      namespace: entry.namespace,
      key: entry.key,
      value: entry.value
    }
  })
}

export async function mergeStrings(base: string, latest: string, out: string): Promise<string> {
  const basePath = ensureSafeCliPath(base)
  const latestPath = ensureSafeCliPath(latest)
  const outPath = ensureSafeCliPath(out)

  const baseEntries = await readStringsFile(basePath)
  const latestEntries = await readStringsFile(latestPath)

  const baseMap = new Map(baseEntries.map((entry) => [entryId(entry), entry]))
  const latestMap = new Map(latestEntries.map((entry) => [entryId(entry), entry]))

  const merged = latestEntries.map((latestEntry) => {
    const previous = baseMap.get(entryId(latestEntry))

    return {
      namespace: latestEntry.namespace,
      key: latestEntry.key,
      value: previous ? previous.value : latestEntry.value,
      status: previous ? 'kept' : 'added'
    }
  })

  const removed = baseEntries
    .filter((entry) => !latestMap.has(entryId(entry)))
    .map((entry) => ({
      namespace: entry.namespace,
      key: entry.key,
      value: entry.value,
      status: 'removed'
    }))

  const stats = {
    kept: merged.filter((entry) => entry.status === 'kept').length,
    added: merged.filter((entry) => entry.status === 'added').length,
    removed: removed.length
  }

  await writeFileAtomic(
    outPath,
    JSON.stringify(
      {
        format: 'asa-opencode-strings@v1',
        merge: {
          strategy: 'conservative-exact-v1',
          stats
        },
        entries: [...merged, ...removed]
      },
      null,
      2
    )
  )

  return outPath
}
