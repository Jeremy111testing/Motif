function readEbmlVint(bytes, offset, keepMarker) {
  const first = bytes[offset];
  if (first === undefined) return null;
  let mask = 0x80;
  let length = 1;
  while (length <= 8 && (first & mask) === 0) {
    mask >>= 1;
    length += 1;
  }
  if (length > 8 || offset + length > bytes.length) return null;
  let value = keepMarker ? first : first & (mask - 1);
  for (let i = 1; i < length; i++) value = value * 256 + bytes[offset + i];
  return { length, value };
}

function readAscii(bytes, start, end) {
  return String.fromCharCode(...bytes.slice(start, end)).replace(/\0/g, '');
}

function readUnsigned(bytes, start, end) {
  let value = 0;
  for (let i = start; i < end; i++) value = value * 256 + bytes[i];
  return value;
}

function readFloat(bytes, start, end) {
  const view = new DataView(bytes.buffer, bytes.byteOffset + start, end - start);
  if (end - start === 4) return view.getFloat32(0, false);
  if (end - start === 8) return view.getFloat64(0, false);
  return null;
}

export function inspectWebM(buffer) {
  const bytes = new Uint8Array(buffer);
  const meta = {
    container: 'webm',
    bytes: bytes.length,
    videoCodec: null,
    audioCodec: null,
    width: null,
    height: null,
    durationSeconds: null,
  };
  let timecodeScale = 1_000_000;
  let currentTrackType = null;

  function walk(start, end, depth) {
    let offset = start;
    while (offset < end && depth < 8) {
      const id = readEbmlVint(bytes, offset, true);
      if (!id) return;
      offset += id.length;
      const size = readEbmlVint(bytes, offset, false);
      if (!size) return;
      offset += size.length;
      const dataStart = offset;
      const dataEnd = Math.min(end, dataStart + size.value);

      if (id.value === 0xae) currentTrackType = null;
      if (id.value === 0x83) currentTrackType = readUnsigned(bytes, dataStart, dataEnd);
      if (id.value === 0x86 && currentTrackType === 1) meta.videoCodec = readAscii(bytes, dataStart, dataEnd);
      if (id.value === 0x86 && currentTrackType === 2) meta.audioCodec = readAscii(bytes, dataStart, dataEnd);
      if (id.value === 0xb0 && currentTrackType === 1) meta.width = readUnsigned(bytes, dataStart, dataEnd);
      if (id.value === 0xba && currentTrackType === 1) meta.height = readUnsigned(bytes, dataStart, dataEnd);
      if (id.value === 0x2ad7b1) timecodeScale = readUnsigned(bytes, dataStart, dataEnd);
      if (id.value === 0x4489) {
        const duration = readFloat(bytes, dataStart, dataEnd);
        meta.durationSeconds = duration === null ? null : (duration * timecodeScale) / 1_000_000_000;
      }

      const isContainer = [
        0x18538067, 0x1549a966, 0x1654ae6b, 0xae, 0xe0,
      ].includes(id.value);
      if (isContainer) walk(dataStart, dataEnd, depth + 1);
      offset = dataEnd;
    }
  }

  walk(0, bytes.length, 0);
  return meta;
}

function readU32(bytes, offset) {
  return (
    bytes[offset] * 0x1000000 +
    ((bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3])
  );
}

function readU16(bytes, offset) {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readU64(bytes, offset) {
  const high = readU32(bytes, offset);
  const low = readU32(bytes, offset + 4);
  return high * 0x100000000 + low;
}

function boxType(bytes, offset) {
  return readAscii(bytes, offset + 4, offset + 8);
}

export function inspectMp4(buffer) {
  const bytes = new Uint8Array(buffer);
  const meta = {
    container: 'mp4',
    bytes: bytes.length,
    videoCodec: null,
    audioCodec: null,
    width: null,
    height: null,
    durationSeconds: null,
  };

  function parseBoxes(start, end, depth) {
    let offset = start;
    while (offset + 8 <= end && depth < 8) {
      let size = readU32(bytes, offset);
      const type = boxType(bytes, offset);
      let header = 8;
      if (size === 1 && offset + 16 <= end) {
        size = readU64(bytes, offset + 8);
        header = 16;
      }
      if (size < header || offset + size > end) return;
      const dataStart = offset + header;
      const dataEnd = offset + size;

      if (type === 'mvhd') {
        const version = bytes[dataStart];
        const timescaleOffset = version === 1 ? dataStart + 20 : dataStart + 12;
        const durationOffset = version === 1 ? dataStart + 24 : dataStart + 16;
        const timescale = readU32(bytes, timescaleOffset);
        const duration = version === 1 ? readU64(bytes, durationOffset) : readU32(bytes, durationOffset);
        if (timescale > 0) meta.durationSeconds = duration / timescale;
      }

      if (type === 'stsd') {
        let entryOffset = dataStart + 8;
        const entryCount = readU32(bytes, dataStart + 4);
        for (let i = 0; i < entryCount && entryOffset + 8 <= dataEnd; i++) {
          const entrySize = readU32(bytes, entryOffset);
          const entryType = boxType(bytes, entryOffset);
          if (entrySize < 8 || entryOffset + entrySize > dataEnd) break;
          if (entryType.startsWith('avc') || entryType.startsWith('hvc') || entryType.startsWith('vp')) {
            meta.videoCodec = entryType;
            meta.width = readU16(bytes, entryOffset + 32);
            meta.height = readU16(bytes, entryOffset + 34);
          }
          if (entryType === 'mp4a' || entryType === 'Opus') meta.audioCodec = entryType;
          entryOffset += entrySize;
        }
      }

      if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(type)) {
        parseBoxes(dataStart, dataEnd, depth + 1);
      }
      offset += size;
    }
  }

  parseBoxes(0, bytes.length, 0);
  return meta;
}

export function inspectVideoArtifact(format, buffer) {
  if (format === 'webm') return inspectWebM(buffer);
  if (format === 'mp4') return inspectMp4(buffer);
  throw new Error(`Cannot inspect unsupported video format: ${format}`);
}
