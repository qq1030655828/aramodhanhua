#!/usr/bin/env node
import { parseArgv } from './parse-argv.js'
import { runCli } from './run-cli.js'

const parsed = parseArgv(process.argv.slice(2))
const result = await runCli(parsed)

if (result.stdout) {
  process.stdout.write(`${result.stdout}\n`)
}

if (result.stderr) {
  process.stderr.write(`${result.stderr}\n`)
}

if (!result.keepAlive) {
  process.exit(result.exitCode)
}
