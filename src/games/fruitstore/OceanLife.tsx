import { useCallback, useEffect, useId, useState } from 'react';
import { AccessibilityInfo, AppState, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, { cancelAnimation, Easing, ReduceMotion, type SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';

type Motion = { time: SharedValue<number>; width: number; height: number; index: number };

function Bubble({ time, width, height, index }: Motion) {
  const size = 7 + index % 4 * 5;
  const style = useAnimatedStyle(() => {
    const phase = (time.value * 3 + index / 12) % 1;
    return { opacity: Math.sin(phase * Math.PI) * .45, transform: [{ translateY: -phase * (height + size * 2) }, { translateX: Math.sin(phase * 9 + index) * 10 }] };
  });
  return <Animated.View testID={`shop-rising-bubble-${index}`} style={[{ position: 'absolute', bottom: -size, left: width * [.035, .12, .88, .96, .58, .74][index % 6], width: size, height: size }, style]}>
    <Svg width={size} height={size} viewBox="0 0 30 30"><Circle cx="15" cy="15" r="13" fill="#CFFFFF22" stroke="#E1FFFF" strokeWidth="1.5" /><Ellipse cx="10" cy="8" rx="4" ry="2" fill="white" transform="rotate(-30 10 8)" /></Svg>
  </Animated.View>;
}

function Sunray({ time, width, height, index }: Motion) {
  const id = useId();
  const style = useAnimatedStyle(() => ({ opacity: .11 + Math.sin(time.value * Math.PI * 4 + index) * .04, transform: [{ rotate: `${Math.sin(time.value * Math.PI * 2 + index) * 4}deg` }] }));
  return <Animated.View testID={`shop-sunray-${index}`} style={[{ position: 'absolute', left: width * [.1, .62][index], top: -height * .08, width: width * .3, height: height * .85, transformOrigin: 'top center' }, style]}>
    <Svg width="100%" height="100%" viewBox="0 0 100 300" preserveAspectRatio="none"><Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#FFFFFF" /><Stop offset="1" stopColor="#DEFFFF" stopOpacity="0" /></LinearGradient></Defs><Path d="M40 0H60L100 300H0Z" fill={`url(#${id})`} /></Svg>
  </Animated.View>;
}

/** Decorative motion lives behind every interactive item and never receives touches. */
export function OceanLife({ width, height, preview = false }: { width: number; height: number; preview?: boolean }) {
  const time = useSharedValue(0);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduced(value); });
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    const app = AppState.addEventListener('change', state => setActive(state === 'active'));
    return () => { mounted = false; motion.remove(); app.remove(); };
  }, []);
  useEffect(() => {
    if (active && focused && !reduced && !preview) time.value = withRepeat(withTiming(time.value + 1, { duration: 60000, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), -1, false, undefined, ReduceMotion.Never);
    return () => cancelAnimation(time);
  }, [active, focused, reduced, preview, time]);
  const props = { time, width, height };
  return <View testID="shop-ocean-life" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
    {[0, 1].map(index => <Sunray key={`ray-${index}`} {...props} index={index} />)}
    {Array.from({ length: 12 }, (_, index) => <Bubble key={`bubble-${index}`} {...props} index={index} />)}
  </View>;
}
