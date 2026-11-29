import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Provider as PaperProvider } from 'react-native-paper';
import ImagePicker from 'react-native-image-crop-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import AddCarScreen from '../src/screens/AddCarScreen';
import { CollectionProvider } from '../src/context/CollectionContext';
import { vectorSearchService } from '../src/services/VectorSearchService';

describe('AddCarScreen UX fixes', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (vectorSearchService.generateEmbedding as jest.Mock).mockResolvedValue(
            new Float32Array([0.1, 0.2])
        );
        (vectorSearchService.storeEmbedding as jest.Mock).mockResolvedValue(undefined);
        (vectorSearchService.findSimilar as jest.Mock).mockResolvedValue([]);
    });

    const renderScreen = () =>
        render(
            <PaperProvider>
                <CollectionProvider>
                    <AddCarScreen />
                </CollectionProvider>
            </PaperProvider>
        );

    it('does not render redundant Take Photo / Choose Photo buttons in the form', async () => {
        const { queryByText, getByText } = renderScreen();
        expect(getByText('Scan Box')).toBeTruthy();
        expect(getByText('From Gallery')).toBeTruthy();
        expect(queryByText('Take Photo')).toBeNull();
        expect(queryByText('Choose Photo')).toBeNull();
    });

    it('allows selecting Model Maker dropdown inside the Box Art Detected dialog', async () => {
        (ImagePicker.openCamera as jest.Mock).mockResolvedValue({
            path: 'file://scanned_box.jpg',
        });
        (TextRecognition.recognize as jest.Mock).mockResolvedValue({
            text: 'MERCEDES-BENZ CLK GTR\n1:64',
            blocks: [],
        });

        const { getByText, getAllByText, getAllByLabelText } = renderScreen();

        await act(async () => {
            fireEvent.press(getByText('Scan Box'));
        });

        await waitFor(() => expect(getByText('Box Art Detected')).toBeTruthy());

        // Tap the Model Maker selector inside the Box Art Detected dialog
        const makerFields = getAllByLabelText('Model Maker (e.g., MINI GT, Pop Race)');
        const dialogMakerField = makerFields[makerFields.length - 1];

        fireEvent.press(dialogMakerField);

        await waitFor(() => expect(getByText('Select Model Maker')).toBeTruthy());

        // Pick "Pop Race" from the searchable picker
        await act(async () => {
            fireEvent.press(getByText('Pop Race'));
        });

        // Wait for picker to close and Box Art Detected dialog to return with "Pop Race" selected
        await waitFor(() => expect(getAllByText('Pop Race').length).toBeGreaterThan(0));
        await waitFor(() => {
            fireEvent.press(getByText('Apply Details'));
        });
        await waitFor(() => expect(getAllByText('Pop Race').length).toBeGreaterThan(0));
    });

    it('shows spinner state on Add to Collection until car is stored', async () => {
        let resolveStore!: () => void;
        (vectorSearchService.storeEmbedding as jest.Mock).mockImplementation(
            () =>
                new Promise<void>(res => {
                    resolveStore = res;
                })
        );
        (ImagePicker.openPicker as jest.Mock).mockResolvedValue({
            path: 'file://car.jpg',
        });
        (TextRecognition.recognize as jest.Mock).mockResolvedValue({
            text: 'MINI GT\nFerrari F40\nMGT00700',
            blocks: [],
        });

        const { getByText } = renderScreen();

        await act(async () => {
            fireEvent.press(getByText('From Gallery'));
        });

        await waitFor(() => expect(getByText('Apply Details')).toBeTruthy());
        fireEvent.press(getByText('Apply Details'));

        // Trigger Add to Collection
        fireEvent.press(getByText('Add to Collection'));

        await waitFor(() => expect(getByText('Adding to Collection...')).toBeTruthy());
        await waitFor(() => expect(resolveStore).toBeDefined());

        await act(async () => {
            resolveStore();
        });
    });
});
