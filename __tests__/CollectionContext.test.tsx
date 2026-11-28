import React, { act } from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { CollectionProvider, useCollection } from '../src/context/CollectionContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vectorSearchService } from '../src/services/VectorSearchService';

describe('CollectionContext', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
        (AsyncStorage.setItem as jest.Mock).mockResolvedValue(null);
        (vectorSearchService.generateEmbedding as jest.Mock).mockResolvedValue(
            new Float32Array([0.1, 0.2, 0.3])
        );
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <CollectionProvider>{children}</CollectionProvider>
    );

    it('loads legacy cars from storage on mount and migrates modelMaker and carMake', async () => {
        const mockLegacyCars = [
            { id: '1', brand: 'minigt', model: 'Ferrari F40', condition: 'Mint', scale: '1:64' },
        ];
        (AsyncStorage.getItem as jest.Mock).mockImplementation(key => {
            if (key === '@mydiecast_cars') return Promise.resolve(JSON.stringify(mockLegacyCars));
            return Promise.resolve(null);
        });

        const { result } = renderHook(() => useCollection(), { wrapper });

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.cars).toHaveLength(1);
        expect(result.current.cars[0].modelMaker).toBe('MINI GT');
        expect(result.current.cars[0].carMake).toBe('Ferrari');
        expect(result.current.cars[0].model).toBe('Ferrari F40');
        expect(vectorSearchService.init).toHaveBeenCalled();
    });

    it('adds a new car with modelMaker, carMake (canonicalizing typos like mercedex), and car name', async () => {
        const { result } = renderHook(() => useCollection(), { wrapper });

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        await act(async () => {
            await result.current.addCar({
                modelMaker: 'poprace',
                carMake: 'mercedex',
                model: 'CLK GTR',
                modelId: 'PR640098',
                condition: 'Mint in Box',
                scale: '1:64',
                imageUrl: 'file://test.jpg',
            });
        });

        expect(result.current.cars).toHaveLength(1);
        expect(result.current.cars[0].modelMaker).toBe('Pop Race');
        expect(result.current.cars[0].carMake).toBe('Mercedes-Benz');
        expect(result.current.cars[0].model).toBe('CLK GTR');
        expect(result.current.cars[0].modelId).toBe('PR640098');
        expect(AsyncStorage.setItem).toHaveBeenCalledWith(
            '@mydiecast_cars',
            expect.stringContaining('Mercedes-Benz')
        );
        expect(vectorSearchService.generateEmbedding).toHaveBeenCalledWith('file://test.jpg');
        expect(vectorSearchService.storeEmbedding).toHaveBeenCalled();
    });

    it('removes a car and its embedding', async () => {
        const mockCars = [
            {
                id: '1',
                modelMaker: 'MINI GT',
                carMake: 'Porsche',
                model: '911 GT3 RS',
                condition: 'Mint in Box',
                scale: '1:64',
            },
        ];
        (AsyncStorage.getItem as jest.Mock).mockImplementation(key => {
            if (key === '@mydiecast_cars') return Promise.resolve(JSON.stringify(mockCars));
            return Promise.resolve(null);
        });

        const { result } = renderHook(() => useCollection(), { wrapper });
        await waitFor(() => expect(result.current.cars).toHaveLength(1));

        await act(async () => {
            await result.current.removeCar('1');
        });

        expect(result.current.cars).toHaveLength(0);
        expect(vectorSearchService.removeEmbedding).toHaveBeenCalledWith('1');
    });

    it('updates an existing car', async () => {
        const mockCars = [
            {
                id: '1',
                modelMaker: 'Pop Race',
                carMake: 'Ferrari',
                model: 'F40',
                condition: 'Mint in Box',
                scale: '1:64',
            },
        ];
        (AsyncStorage.getItem as jest.Mock).mockImplementation(key => {
            if (key === '@mydiecast_cars') return Promise.resolve(JSON.stringify(mockCars));
            return Promise.resolve(null);
        });

        const { result } = renderHook(() => useCollection(), { wrapper });
        await waitFor(() => expect(result.current.cars).toHaveLength(1));

        const updatedCar = { ...result.current.cars[0], model: 'F40 Competizione' };

        await act(async () => {
            await result.current.updateCar(updatedCar);
        });

        expect(result.current.cars[0].model).toBe('F40 Competizione');
        expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it('findSimilarCars calls vector service', async () => {
        const { result } = renderHook(() => useCollection(), { wrapper });
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        (vectorSearchService.findSimilar as jest.Mock).mockResolvedValue([
            { carId: '1', similarity: 0.9 },
        ]);

        await act(async () => {
            await result.current.findSimilarCars('file://query.jpg');
        });

        expect(vectorSearchService.generateEmbedding).toHaveBeenCalledWith('file://query.jpg');
        expect(vectorSearchService.findSimilar).toHaveBeenCalled();
    });
});
