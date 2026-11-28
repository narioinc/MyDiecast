import { open } from '@op-engineering/op-sqlite';
import { loadTensorflowModel } from 'react-native-fast-tflite';
import RNFS from 'react-native-fs';
import decodeJpeg from 'jpeg-js';
import { Buffer } from 'buffer';
import { readJpegExifOrientation, orientRgbaPixels } from '../utils/boxAutoCrop';

const DB_NAME = 'mydiecast_vectors.db';
const MODEL_SIZE = 224;

export interface VectorMatch {
    carId: string;
    similarity: number;
}

class VectorSearchService {
    private db: any = null;
    private model: any = null;

    async init() {
        if (!this.db) {
            try {
                this.db = await open({ name: DB_NAME });
                await this.db.execute(`
                    CREATE TABLE IF NOT EXISTS embeddings (
                        carId TEXT PRIMARY KEY,
                        vector BLOB NOT NULL
                    )
                `);
            } catch (e) {
                console.error('VectorSearchService: DB Init failed:', e);
            }
        }

        if (!this.model) {
            try {
                this.model = await loadTensorflowModel(
                    require('../../assets/mobilenet_v2.tflite')
                );
            } catch (error) {
                console.error('VectorSearchService: Failed to load TFLite model', error);
            }
        }
    }

    async generateEmbedding(imageUri: string): Promise<Float32Array | null> {
        if (!this.model) await this.init();
        if (!this.model) return null;

        try {
            const cleanUri = imageUri.replace(/^file:\/\//, '');
            const base64 = await RNFS.readFile(cleanUri, 'base64');
            const jpegBuffer = Buffer.from(base64, 'base64');

            const orientation = readJpegExifOrientation(jpegBuffer);
            const rawDecoded = decodeJpeg.decode(jpegBuffer, { useTArray: true });
            const { width, height, data } = orientRgbaPixels(
                rawDecoded.data,
                rawDecoded.width,
                rawDecoded.height,
                orientation
            );

            const inputTensor = new Float32Array(MODEL_SIZE * MODEL_SIZE * 3);

            for (let y = 0; y < MODEL_SIZE; y++) {
                for (let x = 0; x < MODEL_SIZE; x++) {
                    const srcX = Math.floor((x / MODEL_SIZE) * width);
                    const srcY = Math.floor((y / MODEL_SIZE) * height);
                    const srcOffset = (srcY * width + srcX) * 4;
                    const destOffset = (y * MODEL_SIZE + x) * 3;

                    inputTensor[destOffset] = data[srcOffset] / 127.5 - 1.0;
                    inputTensor[destOffset + 1] = data[srcOffset + 1] / 127.5 - 1.0;
                    inputTensor[destOffset + 2] = data[srcOffset + 2] / 127.5 - 1.0;
                }
            }

            const output = await this.model.run([inputTensor]);
            if (output && output.length > 0) {
                const raw = output[0];
                if (raw instanceof Float32Array) {
                    return raw;
                }
                return new Float32Array(raw.buffer, raw.byteOffset || 0, raw.length);
            }
            return null;
        } catch (error) {
            console.error('Embedding generation failed', error);
            return null;
        }
    }

    async hasEmbedding(carId: string): Promise<boolean> {
        if (!this.db) await this.init();
        if (!this.db) return false;
        try {
            const res = await this.db.execute(
                'SELECT carId FROM embeddings WHERE carId = ? LIMIT 1',
                [carId]
            );
            const rows = this.extractRows(res);
            return rows.length > 0;
        } catch {
            return false;
        }
    }

    async storeEmbedding(carId: string, vector: Float32Array) {
        if (!this.db) await this.init();
        if (!this.db) return;

        try {
            const dataToStore = new Uint8Array(
                vector.buffer,
                vector.byteOffset || 0,
                vector.byteLength
            );
            await this.db.execute(
                'INSERT OR REPLACE INTO embeddings (carId, vector) VALUES (?, ?)',
                [carId, dataToStore]
            );
        } catch (e) {
            console.error('Failed to store embedding:', e);
        }
    }

    private extractRows(queryResult: any): any[] {
        if (!queryResult || !queryResult.rows) {
            return [];
        }
        const { rows } = queryResult;
        if (Array.isArray(rows)) {
            return rows;
        }
        if (Array.isArray(rows._array) && rows._array.length > 0) {
            return rows._array;
        }
        if (typeof rows.length === 'number' && typeof rows.item === 'function') {
            const extracted: any[] = [];
            for (let i = 0; i < rows.length; i++) {
                const row = rows.item(i);
                if (row) extracted.push(row);
            }
            return extracted;
        }
        return [];
    }

    async findSimilar(queryVector: Float32Array, limit: number = 8): Promise<VectorMatch[]> {
        try {
            if (!this.db) await this.init();
            if (!this.db || !queryVector) return [];

            const queryResult = await this.db.execute('SELECT carId, vector FROM embeddings');
            const rows = this.extractRows(queryResult);
            if (rows.length === 0) {
                return [];
            }

            const matches: VectorMatch[] = [];

            for (const row of rows) {
                if (!row || !row.vector) {
                    continue;
                }

                try {
                    const vectorData = row.vector;
                    const storedVector =
                        vectorData instanceof Float32Array
                            ? vectorData
                            : new Float32Array(
                                  vectorData.buffer,
                                  vectorData.byteOffset || 0,
                                  vectorData.byteLength / 4
                              );
                    const similarity = this.cosineSimilarity(queryVector, storedVector);
                    matches.push({ carId: row.carId, similarity });
                } catch (rowError) {
                    console.error('Error processing vector row:', rowError);
                }
            }

            return matches
                .filter(m => !isNaN(m.similarity))
                .sort((a, b) => b.similarity - a.similarity)
                .slice(0, limit);
        } catch (e) {
            console.error('Similarity search failed:', e);
            return [];
        }
    }

    cosineSimilarity(a: Float32Array, b: Float32Array): number {
        if (!a || !b || a.length !== b.length) {
            return 0;
        }
        let dotProduct = 0;
        let mA = 0;
        let mB = 0;
        for (let i = 0; i < a.length; i++) {
            dotProduct += a[i] * b[i];
            mA += a[i] * a[i];
            mB += b[i] * b[i];
        }
        mA = Math.sqrt(mA);
        mB = Math.sqrt(mB);
        if (mA === 0 || mB === 0) return 0;
        return dotProduct / (mA * mB);
    }

    async removeEmbedding(carId: string) {
        if (!this.db) await this.init();
        if (this.db) {
            await this.db.execute('DELETE FROM embeddings WHERE carId = ?', [carId]);
        }
    }

    async clearAllEmbeddings() {
        if (!this.db) await this.init();
        if (this.db) {
            try {
                await this.db.execute('DELETE FROM embeddings');
            } catch (e) {
                console.error('Failed to clear embeddings:', e);
            }
        }
    }
}

export const vectorSearchService = new VectorSearchService();
