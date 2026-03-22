export type LocresEntry = {
  namespace: string
  key: string
  value: string
}

export type LocresVersion = 0 | 1 | 2 | 3

export interface LocresAdapter {
  readEntries(buffer: Buffer): LocresEntry[]
  writeEntries(entries: LocresEntry[], version?: LocresVersion): Buffer
}
