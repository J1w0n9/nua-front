import { GameText as Text } from '@/components/GameText';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, type ViewStyle } from 'react-native';
import { Character } from './PortraitArt';
import type { Action } from './game';
import { CUSTOMER_ENTER_MS } from './game';

export function useReducedMotion(initial: boolean | null = true) {
  const [reduced, setReduced] = useState(initial);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduced(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return reduced;
}

/** Only the arrival scene enters from offstage; returns from the tank remain stationary. */
export function useCustomerEntrance(scene: number, customerIndex: number, preview: boolean, distance: number) {
  const reduced = useReducedMotion(null);
  const arriving = scene === 0 && !preview;
  const position = useRef(new Animated.Value(arriving ? 1 : 0)).current;
  const greeting = useRef(new Animated.Value(arriving ? 0 : 1)).current;
  useLayoutEffect(() => {
    position.stopAnimation(); greeting.stopAnimation();
    position.setValue(arriving ? 1 : 0); greeting.setValue(arriving ? 0 : 1);
    if (!arriving || reduced === null) return;
    if (reduced) { position.setValue(0); greeting.setValue(1); return; }
    const animation = Animated.sequence([
      Animated.timing(position, { toValue: 0, duration: CUSTOMER_ENTER_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(greeting, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [arriving, customerIndex, reduced, position, greeting]);
  return {
    actorStyle: { transform: [{ translateX: position.interpolate({ inputRange: [0, 1], outputRange: [0, distance] }) }] },
    greetingStyle: { opacity: greeting },
  };
}

/** Lock input until the basket and shelf finish leaving together. */
export function useCheckoutMotion(screen: number, preview: boolean, distance: number, dispatch: (action: Action) => void) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    progress.setValue(0); locked.current = false; setBusy(false);
    return () => progress.stopAnimation();
  }, [screen, progress]);
  const start = () => {
    if (locked.current || preview) return;
    locked.current = true; setBusy(true);
    Animated.timing(progress, { toValue: 1, duration: reduced ? 0 : 800, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (finished) dispatch({ type: 'counter' });
    });
  };
  return {
    start, busy,
    sceneStyle: { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, .35] }), transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -60] }) }] },
    basketStyle: { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, distance + 60] }) }] },
  };
}

export function MovingBasket({ children, x, y, fromX, fromY = y, preview, duration = 600 }: { children: ReactNode; x: number; y: number; fromX: number; fromY?: number; preview: boolean; duration?: number }) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    progress.setValue(preview || reduced ? 1 : 0);
    if (!preview && !reduced) Animated.timing(progress, { toValue: 1, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
    return () => progress.stopAnimation();
  }, [preview, reduced, duration, progress]);
  return <Animated.View pointerEvents="none" testID="moving-counter-basket" style={{ position: 'absolute', left: x, top: y, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [fromX - x, 0] }) }, { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [fromY - y, 0] }) }] }}>{children}</Animated.View>;
}

export function CustomerReaction({ reaction, preview, width, height, customerIndex = 0 }: { reaction: 'correct' | 'retry' | 'idle'; preview: boolean; width: number; height: number; customerIndex?: number }) {
  const reduced = useReducedMotion();
  const motion = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    motion.setValue(0);
    if (preview || reduced || reaction === 'idle') return;
    const step = (toValue: number, duration: number) => Animated.timing(motion, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const animation = reaction === 'correct'
      ? Animated.sequence([step(1, 250), step(0, 250), step(1, 250), step(0, 250)])
      : Animated.sequence([step(1, 200), step(-1, 300), step(1, 300), step(0, 200)]);
    animation.start();
    return () => animation.stop();
  }, [reaction, preview, reduced, motion]);
  return <Animated.View testID={`customer-reaction-${reaction}`} style={{ width, height, transform: [{ translateY: reaction === 'correct' ? motion.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) : 0 }, { rotate: reaction === 'retry' ? motion.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-7deg', '0deg', '7deg'] }) : '0deg' }] }}>
    <Character kind="customer" customerIndex={customerIndex} width={width} height={height} />
    {reaction !== 'idle' && <Text style={{ position: 'absolute', right: 0, top: 0, fontSize: 32, color: reaction === 'correct' ? '#FF72AA' : '#1753A2' }}>{reaction === 'correct' ? '♥' : '?'}</Text>}
  </Animated.View>;
}

export function FeedbackMotion({ children, style, preview = false }: { children: ReactNode; style: ViewStyle; preview?: boolean }) {
  const reduced = useReducedMotion();
  const value = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (preview || reduced) { value.setValue(1); return; }
    value.setValue(.75);
    const animation = Animated.spring(value, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [preview, reduced, value]);
  return <Animated.View pointerEvents="none" style={[style, { transform: [{ scale: value }] }]}>{children}</Animated.View>;
}
