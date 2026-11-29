import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, Image, Alert, Animated } from 'react-native';
import { Card, Text, IconButton, useTheme, List } from 'react-native-paper';
import { Car } from '../context/CollectionContext';

interface CarCardProps {
    car: Car;
    onPress: () => void;
    onDelete: () => void;
    onImagePress?: () => void;
    similarityScore?: number;
}

const CarCard = ({ car, onPress, onDelete, onImagePress, similarityScore }: CarCardProps) => {
    const theme = useTheme();
    const scale = useRef(new Animated.Value(1)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
        }).start();
    }, [opacity]);

    const onPressIn = () => {
        Animated.spring(scale, {
            toValue: 0.98,
            speed: 38,
            bounciness: 4,
            useNativeDriver: true,
        }).start();
    };

    const onPressOut = () => {
        Animated.spring(scale, {
            toValue: 1,
            speed: 30,
            bounciness: 6,
            useNativeDriver: true,
        }).start();
    };

    const displayMake = car.carMake && car.carMake !== 'Unknown Make' ? car.carMake : '';
    const displayTitle = displayMake ? `${displayMake} ${car.model}` : car.model;
    const displayMaker =
        car.modelMaker && car.modelMaker !== 'Unknown Maker'
            ? car.modelMaker
            : car.brand || 'Unknown Maker';
    const primaryImg = car.images?.[0] || car.imageUrl;
    const photoCount = car.images?.length || (car.imageUrl ? 1 : 0);

    const confirmDelete = () => {
        Alert.alert(
            'Remove Car',
            `Remove "${displayTitle}" (${displayMaker}) from your collection?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: onDelete },
            ]
        );
    };

    return (
        <Animated.View style={{ opacity, transform: [{ scale }] }}>
            <Card
                style={styles.card}
                onPress={onPress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
            >
            <View style={styles.contentRow}>
                <TouchableOpacity
                    onPress={primaryImg ? onImagePress : onPress}
                    style={styles.imageContainer}
                >
                    {primaryImg ? (
                        <>
                            <Image source={{ uri: primaryImg }} style={styles.thumbnail} />
                            {photoCount > 1 ? (
                                <View style={styles.photoCountBadge}>
                                    <Text style={styles.photoCountText}>+{photoCount - 1}</Text>
                                </View>
                            ) : null}
                        </>
                    ) : (
                        <View
                            style={[
                                styles.placeholderThumb,
                                { backgroundColor: theme.colors.surfaceVariant },
                            ]}
                        >
                            <List.Icon icon="car-sports" />
                        </View>
                    )}
                </TouchableOpacity>

                <View style={styles.textContainer}>
                    <View style={styles.topRow}>
                        <View style={styles.badgesRow}>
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
                                    numberOfLines={1}
                                >
                                    {displayMaker}
                                </Text>
                            </View>
                            {car.quantity > 1 ? (
                                <View
                                    style={[
                                        styles.qtyBadge,
                                        { backgroundColor: theme.colors.secondaryContainer },
                                    ]}
                                >
                                    <Text
                                        variant="labelSmall"
                                        style={{
                                            color: theme.colors.onSecondaryContainer,
                                            fontWeight: 'bold',
                                        }}
                                    >
                                        x{car.quantity}
                                    </Text>
                                </View>
                            ) : null}
                            {car.modelId ? (
                                <Text variant="labelSmall" style={styles.skuText} numberOfLines={1}>
                                    #{car.modelId}
                                </Text>
                            ) : null}
                            {typeof similarityScore === 'number' ? (
                                <Text
                                    variant="labelSmall"
                                    style={[styles.matchText, { color: theme.colors.primary }]}
                                >
                                    {Math.round(similarityScore * 100)}%
                                </Text>
                            ) : null}
                        </View>
                        <IconButton
                            icon="delete-outline"
                            size={20}
                            onPress={confirmDelete}
                            iconColor={theme.colors.error}
                            style={styles.deleteBtn}
                        />
                    </View>

                    <Text variant="titleMedium" style={styles.title} numberOfLines={2}>
                        {displayTitle}
                    </Text>

                    <Text variant="bodySmall" style={styles.metaText} numberOfLines={1}>
                        {car.scale} • {car.condition}
                        {car.year ? ` • ${car.year}` : ''}
                        {car.storageLocation ? ` • ${car.storageLocation}` : ''}
                    </Text>

                    {car.tags && car.tags.length > 0 ? (
                        <View style={styles.tagsRow}>
                            {car.tags.slice(0, 3).map(tag => (
                                <View
                                    key={tag}
                                    style={[
                                        styles.tagPill,
                                        { backgroundColor: theme.colors.tertiaryContainer },
                                    ]}
                                >
                                    <Text
                                        variant="labelSmall"
                                        style={{
                                            color: theme.colors.onTertiaryContainer,
                                            fontSize: 10,
                                        }}
                                    >
                                        {tag}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    ) : null}

                    {car.notes ? (
                        <Text variant="bodySmall" numberOfLines={1} style={styles.notes}>
                            {car.notes}
                        </Text>
                    ) : null}
                </View>
            </View>
            </Card>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    card: {
        marginBottom: 12,
        borderRadius: 12,
        overflow: 'hidden',
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingRight: 6,
    },
    imageContainer: {
        width: 84,
        height: 84,
        marginLeft: 12,
        marginRight: 12,
        borderRadius: 10,
        overflow: 'hidden',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    photoCountBadge: {
        position: 'absolute',
        right: 4,
        bottom: 4,
        backgroundColor: 'rgba(0,0,0,0.68)',
        paddingHorizontal: 5,
        paddingVertical: 1,
        borderRadius: 6,
    },
    photoCountText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    placeholderThumb: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    textContainer: {
        flex: 1,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    badgesRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 5,
        flex: 1,
    },
    makerBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    qtyBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    skuText: {
        opacity: 0.65,
    },
    matchText: {
        fontWeight: 'bold',
    },
    deleteBtn: {
        margin: 0,
    },
    title: {
        fontWeight: 'bold',
        marginTop: 2,
    },
    metaText: {
        opacity: 0.7,
        marginTop: 2,
    },
    tagsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 4,
    },
    tagPill: {
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 5,
    },
    notes: {
        marginTop: 3,
        opacity: 0.6,
        fontStyle: 'italic',
    },
});

export default CarCard;
