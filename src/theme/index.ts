import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

/** Retro Motorsport "Sunset Highway" 3-stripe accent colors */
export const SUNSET_STRIPE_COLORS = ['#E84E27', '#F59E0B', '#0097A7'] as const;

export const darkTheme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: '#FF784E',
        onPrimary: '#2D0A00',
        primaryContainer: '#5C1B09',
        onPrimaryContainer: '#FFDAD0',
        secondary: '#4DD0E1',
        onSecondary: '#00282C',
        secondaryContainer: '#0B3E45',
        onSecondaryContainer: '#B8F3FA',
        tertiary: '#FFC107',
        onTertiary: '#2E1E00',
        tertiaryContainer: '#4E3400',
        onTertiaryContainer: '#FFE69C',
        background: '#111622',
        onBackground: '#F4F1EE',
        surface: '#1B2335',
        onSurface: '#F4F1EE',
        surfaceVariant: '#253047',
        onSurfaceVariant: '#B7C0D1',
        outline: '#3D4B66',
        error: '#FF897D',
        onError: '#490B07',
        errorContainer: '#69120D',
        onErrorContainer: '#FFDAD6',
    },
};

export const lightTheme = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: '#E84E27',
        onPrimary: '#FFFFFF',
        primaryContainer: '#FFDAD0',
        onPrimaryContainer: '#3F0C00',
        secondary: '#00838F',
        onSecondary: '#FFFFFF',
        secondaryContainer: '#D2F2F5',
        onSecondaryContainer: '#00282C',
        tertiary: '#D97706',
        onTertiary: '#FFFFFF',
        tertiaryContainer: '#FEF0C7',
        onTertiaryContainer: '#3B1D00',
        background: '#FFF9F5',
        onBackground: '#1D1B1A',
        surface: '#FFFFFF',
        onSurface: '#1D1B1A',
        surfaceVariant: '#F7EBE4',
        onSurfaceVariant: '#574A44',
        outline: '#D8C2B8',
        error: '#BA1A1A',
        onError: '#FFFFFF',
        errorContainer: '#FFDAD6',
        onErrorContainer: '#410002',
    },
};

export const theme = darkTheme;
