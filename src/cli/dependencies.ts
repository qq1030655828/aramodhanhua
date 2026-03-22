import { DefaultLocresAdapter } from '../adapters/locres/default-locres-adapter.js'
import type { LocresAdapter } from '../adapters/locres/locres-adapter.js'
import type { PakAdapter } from '../adapters/pak/pak-adapter.js'
import type { FontAdapter } from '../modules/font/external-font-adapter.js'
import { createFontAdapterFromEnvironment } from '../modules/font/external-font-adapter.js'
import { createPakAdapterFromEnvironment } from '../modules/pak/external-pak-adapter.js'

export type CliDependencies = {
  pakAdapter?: PakAdapter
  fontAdapter?: FontAdapter
  locresAdapter: LocresAdapter
}

export async function createCliDependencies(
  overrides: Partial<CliDependencies> = {}
): Promise<CliDependencies> {
  return {
    pakAdapter: overrides.pakAdapter ?? (await createPakAdapterFromEnvironment()),
    fontAdapter: overrides.fontAdapter ?? (await createFontAdapterFromEnvironment()),
    locresAdapter: overrides.locresAdapter ?? new DefaultLocresAdapter()
  }
}
