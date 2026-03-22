import { createServer } from 'node:http'

import { runBuildFont } from '../app/use-cases/build-font.js'
import { runDoctor } from '../app/use-cases/doctor.js'
import { runExportStrings } from '../app/use-cases/export-strings.js'
import { runImportStrings } from '../app/use-cases/import-strings.js'
import { runMergeStrings } from '../app/use-cases/merge-strings.js'
import { runPackWorkspace } from '../app/use-cases/pack-workspace.js'
import { runUnpackPak } from '../app/use-cases/unpack-pak.js'
import { toExitCode } from '../core/exit-codes.js'
import {
  ExternalToolError,
  FileSystemError,
  NotImplementedError,
  ValidationError
} from '../core/errors.js'
import { createFontAdapterFromEnvironment } from '../modules/font/external-font-adapter.js'
import { createPakAdapterFromEnvironment } from '../modules/pak/external-pak-adapter.js'
import { renderUiPage } from './page.js'

type UiResult = {
  ok: boolean
  exitCode: number
  data?: unknown
  error?: { code: string; message: string }
}

function normalizeError(error: unknown) {
  const appError =
    error instanceof ValidationError ||
    error instanceof NotImplementedError ||
    error instanceof ExternalToolError ||
    error instanceof FileSystemError
      ? error
      : new ValidationError('unknown error')

  return {
    ok: false,
    exitCode: toExitCode(appError),
    error: {
      code: appError.code,
      message: appError.message
    }
  } satisfies UiResult
}

async function readJson(req: import('node:http').IncomingMessage) {
  const chunks: Buffer[] = []

  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk))
  }

  const text = Buffer.concat(chunks).toString('utf8')
  return text ? (JSON.parse(text) as Record<string, string>) : {}
}

export async function startUiServer(port = 4173): Promise<{ port: number }> {
  const pakAdapter = await createPakAdapterFromEnvironment()
  const fontAdapter = await createFontAdapterFromEnvironment()

  const server = createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(renderUiPage(port))
        return
      }

      if (req.method === 'POST' && req.url?.startsWith('/api/')) {
        const body = await readJson(req)
        const endpoint = req.url.replace('/api/', '')

        const data =
          endpoint === 'doctor'
            ? await runDoctor()
            : endpoint === 'export-strings'
              ? await runExportStrings({ target: body.target, out: body.out })
              : endpoint === 'import-strings'
                ? await runImportStrings({
                    input: body.input,
                    target: body.target,
                    locresVersion: body.locresVersion
                  })
                : endpoint === 'merge-strings'
                  ? await runMergeStrings({ base: body.base, latest: body.latest, out: body.out })
                  : endpoint === 'build-font'
                    ? await runBuildFont(
                        { input: body.input, name: body.name, out: body.out },
                        fontAdapter
                      )
                    : endpoint === 'pack'
                      ? await runPackWorkspace({ source: body.source, out: body.out }, pakAdapter)
                      : endpoint === 'unpack'
                        ? await runUnpackPak({ source: body.source, dest: body.dest }, pakAdapter)
                        : (() => {
                            throw new ValidationError(`unknown ui endpoint: ${endpoint}`)
                          })()

        const payload: UiResult = { ok: true, exitCode: 0, data }
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(JSON.stringify(payload))
        return
      }

      res.statusCode = 404
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ ok: false, exitCode: 1, error: { code: 'NOT_FOUND', message: 'not found' } }))
    } catch (error) {
      const payload = normalizeError(error)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(payload))
    }
  })

  await new Promise<void>((resolvePromise, reject) => {
    const onError = (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        reject(new ValidationError(`ui port is already in use: ${port}`))
        return
      }

      reject(new ValidationError(error.message))
    }

    server.once('error', onError)
    server.listen(port, '127.0.0.1', () => {
      server.off('error', onError)
      resolvePromise()
    })
  })

  return { port }
}
