import { Buffer } from 'buffer';

export interface ZipEntryInput {
    name: string;
    data: Uint8Array | Buffer;
}

export interface ZipEntryOutput {
    name: string;
    data: Buffer;
}

// Precomputed IEEE 802.3 CRC32 lookup table
const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

export const computeCrc32 = (data: Uint8Array): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
        crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
};

/**
 * Creates a standards-compliant ZIP archive (STORE method, compatible with Windows/macOS/Linux/Android)
 * in pure TypeScript without native dependencies.
 */
export const createZipArchive = (entries: ZipEntryInput[]): Buffer => {
    const localParts: Buffer[] = [];
    const centralParts: Buffer[] = [];
    let localOffset = 0;

    for (const entry of entries) {
        const nameBuf = Buffer.from(entry.name, 'utf8');
        const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
        const crc = computeCrc32(dataBuf);
        const size = dataBuf.length;

        // Local file header (30 bytes + filename)
        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0); // Signature
        localHeader.writeUInt16LE(20, 4); // Version needed
        localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
        localHeader.writeUInt16LE(0, 8); // Compression method 0 = STORE
        localHeader.writeUInt16LE(0, 10); // Mod time
        localHeader.writeUInt16LE(0, 12); // Mod date
        localHeader.writeUInt32LE(crc, 14);
        localHeader.writeUInt32LE(size, 18); // Compressed size
        localHeader.writeUInt32LE(size, 22); // Uncompressed size
        localHeader.writeUInt16LE(nameBuf.length, 26);
        localHeader.writeUInt16LE(0, 28); // Extra length

        localParts.push(localHeader, nameBuf, dataBuf);

        // Central directory header (46 bytes + filename)
        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0); // Signature
        centralHeader.writeUInt16LE(20, 4); // Version made by
        centralHeader.writeUInt16LE(20, 6); // Version needed
        centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
        centralHeader.writeUInt16LE(0, 10); // STORE
        centralHeader.writeUInt16LE(0, 12);
        centralHeader.writeUInt16LE(0, 14);
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(size, 20);
        centralHeader.writeUInt32LE(size, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt16LE(0, 30); // Extra length
        centralHeader.writeUInt16LE(0, 32); // Comment length
        centralHeader.writeUInt16LE(0, 34); // Disk start
        centralHeader.writeUInt16LE(0, 36); // Internal attrs
        centralHeader.writeUInt32LE(0, 38); // External attrs
        centralHeader.writeUInt32LE(localOffset, 42);

        centralParts.push(centralHeader, nameBuf);
        localOffset += 30 + nameBuf.length + size;
    }

    const centralDirBuf = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // End of central directory signature
    eocd.writeUInt16LE(0, 4); // Disk number
    eocd.writeUInt16LE(0, 6); // Start disk
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(centralDirBuf.length, 12);
    eocd.writeUInt32LE(localOffset, 16);
    eocd.writeUInt16LE(0, 20); // Comment length

    return Buffer.concat([...localParts, centralDirBuf, eocd]);
};

/**
 * Extracts STORE-compressed entries from a ZIP buffer created by `createZipArchive`.
 */
export const readZipArchive = (zipData: Buffer): ZipEntryOutput[] => {
    const entries: ZipEntryOutput[] = [];
    let offset = 0;

    while (offset + 30 <= zipData.length) {
        const sig = zipData.readUInt32LE(offset);
        if (sig !== 0x04034b50) {
            break;
        }
        const method = zipData.readUInt16LE(offset + 8);
        const compressedSize = zipData.readUInt32LE(offset + 18);
        const nameLen = zipData.readUInt16LE(offset + 26);
        const extraLen = zipData.readUInt16LE(offset + 28);

        const nameStart = offset + 30;
        const dataStart = nameStart + nameLen + extraLen;
        const dataEnd = dataStart + compressedSize;
        if (dataEnd > zipData.length) break;

        if (method === 0) {
            const name = zipData.toString('utf8', nameStart, nameStart + nameLen);
            const data = Buffer.from(zipData.subarray(dataStart, dataEnd));
            entries.push({ name, data });
        }

        offset = dataEnd;
    }

    return entries;
};
