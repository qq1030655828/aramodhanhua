import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function makeTempDir(name: string) {
  return mkdtemp(join(tmpdir(), `opencode-loc-${name}-`))
}

export async function cleanupTempDir(dir: string) {
  await rm(dir, { recursive: true, force: true })
}
