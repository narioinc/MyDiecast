import RNFS from 'react-native-fs';
import decodeJpeg from 'jpeg-js';
import { Buffer } from 'buffer';
import TextRecognition from '@react-native-ml-kit/text-recognition';

// Ensure globalThis.Buffer exists in Hermes for jpeg-js encoder
if (typeof (globalThis as any).Buffer === 'undefined') {
    (globalThis as any).Buffer = Buffer;
}

export interface NormalizedCropRect {
    /** Left offset in [0..1] */
    x: number;
    /** Top offset in [0..1] */
    y: number;
    /** Width in [0..1] */
    width: number;
    /** Height in [0..1] */
    height: number;
}

export interface AutoCropAnalysis {
    /** Normalized upright image URI (rotated if needed so UI and pixel crop match 1:1) */
    uprightImageUri: string;
    imageWidth: number;
    imageHeight: number;
    suggestedRect: NormalizedCropRect;
}

/**
 * Reads EXIF Orientation tag (0x0112) from raw JPEG bytes if present.
 * Returns 1 (normal), 3 (180 deg), 6 (90 deg CW), or 8 (270 deg CW).
 */
export const readJpegExifOrientation = (buf: Buffer): number => {
    try {
        if (buf.length < 12 || buf[0] !== 0xff || buf[1] !== 0xd8) return 1;
        let offset = 2;
        while (offset + 4 < buf.length) {
            if (buf[offset] !== 0xff) break;
            const marker = buf[offset + 1];
            const segLength = buf.readUInt16BE(offset + 2);
            if (segLength < 2) break;

            // APP1 marker (0xFFE1) with "Exif\0\0"
            if (
                marker === 0xe1 &&
                offset + 10 < buf.length &&
                buf.toString('ascii', offset + 4, offset + 8) === 'Exif'
            ) {
                const tiffStart = offset + 10;
                if (tiffStart + 8 >= buf.length) return 1;
                const littleEndian = buf.toString('ascii', tiffStart, tiffStart + 2) === 'II';
                const readU16 = (pos: number) =>
                    littleEndian ? buf.readUInt16LE(pos) : buf.readUInt16BE(pos);
                const readU32 = (pos: number) =>
                    littleEndian ? buf.readUInt32LE(pos) : buf.readUInt32BE(pos);

                const ifdOffset = tiffStart + readU32(tiffStart + 4);
                if (ifdOffset + 2 >= buf.length) return 1;
                const numEntries = readU16(ifdOffset);
                for (let i = 0; i < numEntries; i++) {
                    const entryOffset = ifdOffset + 2 + i * 12;
                    if (entryOffset + 10 >= buf.length) break;
                    const tag = readU16(entryOffset);
                    if (tag === 0x0112) {
                        return readU16(entryOffset + 8);
                    }
                }
                return 1;
            }
            offset += 2 + segLength;
        }
    } catch {
        // Ignore malformed EXIF
    }
    return 1;
};

/**
 * Rotates RGBA pixel buffer according to EXIF orientation so pixels are upright (Orientation = 1).
 */
export const orientRgbaPixels = (
    data: Uint8Array,
    width: number,
    height: number,
    orientation: number
): { data: Uint8Array; width: number; height: number } => {
    if (orientation === 6) {
        // 90 degrees clockwise -> newWidth = height, newHeight = width
        const newW = height;
        const newH = width;
        const out = new Uint8Array(newW * newH * 4);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const srcIdx = (y * width + x) * 4;
                const dstX = height - 1 - y;
                const dstY = x;
                const dstIdx = (dstY * newW + dstX) * 4;
                out[dstIdx] = data[srcIdx];
                out[dstIdx + 1] = data[srcIdx + 1];
                out[dstIdx + 2] = data[srcIdx + 2];
                out[dstIdx + 3] = data[srcIdx + 3];
            }
        }
        return { data: out, width: newW, height: newH };
    }

    if (orientation === 8) {
        // 270 degrees clockwise (90 CCW)
        const newW = height;
        const newH = width;
        const out = new Uint8Array(newW * newH * 4);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const srcIdx = (y * width + x) * 4;
                const dstX = y;
                const dstY = width - 1 - x;
                const dstIdx = (dstY * newW + dstX) * 4;
                out[dstIdx] = data[srcIdx];
                out[dstIdx + 1] = data[srcIdx + 1];
                out[dstIdx + 2] = data[srcIdx + 2];
                out[dstIdx + 3] = data[srcIdx + 3];
            }
        }
        return { data: out, width: newW, height: newH };
    }

    if (orientation === 3) {
        // 180 degrees
        const out = new Uint8Array(width * height * 4);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const srcIdx = (y * width + x) * 4;
                const dstIdx = ((height - 1 - y) * width + (width - 1 - x)) * 4;
                out[dstIdx] = data[srcIdx];
                out[dstIdx + 1] = data[srcIdx + 1];
                out[dstIdx + 2] = data[srcIdx + 2];
                out[dstIdx + 3] = data[srcIdx + 3];
            }
        }
        return { data: out, width, height };
    }

    return { data, width, height };
};

