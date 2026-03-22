import { parseArgv } from '../../src/cli/parse-argv.js'
import { runCli } from '../../src/cli/run-cli.js'

export async function executeCli(argv: string[]) {
  return runCli(parseArgv(argv))
}
