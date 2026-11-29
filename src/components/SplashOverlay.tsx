import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet } from 'react-native';

interface SplashOverlayProps {
    isReady: boolean;
}

/**
 * Displays the Sunset Highway poster full-screen on launch and smoothly fades/zooms
 * into the app once local collection storage & TFLite initialization finish.
 */
const SplashOverlay = ({ isReady }: SplashOverlayProps) => {
    const [visible, setVisible] = useState(true);
    const [minElapsed, setMinElapsed] = useState(false);
    const opacity = useRef(new Animated.Value(1)).current;
    const scale = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const timer = setTimeout(() => setMinElapsed(true), 950);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!isReady || !minElapsed) return;
        const anim = Animated.parallel([
            Animated.timing(opacity, {
                toValue: 0,
                duration: 360,
                useNativeDriver: true,
            }),
            Animated.timing(scale, {
                toValue: 1.04,
                duration: 360,
                useNativeDriver: true,
            }),
        ]);
        anim.start(({ finished }) => {
            if (finished) setVisible(false);
        });
        return () => anim.stop();
    }, [isReady, minElapsed, opacity, scale]);

    if (!visible) return null;

    return (
        <Animated.View
            pointerEvents="none"
            style={[styles.overlay, { opacity, transform: [{ scale }] }]}
        >
            <Image
                source={require('../../assets/splash_poster_tall.jpg')}
                style={styles.poster}
                resizeMode="cover"
            />
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#111622',
        zIndex: 9999,
        elevation: 9999,
    },
    poster: {
        width: '100%',
        height: '100%',
    },
});

export default SplashOverlay;
