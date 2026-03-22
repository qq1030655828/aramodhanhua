export type ParsedArgv = {
  argv: string[]
}

export function parseArgv(argv: string[]): ParsedArgv {
  return { argv }
}