/**
 * Computes a foreground / edge salience bounding box on an RGBA image to locate
 * the diecast box art or car against a table/shelf/hand background.
 */
export const computeVisualForegroundBox = (
    data: Uint8Array,
    width: number,
    height: number
): NormalizedCropRect => {
    const GRID = 80;
    const gridR = new Float32Array(GRID * GRID);
    const gridG = new Float32Array(GRID * GRID);
    const gridB = new Float32Array(GRID * GRID);

    for (let gy = 0; gy < GRID; gy++) {
        const py = Math.min(height - 1, Math.floor(((gy + 0.5) / GRID) * height));
        for (let gx = 0; gx < GRID; gx++) {
            const px = Math.min(width - 1, Math.floor(((gx + 0.5) / GRID) * width));
            const off = (py * width + px) * 4;
            const idx = gy * GRID + gx;
            gridR[idx] = data[off];
            gridG[idx] = data[off + 1];
            gridB[idx] = data[off + 2];
        }
    }

    // Estimate background color from outer 4-cell border frame
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let borderCount = 0;
    const BORDER = 4;

    for (let gy = 0; gy < GRID; gy++) {
        for (let gx = 0; gx < GRID; gx++) {
            if (gx < BORDER || gx >= GRID - BORDER || gy < BORDER || gy >= GRID - BORDER) {
                const idx = gy * GRID + gx;
                bgR += gridR[idx];
                bgG += gridG[idx];
                bgB += gridB[idx];
                borderCount++;
            }
        }
    }
    bgR /= Math.max(1, borderCount);
    bgG /= Math.max(1, borderCount);
    bgB /= Math.max(1, borderCount);

    // Compute border color variance so uniform vs textured tables adapt automatically
    let borderDiffSum = 0;
    for (let gy = 0; gy < GRID; gy++) {
        for (let gx = 0; gx < GRID; gx++) {
            if (gx < BORDER || gx >= GRID - BORDER || gy < BORDER || gy >= GRID - BORDER) {
                const idx = gy * GRID + gx;
                borderDiffSum +=
                    Math.abs(gridR[idx] - bgR) +
                    Math.abs(gridG[idx] - bgG) +
                    Math.abs(gridB[idx] - bgB);
            }
        }
    }
    const avgBorderDiff = borderDiffSum / Math.max(1, borderCount);

    // Per-cell foreground salience = color difference from border + local gradient contrast
    const rawSalience = new Float32Array(GRID * GRID);
    let maxSalience = 0.001;

    for (let gy = 1; gy < GRID - 1; gy++) {
        for (let gx = 1; gx < GRID - 1; gx++) {
            const idx = gy * GRID + gx;
            const colorDiff = Math.max(
                0,
                Math.abs(gridR[idx] - bgR) +
                    Math.abs(gridG[idx] - bgG) +
                    Math.abs(gridB[idx] - bgB) -
                    avgBorderDiff * 1.15
            );

            const gradX =
                Math.abs(gridR[idx + 1] - gridR[idx - 1]) +
                Math.abs(gridG[idx + 1] - gridG[idx - 1]) +
                Math.abs(gridB[idx + 1] - gridB[idx - 1]);
            const gradY =
                Math.abs(gridR[idx + GRID] - gridR[idx - GRID]) +
                Math.abs(gridG[idx + GRID] - gridG[idx - GRID]) +
                Math.abs(gridB[idx + GRID] - gridB[idx - GRID]);
            const edgeEnergy = (gradX + gradY) * 0.45;

            // Slight center prior so central subject beats peripheral background clutter
            const dx = (gx / GRID - 0.5) * 2;
            const dy = (gy / GRID - 0.5) * 2;
            const centerWeight = Math.max(0.55, 1.0 - 0.25 * (dx * dx + dy * dy));

            const score = (colorDiff * 0.65 + edgeEnergy * 0.35) * centerWeight;
            rawSalience[idx] = score;
            if (score > maxSalience) maxSalience = score;
        }
    }

    // 3x3 smoothing pass to suppress isolated noise
    const smooth = new Float32Array(GRID * GRID);
    let activeCount = 0;
    const cellThreshold = maxSalience * 0.24;

    for (let gy = 1; gy < GRID - 1; gy++) {
        for (let gx = 1; gx < GRID - 1; gx++) {
            let sum = 0;
            for (let ky = -1; ky <= 1; ky++) {
                for (let kx = -1; kx <= 1; kx++) {
                    sum += rawSalience[(gy + ky) * GRID + (gx + kx)];
                }
            }
            const val = sum / 9;
            smooth[gy * GRID + gx] = val;
            if (val >= cellThreshold) activeCount++;
        }
    }

    // Fallback to clean centered 84% box if scene has virtually uniform contrast
    if (activeCount < 16 || activeCount > GRID * GRID * 0.85) {
        return { x: 0.08, y: 0.12, width: 0.84, height: 0.76 };
    }

    // Find row/column bounds where active foreground cells concentrate
    const rowEnergy = new Float32Array(GRID);
    const colEnergy = new Float32Array(GRID);
    let maxRowE = 0.001;
    let maxColE = 0.001;

    for (let gy = 1; gy < GRID - 1; gy++) {
        for (let gx = 1; gx < GRID - 1; gx++) {
            const v = smooth[gy * GRID + gx];
            if (v >= cellThreshold) {
                rowEnergy[gy] += v;
                colEnergy[gx] += v;
            }
        }
        if (rowEnergy[gy] > maxRowE) maxRowE = rowEnergy[gy];
    }
    for (let gx = 1; gx < GRID - 1; gx++) {
        if (colEnergy[gx] > maxColE) maxColE = colEnergy[gx];
    }

    let minY = 0;
    let maxY = GRID - 1;
    let minX = 0;
    let maxX = GRID - 1;

    while (minY < GRID - 1 && rowEnergy[minY] < maxRowE * 0.15) minY++;
    while (maxY > minY && rowEnergy[maxY] < maxRowE * 0.15) maxY--;
    while (minX < GRID - 1 && colEnergy[minX] < maxColE * 0.15) minX++;
    while (maxX > minX && colEnergy[maxX] < maxColE * 0.15) maxX--;

    const pad = 0.045;
    const x0 = Math.max(0.02, minX / GRID - pad);
    const y0 = Math.max(0.02, minY / GRID - pad);
    const x1 = Math.min(0.98, (maxX + 1) / GRID + pad);
    const y1 = Math.min(0.98, (maxY + 1) / GRID + pad);

    const wNorm = Math.max(0.2, x1 - x0);
    const hNorm = Math.max(0.2, y1 - y0);

    return {
        x: Number(x0.toFixed(4)),
        y: Number(y0.toFixed(4)),
        width: Number(Math.min(1 - x0, wNorm).toFixed(4)),
        height: Number(Math.min(1 - y0, hNorm).toFixed(4)),
    };
};

