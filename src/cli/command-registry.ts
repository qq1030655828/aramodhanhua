import { runDoctor } from '../app/use-cases/doctor.js'
import { runExportStrings } from '../app/use-cases/export-strings.js'
import { runImportStrings } from '../app/use-cases/import-strings.js'
import { runInitProject } from '../app/use-cases/init-project.js'
import { runMergeStrings } from '../app/use-cases/merge-strings.js'
import { runBuildFont } from '../app/use-cases/build-font.js'
import { runPackWorkspace } from '../app/use-cases/pack-workspace.js'
import { runUnpackPak } from '../app/use-cases/unpack-pak.js'
import { ok } from '../core/output.js'
import { ValidationError } from '../core/errors.js'
import type { FontAdapter } from '../modules/font/external-font-adapter.js'
import type { PakAdapter } from '../adapters/pak/pak-adapter.js'
import { startUiServer } from '../ui/server.js'
import type { LocresAdapter } from '../adapters/locres/locres-adapter.js'

export type CommandDependencies = {
  pakAdapter?: PakAdapter
  fontAdapter?: FontAdapter
  locresAdapter: LocresAdapter
}

export type RegisteredCommand = {
  name: string
  run(rest: string[], dependencies: CommandDependencies): Promise<{
    exitCode: number
    stdout: string
    stderr: string
    keepAlive?: boolean
  }>
}

function valueOf(rest: string[], option: string) {
  const index = rest.indexOf(option)
  return index >= 0 ? rest[index + 1] : undefined
}

export const registeredCommands: RegisteredCommand[] = [
  {
    name: 'init',
    async run(rest) {
      const project = valueOf(rest, '--project')
      const dir = valueOf(rest, '--dir')

      if (!project) {
        throw new ValidationError('missing required option: --project')
      }

      const projectRoot = await runInitProject({ project, dir, cwd: process.cwd() })
      return ok('init', `created ${projectRoot}`)
    }
  },
  {
    name: 'export-strings',
    async run(rest, dependencies) {
      const target = valueOf(rest, '--target')
      const out = valueOf(rest, '--out')

      if (!target) {
        throw new ValidationError('missing required option: --target')
      }

      if (!out) {
        throw new ValidationError('missing required option: --out')
      }

      const output = await runExportStrings({ target, out }, dependencies.locresAdapter)
      return ok('export-strings', `exported ${output}`)
    }
  },
  {
    name: 'import-strings',
    async run(rest, dependencies) {
      const input = valueOf(rest, '--input')
      const target = valueOf(rest, '--target')
      const locresVersion = valueOf(rest, '--locres-version')

      const imported = await runImportStrings({ input, target, locresVersion }, dependencies.locresAdapter)
      return ok('import-strings', `imported ${imported}`)
    }
  },
  {
    name: 'merge-strings',
    async run(rest) {
      const base = valueOf(rest, '--base')
      const latest = valueOf(rest, '--latest')
      const out = valueOf(rest, '--out')

      const merged = await runMergeStrings({ base, latest, out })
      return ok('merge-strings', `merged ${merged}`)
    }
  },
  {
    name: 'build-font',
    async run(rest, dependencies) {
      const input = valueOf(rest, '--input')
      const name = valueOf(rest, '--name')
      const out = valueOf(rest, '--out')

      const manifestPath = await runBuildFont({ input, name, out }, dependencies.fontAdapter)
      return ok('build-font', `generated ${manifestPath}`)
    }
  },
  {
    name: 'unpack',
    async run(rest, dependencies) {
      const source = valueOf(rest, '--source')
      const dest = valueOf(rest, '--dest')

      const unpacked = await runUnpackPak({ source, dest }, dependencies.pakAdapter)
      return ok('unpack', `unpacked ${unpacked}`)
    }
  },
  {
    name: 'pack',
    async run(rest, dependencies) {
      const source = valueOf(rest, '--source')
      const out = valueOf(rest, '--out')

      const packed = await runPackWorkspace({ source, out }, dependencies.pakAdapter)
      return ok('pack', `packed ${packed}`)
    }
  },
  {
    name: 'doctor',
    async run() {
      const result = await runDoctor()
      return {
        exitCode: 0,
        stdout: JSON.stringify(result, null, 2),
        stderr: ''
      }
    }
  },
  {
    name: 'ui',
    async run(rest) {
      const portRaw = valueOf(rest, '--port')
      const port = portRaw ? Number(portRaw) : 4173

      if (!Number.isInteger(port) || port <= 0 || port > 65535) {
        throw new ValidationError(`invalid ui port: ${portRaw ?? ''}`.trim())
      }

      const server = await startUiServer(port)
      const url = `http://127.0.0.1:${server.port}`

      return {
        ...ok('ui', `started ${url}`),
        keepAlive: true
      }
    }
  }
]
