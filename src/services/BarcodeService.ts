import BarcodeScanning, { BarcodeFormat } from '@react-native-ml-kit/barcode-scanning';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { extractBarcodeForDedicatedScan } from '../utils/ocrParser';

const RETAIL_BARCODE_FORMATS = new Set<BarcodeFormat>([
    BarcodeFormat.EAN_13,
    BarcodeFormat.UPC_A,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.ITF,
]);

/**
 * Automatically detects and decodes a barcode anywhere inside an uncropped photo
 * using on-device Google ML Kit Barcode Scanning (no manual cropping required).
 * Falls back to OCR digit extraction only if bars are damaged/obscured.
 */
export const scanBarcodeFromImage = async (imageUri: string): Promise<string | null> => {
    try {
        const barcodes = await BarcodeScanning.scan(imageUri);
        if (Array.isArray(barcodes) && barcodes.length > 0) {
            const preferred = barcodes.find(
                b => b.value && RETAIL_BARCODE_FORMATS.has(b.format)
            );
            const chosen = preferred || barcodes.find(b => !!b.value);
            if (chosen?.value) {
                return chosen.value.trim();
            }
        }
    } catch (err) {
        console.warn('BarcodeService: ML Kit barcode scan error:', err);
    }

    // Fallback to OCR digit extraction if bars couldn't be decoded
    try {
        const vision = await TextRecognition.recognize(imageUri);
        const ocrDigits = extractBarcodeForDedicatedScan(vision?.text || '');
        if (ocrDigits) {
            return ocrDigits;
        }
    } catch (err) {
        console.warn('BarcodeService: OCR barcode fallback error:', err);
    }

    return null;
};