/**
 * Analyzes a captured photo on-device to:
 * 1. Normalize EXIF rotation so displayed image and cropped pixels match 1:1
 * 2. Auto-detect the diecast box / car crop bounds using foreground/edge salience + ML Kit text block union
 */
export const detectDiecastAutoCrop = async (rawImageUri: string): Promise<AutoCropAnalysis> => {
    const cleanPath = rawImageUri.replace(/^file:\/\//, '');
    const base64 = await RNFS.readFile(cleanPath, 'base64');
    const jpegBuf = Buffer.from(base64, 'base64');

    const orientation = readJpegExifOrientation(jpegBuf);
    const decoded = decodeJpeg.decode(jpegBuf, { useTArray: true });
    const upright = orientRgbaPixels(
        decoded.data,
        decoded.width,
        decoded.height,
        orientation
    );

    // If original JPEG had non-1 EXIF orientation, write upright JPEG once so <Image> and pixel crop coordinates match identically
    let uprightUri = rawImageUri.startsWith('file://') ? rawImageUri : `file://${rawImageUri}`;
    if (orientation !== 1) {
        const encodedUpright = decodeJpeg.encode(
            {
                data: upright.data,
                width: upright.width,
                height: upright.height,
            },
            92
        );
        const uprightPath = `${RNFS.TemporaryDirectoryPath}/upright_${Date.now()}.jpg`;
        await RNFS.writeFile(
            uprightPath,
            Buffer.from(encodedUpright.data).toString('base64'),
            'base64'
        );
        uprightUri = `file://${uprightPath}`;
    }

    let rect = computeVisualForegroundBox(upright.data, upright.width, upright.height);

    // Also union with ML Kit text bounding boxes so box-art headers/SKUs are never clipped
    try {
        const ocr = await TextRecognition.recognize(uprightUri);
        if (ocr && Array.isArray(ocr.blocks) && ocr.blocks.length > 0 && upright.width > 0 && upright.height > 0) {
            let tMinX = 1;
            let tMinY = 1;
            let tMaxX = 0;
            let tMaxY = 0;
            let hasFrames = false;

            for (const block of ocr.blocks) {
                if (!block.frame) continue;
                const bx0 = block.frame.left / upright.width;
                const by0 = block.frame.top / upright.height;
                const bx1 = (block.frame.left + block.frame.width) / upright.width;
                const by1 = (block.frame.top + block.frame.height) / upright.height;
                if (bx1 > bx0 && by1 > by0) {
                    hasFrames = true;
                    tMinX = Math.min(tMinX, bx0);
                    tMinY = Math.min(tMinY, by0);
                    tMaxX = Math.max(tMaxX, bx1);
                    tMaxY = Math.max(tMaxY, by1);
                }
            }

            if (hasFrames) {
                const textPad = 0.04;
                const unionX0 = Math.max(0.02, Math.min(rect.x, tMinX - textPad));
                const unionY0 = Math.max(0.02, Math.min(rect.y, tMinY - textPad));
                const unionX1 = Math.min(0.98, Math.max(rect.x + rect.width, tMaxX + textPad));
                const unionY1 = Math.min(0.98, Math.max(rect.y + rect.height, tMaxY + textPad));
                rect = {
                    x: unionX0,
                    y: unionY0,
                    width: Math.max(0.2, unionX1 - unionX0),
                    height: Math.max(0.2, unionY1 - unionY0),
                };
            }
        }
    } catch {
        // Proceed with visual foreground box if OCR is unavailable
    }

    return {
        uprightImageUri: uprightUri,
        imageWidth: upright.width,
        imageHeight: upright.height,
        suggestedRect: rect,
    };
};

/**
 * Crops `uprightImageUri` to `rect` ([0..1] normalized coordinates) and saves a new JPEG file.
 */
export const cropImageToNormalizedRect = async (
    uprightImageUri: string,
    rect: NormalizedCropRect
): Promise<string> => {
    const cleanPath = uprightImageUri.replace(/^file:\/\//, '');
    const base64 = await RNFS.readFile(cleanPath, 'base64');
    const jpegBuf = Buffer.from(base64, 'base64');
    const orientation = readJpegExifOrientation(jpegBuf);
    const decoded = decodeJpeg.decode(jpegBuf, { useTArray: true });
    const upright = orientRgbaPixels(
        decoded.data,
        decoded.width,
        decoded.height,
        orientation
    );

    const cropX = Math.max(0, Math.min(upright.width - 2, Math.round(rect.x * upright.width)));
    const cropY = Math.max(0, Math.min(upright.height - 2, Math.round(rect.y * upright.height)));
    const cropW = Math.max(
        16,
        Math.min(upright.width - cropX, Math.round(rect.width * upright.width))
    );
    const cropH = Math.max(
        16,
        Math.min(upright.height - cropY, Math.round(rect.height * upright.height))
    );

    const croppedData = new Uint8Array(cropW * cropH * 4);
    const rowBytes = cropW * 4;
    for (let y = 0; y < cropH; y++) {
        const srcStart = ((cropY + y) * upright.width + cropX) * 4;
        croppedData.set(upright.data.subarray(srcStart, srcStart + rowBytes), y * rowBytes);
    }

    const encoded = decodeJpeg.encode(
        {
            data: croppedData,
            width: cropW,
            height: cropH,
        },
        92
    );

    const outPath = `${RNFS.TemporaryDirectoryPath}/diecast_crop_${Date.now()}.jpg`;
    await RNFS.writeFile(outPath, Buffer.from(encoded.data).toString('base64'), 'base64');
    return `file://${outPath}`;
};
