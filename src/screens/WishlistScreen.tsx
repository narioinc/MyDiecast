import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
    Appbar,
    Button,
    Card,
    Dialog,
    FAB,
    IconButton,
    Portal,
    Text,
    TextInput,
    useTheme,
    List,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useCollection, WishlistItem } from '../context/CollectionContext';
import {
    resolveCanonicalModelMaker,
    resolveCanonicalCarMake,
} from '../constants/diecastCatalog';
import OutlinedSelectField from '../components/OutlinedSelectField';
import SearchableSelectDialog from '../components/SearchableSelectDialog';

const WishlistScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const {
        wishlist,
        addWishlistItem,
        removeWishlistItem,
        modelMakers,
        carMakes,
    } = useCollection();

    const [addDialogVisible, setAddDialogVisible] = useState(false);
    const [makerPickerVisible, setMakerPickerVisible] = useState(false);
    const [makePickerVisible, setMakePickerVisible] = useState(false);

    const [modelMaker, setModelMaker] = useState('');
    const [carMake, setCarMake] = useState('');
    const [model, setModel] = useState('');
    const [modelId, setModelId] = useState('');
    const [targetPrice, setTargetPrice] = useState('');
    const [notes, setNotes] = useState('');

    const resetForm = () => {
        setModelMaker('');
        setCarMake('');
        setModel('');
        setModelId('');
        setTargetPrice('');
        setNotes('');
    };

    const handleAdd = () => {
        if (!model.trim()) {
            Alert.alert('Missing Car Name', 'Enter the car name you are hunting for.');
            return;
        }
        const parsedPrice = targetPrice.trim()
            ? parseFloat(targetPrice.replace(/[^0-9.]/g, ''))
            : undefined;
        addWishlistItem({
            modelMaker: modelMaker.trim() || 'Any Maker',
            carMake: carMake.trim() || 'Unknown Make',
            model: model.trim(),
            modelId: modelId.trim() || undefined,
            scale: '1:64',
            targetPrice: parsedPrice !== undefined && !isNaN(parsedPrice) ? parsedPrice : undefined,
            notes: notes.trim() || undefined,
        });
        resetForm();
        setAddDialogVisible(false);
    };

    const handleBought = (item: WishlistItem) => {
        navigation.navigate('AddCar', {
            fromWishlistId: item.id,
            prefill: {
                modelMaker: item.modelMaker === 'Any Maker' ? '' : item.modelMaker,
                carMake: item.carMake === 'Unknown Make' ? '' : item.carMake,
                model: item.model,
                modelId: item.modelId || '',
                barcode: item.barcode || '',
                scale: item.scale || '1:64',
                purchasePrice: item.targetPrice,
                notes: item.notes || '',
            },
        });
    };

    const renderItem = ({ item }: { item: WishlistItem }) => (
        <Card style={styles.card}>
            <Card.Content>
                <View style={styles.cardHeader}>
                    <View style={styles.cardTitleCol}>
                        <View
                            style={[
                                styles.makerBadge,
                                { backgroundColor: theme.colors.primaryContainer },
                            ]}
                        >
                            <Text
                                variant="labelSmall"
                                style={{
                                    color: theme.colors.onPrimaryContainer,
                                    fontWeight: 'bold',
                                }}
                            >
                                {item.modelMaker}
                            </Text>
                        </View>
                        <Text variant="titleMedium" style={styles.carTitle}>
                            {item.carMake !== 'Unknown Make'
                                ? `${item.carMake} ${item.model}`
                                : item.model}
                        </Text>
                        <Text variant="bodySmall" style={styles.metaText}>
                            {item.scale}
                            {item.modelId ? ` • #${item.modelId}` : ''}
                            {item.targetPrice !== undefined
                                ? ` • Target: $${item.targetPrice.toFixed(2)}`
                                : ''}
                        </Text>
                        {item.notes ? (
                            <Text variant="bodySmall" style={styles.notesText}>
                                {item.notes}
                            </Text>
                        ) : null}
                    </View>
                    <IconButton
                        icon="delete-outline"
                        size={20}
                        iconColor={theme.colors.error}
                        onPress={() => removeWishlistItem(item.id)}
                    />
                </View>

                <Button
                    mode="contained-tonal"
                    icon="cart-check"
                    compact
                    style={styles.boughtBtn}
                    onPress={() => handleBought(item)}
                >
                    Bought It! Move to Collection
                </Button>
            </Card.Content>
        </Card>
    );

    const isSubPickerOpen = makerPickerVisible || makePickerVisible;

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.surface }}>
                <Appbar.BackAction onPress={() => navigation.goBack()} />
                <Appbar.Content title="Wishlist / Hunting (ISO)" />
            </Appbar.Header>

            <FlatList
                data={wishlist}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyBox}>
                        <List.Icon icon="heart-outline" />
                        <Text variant="titleMedium" style={styles.emptyTitle}>
                            Your Hunting List is Empty
                        </Text>
                        <Text variant="bodyMedium" style={styles.emptySubtitle}>
                            Add diecasts you are hunting for. Scanning a matching box in Smart Search will alert you that it is on your Wishlist!
                        </Text>
                    </View>
                }
            />

            <FAB
                icon="plus"
                label="Add Wanted"
                style={[styles.fab, { backgroundColor: theme.colors.primary }]}
                color={theme.colors.onPrimary}
                onPress={() => setAddDialogVisible(true)}
            />

            <Portal>
                <Dialog
                    visible={addDialogVisible && !isSubPickerOpen}
                    onDismiss={() => setAddDialogVisible(false)}
                >
                    <Dialog.Title>Add to Wishlist</Dialog.Title>
                    <Dialog.Content>
                        <OutlinedSelectField
                            dense
                            label="Model Maker (Optional)"
                            value={modelMaker}
                            placeholder="Any Maker, MINI GT, Pop Race..."
                            onPress={() => setMakerPickerVisible(true)}
                        />
                        <OutlinedSelectField
                            dense
                            label="Car Manufacturer"
                            value={carMake}
                            placeholder="Mercedes-Benz, Ferrari, Porsche..."
                            onPress={() => setMakePickerVisible(true)}
                        />
                        <TextInput
                            label="Car Name / Model *"
                            value={model}
                            onChangeText={setModel}
                            mode="outlined"
                            dense
                            style={styles.input}
                        />
                        <View style={styles.row}>
                            <TextInput
                                label="Model ID / SKU"
                                value={modelId}
                                onChangeText={setModelId}
                                mode="outlined"
                                dense
                                autoCapitalize="characters"
                                style={[styles.input, styles.halfLeft]}
                            />
                            <TextInput
                                label="Target Price"
                                value={targetPrice}
                                onChangeText={setTargetPrice}
                                mode="outlined"
                                dense
                                keyboardType="decimal-pad"
                                style={[styles.input, styles.halfRight]}
                            />
                        </View>
                        <TextInput
                            label="Notes (Color, Livery, Chase...)"
                            value={notes}
                            onChangeText={setNotes}
                            mode="outlined"
                            dense
                            style={styles.input}
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setAddDialogVisible(false)}>Cancel</Button>
                        <Button mode="contained" onPress={handleAdd}>
                            Save
                        </Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            <SearchableSelectDialog
                visible={makerPickerVisible}
                title="Select Model Maker"
                options={modelMakers}
                selectedValue={modelMaker}
                resolveAlias={resolveCanonicalModelMaker}
                onSelect={val => setModelMaker(resolveCanonicalModelMaker(val) || val)}
                onDismiss={() => setMakerPickerVisible(false)}
            />

            <SearchableSelectDialog
                visible={makePickerVisible}
                title="Select Car Manufacturer"
                options={carMakes}
                selectedValue={carMake}
                resolveAlias={resolveCanonicalCarMake}
                onSelect={val => setCarMake(resolveCanonicalCarMake(val) || val)}
                onDismiss={() => setMakePickerVisible(false)}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContent: {
        padding: 16,
        paddingBottom: 92,
    },
    card: {
        marginBottom: 12,
        borderRadius: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
    },
    cardTitleCol: {
        flex: 1,
    },
    makerBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        marginBottom: 4,
    },
    carTitle: {
        fontWeight: 'bold',
    },
    metaText: {
        opacity: 0.7,
        marginTop: 2,
    },
    notesText: {
        opacity: 0.65,
        fontStyle: 'italic',
        marginTop: 4,
    },
    boughtBtn: {
        marginTop: 10,
        borderRadius: 8,
    },
    emptyBox: {
        alignItems: 'center',
        padding: 36,
        marginTop: 40,
    },
    emptyTitle: {
        fontWeight: 'bold',
        marginTop: 10,
    },
    emptySubtitle: {
        textAlign: 'center',
        opacity: 0.65,
        marginTop: 8,
    },
    fab: {
        position: 'absolute',
        right: 16,
        bottom: 16,
        borderRadius: 16,
    },
    input: {
        marginBottom: 10,
    },
    row: {
        flexDirection: 'row',
    },
    halfLeft: {
        flex: 1,
        marginRight: 8,
    },
    halfRight: {
        flex: 1,
    },
});

export default WishlistScreen;
