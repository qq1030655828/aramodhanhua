import { stat } from 'node:fs/promises'
import { delimiter } from 'node:path'
import { join } from 'node:path'

async function fileExists(path: string) {
  if (!path) {
    return false
  }

  try {
    const info = await stat(path)
    return info.isFile()
  } catch {
    return false
  }
}

export async function resolveExecutablePath(
  candidates: string[],
  envPath = process.env.PATH ?? ''
): Promise<string | undefined> {
  for (const candidate of candidates) {
    if (await fileExists(candidate)) {
      return candidate
    }
  }

  const pathDirs = envPath.split(delimiter).filter(Boolean)
  const executableNames = candidates
    .map((path) => path.replace(/^.*[\\/]/, ''))
    .filter(Boolean)

  for (const directory of pathDirs) {
    for (const candidate of executableNames) {
      const fullPath = join(directory, candidate)

      if (await fileExists(fullPath)) {
        return fullPath
      }
    }
  }

  return undefined
}

export async function discoverUnrealPakPath(): Promise<string | undefined> {
  return resolveExecutablePath([
    process.env.OPENCODE_LOC_UNREALPAK_PATH ?? '',
    'UnrealPak.exe',
    'UnrealPak'
  ])
}

export async function discoverRePakPath(): Promise<string | undefined> {
  return resolveExecutablePath([
    process.env.OPENCODE_LOC_REPAK_PATH ?? '',
    'repak.exe',
    'repak'
  ])
}

export async function discoverUnrealEditorPath(): Promise<string | undefined> {
  return resolveExecutablePath([
    process.env.OPENCODE_LOC_UNREAL_EDITOR_PATH ?? '',
    'UnrealEditor-Cmd.exe',
    'UnrealEditor-Cmd'
  ])
}
