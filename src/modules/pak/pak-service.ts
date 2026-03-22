import { access, mkdir, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { ExternalToolError, NotImplementedError, ValidationError } from '../../core/errors.js'
import { ensureSafeCliPath } from '../../core/path-policy.js'
import type { PakAdapter } from '../../adapters/pak/pak-adapter.js'

export async function packWorkspace(source: string, out: string, adapter?: PakAdapter): Promise<string> {
  ensureSafeCliPath(source)
  ensureSafeCliPath(out)

  if (!adapter) {
    throw new NotImplementedError('no pak adapter configured')
  }

  if (!/\.pak$/i.test(out)) {
    throw new ValidationError('output must be a .pak file')
  }

  const hasEngine = existsSync(join(source, 'Engine'))
  const hasShooterGame = existsSync(join(source, 'ShooterGame'))

  if (!hasEngine && !hasShooterGame) {
    throw new ValidationError('workspace must include Engine or ShooterGame')
  }

  try {
    await access(out)
    throw new ValidationError(`target already exists: ${out}`)
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error
    }
  }

  try {
    await adapter.pack(source, out)
  } catch {
    await rm(out, { force: true }).catch(() => undefined)
    throw new ExternalToolError('pak pack failed')
  }

  return out
}

export async function unpackPak(source: string, dest: string, adapter?: PakAdapter): Promise<string> {
  ensureSafeCliPath(source)
  ensureSafeCliPath(dest)

  if (!adapter) {
    throw new NotImplementedError('no pak adapter configured')
  }

  if (!/\.pak$/i.test(source)) {
    throw new ValidationError('source must be a .pak file')
  }

  try {
    await access(source)
  } catch {
    throw new ValidationError(`source file does not exist: ${source}`)
  }

  const destExists = existsSync(dest)
  const destWasEmpty = destExists && (await readdir(dest)).length === 0

  if (destExists && !destWasEmpty) {
    throw new ValidationError(`dest directory must be empty: ${dest}`)
  }

  const tempDest = `${dest}.tmp`

  try {
    await rm(tempDest, { recursive: true, force: true })
    await adapter.unpack(source, tempDest)

    if (destExists) {
      await rm(dest, { recursive: true, force: true })
    }

    await rename(tempDest, dest)
  } catch {
    await rm(tempDest, { recursive: true, force: true }).catch(() => undefined)

    if (!destExists) {
      await rm(dest, { recursive: true, force: true }).catch(() => undefined)
    } else if (destWasEmpty && existsSync(dest)) {
      await rm(dest, { recursive: true, force: true }).catch(() => undefined)
      await mkdir(dest, { recursive: true })
    }

    throw new ExternalToolError('pak unpack failed')
  }

  return dest
}

export function createFakePakAdapter(): PakAdapter {
  return {
    async pack(_source, out) {
      await writeFile(out, 'fake pak', 'utf8')
    },
    async unpack(_source, dest) {
      await mkdir(dest, { recursive: true })
      await writeFile(join(dest, 'unpacked.txt'), 'ok', 'utf8')
    }
  }
}

export function createFailingPakAdapter(): PakAdapter {
  return {
    async pack() {
      throw new Error('failed')
    },
    async unpack() {
      throw new Error('failed')
    }
  }
}
