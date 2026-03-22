export interface PakAdapter {
  pack(source: string, out: string): Promise<void>
  unpack(source: string, dest: string): Promise<void>
}
