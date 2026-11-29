import React, { useState, useMemo } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    Image,
    Alert,
    ScrollView,
    TouchableOpacity,
} from 'react-native';
import {
    Text,
    Appbar,
    useTheme,
    Button,
    Searchbar,
    Chip,
    Surface,
    Card,
    Portal,
    Dialog,
    List,
} from 'react-native-paper';
import { useCollection, Car } from '../context/CollectionContext';
import { useNavigation } from '@react-navigation/native';
import Fuse from 'fuse.js';
import CarCard from '../components/CarCard';
import ImagePreviewModal from '../components/ImagePreviewModal';
import SideDrawer from '../components/SideDrawer';
import SunsetAppHeader from '../components/SunsetAppHeader';
import { SunsetStripeBar, TurboActionFab } from '../components/MotorsportAccents';

type SortOption = 'recent' | 'make' | 'maker' | 'model' | 'year' | 'price';

const SORT_LABELS: Record<SortOption, string> = {
    recent: 'Recently Added',
    make: 'Car Manufacturer (A–Z)',
    maker: 'Model Maker (A–Z)',
    model: 'Car Name (A–Z)',
    year: 'Year (Newest)',
    price: 'Purchase Price (Highest)',
};

const HomeScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const {
        cars,
        removeCar,
        shareCollection,
        exportBackupZip,
        exportCsv,
        importCollection,
    } = useCollection();

    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
    const [sortBy, setSortBy] = useState<SortOption>('recent');
    const [sortDialogVisible, setSortDialogVisible] = useState(false);

    const [quickFilter, setQuickFilter] = useState('');
    const [selectedMaker, setSelectedMaker] = useState<string | null>(null);
    const [selectedMake, setSelectedMake] = useState<string | null>(null);
    const [selectedTag, setSelectedTag] = useState<string | null>(null);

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

    const uniqueTags = useMemo(() => {
        const set = new Set<string>();
        cars.forEach(c => (c.tags || []).forEach(t => set.add(t)));
        return Array.from(set).sort();
    }, [cars]);

    const totalUnits = useMemo(
        () => cars.reduce((sum, c) => sum + (c.quantity ?? 1), 0),
        [cars]
    );

    const indexedHomeCars = useMemo(
        () =>
            cars.map(car => ({
                car,
                composite: `${car.modelMaker} ${car.carMake} ${car.model} ${car.modelId || ''} ${
                    car.barcode || ''
                } ${car.storageLocation || ''} ${(car.tags || []).join(' ')} ${car.notes || ''}`,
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
            : [...cars];

        if (selectedMaker) {
            base = base.filter(c => c.modelMaker === selectedMaker);
        }
        if (selectedMake) {
            base = base.filter(c => c.carMake === selectedMake);
        }
        if (selectedTag) {
            base = base.filter(c => (c.tags || []).includes(selectedTag));
        }

        if (sortBy === 'make') {
            base.sort((a, b) => a.carMake.localeCompare(b.carMake));
        } else if (sortBy === 'maker') {
            base.sort((a, b) => a.modelMaker.localeCompare(b.modelMaker));
        } else if (sortBy === 'model') {
            base.sort((a, b) => a.model.localeCompare(b.model));
        } else if (sortBy === 'year') {
            base.sort((a, b) => (b.year || '').localeCompare(a.year || ''));
        } else if (sortBy === 'price') {
            base.sort((a, b) => (b.purchasePrice || 0) - (a.purchasePrice || 0));
        }
        return base;
    }, [cars, fuse, quickFilter, selectedMaker, selectedMake, selectedTag, sortBy]);

    const openCarPhotos = (car: Car) => {
        const imgs = car.images?.length ? car.images : car.imageUrl ? [car.imageUrl] : [];
        if (imgs.length > 0) setPreviewUrls(imgs);
    };

    const renderListItem = ({ item }: { item: Car }) => (
        <CarCard
            car={item}
            onPress={() => navigation.navigate('CarDetail', { carId: item.id })}
            onDelete={() => removeCar(item.id)}
            onImagePress={() => openCarPhotos(item)}
        />
    );

    const renderGridItem = ({ item }: { item: Car }) => {
        const primaryImg = item.images?.[0] || item.imageUrl;
        const title =
            item.carMake && item.carMake !== 'Unknown Make'
                ? `${item.carMake} ${item.model}`
                : item.model;
        return (
            <Card
                style={styles.gridCard}
                onPress={() => navigation.navigate('CarDetail', { carId: item.id })}
            >
                <View style={styles.gridImageBox}>
                    {primaryImg ? (
                        <Image source={{ uri: primaryImg }} style={styles.gridImage} />
                    ) : (
                        <View
                            style={[
                                styles.gridPlaceholder,
                                { backgroundColor: theme.colors.surfaceVariant },
                            ]}
                        >
                            <List.Icon icon="car-sports" />
                        </View>
                    )}
                    <View
                        style={[
                            styles.gridMakerPill,
                            { backgroundColor: theme.colors.primaryContainer },
                        ]}
                    >
                        <Text
                            variant="labelSmall"
                            style={{
                                color: theme.colors.onPrimaryContainer,
                                fontWeight: 'bold',
                                fontSize: 10,
                            }}
                            numberOfLines={1}
                        >
                            {item.modelMaker}
                        </Text>
                    </View>
                    {item.quantity > 1 ? (
                        <View style={styles.gridQtyPill}>
                            <Text style={styles.gridQtyText}>x{item.quantity}</Text>
                        </View>
                    ) : null}
                </View>
                <View style={styles.gridInfo}>
                    <Text variant="labelLarge" numberOfLines={2} style={styles.gridTitle}>
                        {title}
                    </Text>
                    <Text variant="labelSmall" numberOfLines={1} style={styles.gridMeta}>
                        {item.scale}
                        {item.modelId ? ` • #${item.modelId}` : ''}
                    </Text>
                </View>
            </Card>
        );
    };

    const handleDrawerAction = async (action: string) => {
        setDrawerVisible(false);
        switch (action) {
            case 'search':
                navigation.navigate('Search');
                break;
            case 'wishlist':
                navigation.navigate('Wishlist');
                break;
            case 'stats':
                navigation.navigate('Stats');
                break;
            case 'share':
            case 'export':
                await shareCollection();
                break;
            case 'exportZip':
                await exportBackupZip();
                break;
            case 'exportCsv':
                await exportCsv();
                break;
            case 'import': {
                const success = await importCollection();
                if (success) {
                    Alert.alert('Success', 'Collection imported successfully!');
                }
                break;
            }
            case 'settings':
                navigation.navigate('Settings');
                break;
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <SunsetAppHeader
                title="MyDiecast"
                leftAction={
                    <Appbar.Action
                        icon="menu"
                        color="#FFFFFF"
                        onPress={() => setDrawerVisible(true)}
                    />
                }
                rightActions={
                    <>
                        {cars.length > 0 && (
                            <>
                                <Appbar.Action
                                    icon={
                                        viewMode === 'list'
                                            ? 'view-grid-outline'
                                            : 'view-list-outline'
                                    }
                                    color="#FFFFFF"
                                    onPress={() =>
                                        setViewMode(m => (m === 'list' ? 'grid' : 'list'))
                                    }
                                />
                                <Appbar.Action
                                    icon="sort"
                                    color="#FFFFFF"
                                    onPress={() => setSortDialogVisible(true)}
                                />
                            </>
                        )}
                        <Appbar.Action
                            icon="magnify-scan"
                            color="#FFFFFF"
                            onPress={() => navigation.navigate('Search')}
                        />
                    </>
                }
            />

            {cars.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Image
                        source={require('../../assets/empty_garage.jpg')}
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
                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => navigation.navigate('Stats')}
                        >
                            <Surface style={styles.statsCard} elevation={1}>
                                <SunsetStripeBar height={3} />
                                <View style={styles.statsRow}>
                                    <View style={styles.statItem}>
                                        <Text variant="titleMedium" style={styles.statNumber}>
                                            {totalUnits}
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
                                </View>
                            </Surface>
                        </TouchableOpacity>

                        <Searchbar
                            placeholder="Filter MINI GT, Ferrari, Chase, Case A..."
                            value={quickFilter}
                            onChangeText={setQuickFilter}
                            style={styles.searchBar}
                        />

                        {(uniqueMakers.length > 0 ||
                            uniqueMakes.length > 0 ||
                            uniqueTags.length > 0) && (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.chipsScroll}
                            >
                                {(selectedMaker || selectedMake || selectedTag) && (
                                    <Chip
                                        icon="close"
                                        compact
                                        onPress={() => {
                                            setSelectedMaker(null);
                                            setSelectedMake(null);
                                            setSelectedTag(null);
                                        }}
                                        style={styles.chip}
                                    >
                                        Reset
                                    </Chip>
                                )}
                                {uniqueTags.map(tag => (
                                    <Chip
                                        key={`tag-${tag}`}
                                        icon="tag"
                                        compact
                                        selected={selectedTag === tag}
                                        onPress={() =>
                                            setSelectedTag(prev => (prev === tag ? null : tag))
                                        }
                                        style={styles.chip}
                                    >
                                        {tag}
                                    </Chip>
                                ))}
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
                        key={viewMode}
                        numColumns={viewMode === 'grid' ? 2 : 1}
                        data={displayedCars}
                        renderItem={viewMode === 'grid' ? renderGridItem : renderListItem}
                        keyExtractor={item => item.id}
                        columnWrapperStyle={viewMode === 'grid' ? styles.gridRow : undefined}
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

            <TurboActionFab
                icon="tire"
                label={cars.length > 0 ? 'Add Car' : undefined}
                onPress={() => navigation.navigate('AddCar')}
            />

            <Portal>
                <Dialog
                    visible={sortDialogVisible}
                    onDismiss={() => setSortDialogVisible(false)}
                >
                    <Dialog.Title>Sort Collection</Dialog.Title>
                    <Dialog.Content style={{ paddingHorizontal: 0 }}>
                        {(Object.keys(SORT_LABELS) as SortOption[]).map(opt => (
                            <List.Item
                                key={opt}
                                title={SORT_LABELS[opt]}
                                right={props =>
                                    sortBy === opt ? (
                                        <List.Icon
                                            {...props}
                                            icon="check"
                                            color={theme.colors.primary}
                                        />
                                    ) : null
                                }
                                onPress={() => {
                                    setSortBy(opt);
                                    setSortDialogVisible(false);
                                }}
                            />
                        ))}
                    </Dialog.Content>
                </Dialog>
            </Portal>

            <ImagePreviewModal
                visible={previewUrls.length > 0}
                imageUrls={previewUrls}
                onDismiss={() => setPreviewUrls([])}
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
    statsCard: {
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 10,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 10,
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
    gridRow: {
        justifyContent: 'space-between',
    },
    gridCard: {
        width: '48.5%',
        marginBottom: 12,
        borderRadius: 12,
        overflow: 'hidden',
    },
    gridImageBox: {
        height: 128,
        width: '100%',
    },
    gridImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    gridPlaceholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    gridMakerPill: {
        position: 'absolute',
        left: 6,
        top: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        maxWidth: '75%',
    },
    gridQtyPill: {
        position: 'absolute',
        right: 6,
        top: 6,
        backgroundColor: 'rgba(0,0,0,0.7)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    gridQtyText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    gridInfo: {
        padding: 10,
    },
    gridTitle: {
        fontWeight: 'bold',
    },
    gridMeta: {
        opacity: 0.65,
        marginTop: 2,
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
        width: 260,
        height: 146,
        borderRadius: 16,
        marginBottom: 24,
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
