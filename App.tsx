import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider as PaperProvider } from 'react-native-paper';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { lightTheme, darkTheme } from './src/theme';
import HomeScreen from './src/screens/HomeScreen';
import AddCarScreen from './src/screens/AddCarScreen';
import CarDetailScreen from './src/screens/CarDetailScreen';
import SearchScreen from './src/screens/SearchScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import WishlistScreen from './src/screens/WishlistScreen';
import StatsScreen from './src/screens/StatsScreen';
import { CollectionProvider, useCollection } from './src/context/CollectionContext';
import { SettingsProvider, useSettings } from './src/context/SettingsContext';
import SplashOverlay from './src/components/SplashOverlay';

const Stack = createNativeStackNavigator();

const MainApp = () => {
    const { isDarkMode } = useSettings();
    const { isLoading } = useCollection();
    const theme = isDarkMode ? darkTheme : lightTheme;

    return (
        <PaperProvider theme={theme}>
            <NavigationContainer theme={theme as any}>
                <StatusBar
                    barStyle="light-content"
                    backgroundColor="#111622"
                />
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Home" component={HomeScreen} />
                    <Stack.Screen name="AddCar" component={AddCarScreen} />
                    <Stack.Screen name="CarDetail" component={CarDetailScreen} />
                    <Stack.Screen name="Search" component={SearchScreen} />
                    <Stack.Screen name="Wishlist" component={WishlistScreen} />
                    <Stack.Screen name="Stats" component={StatsScreen} />
                    <Stack.Screen name="Settings" component={SettingsScreen} />
                </Stack.Navigator>
            </NavigationContainer>
            <SplashOverlay isReady={!isLoading} />
        </PaperProvider>
    );
};

function App(): React.JSX.Element {
    return (
        <SafeAreaProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
                <SettingsProvider>
                    <CollectionProvider>
                        <MainApp />
                    </CollectionProvider>
                </SettingsProvider>
            </GestureHandlerRootView>
        </SafeAreaProvider>
    );
}

export default App;
