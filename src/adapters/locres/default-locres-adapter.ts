import { readLocresEntries, writeLocresEntries } from '../../modules/localization/locres-reader.js'
import type { LocresAdapter, LocresEntry, LocresVersion } from './locres-adapter.js'

export class DefaultLocresAdapter implements LocresAdapter {
  readEntries(buffer: Buffer): LocresEntry[] {
    return readLocresEntries(buffer)
  }

  writeEntries(entries: LocresEntry[], version: LocresVersion = 0): Buffer {
    return writeLocresEntries(entries, version)
  }
}
