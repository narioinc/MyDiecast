import React, { useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, Image, Alert, ScrollView } from 'react-native';
import { Text, FAB, Appbar, useTheme, Button, Searchbar, Chip, Surface } from 'react-native-paper';
import { useCollection, Car } from '../context/CollectionContext';
import { useNavigation } from '@react-navigation/native';
import Fuse from 'fuse.js';
import CarCard from '../components/CarCard';
import ImagePreviewModal from '../components/ImagePreviewModal';
import SideDrawer from '../components/SideDrawer';

const HomeScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const { cars, removeCar, shareCollection, importCollection } = useCollection();

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [quickFilter, setQuickFilter] = useState('');
    const [selectedMaker, setSelectedMaker] = useState<string | null>(null);
    const [selectedMake, setSelectedMake] = useState<string | null>(null);

    const uniqueMakers = useMemo(() => {
        const set = new Set<string>();
        cars.forEach(c => {
            if (c.modelMaker && c.modelMaker !== 'Unknown Maker') set.add(c.modelMaker);
        });
        return Array.from(set).sort();
    }, [cars]);

    const uniqueMakes = useMemo(() => {
        const set = new Set<string>();
        cars.forEach(c => {
            if (c.carMake && c.carMake !== 'Unknown Make') set.add(c.carMake);
        });
        return Array.from(set).sort();
    }, [cars]);

    const indexedHomeCars = useMemo(
        () =>
            cars.map(car => ({
                car,
                composite: `${car.modelMaker} ${car.carMake} ${car.model} ${car.modelId || ''} ${
                    car.notes || ''
                }`,
            })),
        [cars]
    );

    const fuse = useMemo(
        () =>
            new Fuse(indexedHomeCars, {
                keys: ['composite', 'car.modelMaker', 'car.carMake', 'car.model', 'car.modelId'],
                ignoreLocation: true,
                threshold: 0.45,
            }),
        [indexedHomeCars]
    );

    const displayedCars = useMemo(() => {
        let base: Car[] = quickFilter.trim()
            ? fuse.search(quickFilter.trim()).map(r => r.item.car)
            : cars;

        if (selectedMaker) {
            base = base.filter(c => c.modelMaker === selectedMaker);
        }
        if (selectedMake) {
            base = base.filter(c => c.carMake === selectedMake);
        }
        return base;
    }, [cars, fuse, quickFilter, selectedMaker, selectedMake]);

    const renderItem = ({ item }: { item: Car }) => (
        <CarCard
            car={item}
            onPress={() => navigation.navigate('CarDetail', { carId: item.id })}
            onDelete={() => removeCar(item.id)}
            onImagePress={() => setPreviewUrl(item.imageUrl || null)}
        />
    );

    const handleDrawerAction = async (action: string) => {
        setDrawerVisible(false);
        switch (action) {
            case 'search':
                navigation.navigate('Search');
                break;
            case 'share':
            case 'export':
                await shareCollection();
                break;
            case 'import':
                const success = await importCollection();
                if (success) {
                    Alert.alert('Success', 'Collection imported successfully!');
                }
                break;
            case 'settings':
                navigation.navigate('Settings');
                break;
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.surface }}>
                <Appbar.Action icon="menu" onPress={() => setDrawerVisible(true)} />
                <Appbar.Content title="MyDiecast" titleStyle={styles.appTitle} />
                <Appbar.Action icon="magnify-scan" onPress={() => navigation.navigate('Search')} />
            </Appbar.Header>

            {cars.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Image
                        source={{
                            uri: 'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?q=80&w=2670&auto=format&fit=crop',
                        }}
                        style={styles.emptyImage}
                    />
                    <Text variant="headlineSmall" style={styles.emptyText}>
                        Collection Empty
                    </Text>
                    <Text variant="bodyMedium" style={styles.emptySubText}>
                        Scan MINI GT, Pop Race, or Hot Wheels box art with local AI or add cars manually as you buy them.
                    </Text>
                    <Button
                        mode="contained"
                        icon="camera-enhance"
                        onPress={() => navigation.navigate('AddCar')}
                        style={styles.addNowButton}
                    >
                        Scan or Add First Car
                    </Button>
                </View>
            ) : (
                <>
                    <View style={styles.topControls}>
                        <Surface style={styles.statsRow} elevation={1}>
                            <View style={styles.statItem}>
                                <Text variant="titleMedium" style={styles.statNumber}>
                                    {cars.length}
                                </Text>
                                <Text variant="labelSmall" style={styles.statLabel}>
                                    Cars
                                </Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text variant="titleMedium" style={styles.statNumber}>
                                    {uniqueMakers.length}
                                </Text>
                                <Text variant="labelSmall" style={styles.statLabel}>
                                    Model Makers
                                </Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text variant="titleMedium" style={styles.statNumber}>
                                    {uniqueMakes.length}
                                </Text>
                                <Text variant="labelSmall" style={styles.statLabel}>
                                    Car Makes
                                </Text>
                            </View>
                        </Surface>

                        <Searchbar
                            placeholder="Filter by MINI GT, Ferrari, F40, SKU..."
                            value={quickFilter}
                            onChangeText={setQuickFilter}
                            style={styles.searchBar}
                        />

                        {(uniqueMakers.length > 0 || uniqueMakes.length > 0) && (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.chipsScroll}
                            >
                                {(selectedMaker || selectedMake) && (
                                    <Chip
                                        icon="close"
                                        compact
                                        onPress={() => {
                                            setSelectedMaker(null);
                                            setSelectedMake(null);
                                        }}
                                        style={styles.chip}
                                    >
                                        Reset
                                    </Chip>
                                )}
                                {uniqueMakers.map(maker => (
                                    <Chip
                                        key={`maker-${maker}`}
                                        compact
                                        selected={selectedMaker === maker}
                                        onPress={() =>
                                            setSelectedMaker(prev => (prev === maker ? null : maker))
                                        }
                                        style={styles.chip}
                                    >
                                        {maker}
                                    </Chip>
                                ))}
                                {uniqueMakes.map(make => (
                                    <Chip
                                        key={`make-${make}`}
                                        compact
                                        selected={selectedMake === make}
                                        onPress={() =>
                                            setSelectedMake(prev => (prev === make ? null : make))
                                        }
                                        style={styles.chip}
                                    >
                                        {make}
                                    </Chip>
                                ))}
                            </ScrollView>
                        )}
                    </View>

                    <FlatList
                        data={displayedCars}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={
                            <View style={styles.noFilterMatches}>
                                <Text variant="bodyMedium" style={{ opacity: 0.6 }}>
                                    No cars match current filters.
                                </Text>
                            </View>
                        }
                    />
                </>
            )}

            <FAB
                icon="plus"
                label={cars.length > 0 ? 'Add Car' : undefined}
                style={[styles.fab, { backgroundColor: theme.colors.primary }]}
                color={theme.colors.onPrimary}
                onPress={() => navigation.navigate('AddCar')}
            />

            <ImagePreviewModal
                visible={!!previewUrl}
                imageUrl={previewUrl || ''}
                onDismiss={() => setPreviewUrl(null)}
            />

            <SideDrawer
                visible={drawerVisible}
                onClose={() => setDrawerVisible(false)}
                onItemPress={handleDrawerAction}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    appTitle: {
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
    topControls: {
        paddingHorizontal: 16,
        paddingTop: 10,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 10,
        borderRadius: 12,
        marginBottom: 10,
    },
    statItem: {
        alignItems: 'center',
    },
    statNumber: {
        fontWeight: 'bold',
    },
    statLabel: {
        opacity: 0.65,
    },
    searchBar: {
        borderRadius: 12,
        marginBottom: 8,
    },
    chipsScroll: {
        paddingVertical: 4,
        paddingBottom: 8,
        gap: 6,
    },
    chip: {
        marginRight: 6,
    },
    listContent: {
        padding: 16,
        paddingTop: 6,
        paddingBottom: 92,
    },
    noFilterMatches: {
        padding: 36,
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    emptyImage: {
        width: 200,
        height: 120,
        borderRadius: 12,
        marginBottom: 24,
        opacity: 0.8,
    },
    emptyText: {
        fontWeight: 'bold',
        marginBottom: 8,
    },
    emptySubText: {
        opacity: 0.65,
        textAlign: 'center',
        marginBottom: 24,
    },
    addNowButton: {
        borderRadius: 8,
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 0,
        borderRadius: 16,
        elevation: 4,
    },
});

export default HomeScreen;
