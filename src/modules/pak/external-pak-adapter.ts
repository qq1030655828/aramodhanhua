import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { spawn } from 'node:child_process'

import { ExternalToolError, ValidationError } from '../../core/errors.js'
import { discoverRePakPath, discoverUnrealPakPath } from '../../core/tool-discovery.js'
import type { PakAdapter } from '../../adapters/pak/pak-adapter.js'

type PakToolType = 'unrealpak' | 'repak'

class UnrealPakAdapter implements PakAdapter {
  constructor(private readonly executablePath: string) {}

  async pack(source: string, out: string): Promise<void> {
    const responseDir = await mkdtemp(join(tmpdir(), 'opencode-loc-unrealpak-'))
    const responseFile = join(responseDir, 'pack-response.txt')

    try {
      const lines = await buildResponseLines(source)
      await writeFile(responseFile, lines.join('\n'), 'utf8')

      await runCommand(this.executablePath, [out, `-Create=${responseFile}`])
    } catch (error) {
      throw new ExternalToolError(error instanceof Error ? error.message : 'failed to run UnrealPak pack')
    } finally {
      await rm(responseDir, { recursive: true, force: true }).catch(() => undefined)
    }
  }

  async unpack(source: string, dest: string): Promise<void> {
    try {
      await runCommand(this.executablePath, [source, '-Extract', dest])
    } catch (error) {
      throw new ExternalToolError(error instanceof Error ? error.message : 'failed to run UnrealPak unpack')
    }
  }
}

class RePakAdapter implements PakAdapter {
  constructor(private readonly executablePath: string) {}

  async pack(source: string, out: string): Promise<void> {
    try {
      await runCommand(this.executablePath, ['pack', source, out])
    } catch (error) {
      throw new ExternalToolError(error instanceof Error ? error.message : 'failed to run repak pack')
    }
  }

  async unpack(source: string, dest: string): Promise<void> {
    try {
      await runCommand(this.executablePath, ['unpack', source, dest])
    } catch (error) {
      throw new ExternalToolError(error instanceof Error ? error.message : 'failed to run repak unpack')
    }
  }
}

async function buildResponseLines(source: string): Promise<string[]> {
  const entries: string[] = []

  async function walk(current: string) {
    for (const name of await readdir(current)) {
      const fullPath = join(current, name)
      const info = await stat(fullPath)

      if (info.isDirectory()) {
        await walk(fullPath)
        continue
      }

      const relativePath = relative(source, fullPath).replace(/\\/g, '/')
      entries.push(`"${resolve(fullPath)}" "../../../${relativePath}"`)
    }
  }

  await walk(source)
  return entries.sort()
}

async function runCommand(command: string, args: string[]) {
  await stat(command).catch(() => {
    throw new ExternalToolError(`tool not found: ${command}`)
  })

  await new Promise<void>((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: 'pipe' })
    let stderr = ''

    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
    })

    child.on('error', (error) => {
      reject(new ExternalToolError(error.message))
    })

    child.on('close', (code) => {
      if (code === 0) {
        resolvePromise()
        return
      }

      reject(new ExternalToolError(stderr.trim() || `command failed with exit code ${code ?? -1}`))
    })
  })
}

export async function createPakAdapterFromEnvironment(): Promise<PakAdapter | undefined> {
  const tool = process.env.OPENCODE_LOC_PAK_TOOL

  if (!tool) {
    const autoUnrealPak = await discoverUnrealPakPath()

    if (autoUnrealPak) {
      return new UnrealPakAdapter(autoUnrealPak)
    }

    const autoRePak = await discoverRePakPath()

    if (autoRePak) {
      return new RePakAdapter(autoRePak)
    }

    return undefined
  }

  if (tool === 'unrealpak') {
    const executablePath = await discoverUnrealPakPath()

    if (!executablePath) {
      return undefined
    }

    return new UnrealPakAdapter(executablePath)
  }

  if (tool === 'repak') {
    const executablePath = await discoverRePakPath()

    if (!executablePath) {
      return undefined
    }

    return new RePakAdapter(executablePath)
  }

  throw new ValidationError(`unsupported pak tool: ${tool}`)
}

export type { PakToolType }
