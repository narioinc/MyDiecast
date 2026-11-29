import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';
import { SUNSET_STRIPE_COLORS } from '../theme';

/**
 * Clean 3px retro motorsport racing stripe (Coral-Orange | Sunset Gold | Coastal Turquoise)
 */
export const SunsetStripeBar = ({ height = 3 }: { height?: number }) => (
    <View style={[styles.stripeRow, { height }]}>
        <View style={[styles.stripeSeg, { backgroundColor: SUNSET_STRIPE_COLORS[0] }]} />
        <View style={[styles.stripeSeg, { backgroundColor: SUNSET_STRIPE_COLORS[1] }]} />
        <View style={[styles.stripeSeg, { backgroundColor: SUNSET_STRIPE_COLORS[2] }]} />
    </View>
);

/**
 * Subtle spinning car-wheel indicator for loading/scanning states.
 */
export const SpinningWheelIcon = ({
    size = 20,
    color,
    spinning = true,
}: {
    size?: number;
    color?: string;
    spinning?: boolean;
}) => {
    const theme = useTheme();
    const spinVal = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (!spinning) {
            spinVal.setValue(0);
            return;
        }
        const loop = Animated.loop(
            Animated.timing(spinVal, {
                toValue: 1,
                duration: 900,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );
        loop.start();
        return () => loop.stop();
    }, [spinning, spinVal]);

    const rotate = spinVal.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
    });

    return (
        <Animated.View style={{ transform: [{ rotate }] }}>
            <Icon source="tire" size={size} color={color || theme.colors.primary} />
        </Animated.View>
    );
};

/**
 * Tasteful floating action button with a crisp spring press and subtle wheel spin.
 */
export const TurboActionFab = ({
    label,
    icon = 'tire',
    onPress,
}: {
    label?: string;
    icon?: string;
    onPress: () => void;
}) => {
    const theme = useTheme();
    const scale = useRef(new Animated.Value(1)).current;
    const wheelSpin = useRef(new Animated.Value(0)).current;

    const handlePressIn = () => {
        Animated.spring(scale, {
            toValue: 0.94,
            speed: 35,
            bounciness: 6,
            useNativeDriver: true,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scale, {
            toValue: 1,
            speed: 28,
            bounciness: 8,
            useNativeDriver: true,
        }).start();
    };

    const handlePress = () => {
        wheelSpin.setValue(0);
        Animated.timing(wheelSpin, {
            toValue: 1,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
        onPress();
    };

    const rotate = wheelSpin.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '180deg'],
    });

    return (
        <Animated.View style={[styles.fabWrap, { transform: [{ scale }] }]}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={label || 'Add Car'}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                onPress={handlePress}
                style={[
                    styles.fabButton,
                    { backgroundColor: theme.colors.primary },
                ]}
            >
                <Animated.View style={{ transform: [{ rotate }] }}>
                    <Icon source={icon} size={22} color={theme.colors.onPrimary} />
                </Animated.View>
                {label ? (
                    <Text
                        variant="labelLarge"
                        style={[styles.fabLabel, { color: theme.colors.onPrimary }]}
                    >
                        {label}
                    </Text>
                ) : null}
            </Pressable>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    stripeRow: {
        flexDirection: 'row',
        width: '100%',
        overflow: 'hidden',
    },
    stripeSeg: {
        flex: 1,
    },
    fabWrap: {
        position: 'absolute',
        right: 16,
        bottom: 16,
    },
    fabButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderRadius: 28,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
    },
    fabLabel: {
        marginLeft: 8,
        fontWeight: 'bold',
    },
});
