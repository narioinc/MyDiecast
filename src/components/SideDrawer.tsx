import React, { useRef, useEffect } from 'react';
import {
    View,
    StyleSheet,
    Animated,
    Dimensions,
    TouchableWithoutFeedback,
    ScrollView,
} from 'react-native';
import { Text, IconButton, Divider, useTheme, List } from 'react-native-paper';
import { SunsetStripeBar } from './MotorsportAccents';

interface SideDrawerProps {
    visible: boolean;
    onClose: () => void;
    onItemPress: (action: string) => void;
}

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = width * 0.78;

const SideDrawer = ({ visible, onClose, onItemPress }: SideDrawerProps) => {
    const theme = useTheme();
    const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
    const backgroundOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.timing(translateX, {
                    toValue: 0,
                    duration: 250,
                    useNativeDriver: true,
                }),
                Animated.timing(backgroundOpacity, {
                    toValue: 1,
                    duration: 250,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(translateX, {
                    toValue: -DRAWER_WIDTH,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(backgroundOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible, translateX, backgroundOpacity]);

    if (!visible) return null;

    return (
        <View style={StyleSheet.absoluteFill}>
            <TouchableWithoutFeedback onPress={onClose}>
                <Animated.View style={[styles.overlay, { opacity: backgroundOpacity }]} />
            </TouchableWithoutFeedback>

            <Animated.View
                style={[
                    styles.drawerContainer,
                    {
                        backgroundColor: theme.colors.surface,
                        transform: [{ translateX }],
                        width: DRAWER_WIDTH,
                    },
                ]}
            >
                <View style={[styles.header, { backgroundColor: theme.colors.primaryContainer }]}>
                    <IconButton
                        icon="tire"
                        size={30}
                        iconColor={theme.colors.onPrimaryContainer}
                    />
                    <View>
                        <Text
                            variant="titleLarge"
                            style={{ color: theme.colors.onPrimaryContainer, fontWeight: 'bold' }}
                        >
                            MyDiecast
                        </Text>
                        <Text
                            variant="labelSmall"
                            style={{ color: theme.colors.onPrimaryContainer, opacity: 0.75 }}
                        >
                            Sunset Highway Garage
                        </Text>
                    </View>
                </View>
                <SunsetStripeBar height={4} />

                <ScrollView style={styles.menuItems}>
                    <List.Item
                        title="Smart Search & Scan"
                        left={props => <List.Icon {...props} icon="magnify-scan" />}
                        onPress={() => onItemPress('search')}
                    />
                    <List.Item
                        title="Wishlist / Hunting (ISO)"
                        left={props => <List.Icon {...props} icon="heart-outline" />}
                        onPress={() => onItemPress('wishlist')}
                    />
                    <List.Item
                        title="Collection Insights & Spend"
                        left={props => <List.Icon {...props} icon="chart-bar" />}
                        onPress={() => onItemPress('stats')}
                    />
                    <Divider />
                    <List.Item
                        title="Full Backup with Photos (.ZIP)"
                        left={props => <List.Icon {...props} icon="folder-zip-outline" />}
                        onPress={() => onItemPress('exportZip')}
                    />
                    <List.Item
                        title="Export Spreadsheet (.CSV)"
                        left={props => <List.Icon {...props} icon="file-delimited-outline" />}
                        onPress={() => onItemPress('exportCsv')}
                    />
                    <List.Item
                        title="Export Metadata (.JSON)"
                        left={props => <List.Icon {...props} icon="file-export" />}
                        onPress={() => onItemPress('export')}
                    />
                    <List.Item
                        title="Import Backup (.JSON / .ZIP)"
                        left={props => <List.Icon {...props} icon="file-import" />}
                        onPress={() => onItemPress('import')}
                    />
                    <Divider />
                    <List.Item
                        title="Settings"
                        left={props => <List.Icon {...props} icon="cog" />}
                        onPress={() => onItemPress('settings')}
                    />
                </ScrollView>

                <View style={styles.footer}>
                    <Text variant="labelSmall" style={{ opacity: 0.5 }}>
                        MyDiecast • Offline Collector Edition
                    </Text>
                </View>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    drawerContainer: {
        flex: 1,
        height: '100%',
        elevation: 16,
        zIndex: 1000,
    },
    header: {
        padding: 20,
        paddingTop: 46,
        alignItems: 'center',
        flexDirection: 'row',
    },
    menuItems: {
        flex: 1,
        paddingTop: 8,
    },
    footer: {
        padding: 16,
        alignItems: 'center',
    },
});

export default SideDrawer;
