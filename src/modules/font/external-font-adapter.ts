import { mkdir, stat, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { join } from 'node:path'

import { ExternalToolError, ValidationError } from '../../core/errors.js'
import { discoverUnrealEditorPath } from '../../core/tool-discovery.js'

type FontToolType = 'unreal-editor'

export interface FontAdapter {
  build(input: string, name: string, outDir: string): Promise<string>
}

class UnrealEditorFontAdapter implements FontAdapter {
  constructor(
    private readonly executablePath: string,
    private readonly projectPath: string
  ) {}

  async build(input: string, name: string, outDir: string): Promise<string> {
    const scriptPath = join(outDir, `${name}.font-import.py`)

    try {
      await mkdir(outDir, { recursive: true })
      await writeFile(
        scriptPath,
        [
          'import unreal',
          `print("IMPORT_FONT:${name}")`,
          `print("SOURCE:${input}")`,
          `print("PROJECT:${this.projectPath}")`
        ].join('\n'),
        'utf8'
      )

      await runCommand(this.executablePath, [this.projectPath, '-run=pythonscript', `-script=${scriptPath}`])
    } catch (error) {
      throw new ExternalToolError('font build failed')
    }

    return scriptPath
  }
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

export async function createFontAdapterFromEnvironment(): Promise<FontAdapter | undefined> {
  const tool = process.env.OPENCODE_LOC_FONT_TOOL

  if (!tool) {
    const autoEditorPath = await discoverUnrealEditorPath()
    const projectPath = process.env.OPENCODE_LOC_UNREAL_PROJECT

    if (autoEditorPath && projectPath) {
      return new UnrealEditorFontAdapter(autoEditorPath, projectPath)
    }

    return undefined
  }

  if (tool !== 'unreal-editor') {
    throw new ValidationError(`unsupported font tool: ${tool}`)
  }

  const executablePath = await discoverUnrealEditorPath()
  const projectPath = process.env.OPENCODE_LOC_UNREAL_PROJECT

  if (!executablePath || !projectPath) {
    return undefined
  }

  return new UnrealEditorFontAdapter(executablePath, projectPath)
}

export type { FontToolType }
