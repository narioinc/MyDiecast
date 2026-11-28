import { computeVisualForegroundBox, orientRgbaPixels } from '../src/utils/boxAutoCrop';

describe('boxAutoCrop', () => {
    test('detects a central diecast box surrounded by uniform desk background', () => {
        const w = 200;
        const h = 200;
        const rgba = new Uint8Array(w * h * 4);

        // Fill background with light gray table color (220, 220, 220)
        for (let i = 0; i < w * h; i++) {
            rgba[i * 4] = 220;
            rgba[i * 4 + 1] = 220;
            rgba[i * 4 + 2] = 220;
            rgba[i * 4 + 3] = 255;
        }

        // Draw a colorful diecast box in [x: 50..150, y: 60..140] (i.e. x=0.25..0.75, y=0.30..0.70)
        for (let y = 60; y < 140; y++) {
            for (let x = 50; x < 150; x++) {
                const off = (y * w + x) * 4;
                rgba[off] = (x * 7) % 180;
                rgba[off + 1] = 20;
                rgba[off + 2] = 30;
            }
        }

        const rect = computeVisualForegroundBox(rgba, w, h);

        // Auto-crop should tighten significantly around [0.25..0.75, 0.30..0.70] (+ ~4.5% padding)
        expect(rect.x).toBeGreaterThan(0.15);
        expect(rect.x).toBeLessThan(0.3);
        expect(rect.y).toBeGreaterThan(0.2);
        expect(rect.y).toBeLessThan(0.35);
        expect(rect.width).toBeGreaterThan(0.45);
        expect(rect.width).toBeLessThan(0.68);
        expect(rect.height).toBeGreaterThan(0.35);
        expect(rect.height).toBeLessThan(0.6);
    });

    test('rotates EXIF orientation 6 (90 deg CW) buffer upright', () => {
        // 2x1 landscape image: pixel(0,0)=Red, pixel(1,0)=Blue
        const src = new Uint8Array([255, 0, 0, 255, 0, 0, 255, 255]);
        const rotated = orientRgbaPixels(src, 2, 1, 6);
        expect(rotated.width).toBe(1);
        expect(rotated.height).toBe(2);
        expect(rotated.data[0]).toBe(255); // Top pixel is Red
        expect(rotated.data[6]).toBe(255); // Bottom pixel is Blue
    });
});
