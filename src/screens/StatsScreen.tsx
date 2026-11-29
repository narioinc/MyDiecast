import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Appbar, Surface, Text, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useCollection } from '../context/CollectionContext';

interface BreakdownRow {
    label: string;
    count: number;
    extra?: string;
}

const BreakdownCard = ({
    title,
    rows,
    barColor,
}: {
    title: string;
    rows: BreakdownRow[];
    barColor: string;
}) => {
    const theme = useTheme();
    const maxCount = rows.reduce((m, r) => Math.max(m, r.count), 1);

    if (rows.length === 0) return null;

    return (
        <Surface style={styles.sectionCard} elevation={1}>
            <Text variant="titleSmall" style={styles.sectionTitle}>
                {title}
            </Text>
            {rows.map(row => (
                <View key={row.label} style={styles.barRow}>
                    <View style={styles.barHeader}>
                        <Text variant="bodyMedium" numberOfLines={1} style={styles.barLabel}>
                            {row.label}
                        </Text>
                        <Text variant="labelMedium" style={styles.barValue}>
                            {row.count}
                            {row.extra ? ` (${row.extra})` : ''}
                        </Text>
                    </View>
                    <View
                        style={[
                            styles.barTrack,
                            { backgroundColor: theme.colors.surfaceVariant },
                        ]}
                    >
                        <View
                            style={[
                                styles.barFill,
                                {
                                    backgroundColor: barColor,
                                    width: `${Math.max(8, Math.round((row.count / maxCount) * 100))}%`,
                                },
                            ]}
                        />
                    </View>
                </View>
            ))}
        </Surface>
    );
};

const StatsScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const { cars, wishlist } = useCollection();

    const stats = useMemo(() => {
        let totalUnits = 0;
        let totalSpend = 0;
        let pricedUnits = 0;
        let chaseOrSpecial = 0;

        const makerCounts = new Map<string, number>();
        const makeCounts = new Map<string, number>();
        const scaleCounts = new Map<string, number>();
        const locationCounts = new Map<string, number>();
        const monthlyMap = new Map<string, { count: number; spend: number }>();

        for (const car of cars) {
            const qty = car.quantity ?? 1;
            totalUnits += qty;

            if (car.purchasePrice !== undefined) {
                totalSpend += car.purchasePrice * qty;
                pricedUnits += qty;
            }
            if (car.tags && car.tags.length > 0) {
                chaseOrSpecial += qty;
            }

            if (car.modelMaker && car.modelMaker !== 'Unknown Maker') {
                makerCounts.set(car.modelMaker, (makerCounts.get(car.modelMaker) || 0) + qty);
            }
            if (car.carMake && car.carMake !== 'Unknown Make') {
                makeCounts.set(car.carMake, (makeCounts.get(car.carMake) || 0) + qty);
            }
            if (car.scale) {
                scaleCounts.set(car.scale, (scaleCounts.get(car.scale) || 0) + qty);
            }
            if (car.storageLocation) {
                locationCounts.set(
                    car.storageLocation,
                    (locationCounts.get(car.storageLocation) || 0) + qty
                );
            }

            const dateStr = car.purchaseDate || car.addedAt;
            if (dateStr && dateStr.length >= 7) {
                const monthKey = dateStr.slice(0, 7);
                const prev = monthlyMap.get(monthKey) || { count: 0, spend: 0 };
                monthlyMap.set(monthKey, {
                    count: prev.count + qty,
                    spend: prev.spend + (car.purchasePrice || 0) * qty,
                });
            }
        }

        const toSortedRows = (map: Map<string, number>, limit = 6): BreakdownRow[] =>
            Array.from(map.entries())
                .map(([label, count]) => ({ label, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, limit);

        const monthlyRows: BreakdownRow[] = Array.from(monthlyMap.entries())
            .sort((a, b) => b[0].localeCompare(a[0]))
            .slice(0, 6)
            .map(([month, info]) => ({
                label: month,
                count: info.count,
                extra: info.spend > 0 ? `$${info.spend.toFixed(2)}` : undefined,
            }));

        return {
            uniqueCastings: cars.length,
            totalUnits,
            totalSpend,
            avgPrice: pricedUnits > 0 ? totalSpend / pricedUnits : 0,
            chaseOrSpecial,
            topMakers: toSortedRows(makerCounts),
            topMakes: toSortedRows(makeCounts),
            scales: toSortedRows(scaleCounts),
            locations: toSortedRows(locationCounts),
            monthlyRows,
        };
    }, [cars]);

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header style={{ backgroundColor: theme.colors.surface }}>
                <Appbar.BackAction onPress={() => navigation.goBack()} />
                <Appbar.Content title="Collection Insights" />
            </Appbar.Header>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.kpiGrid}>
                    <Surface style={styles.kpiCard} elevation={1}>
                        <Text variant="headlineSmall" style={styles.kpiNum}>
                            {stats.totalUnits}
                        </Text>
                        <Text variant="labelSmall" style={styles.kpiLabel}>
                            Total Units ({stats.uniqueCastings} castings)
                        </Text>
                    </Surface>
                    <Surface style={styles.kpiCard} elevation={1}>
                        <Text variant="headlineSmall" style={styles.kpiNum}>
                            ${stats.totalSpend.toFixed(2)}
                        </Text>
                        <Text variant="labelSmall" style={styles.kpiLabel}>
                            Total Spend (Avg ${stats.avgPrice.toFixed(2)})
                        </Text>
                    </Surface>
                    <Surface style={styles.kpiCard} elevation={1}>
                        <Text variant="headlineSmall" style={styles.kpiNum}>
                            {stats.chaseOrSpecial}
                        </Text>
                        <Text variant="labelSmall" style={styles.kpiLabel}>
                            Tagged / Special Editions
                        </Text>
                    </Surface>
                    <Surface style={styles.kpiCard} elevation={1}>
                        <Text variant="headlineSmall" style={styles.kpiNum}>
                            {wishlist.length}
                        </Text>
                        <Text variant="labelSmall" style={styles.kpiLabel}>
                            Wishlist / Hunting
                        </Text>
                    </Surface>
                </View>

                <BreakdownCard
                    title="Top Model Makers"
                    rows={stats.topMakers}
                    barColor={theme.colors.primary}
                />
                <BreakdownCard
                    title="Top Car Manufacturers"
                    rows={stats.topMakes}
                    barColor={theme.colors.secondary}
                />
                <BreakdownCard
                    title="Scale Breakdown"
                    rows={stats.scales}
                    barColor={theme.colors.tertiary}
                />
                <BreakdownCard
                    title="Storage Locations"
                    rows={stats.locations}
                    barColor={theme.colors.primary}
                />
                <BreakdownCard
                    title="Recent Monthly Hauls"
                    rows={stats.monthlyRows}
                    barColor={theme.colors.secondary}
                />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 32,
    },
    kpiGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    kpiCard: {
        width: '48.5%',
        padding: 14,
        borderRadius: 12,
        marginBottom: 10,
    },
    kpiNum: {
        fontWeight: 'bold',
    },
    kpiLabel: {
        opacity: 0.7,
        marginTop: 4,
    },
    sectionCard: {
        padding: 14,
        borderRadius: 12,
        marginBottom: 14,
    },
    sectionTitle: {
        fontWeight: 'bold',
        marginBottom: 10,
    },
    barRow: {
        marginBottom: 10,
    },
    barHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    barLabel: {
        flex: 1,
        marginRight: 8,
    },
    barValue: {
        fontWeight: 'bold',
        opacity: 0.85,
    },
    barTrack: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    barFill: {
        height: '100%',
        borderRadius: 4,
    },
});

export default StatsScreen;
