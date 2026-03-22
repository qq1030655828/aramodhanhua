import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

import { FileSystemError, ValidationError } from './errors.js'

export async function writeFileAtomic(filePath: string, content: string | Buffer): Promise<void> {
  const tempPath = `${filePath}.tmp`

  try {
    await access(filePath)
    throw new ValidationError(`target already exists: ${filePath}`)
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error
    }
  }

  try {
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(tempPath, content)
    await rename(tempPath, filePath)
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error
    }

    await rm(tempPath, { force: true }).catch(() => undefined)
    throw new FileSystemError(error instanceof Error ? error.message : 'failed to write file')
  }
}
