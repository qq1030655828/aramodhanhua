import type { PakAdapter } from '../../src/adapters/pak/pak-adapter.js'
import { parseArgv } from '../../src/cli/parse-argv.js'
import { runCli } from '../../src/cli/run-cli.js'

export async function executeCliWithPakAdapter(argv: string[], adapter: PakAdapter) {
  return runCli(parseArgv(argv), { pakAdapter: adapter })
}
