import { ValidationError } from '../../core/errors.js'

const LOCRES_MAGIC = Buffer.from([
  0x0e, 0x14, 0x74, 0x75, 0x67, 0x4a, 0x03, 0xfc, 0x4a, 0x15, 0x90, 0x9d, 0xc3, 0x37, 0x7f, 0x1b
])

type LocresEntry = {
  namespace: string
  key: string
  value: string
}

type LocresVersion = 0 | 1 | 2 | 3

class BufferReader {
  private offset = 0

  constructor(private readonly buffer: Buffer) {}

  get position() {
    return this.offset
  }

  set position(value: number) {
    if (value < 0 || value > this.buffer.length) {
      throw new ValidationError('invalid locres offset')
    }

    this.offset = value
  }

  readBytes(length: number) {
    if (this.offset + length > this.buffer.length) {
      throw new ValidationError('invalid locres layout')
    }

    const slice = this.buffer.subarray(this.offset, this.offset + length)
    this.offset += length
    return slice
  }

  readInt32() {
    const value = this.buffer.readInt32LE(this.offset)
    this.offset += 4
    return value
  }

  readUInt32() {
    const value = this.buffer.readUInt32LE(this.offset)
    this.offset += 4
    return value
  }

  readInt64() {
    const value = Number(this.buffer.readBigInt64LE(this.offset))
    this.offset += 8
    return value
  }

  readUnrealString() {
    const length = this.readInt32()

    if (length === 0) {
      return ''
    }

    if (length > 0) {
      const bytes = this.readBytes(length)
      return bytes.toString('utf8').replace(/\0+$/, '')
    }

    const bytes = this.readBytes(Math.abs(length) * 2)
    return bytes.toString('utf16le').replace(/\0+$/, '')
  }
}

function readStringTable(reader: BufferReader, version: number) {
  const offset = reader.readInt64()
  const returnPosition = reader.position

  reader.position = offset
  const stringCount = reader.readInt32()
  const strings: string[] = []

  for (let index = 0; index < stringCount; index += 1) {
    strings.push(reader.readUnrealString())

    if (version >= 2) {
      reader.readInt32()
    }
  }

  reader.position = returnPosition
  return strings
}

export function readLocresEntries(buffer: Buffer): LocresEntry[] {
  const reader = new BufferReader(buffer)
  const magic = reader.readBytes(16)

  let version = 0
  let strings: string[] | null = null

  if (magic.equals(LOCRES_MAGIC)) {
    version = reader.readBytes(1)[0] ?? -1

    if (version < 0 || version > 3) {
      throw new ValidationError(`unsupported locres version: ${version}`)
    }

    if (version >= 1) {
      strings = readStringTable(reader, version)
    }

    if (version >= 2) {
      reader.readInt32()
    }
  } else {
    version = 0
    reader.position = 0
  }

  const namespaceCount = reader.readInt32()

  if (namespaceCount < 0) {
    throw new ValidationError('invalid locres namespace count')
  }

  const entries: LocresEntry[] = []

  for (let namespaceIndex = 0; namespaceIndex < namespaceCount; namespaceIndex += 1) {
    if (version >= 2) {
      reader.readUInt32()
    }

    const namespace = reader.readUnrealString()
    const keyCount = reader.readInt32()

    if (keyCount < 0) {
      throw new ValidationError('invalid locres key count')
    }

    for (let keyIndex = 0; keyIndex < keyCount; keyIndex += 1) {
      if (version >= 2) {
        reader.readUInt32()
      }

      const key = reader.readUnrealString()
      reader.readUInt32()

      const value =
        version >= 1
          ? (() => {
              const stringIndex = reader.readInt32()

              if (!strings || stringIndex < 0 || stringIndex >= strings.length) {
                throw new ValidationError(`invalid locres string index: ${stringIndex}`)
              }

              return strings[stringIndex]
            })()
          : reader.readUnrealString()

      entries.push({ namespace, key, value })
    }
  }

  return entries
}

function writeInt32(value: number) {
  const buffer = Buffer.alloc(4)
  buffer.writeInt32LE(value, 0)
  return buffer
}

function writeUInt32(value: number) {
  const buffer = Buffer.alloc(4)
  buffer.writeUInt32LE(value, 0)
  return buffer
}

function writeInt64(value: number) {
  const buffer = Buffer.alloc(8)
  buffer.writeBigInt64LE(BigInt(value), 0)
  return buffer
}

function writeUnrealString(value: string) {
  if (value === '') {
    return writeInt32(0)
  }

  const encoded = Buffer.from(`${value}\0`, 'utf16le')
  return Buffer.concat([writeInt32(-(encoded.length / 2)), encoded])
}

function groupByNamespace(entries: LocresEntry[]) {
  const namespaces = new Map<string, Array<{ key: string; value: string }>>()

  for (const entry of entries) {
    const values = namespaces.get(entry.namespace) ?? []
    values.push({ key: entry.key, value: entry.value })
    namespaces.set(entry.namespace, values)
  }

  return namespaces
}

export function writeLocresEntries(entries: LocresEntry[], version: LocresVersion = 0): Buffer {
  if (version < 0 || version > 3) {
    throw new ValidationError(`unsupported locres version: ${version}`)
  }

  const namespaces = groupByNamespace(entries)

  if (version === 0) {
    const parts: Buffer[] = [writeInt32(namespaces.size)]

    for (const [namespace, values] of namespaces) {
      parts.push(writeUnrealString(namespace))
      parts.push(writeInt32(values.length))

      for (const value of values) {
        parts.push(writeUnrealString(value.key))
        parts.push(writeUInt32(0))
        parts.push(writeUnrealString(value.value))
      }
    }

    return Buffer.concat(parts)
  }

  const uniqueStrings = [...new Set(entries.map((entry) => entry.value))]
  const stringIndex = new Map(uniqueStrings.map((value, index) => [value, index]))
  const parts: Buffer[] = [LOCRES_MAGIC, Buffer.from([version]), writeInt64(0)]

  if (version >= 2) {
    parts.push(writeInt32(entries.length))
  }

  parts.push(writeInt32(namespaces.size))

  for (const [namespace, values] of namespaces) {
    if (version >= 2) {
      parts.push(writeUInt32(0))
    }

    parts.push(writeUnrealString(namespace))
    parts.push(writeInt32(values.length))

    for (const value of values) {
      if (version >= 2) {
        parts.push(writeUInt32(0))
      }

      parts.push(writeUnrealString(value.key))
      parts.push(writeUInt32(0))
      parts.push(writeInt32(stringIndex.get(value.value) ?? -1))
    }
  }

  const prefix = Buffer.concat(parts)
  const stringTableOffset = prefix.length
  const stringTableParts: Buffer[] = [writeInt32(uniqueStrings.length)]

  for (const value of uniqueStrings) {
    stringTableParts.push(writeUnrealString(value))

    if (version >= 2) {
      stringTableParts.push(writeInt32(entries.filter((entry) => entry.value === value).length))
    }
  }

  const result = Buffer.concat([...parts, ...stringTableParts])
  writeInt64(stringTableOffset).copy(result, 17)
  return result
}
